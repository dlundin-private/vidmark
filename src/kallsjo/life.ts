import { ECHO_INTERVAL_MS, MEETING_INTERVAL_MS, PERSON_IDLE_MS, PERSON_WALK_MS_PER_TILE } from '../config';
import { MEETINGS } from '../../content/data/meetings';
import { NPCS, peopleOf, type NpcId, type SpotName } from '../../content/data/npcs';
import { PLACES } from '../../content/data/places';
import type { Tile } from '../iso/types';
import { ICE, type Body } from '../look/scene';
import type { Effect } from '../audio/sound';
import * as A from '../state/actions';
import { SketchMemory } from '../state/explored';
import type { GameStore } from '../state/store';
import { chapterOneCanEnd } from '../systems/chapters';
import { personStepsOnto, stepOnto, wouldBreakUnderPerson, wouldBreakUnderSigne } from '../systems/craft';
import type { DialogueRunner } from '../systems/dialogue';
import { PeopleSim } from '../systems/people';
import { questsWouldChange, updateQuests, view as questView } from '../systems/quests';
import type { MapObject } from '../systems/tiledMap';
import { FLAG_ICE_ROAD_OPEN, FLAG_KNOWS_SAFE_ROUTE, WorldModel } from '../systems/world';
import { onRoute, type Place } from './place';

// What goes on in Kallsjö: Signe walking, people about their day, the ice, the
// quests, and what is remembered. No DOM and no pictures in here, so the whole
// story can be played in a test. The page says what it looks like (main.ts).

/** What the page is told, to show or to sound. */
export interface Telling {
  say(text: string, ms?: number): void;
  announce(title: string, text: string): void;
  sound(effect: Effect): void;
  /** Lines over people's heads; returns how long they take, in ms. */
  speak(lines: { who: NpcId; text: string }[]): number;
  /** Someone went through the ice here. */
  splash(x: number, y: number): void;
  died(lines: string[]): void;
}

export interface Person extends Body {
  id: NpcId;
  face: number;
  stride: number;
  hollow: boolean;
}

/** What Signe could do where she stands. */
export type Subject = { kind: 'talk'; who: NpcId; name: string } | { kind: 'look' | 'rest'; thing: MapObject; name: string };

const TALK = 1.75;
const TOUCH = 1.15;
/** Her own door is offered from where she wakes up, just outside it. */
const DOOR = 1.7;
/** On the smaller map the whole village is neighbours. */
const MEETING_REACH = 30;
/** How close someone must be for a hungry Echo to point them out, in squares. */
const HUNGER_REACH = 8;
/** She steps back this far from ice that gave way, in squares. */
const CLEAR = 0.75;
const FLAG_WOLVES_GONE = 'wolves_gone';

const LOOKS: Record<string, string> = {
  place_statue: 'Look at the statue', place_maren_home: 'Look at the doorpost', place_tithe_sled: 'Look at the sled',
  place_stranded_sled: 'Look at the sled', place_cairn: 'Look at the cairn', place_shelter: 'Look at the shelter',
};

export class Life {
  readonly signe: Body & { face: number };
  readonly people: Person[];
  readonly world: WorldModel;
  /** Who Signe is talking with; they hold still. */
  talking: NpcId | null = null;
  private readonly sim: PeopleSim;
  private readonly generation: number;
  private readonly unsubscribe: () => void;
  private version = 0;
  private movesAt = -1;
  private checking = false;
  private fallen = false;
  /** Where she last stood on ground that holds. */
  private safe: { x: number; y: number };
  /** Which side of the cracked ice she last stood on, and by which way she set out over it. */
  private side: 'north' | 'south' | null = null;
  private readonly steps = new SketchMemory();
  private lastTile: Tile;
  private still = 0;
  private saved = true;
  private echoIn: number;
  private warned = 0;

  constructor(
    readonly place: Place,
    private readonly store: GameStore,
    /** Runs lines that play beside a conversation. */
    private readonly lines: DialogueRunner,
    private readonly tell: Telling,
    private readonly random: () => number = Math.random,
  ) {
    const { map } = place;
    this.world = new WorldModel(map, () => store.state, () => this.version);
    this.sync();
    const at = store.state.position;
    const start = at && place.isFree(at.x + 0.5, at.y + 0.5) ? at : map.spawn;
    this.signe = { x: start.x + 0.5, y: start.y + 0.5, vx: 0, vy: 0, face: Math.PI / 2 };
    this.safe = { x: this.signe.x, y: this.signe.y };
    this.lastTile = { ...start };
    this.echoIn = this.between(ECHO_INTERVAL_MS);

    const home = new Map(map.objects.filter((o) => o.npc).map((o) => [o.npc as NpcId, o]));
    const defs = peopleOf('kallsjo').filter((n) => home.has(n.id));
    this.people = defs.map((n) => {
      const f = home.get(n.id)!.footprint;
      return { id: n.id, x: f.x + 0.5, y: f.y + 0.5, vx: 0, vy: 0, face: Math.PI / 2, stride: 0, hollow: store.state.npcs[n.id].hollowed };
    });
    const met = (id: NpcId) => home.has(id);
    this.sim = new PeopleSim(
      {
        width: map.width,
        height: map.height,
        isBlocked: (x, y) => this.world.isBlockedForPeople(x, y),
        isIce: (x, y) => this.world.isIce(x, y) && !this.world.isThinIce(x, y),
        stepping: (id, _from, to) => this.personStepping(id, to),
        placePerson: (id, tile) => this.world.placeDynamic(home.get(id)!.id, tile),
      },
      defs.map((n) => {
        const f = home.get(n.id)!.footprint;
        return { id: n.id, home: { x: f.x, y: f.y }, radius: n.wander.radius, onIce: n.wander.onIce ?? false };
      }),
      MEETINGS.filter((m) => met(m.a) && met(m.b)),
      // The page smooths their steps itself.
      { msPerTile: PERSON_WALK_MS_PER_TILE, stepsPerTile: 64, idleMs: PERSON_IDLE_MS, meetingIntervalMs: MEETING_INTERVAL_MS, meetingMaxDistance: MEETING_REACH },
      random,
    );

    this.generation = store.generation;
    this.unsubscribe = store.subscribe(() => {
      if (store.generation !== this.generation) return; // a new game or a load: the page starts a new Life
      this.version++;
      this.sync();
      if (A.hasFallen(store.state, store.tuningValues)) this.die();
      this.checkQuests();
    });
    // How many nets are torn is a fact of the map; quests and dialogue count against it.
    const racks = map.objects.filter((o) => o.type === 'net-rack' && o.broken).length;
    if (store.state.flags.nets_total !== racks) store.update((s) => A.setFlag(s, 'nets_total', racks));
    // Whatever she can see where she wakes up goes straight into the journal.
    store.update((s, t) => A.sketchSeen(s, [start], t.sightRadius, map, map.places));
    this.applyMoves();
    this.followPeople(0);
    if (A.hasFallen(store.state, store.tuningValues)) this.die();
  }

  /** Stops listening: another Life takes over. */
  end(): void {
    this.unsubscribe();
  }

  get tile(): Tile {
    return { x: Math.floor(this.signe.x), y: Math.floor(this.signe.y) };
  }

  /** One moment. `mx`, `my`: where she wants to go. `busy`: a conversation, the journal or a question is up. */
  update(dt: number, mx: number, my: number, busy = false): void {
    if (this.fallen) return;
    const s = this.signe;
    if (busy) mx = my = 0;
    if (Math.hypot(mx, my) > 0.1) s.face = Math.atan2(my, mx);
    this.place.move(s, mx, my, dt);
    this.underfoot();
    const t = this.tile;
    if (t.x !== this.lastTile.x || t.y !== this.lastTile.y) {
      this.lastTile = t;
      this.steps.push(t);
      this.saved = false;
    }
    const moving = Math.hypot(s.vx, s.vy) > 0.15;
    this.still = moving ? 0 : this.still + dt;
    if (this.still > 0.45 && !busy) {
      if (this.steps.pending > 0) this.sketch();
      if (!this.saved) this.save();
    }
    this.warned -= dt;
    this.edge(my);
    this.updatePeople(dt, busy);
  }

  /** What she could do here: the nearest person, or a thing to look at or rest by. */
  subject(): Subject | null {
    const s = this.signe;
    let who: Person | null = null;
    let near = TALK;
    for (const p of this.people) {
      if (this.store.state.npcs[p.id].gone) continue;
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < near) [who, near] = [p, d];
    }
    if (who) return { kind: 'talk', who: who.id, name: `Talk to ${nameOf(who.id)}` };
    let best: MapObject | null = null;
    near = Infinity;
    for (const o of this.place.things) {
      if (!o.inspect && !(o.rest && !o.broken)) continue;
      const f = o.footprint;
      const d = Math.hypot(s.x - Math.max(f.x, Math.min(f.x + f.w, s.x)), s.y - Math.max(f.y, Math.min(f.y + f.h, s.y)));
      if (d < near && d < (o.rest && !o.broken ? DOOR : TOUCH)) [best, near] = [o, d];
    }
    if (!best) return null;
    return best.rest && !best.broken
      ? { kind: 'rest', thing: best, name: best.type === 'house' ? 'Rest at home' : 'Rest here' }
      : { kind: 'look', thing: best, name: LOOKS[best.inspect!] ?? 'Look closer' };
  }

  /** Signe starts talking to someone. Returns what to do when the conversation is over. */
  talkTo(who: NpcId): () => void {
    this.talking = who;
    this.stop();
    const { store, tell } = this;
    const p = this.people.find((q) => q.id === who)!;
    this.signe.face = Math.atan2(p.y - this.signe.y, p.x - this.signe.x);
    const knew = store.state.impressions[who]?.length ?? 0;
    const wasHollow = store.state.npcs[who].hollowed;
    return () => {
      this.talking = null;
      if (!wasHollow && store.state.npcs[who].hollowed) {
        // Not the Hearth: a one-time reserve, so tell the player where the Power went.
        const gained = `+${store.tuningValues.hollowingReserve} Power, once. Your Hearth will refill less from now on.`;
        tell.sound('hollow');
        const witness = this.witnessOf(who);
        if (witness) {
          store.update((s) => A.seenHollowing(s, who, witness));
          tell.speak([{ who: witness, text: '...' }]);
          tell.say(`${nameOf(witness)} saw. ${gained}`, 7000);
        } else {
          tell.say(`${gained} (Journal: Hearth)`, 6000);
        }
      } else if ((store.state.impressions[who]?.length ?? 0) > knew) {
        tell.say(`You'll remember this about ${nameOf(who)}. (Journal: People)`, 3500);
      }
      // Conversations change the game (Offerings, promises, flags): keep them.
      this.save();
    };
  }

  /** Stops where she is, and keeps the game. */
  stop(): void {
    this.signe.vx = this.signe.vy = 0;
  }

  save(): void {
    this.store.update((s) => A.setPosition(s, this.standing()));
    this.store.save();
    this.saved = true;
  }

  /** Whether the story has come to where the new look ends. The end of chapter 1 waits for its films (docs/new-look.md, step 5). */
  get atTheEnd(): boolean {
    const { state } = this.store;
    return state.chapter > 1 || chapterOneCanEnd(state);
  }

  /** A night by the fire. */
  rest(): void {
    const { store, tell } = this;
    store.update(A.restAtHome);
    this.save();
    store.saveRestPoint();
    const power = store.state.power;
    const rested = A.echoCount(store.state) > 0
      ? `You rest by the fire, but other lives crowd in around it. Power refills to ${power}. You will remember this.`
      : 'You rest by the fire. Power restored. You will remember this.';
    tell.say(rested, 5000);
  }

  // --- The ice ---------------------------------------------------------------------------------------

  /** The square that would break under her here, if any. */
  private weak(x: number, y: number): Tile | null {
    const t = { x: Math.floor(x), y: Math.floor(y) };
    if (!wouldBreakUnderSigne(this.world, t)) return null;
    // Beside the hermit's way it holds too: she isn't walking on a grid.
    const trap = this.world.tileEffect(t.x, t.y)?.armed === true;
    return !trap && this.store.state.flags[FLAG_KNOWS_SAFE_ROUTE] && onRoute(this.place.map, x) ? null : t;
  }

  /** What she stands on: it holds, or it doesn't. */
  private underfoot(): void {
    const s = this.signe;
    const weak = this.weak(s.x, s.y);
    if (weak) return this.fall(weak);
    if ([[CLEAR, 0], [-CLEAR, 0], [0, CLEAR], [0, -CLEAR]].every(([dx, dy]) => !this.weak(s.x + dx!, s.y + dy!))) this.safe = { x: s.x, y: s.y };
    this.crossing();
  }

  private fall(tile: Tile): void {
    const { store, tell } = this;
    tell.splash(this.signe.x, this.signe.y);
    tell.sound('crack');
    tell.sound('splash');
    const cracked = this.world.isThinIce(tile.x, tile.y);
    Object.assign(this.signe, this.safe, { vx: 0, vy: 0 });
    store.update((s, t) => stepOnto(this.world, s, t, tile));
    if (this.fallen) return;
    tell.say(cracked
      ? 'The cracked ice gives way. You haul yourself out, soaked and cut. It will need to be made to hold, or crossed where it is thick.'
      : 'The ice gives way. You haul yourself out, soaked and cut.', 6000);
    this.save();
  }

  /** Stepping off the cracked ice on the other side means she crossed it (the ice road quest). */
  private crossing(): void {
    const { bandY0, bandY1 } = this.place.map.numbers;
    const { x, y } = this.tile;
    const side = y < bandY0! ? 'north' : y > bandY1! ? 'south' : null;
    if (!side) return;
    const from = this.side;
    this.side = side;
    const flags = this.store.state.flags;
    if (!from || from === side || flags.crossed_cracked_ice || this.place.ground[y * this.place.w + x] !== ICE) return;
    const byRoute = onRoute(this.place.map, this.signe.x);
    // Anywhere else is the wolves' road: until they are here (step 4), crossing there settles nothing.
    if (!byRoute && !flags[FLAG_WOLVES_GONE]) return;
    this.store.update((s) => {
      A.setFlag(s, 'crossed_cracked_ice', true);
      if (byRoute) A.setFlag(s, 'crossed_by_route', true);
    });
  }

  /** At the ends of the valley, why she goes no further. */
  private edge(my: number): void {
    if (this.warned > 0) return;
    const { signe: s, place, tell } = this;
    if (my > 0.3 && s.y > place.h - 1.2) tell.say('The pass is snowed shut. Nobody gets out this way before spring.');
    else if (my < -0.3 && s.y < 1.2) tell.say(this.atTheEnd ? "The road goes on to Järnfors. That part isn't in the new look yet. (Menu: Play the first version)" : 'The road goes on north, toward Kronvall. Not today.');
    else return;
    this.warned = 6;
  }

  /** The square to come back to: never one on ice that breaks. */
  private standing(): Tile {
    const t = this.tile;
    return this.place.isFree(t.x + 0.5, t.y + 0.5) && !this.world.isThinIce(t.x, t.y) ? t : { x: Math.floor(this.safe.x), y: Math.floor(this.safe.y) };
  }

  private sync(): void {
    this.place.sync(this.world, !!this.store.state.flags[FLAG_KNOWS_SAFE_ROUTE] && !this.store.state.flags[FLAG_ICE_ROAD_OPEN]);
  }

  private die(): void {
    if (this.fallen) return;
    this.fallen = true;
    this.tell.sound('fall');
    this.tell.died(this.lines.linesOf('death').map((l) => l.text));
  }

  // --- Quests and the journal --------------------------------------------------------------------------

  private checkQuests(): void {
    const { store, tell } = this;
    if (this.checking || !questsWouldChange(store.state)) return; // updateQuests changes the store, which calls us again
    this.checking = true;
    try {
      const events = store.update(updateQuests);
      for (const e of events) tell.announce(e.kind === 'started' ? `New quest: ${e.quest.title}` : `Quest done: ${e.quest.title}`, e.text);
      if (events.length > 0) {
        tell.sound('chime');
        store.save();
      }
    } finally {
      this.checking = false;
    }
  }

  /** She stops, brings out the journal and sketches what she saw on the way, as far back as she can remember. */
  private sketch(): void {
    const { store, tell } = this;
    const { map } = this.place;
    const { kept, forgotten } = this.steps.flush(store.tuningValues.sketchMemorySteps);
    const result = store.update((s, t) => A.sketchSeen(s, [...kept, this.tile], t.sightRadius, map, map.places));
    for (const id of result.found) {
      const place = map.places.find((p) => p.id === id);
      if (place) tell.announce(`Found: ${place.name}`, PLACES[id]?.found ?? '');
    }
    if (result.found.length > 0) tell.sound('chime');
    if (forgotten > 0 && result.newTiles > 0) tell.say('You walked a long way without stopping. The start of it is a blur on the page.', 4500);
  }

  // --- People ---------------------------------------------------------------------------------------------

  private updatePeople(dt: number, busy: boolean): void {
    const near = this.subject();
    const frozen = new Set<NpcId>();
    if (this.talking) frozen.add(this.talking);
    // Whoever she stops beside waits to hear what she wants.
    else if (near?.kind === 'talk' && this.still > 0) frozen.add(near.who);
    this.sim.update(dt * 1000, {
      signe: this.tile,
      signeRoute: [],
      frozen,
      meet: (m) => {
        const lines = this.lines.linesOf(m.knot);
        return lines.length === 0 ? 0 : this.tell.speak(lines.map((l) => ({ who: NPCS.find((n) => n.name === l.speaker)?.id ?? m.a, text: l.text })));
      },
    });
    if (this.version !== this.movesAt) this.applyMoves();
    this.followPeople(dt);
    this.updateEchoes(dt, busy);
  }

  /** People step from square to square; what is seen is a smoother walk through the same squares. */
  private followPeople(dt: number): void {
    const { state } = this.store;
    const s = this.signe;
    for (const p of this.people) {
      const n = state.npcs[p.id];
      if (n.gone) this.sim.setGone(p.id);
      this.sim.setHollow(p.id, n.hollowed);
      p.hollow = n.hollowed;
      const v = this.sim.visualOf(p.id);
      const dx = v.x + 0.5 - p.x;
      const dy = v.y + 0.5 - p.y;
      if (dt === 0 || Math.hypot(dx, dy) > 3) {
        Object.assign(p, { x: v.x + 0.5, y: v.y + 0.5, vx: 0, vy: 0 });
        continue;
      }
      const k = 1 - Math.exp(-7 * dt);
      p.vx = (dx * k) / dt;
      p.vy = (dy * k) / dt;
      p.x += dx * k;
      p.y += dy * k;
      const speed = Math.hypot(p.vx, p.vy);
      p.stride += speed * dt * 2.7;
      const close = Math.hypot(s.x - p.x, s.y - p.y);
      // They look up when she comes. A Hollow doesn't.
      if (speed > 0.4) p.face = Math.atan2(p.vy, p.vx);
      else if (!p.hollow && close < 4) p.face = Math.atan2(s.y - p.y, s.x - p.x);
    }
    this.place.people = this.people.filter((p) => !state.npcs[p.id].gone);
  }

  /** The world changed: people whose spot moves with it (the hermit to the fire, Lilja and Olle onto the open road). */
  private applyMoves(): void {
    this.movesAt = this.version;
    const v = questView(this.store.state);
    for (const p of this.people) {
      const def = NPCS.find((n) => n.id === p.id)!;
      const o = this.place.map.objects.find((q) => q.npc === p.id)!;
      const move = def.moves?.find((m) => m.when(v));
      const spot = move ? this.spot(move.to) : null;
      if (move && spot) this.sim.moveTo(p.id, spot, move.radius, move.onIce ?? false);
      else this.sim.moveTo(p.id, { x: o.footprint.x, y: o.footprint.y }, def.wander.radius, def.wander.onIce ?? false);
    }
  }

  private spot(name: SpotName): Tile | null {
    const n = this.place.map.numbers;
    if (name === 'village-fire') return { x: n.hermitVillageX!, y: n.hermitVillageY! };
    if (name === 'ice-road-near') return { x: n.iceRoadX0! + 1, y: n.bandY1! + 6 };
    if (name === 'ice-road-far') return { x: n.iceRoadX0! + 1, y: n.bandY0! - 6 };
    return null;
  }

  /** A villager steps onto a square: Signe's trap ice catches them. */
  private personStepping(id: NpcId, to: Tile): boolean {
    if (!wouldBreakUnderPerson(this.world, to)) return false;
    const { store, tell } = this;
    const through = store.update((s, t) => personStepsOnto(this.world, s, t, id, to));
    if (through) {
      tell.splash(to.x + 0.5, to.y + 0.5);
      tell.sound('crack');
      tell.sound('splash');
      tell.speak([{ who: id, text: 'The ice! Help, the ice—' }]);
      tell.say(`${nameOf(id)} went through the ice and dragged themself out, soaked and bleeding.`, 6000);
      store.save();
    }
    return through;
  }

  /** Someone close enough to see Signe hollow a person (not the person, not another Hollow). */
  private witnessOf(victim: NpcId): NpcId | undefined {
    return this.within(this.store.tuningValues.seenRange).find((id) => id !== victim);
  }

  /** Those still themselves within so many squares of her. */
  private within(range: number): NpcId[] {
    const { state } = this.store;
    return this.people
      .filter((p) => !state.npcs[p.id].hollowed && !state.npcs[p.id].gone && Math.hypot(p.x - this.signe.x, p.y - this.signe.y) <= range)
      .map((p) => p.id);
  }

  /** Now and then, what is left of someone Signe hollowed speaks up inside her. */
  private updateEchoes(dt: number, busy: boolean): void {
    if (busy || this.talking) return;
    this.echoIn -= dt * 1000;
    if (this.echoIn > 0) return;
    this.echoIn = this.between(ECHO_INTERVAL_MS);
    const { store } = this;
    const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(this.random() * list.length)];
    const who = pick<string>([...A.echoes(store.state), ...(A.wolfEchoes(store.state) > 0 ? ['wolf'] : [])]);
    if (!who) return;
    // Hungry, with someone full of memories close by: an Echo says so (Daniel's design).
    const whom = A.availablePower(store.state) <= store.tuningValues.hungerAtPower ? pick(this.within(HUNGER_REACH)) : undefined;
    const line = (whom && this.lines.linesOf(`hunger_${whom}`)[0]) ?? this.lines.linesOf(`echo_${who}`)[0];
    if (!line) return;
    this.tell.say(`An Echo: “${line.text}”`, 5000);
    this.tell.sound('echo');
  }

  private between([min, max]: readonly [number, number]): number {
    return min + this.random() * (max - min);
  }
}

export function nameOf(id: NpcId): string {
  return NPCS.find((n) => n.id === id)!.name;
}
