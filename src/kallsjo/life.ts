import { ECHO_INTERVAL_MS, MEETING_INTERVAL_MS, PERSON_IDLE_MS, PERSON_WALK_MS_PER_TILE } from '../config';
import { LAMPS_OUT } from '../../content/data/kronvall';
import { DOORSTEP } from '../../content/data/townsfolk';
import { came, cityDay, comeToTheCity, endChapterFive, endingOf, eveningFalls, FLAG_ARMS, FLAG_CARRIED, FLAG_DOOR, FLAG_IN, FLAG_YES, LAST_EVENING, nightInTheCity } from '../systems/kronvall';
import { QUARTERS } from '../systems/quarters';
import { MEETINGS } from '../../content/data/meetings';
import type { KinAction } from '../../content/data/kin';
import { FADED, type ThoughtAction } from '../../content/data/thought';
import { NPCS, peopleOf, type NpcId, type SpotName } from '../../content/data/npcs';
import { storyEnding } from '../../content/data/endings';
import { PLACES } from '../../content/data/places';
import type { Tile } from '../state/tile';
import { ICE, type Body } from '../look/scene';
import type { Effect } from '../audio/sound';
import * as A from '../state/actions';
import { SketchMemory } from '../state/explored';
import type { GameStore } from '../state/store';
import { theEnd } from '../../content/data/endings';
import { ARRIVALS, chapterFourEnding, chapterOneEnding, chapterThreeEnding, chapterTwoEnding, INTRO, type Beat } from '../../content/data/cinematics';
import { chapterFourCanEnd, chapterOneCanEnd, chapterThreeCanEnd, chapterTwoCanEnd, endChapterFour, endChapterOne, endChapterThree, endChapterTwo } from '../systems/chapters';
import { cast, personStepsOnto, stepOnto, wouldBreakUnderPerson, wouldBreakUnderSigne, type Spell } from '../systems/craft';
import { comeToThePlain, dayOf, findNames, FLAG_GUEST_FATE, helpedBy, LAST_DAY, lightLeft, named, namesToFind, nextDay, seenHere, waiting } from '../systems/days';
import { endField, fieldEnd, fighters, FLAG_FIGHT, theyStandThere, type FieldEnd } from '../systems/field';
import { reachInto } from '../systems/reach';
import { MORNINGS, FIELD_ENDS } from '../../content/data/plain';
import { troubleDef, type TroubleId } from '../../content/data/troubles';
import { damOutcome, flood, restInJarnfors, restsLeft, type DamOutcome } from '../systems/dam';
import type { DialogueRunner } from '../systems/dialogue';
import { castKin } from '../systems/kin';
import { PeopleSim } from '../systems/people';
import { findPath } from '../systems/pathfinding';
import { castThought, frightenedFlag, offeringOf, talkKnot } from '../systems/thought';
import { questsWouldChange, updateQuests, view as questView } from '../systems/quests';
import { afterKnut, FLAG_THIEVES, letThievesGo, thievesDue, thievesStopped } from '../systems/thieves';
import type { MapObject } from '../systems/tiledMap';
import { FLAG_ICE_ROAD_OPEN, FLAG_KNOWS_SAFE_ROUTE, WorldModel } from '../systems/world';
import { encodeTrackStarts } from '../systems/tracks';
import { Foes, type Foe } from './foes';
import type { GameState } from '../state/GameState';
import { canSit, goToBed, present, sitDown, TELLERS, tellingsLeft } from '../systems/evening';
import { beginNight, canRing, emptied, endNight, fateOf, FLAG_RUNHEM_NIGHT, gateHeld, HALL_BELL, keepWalk, nightDue, reached, lastToWalk, nightsOver, ringBell, turned, walking, walkedTo, wasAloud, wasHeld } from '../systems/night';
import { goesPast, speaking } from '../systems/poles';
import { afterVidar, FLAG_VIDAR_HOME, FLAG_WARDENS, keepDark, lanternsOut, manned, runnersGone, SLED, takesThem, wardensBeaten, wardensStand } from '../systems/wardens';
import { isNight } from './light';
import { aim, aimKin, aimThought, aimWant, type Aimed, type Caster, type KinAimed, type ThoughtAimed, type WantAimed, type Magic } from './magic';
import { Crowd } from './crowd';
import { Plain, type Folk } from './plain';
import { inKronvall, Town } from './town';
import { comeToSpring, FLAG_ENDED, FLAG_OVER, inSpring, SPRING } from './spring';
import { footOf, onRoute, PLANKS, type Place } from './place';
import { roads, Walkers, type Walker } from './walkers';
import { floodSquares } from './water';

// What goes on where she is, in Kallsjö or in Järnfors: Signe walking, people
// about their day, the ice, her magic, the wolves, the dam and those who would
// take it apart, the quests, and what is remembered. No DOM and no pictures in here, so the whole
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
  /** A spell took hold here. */
  spell(spell: Magic, at: { x: number; y: number; r: number }): void;
  /** She was bitten, or something was struck. */
  blow(x: number, y: number, hers: boolean): void;
  /** Plays a film, and says when it is over. */
  film(beats: readonly Beat[], done: () => void): void;
  /** A question for the player. */
  ask(title: string, text: string, choices: Answer[]): void;
  /** She has come to another district, and another Life goes on there. */
  arrived(): void;
  /** A chapter has ended, film and all. */
  chapterOver(chapter: 1 | 2 | 3 | 4 | 5 | 6): void;
  /** The morning after a night on the moor: who comes in to the hall, and who doesn't. */
  morning(): void;
  /** Somebody speaks to her without being asked: a knot to play. */
  hear(knot: string, then?: () => void): void;
  died(lines: string[]): void;
}

export interface Answer {
  label: string;
  run(): void;
  main?: boolean;
}

export interface Person extends Body {
  id: NpcId;
  face: number;
  stride: number;
  hollow: boolean;
}

/** One of Vidar's two, by the sled. */
export interface Posted extends Body {
  id: 'warden1' | 'warden2';
  look: 'warden';
  face: number;
  stride: number;
  hollow: boolean;
}

/** What Signe could do where she stands. */
export type Subject = { kind: 'take'; foe: Foe; name: string } | { kind: 'talk'; who: NpcId; name: string } | { kind: 'call'; walker: Walker; name: string } | { kind: 'folk'; folk: Folk; name: string } | { kind: 'held'; name: string } | { kind: 'look' | 'rest' | 'ring'; thing: MapObject; name: string };

const TALK = 1.75;
/** "The baker", in the middle of a sentence. */
const inside = (name: string) => name.replace(/^The /, 'the ');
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
/** The pack is out on the road (saved, so a reload brings it back), and how many of it are out of the fight. */
const FLAG_WOLVES_HUNTING = 'wolves_hunting';
const FLAG_WOLVES_DOWN = 'wolves_down';
/** Where the fled wolves turned; their tracks run north from there. */
export const FLAG_WOLF_TRACKS = 'wolf_tracks';
/** How fast a pushed thing sets off, in squares a second. */
const PUSH_SPEED = 13;
/** Nobody sleeps with them this close. */
const TOO_CLOSE = 14;
/** The thieves are up on the crest (saved, so a reload brings them back). */
const FLAG_THIEVES_FIGHTING = 'thieves_fighting';
/** On the field on Gråslätten: this far from the middle of it she is out of it, and they have only each other. */
const FIELD_WIDE = 19;
const FLAG_FIELD_SEEN = 'field_seen';
/** Knut leads them, and Vidar the wardens. */
const LEADER = 0;

/** What became of a spell. `short`: not enough Power; nothing was spent, and nothing happened. */
export type CastResult = 'done' | 'nothing' | 'short';

const LOOKS: Record<string, string> = {
  spring_statue: 'Look at the statue', spring_jetty: 'Go to the edge', spring_letter: 'Look in the box',
  place_statue: 'Look at the statue', place_maren_home: 'Look at the doorpost', place_tithe_sled: 'Look at the sled',
  place_stranded_sled: 'Look at the sled', place_cairn: 'Look at the cairn', place_shelter: 'Look at the shelter',
  place_dam_statue: 'Look at the statue', place_gallery: 'Look in at the door', place_relief_cut: 'Look at the blocks', place_hollow_house: 'Look at the house',
  place_apprentices_hall: 'Look at the lintel', place_tithe_house: 'Look at the slate', place_drawing_table: 'Look at the table', place_tally_sticks: 'Look in the chest',
  place_winter_hall: 'Go up to the doors', place_dam_crack: 'Look at the crack', weapons_east: 'Look at the trestle', weapons_west: 'Look at the trestle', burnt_coat: 'Look at the snow', tyras_hollow: 'Look at the boy', runhem_rows: 'Look at them', hall_bell: 'Look at the bell', moor_cairn: 'Look at the cairn', last_grave: 'Look at the grave', tarn_pail: 'Look at the pail', goat_bell: 'Look in the reeds', north_gate: 'Look at the gate',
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
  /** Who is out on the moor tonight, on their way north. */
  walkers: Walkers | null = null;
  /** The two who stand with Vidar at the mark. */
  private readonly posted: Posted[];
  /** She has been told that nobody comes for them up there. */
  private stranded = false;
  /** Seconds until she sees that there is nobody left on the road; null if she has, or nobody was. */
  private quietIn: number | null = null;
  /** Where Thought has sent someone, and for how long yet; the frightened stay there until she has rested. */
  private readonly driven = new Map<NpcId, { to: Tile; left: number }>();
  /** The two villages on Gråslätten, if this is where she is. */
  readonly plain: Plain | null;
  /** Everyone in Kronvall, if this is where she is. */
  readonly town: Town | null;
  /** Kallsjö, after the story. */
  readonly spring: Town | null;
  /** Those before the doors of the winter hall, on the third evening. */
  crowd: Crowd | null = null;
  private lastLight = 0;
  /** Who is after her, while they are. */
  foes: Foes | null = null;
  /** Seconds before anything can bite her again. */
  private grace = 0;
  private readonly sliding: { id: number; dx: number; dy: number; left: number; whole: number; hit: boolean }[] = [];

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
    const defs = peopleOf(store.state.map).filter((n) => home.has(n.id));
    this.people = defs.map((n) => {
      const f = home.get(n.id)!.footprint;
      return { id: n.id, x: f.x + 0.5, y: f.y + 0.5, vx: 0, vy: 0, face: Math.PI / 2, stride: 0, hollow: store.state.npcs[n.id].hollowed };
    });
    const n = map.numbers;
    this.posted = n.warden1X === undefined ? [] : ([1, 2] as const).map((i) => ({ id: `warden${i}` as const, look: 'warden', x: n[`warden${i}X`]! + 0.5, y: n[`warden${i}Y`]! + 0.5, vx: 0, vy: 0, face: Math.PI / 2, stride: 0, hollow: false }));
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

    this.plain = store.state.map === 'graslatten' ? new Plain(place, { width: map.width, height: map.height, isBlocked: (x, y) => this.world.isBlockedForPeople(x, y) }, () => store.state) : null;
    if (store.state.map === 'kronvall' && cityDay(store.state) === 0) store.update(comeToTheCity);
    const grid = { width: map.width, height: map.height, isBlocked: (x: number, y: number) => this.world.isBlockedForPeople(x, y) };
    this.town = store.state.map === 'kronvall' ? new Town(place, grid, () => store.state, inKronvall) : null;
    this.spring = store.state.map === SPRING ? new Town(place, grid, () => store.state, inSpring) : null;
    this.lastLight = lightLeft(store.state);
    this.generation = store.generation;
    this.unsubscribe = store.subscribe(() => {
      if (store.generation !== this.generation) return; // a new game or a load: the page starts a new Life
      this.version++;
      this.sync();
      this.local?.sync();
      if (A.hasFallen(store.state, store.tuningValues)) this.die();
      this.checkQuests();
    });
    // How many nets are torn is a fact of the map; quests and dialogue count against it.
    const racks = map.objects.filter((o) => o.type === 'net-rack' && o.broken).length;
    if (store.state.flags.nets_total !== racks) store.update((s) => A.setFlag(s, 'nets_total', racks));
    // Whatever she can see where she wakes up goes straight into the journal.
    store.update((s, t) => A.sketchSeen(s, [start], t.sightRadius, map, map.places));
    if (walking(store.state).length > 0) this.theyWalk();
    this.applyMoves();
    // From the mark to the hall is a long way, and he went there days ago.
    if (store.state.map === 'runhem' && store.state.flags[FLAG_VIDAR_HOME]) this.sim.settle('vidar');
    // Frightened before a reload: they still keep away.
    for (const p of this.people) if (store.state.flags[frightenedFlag(p.id)]) this.drive(p.id, store.tuningValues.frightensAway, Infinity);
    this.followPeople(0);
    if (A.hasFallen(store.state, store.tuningValues)) this.die();
    // Kept in the middle of it: those that were left are still out there.
    this.wolvesWait();
    if (store.state.flags[FLAG_THIEVES_FIGHTING] && !store.state.flags[FLAG_THIEVES] && !this.fallen) this.thievesCome();
    if (theyStandThere(store.state) && store.state.flags[FLAG_FIGHT] && !this.fallen) this.villagesFight();
    // Beaten, and she never said what was to become of him.
    const { vidar } = store.state.npcs;
    if (store.state.map === 'runhem' && store.state.flags[FLAG_WARDENS] === 'beaten' && !vidar.gone && !vidar.hollowed) this.beaten = 'vidar';
  }

  /** Stops listening: another Life takes over. */
  end(): void {
    this.unsubscribe();
  }

  get tile(): Tile {
    return { x: Math.floor(this.signe.x), y: Math.floor(this.signe.y) };
  }

  /** Those who stand about here and aren't in npcs.ts, or are far from home. */
  get local(): Plain | Town | null {
    return this.plain ?? this.town ?? this.spring;
  }

  /** One moment. `mx`, `my`: where she wants to go. `busy`: a conversation, the journal or a question is up. */
  update(dt: number, mx: number, my: number, busy = false): void {
    if (this.fallen) return;
    const { store, tell, signe: s } = this;
    if (busy) mx = my = 0;
    if (Math.hypot(mx, my) > 0.1) s.face = Math.atan2(my, mx);
    const pace = this.crowd?.pace ?? 1;
    this.place.move(s, mx * pace, my * pace, dt);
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
    this.grace -= dt;
    this.place.settle(dt);
    this.slideThings(dt);
    this.foes?.update(dt, s, this.byFire());
    if (this.foes && this.foes.all.length === 0 && (this.foes.kind === 'wolf' || !this.foes.hunting)) this.foes = null;
    if (this.fallen) return;
    if (this.foes?.hunting && this.foes.kind === 'wolf' && store.state.flags[FLAG_ICE_ROAD_OPEN]) this.roadWithoutThem();
    this.wolvesWait();
    if (this.foes?.kind === 'warden' && this.foes.hunting && this.toMark(this.signe) > store.tuningValues.wardenGround + 3) {
      this.foes = null;
      tell.say('They let you go. They pick up their lanterns, and walk back to the sled.', 4000);
    }
    if (this.foes?.kind === 'villager' && this.foes.hunting && this.toField(s) > FIELD_WIDE) {
      this.foes = null;
      store.update((st) => endField(st, 'war'));
      return this.settled();
    }
    if (!busy && !this.foes && theyStandThere(store.state) && !store.state.flags.met_field && this.toField(s) < 4.2) {
      this.stop();
      return tell.hear('the_field', () => this.settled());
    }
    if (this.beaten) return this.beaten === 'knut' ? this.askKnut() : this.askVidar();
    this.edge(my);
    if (!busy) this.night(dt);
    if (!busy && this.town) this.thirdEvening(dt, moving);
    this.updatePeople(dt, busy);
  }

  /** What she could do here: the nearest person, or a thing to look at or rest by. */
  subject(): Subject | null {
    const s = this.signe;
    if (this.crowd && this.crowd.holding.length > 0) return { kind: 'held', name: 'They have hold of you' };
    const foe = this.foes?.helpless(s);
    if (foe) return { kind: 'take', foe, name: `Take everything${this.leaderName ? ` from ${this.leaderName}` : ''}` };
    // With staffs between them there is nobody to take by the sleeve.
    const walker = this.foes?.hunting ? undefined : this.walkers?.near(s, this.store.tuningValues.callReach)[0];
    if (walker) return { kind: 'call', walker, name: `Call to ${walker.def.called}` };
    let who: Person | null = null;
    let near = TALK;
    for (const p of this.people) {
      if (this.away(p.id) || this.store.state.flags[frightenedFlag(p.id)]) continue;
      const d = Math.hypot(p.x - s.x, p.y - s.y);
      if (d < near) [who, near] = [p, d];
    }
    const folk = this.foes?.hunting ? null : (this.local?.near(s, near) ?? null);
    if (folk) return { kind: 'folk', folk, name: `Talk to ${inside(folk.name)}` };
    if (who) return { kind: 'talk', who: who.id, name: `Talk to ${inside(nameOf(who.id))}` };
    let best: MapObject | null = null;
    near = Infinity;
    for (const o of this.place.things) {
      if (!o.inspect && !(o.rest && !o.broken)) continue;
      const f = o.footprint;
      // It is a wide hall, and the doors are in the middle of it.
      if (o.type === 'winter-hall' && Math.abs(s.x - f.x - f.w / 2) > 1.8) continue;
      const d = Math.hypot(s.x - Math.max(f.x, Math.min(f.x + f.w, s.x)), s.y - Math.max(f.y, Math.min(f.y + f.h, s.y)));
      if (d < near && d < (o.rest && !o.broken ? DOOR : TOUCH)) [best, near] = [o, d];
    }
    if (!best) return null;
    if (best.id === HALL_BELL && canRing(this.store.state)) return { kind: 'ring', thing: best, name: 'Ring the bell' };
    return best.rest && !best.broken
      ? { kind: 'rest', thing: best, name: best.type === 'house' ? 'Rest at home' : best.type === 'inn' ? 'Rest at the inn' : best.type === 'longhall' ? 'Rest in the hall' : best.type === 'hut' ? 'Rest in the hut' : best.type === 'guest-house' ? 'Rest in the guest house' : 'Rest here' }
      : { kind: 'look', thing: best, name: LOOKS[best.inspect!] ?? (best.type === 'ranked' ? 'Look at this one' : 'Look closer') };
  }

  /** The knot a conversation with someone begins at. */
  talkOf(who: NpcId): string {
    return talkKnot(this.store.state, who);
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
    const domains = store.state.domains.length;
    const stood = wardensStand(store.state);
    const called = !!store.state.flags[FLAG_VIDAR_HOME];
    return () => {
      this.talking = null;
      if (!called && store.state.flags[FLAG_VIDAR_HOME]) this.goHome(p);
      // The two others don't stay by a sled that nobody leads.
      if (stood && !manned(store.state)) for (const q of this.posted) this.moor().leaves(q.id, q);
      this.newDomain(domains);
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
      this.settled();
    };
  }

  /** Signe starts talking to one of those with some trouble, or to whoever walked here. Returns the knot, and what to do afterwards. */
  talkFolk(f: Folk): { knot: string; done: () => void } {
    this.stop();
    const { store, tell } = this;
    this.signe.face = Math.atan2(f.y - this.signe.y, f.x - this.signe.x);
    const quick = helpedBy(store.state, 'quick').length;
    const going = helpedBy(store.state, 'going').length;
    const fate = store.state.flags[FLAG_GUEST_FATE];
    const domains = store.state.domains.length;
    const wasHollow = !!f.npc && store.state.npcs[f.npc].hollowed;
    const knew = f.npc ? (store.state.impressions[f.npc]?.length ?? 0) : 0;
    return {
      knot: this.local!.knotOf(f),
      done: () => {
        const { state } = store;
        this.newDomain(domains);
        if (f.npc && !wasHollow && state.npcs[f.npc].hollowed) {
          tell.sound('hollow');
          tell.say(`Those who go past smile at you both. +${store.tuningValues.hollowingReserve} Power, once. Your Hearth will refill less from now on.`, 7000);
        } else if (f.npc && (state.impressions[f.npc]?.length ?? 0) > knew) tell.say(`You'll remember this about ${f.name}. (Journal: People)`, 3500);
        else if (this.town) return this.settled();
        else if (f.id !== 'guest' && helpedBy(state, 'going').length > going) {
          const side = troubleDef(f.id as TroubleId).side;
          tell.say(`${f.name} goes on ahead, home to ${side === 'east' ? 'Östanrad, in the east' : 'Västanrad, in the west'}.`, 6000);
        } else if (helpedBy(state, 'quick').length > quick) tell.sound('mend');
        else if (fate !== 'taken' && state.flags[FLAG_GUEST_FATE] === 'taken') tell.say(`+${store.tuningValues.guestGives} Power, once.`, 4000);
        this.settled();
      },
    };
  }

  /** What comes of something said or seen on Gråslätten: a name found, a part of the day gone, the field decided. */
  private settled(): void {
    const { store, tell } = this;
    if (this.town) {
      if (endingOf(store.state)) return this.storyEnds();
      if (store.state.flags[FLAG_IN]) return this.beforeHer();
    }
    if (this.spring && store.state.flags[FLAG_OVER]) return this.sitsDown();
    if (this.plain) {
      if (namesToFind(store.state)) for (const r of store.update((s) => findNames(s))) {
        tell.sound('chime');
        tell.announce(r.name, r.known);
      }
      const light = lightLeft(store.state);
      if (light < this.lastLight && helpedBy(store.state, 'going').length === 0) tell.say(light > 0 ? 'The light is going. There is time for one thing more, if it is a long one.' : 'It is getting dark. There is no time for anything more that takes long.', 6000);
      this.lastLight = light;
      if (theyStandThere(store.state) && store.state.flags[FLAG_FIGHT] && !this.foes) this.villagesFight();
      const end = fieldEnd(store.state);
      if (end && !store.state.flags[FLAG_FIELD_SEEN]) return this.fieldDecided(end);
    }
    this.save();
  }

  /** Tells the player, if she holds more domains than she did. */
  private newDomain(before: number): void {
    const { tell } = this;
    const { domains, flags } = this.store.state;
    if (domains.length <= before) return;
    if (domains.at(-1) === 'thought') tell.announce('A new domain: Thought', `You can feel what goes on in other people now, like voices through a wall. Thought is beside your Craft.${flags.weaves_taught ? ' The two can go into one Weave: by the fire in the hall you can shape a pole that calls.' : ''}`);
    else tell.announce('A new domain: Kin', 'You can feel the living now the way you feel the made: how they hold, and where they hurt. Kin is beside your Craft.');
    tell.sound('chime');
  }

  /** It is day in Runhem, and she has evenings left to sit with them. */
  get canSit(): boolean {
    return !isNight(this.store.state) && canSit(this.store.state, this.store.tuningValues);
  }

  /** She sits down in the hall. The evening is the knot `evening`; see `eveningGoesOn` for when it stops. */
  sitDown(): void {
    this.stop();
    this.store.update((s, t) => sitDown(s, t));
  }

  /**
   * Something in the hall has come to an end: a taking, or the evening itself.
   * True if there is more to hear. Nothing is saved before she has slept.
   */
  eveningGoesOn(before: Readonly<GameState>): boolean {
    const { store, tell } = this;
    this.newDomain(before.domains.length);
    const taken = TELLERS.find((id) => store.state.npcs[id].hollowed && !before.npcs[id].hollowed);
    if (!taken) return tellingsLeft(store.state) > 0;
    const witness = present(store.state)[0];
    store.update((s) => {
      if (witness) A.seenHollowing(s, taken, witness);
      goToBed(s);
    });
    tell.sound('hollow');
    return false;
  }

  /** Stops where she is, and keeps the game. */
  stop(): void {
    this.signe.vx = this.signe.vy = 0;
  }

  save(): void {
    this.store.update((s) => {
      A.setPosition(s, this.standing());
      for (const w of this.walkers?.all ?? []) if (w.state === 'north') keepWalk(s, w.id, w.d);
    });
    this.store.save();
    this.saved = true;
  }

  /** Whether they are near enough to keep her awake. */
  get hunted(): boolean {
    const { foes, signe: s } = this;
    return !!foes?.hunting && foes.all.some((f) => !f.down && Math.hypot(f.x - s.x, f.y - s.y) < TOO_CLOSE);
  }

  /** Before she lies down: what a night here means now. */
  get beforeRest(): string {
    const { state } = this.store;
    if (chapterOneCanEnd(state)) return 'Rest at home? The road across the ice is open now. Anything could come over it by morning.';
    if (chapterTwoCanEnd(state)) return 'Rest at the inn? Whatever the dam is now, there is nothing left here that needs you. In the morning the road north is open.';
    if (state.map === 'graslatten') return this.beforeDark;
    if (state.map === 'runhem') return `${walking(state).length > 0 ? 'The fire is still in. There are people out on the road, and by morning they will have got where they are going.' : isNight(state) ? 'Everyone is asleep in there. The fire is still in.' : this.canSit ? `${this.bench} In the evening they tell each other things, for as long as there is wood.` : `${this.bench} ${nightsOver(state) ? 'The three evenings are over, and the road north is open.' : 'There is one night left.'}`} Power refills when you rest, a wound heals, and what your magic has done fades.`;
    if (state.map === 'kronvall') return `There is a bed, and somebody has just made it. ${cityDay(state) >= LAST_EVENING ? 'This is the third evening. She has asked you to come up tonight. Lie down all the same?' : 'Sleep until morning?'} Power refills when you rest, a wound heals, and what your magic has done fades.`;
    return `Rest ${state.map === 'kallsjo' ? 'by the fire' : 'at the inn'}? Power refills, a wound heals, and what your magic has done fades.`;
  }

  /** Before she lies down in Ansgar's hut. */
  private get beforeDark(): string {
    const { state } = this.store;
    const usual = 'Power refills when you rest, a wound heals, and what your magic has done fades.';
    if (theyStandThere(state)) return `They are standing out there. If you lie down now, it will be over when you get up. ${usual}`;
    if (dayOf(state) >= LAST_DAY) return `There is a bed, and a fire outside it. ${usual}`;
    const going = helpedBy(state, 'going').map((id) => troubleDef(id).name);
    const wait = waiting(state).length;
    return `${going.length ? `${going.join(' and ')} went on ahead, and ${going.length > 1 ? 'are' : 'is'} waiting for you at home. ` : ''}${wait ? `${wait === 1 ? 'Somebody is' : `${wait} are`} still standing by the hut. By morning they will have gone home. ` : ''}Sleep until morning? ${usual}`;
  }

  /** How Runhem's hall takes her in: word of her came before she did, and so did those who lost their homes. */
  private get bench(): string {
    const { chapters, flags } = this.store.state;
    const room = chapters.some((c) => 'villageKnew' in c && c.villageKnew) ? 'There is room on the bench by the fire. There is more of it when you have sat down.' : 'There is a bench by the fire, and somebody moves up to make room.';
    return flags.dam_outcome === 'broken' ? `${room} People from Järnfors lie along the walls.` : room;
  }

  /** A night by the fire. In Järnfors it brings the bell, or the break, nearer. In Runhem she can be up again before morning. */
  rest(until: 'morning' | 'night' = 'morning'): void {
    const { store, tell } = this;
    const ending = chapterOneCanEnd(store.state);
    const endingTwo = chapterTwoCanEnd(store.state);
    // Asleep with them still up on the crest: that is letting them.
    if (this.foes?.kind === 'thief' && this.foes.hunting) return this.letThem(true);
    if (store.state.map === 'graslatten' && dayOf(store.state) < LAST_DAY) return this.sleepOnThePlain();
    if (this.town) return this.sleepInTheCity();
    if (theyStandThere(store.state)) {
      store.update((s, t) => {
        A.restAtHome(s, t);
        endField(s, 'war');
      });
      return this.settled();
    }
    let walked = false;
    const due = nightDue(store.state);
    if (store.state.map === 'runhem') {
      store.update((s, t) => {
        const held = gateHeld(s) ? t.gateHolds : 0;
        if (due) keepDark(s);
        A.restAtHome(s, t);
        // Up and out while she sleeps, whether she wakes for it or not.
        if (due) {
          const road = roads(this.place);
          beginNight(s, (r) => road[r].length, held);
          A.setFlag(s, FLAG_RUNHEM_NIGHT, true);
        }
        if (until === 'morning') {
          this.polesCall(s);
          walked = endNight(s);
        }
        A.setFlag(s, FLAG_RUNHEM_NIGHT, until === 'night');
      });
      this.walkers = null;
      this.quietIn = null;
      if (until === 'night') this.theyWalk();
      this.toBed();
    } else store.update(A.restAtHome);
    const night = store.update((s, t) => restInJarnfors(s, t));
    this.save();
    store.saveRestPoint();
    this.driven.clear();
    this.movesAt = -1;
    if (ending) return this.endChapter();
    if (endingTwo) return this.endSecondChapter();
    if (night) return this.damNight(night);
    if (walked) return tell.morning();
    if (due) return this.wakes();
    if (until === 'night') return tell.say('You wake, and it is dark. The door stands open. Outside, the poles go north.', 6000);
    const power = store.state.power;
    const rested = A.echoCount(store.state) > 0
      ? `You rest by the fire, but other lives crowd in around it. Power refills to ${power}. You will remember this.`
      : 'You rest by the fire. Power restored. You will remember this.';
    tell.say(rested, 5000);
  }

  // --- Kronvall ---------------------------------------------------------------------------------------

  /** A night in the guest house. On the second evening somebody has a question first; on the third, it is the last time it is asked. */
  private sleepInTheCity(): void {
    const { store, tell } = this;
    const day = cityDay(store.state);
    this.crowd = null;
    if (day >= LAST_EVENING) return tell.hear('last_asking', () => this.settled());
    if (day === LAST_EVENING - 1 && !store.state.flags.maren_asked) {
      const domains = store.state.domains.length;
      return tell.hear('maren_asks', () => {
        this.newDomain(domains);
        this.save();
        tell.ask('', 'It is quiet in the house. Through the window you can see how far down the lamps go.', [
          { label: 'Sleep', main: true, run: () => this.sleepInTheCity() },
          { label: 'Stay up a while', run: () => undefined },
        ]);
      });
    }
    store.update((st, t) => {
      A.restAtHome(st, t);
      nightInTheCity(st);
    });
    this.toDoorstep();
    this.town!.settle();
    this.save();
    store.saveRestPoint();
    const some = day === 1 && came(store.state).length > 0 ? ' And there are people down by the gate who didn\'t use to be there. They look cold. You know them.' : '';
    tell.announce(day === 1 ? 'The second day' : 'The third day', `${LAMPS_OUT[QUARTERS[day - 1]!]}${some}`);
  }

  /** Outside the guest house. */
  private toDoorstep(): void {
    const { signe: s } = this;
    Object.assign(s, { x: DOORSTEP[0], y: DOORSTEP[1], vx: 0, vy: 0 });
    this.safe = { x: s.x, y: s.y };
    this.lastTile = this.tile;
  }

  /** On the third evening: she starts up the last steps, and there are people before the doors. */
  private thirdEvening(dt: number, walks: boolean): void {
    const { store, tell, signe: s } = this;
    const { state } = store;
    if (cityDay(state) < LAST_EVENING || endingOf(state)) return;
    if (s.y < 27 && store.update(eveningFalls)) {
      tell.say('Behind you it gets dark. The lamps have gone out in the ledger houses, all of them at once. There are only the top streets left.', 7000);
      tell.sound('fall');
      this.save();
    }
    const hall = this.place.things.find((o) => o.type === 'winter-hall')!.footprint;
    const door = { x: hall.x + hall.w / 2, y: hall.y + hall.h };
    if (!this.crowd) {
      if (s.y > door.y + 7.5) return;
      const yes = !!state.flags[FLAG_YES];
      this.crowd = new Crowd(door, () => store.tuningValues, yes);
      tell.say(yes ? 'They are standing before the doors, all those who are still on their feet. When they see you, they make room. They are so glad.' : 'They are standing before the doors, all those who are still on their feet. They come toward you with their hands out. You look so tired, they say.', 6000);
      return;
    }
    if (s.y > door.y + 10) {
      this.crowd = null;
      return;
    }
    const was = this.crowd.holding.length;
    const heard = this.crowd.heard;
    this.crowd.update(dt, s, walks);
    if (this.crowd.heard && !heard) tell.say('They have heard it, all of them. They stand there with their hands at their sides, and nobody is in the way.', 5000);
    if (this.crowd.carries) return this.carried();
    // The first time anyone takes hold of her, she is asked what she does about it.
    if (was === 0 && this.crowd.holding.length > 0 && !state.flags.kron_held) {
      store.update((st) => A.setFlag(st, 'kron_held', true));
      this.held();
    }
  }

  /** Somebody has hold of her sleeves. */
  held(): void {
    const { crowd, store, tell } = this;
    if (!crowd) return;
    this.stop();
    const t = store.tuningValues;
    const power = A.availablePower(store.state) >= t.tearCost;
    tell.ask('', `${crowd.holding.length > 1 ? 'They have hold of your sleeves' : 'Somebody has hold of your sleeve'}. There is nothing unkind in it. "You need to sleep," they say. "Come. You can go up tomorrow."`, [
      { label: 'Stand still, and say what you want', main: true, run: () => {
        crowd.speak();
        tell.say('You stand still. "I want to talk to her," you say. "I don\'t want to sleep. I want to go in." You say it again. One of them lets go. (Keep still)', 7000);
      } },
      ...(power ? [{ label: `Tear yourself loose (${t.tearCost} Power)`, run: () => this.tearLoose() }] : []),
      { label: 'Go with them', run: () => this.carried() },
    ]);
  }

  /** Craft, on her own coat: it is hard as a board for as long as it takes, and there are fingers in it. */
  private tearLoose(): void {
    const { crowd, store, tell, signe: s } = this;
    const t = store.tuningValues;
    if (!crowd || crowd.holding.length === 0) return;
    const arms = Math.min(crowd.holding.length, t.tearHurts);
    store.update((st) => {
      if (!A.spendPower(st, t.tearCost)) return;
      st.flags[FLAG_ARMS] = Number(st.flags[FLAG_ARMS] ?? 0) + arms;
    });
    crowd.tear(s);
    tell.sound('hit');
    tell.say(`You make your coat hard, all at once, with their fingers in it. Something gives. ${arms === 1 ? 'One of them stands there holding an arm' : 'Two of them stand there, each holding an arm'}, and looks at you, and wonders if you have hurt yourself.`, 6000);
  }

  /** Back to bed. They are very careful with her. */
  private carried(): void {
    const { store, tell } = this;
    this.crowd = null;
    this.stop();
    const times = Number(store.state.flags[FLAG_CARRIED] ?? 0) + 1;
    store.update((s) => A.setFlag(s, FLAG_CARRIED, times));
    this.toDoorstep();
    if (times >= store.tuningValues.crowdCarries) return tell.hear('last_asking', () => this.settled());
    this.save();
    tell.announce('Back to bed', times === 1 ? 'Your feet don\'t touch the ground. They carry you all the way down through the dark streets, and nobody stumbles. They take off your shoes, and put them side by side. Then they go back up.' : 'They carry you down once more. This time somebody sits with you for a while, and holds your hand. There are fewer lamps now.');
  }

  /** She is inside. */
  private beforeHer(): void {
    const { store, tell, crowd } = this;
    if (!store.state.flags[FLAG_DOOR]) {
      const arms = Number(store.state.flags[FLAG_ARMS] ?? 0);
      const how = store.state.flags[FLAG_YES] ? 'yes' : arms > 0 ? 'force' : crowd?.heard ? 'patience' : null;
      if (how) store.update((s) => A.setFlag(s, FLAG_DOOR, how));
    }
    this.crowd = null;
    const domains = store.state.domains.length;
    tell.hear('last_meeting', () => {
      this.newDomain(domains);
      this.settled();
    });
  }

  /** It has ended, one way or another. */
  private storyEnds(): void {
    const { store } = this;
    if (store.state.chapter > 5) return;
    store.update((s) => endChapterFive(s));
    this.save();
    store.saveRestPoint();
    this.tellTheEnd();
  }

  private tellTheEnd(): void {
    const { store, tell } = this;
    const record = store.state.chapters.find((c) => c.chapter === 5)!;
    tell.film(storyEnding(store.state, record), () => tell.chapterOver(5));
  }

  /** At the end of the jetty, in spring. It is the last thing there is to do. */
  private sitsDown(): void {
    const { store, tell } = this;
    store.update((s) => {
      delete s.flags[FLAG_OVER];
      A.setFlag(s, FLAG_ENDED, true);
    });
    this.save();
    const lilja = this.spring!.folk.find((f) => f.id === 'lilja');
    tell.film(theEnd(!!lilja && !lilja.hollow, A.hasKeepsake(store.state, 'coat')), () => tell.chapterOver(6));
  }

  /** The page was closed before the throne, or in the middle of how it ended: from there. */
  takeUp(): void {
    if (this.store.state.chapter > 5) this.tellTheEnd();
    else this.settled();
  }

  // --- Gråslätten -------------------------------------------------------------------------------------

  /** One of the four nights. On the last of them Ansgar has something to say first. */
  private sleepOnThePlain(): void {
    const { store, tell, place, signe: s } = this;
    if (dayOf(store.state) === LAST_DAY - 1 && !store.state.flags.fourth_evening) {
      return tell.hear('ansgar_evening', () => {
        this.save();
        tell.ask('', 'The fire is low. Out there they have stopped sharpening. There is a new page in your journal, among the Keepsakes.', [
          { label: 'Sleep', main: true, run: () => this.sleepOnThePlain() },
          { label: 'Stay up a while', run: () => undefined },
        ]);
      });
    }
    const day = store.update((st, t) => {
      A.restAtHome(st, t);
      return nextDay(st, t);
    });
    const n = place.map.numbers;
    Object.assign(s, { x: n.hutDoorX! + 0.5, y: n.hutDoorY! + 0.5, vx: 0, vy: 0 });
    this.safe = { x: s.x, y: s.y };
    this.plain!.settle();
    this.driven.clear();
    this.movesAt = -1;
    this.lastLight = lightLeft(store.state);
    this.save();
    store.saveRestPoint();
    const m = MORNINGS[day]!;
    tell.announce(m.title, seenHere(store.state) && m.shunned ? m.shunned : m.text);
  }

  private toField(p: { x: number; y: number }): number {
    const { fieldX, fieldY } = this.place.map.numbers;
    return Math.hypot(p.x - fieldX! - 0.5, p.y - fieldY! - 0.5);
  }

  /** Those in the rows still on their feet, the nearest to a point first. */
  private standingNear(x: number, y: number): MapObject[] {
    const far = (o: MapObject) => Math.hypot(o.footprint.x + 0.5 - x, o.footprint.y + 0.5 - y);
    return this.place.things.filter((o) => o.type === 'ranked' && !o.broken).sort((a, b) => far(a) - far(b));
  }

  /** It has gone one way or another. */
  private fieldDecided(end: FieldEnd): void {
    const { store, tell, place } = this;
    const { fieldX, fieldY } = place.map.numbers;
    const fall = this.standingNear(fieldX!, fieldY!).slice(0, { war: 34, east: 9, west: 9, thankful: 0, shared: 0, held: 0, stopped: 0 }[end]);
    store.update((s) => {
      A.setFlag(s, FLAG_FIELD_SEEN, true);
      for (const o of fall) A.setObjectBroken(s, o.id, true);
    });
    tell.sound(end === 'war' || end === 'east' || end === 'west' ? 'fall' : end === 'held' ? 'burn' : 'chime');
    this.save();
    store.saveRestPoint();
    tell.announce(FIELD_ENDS[end].title, FIELD_ENDS[end].text);
  }

  /** Both villages, and she is where they are going. */
  private villagesFight(): void {
    const { store, tell, place, random } = this;
    const count = fighters(store.state, store.tuningValues);
    const n = place.map.numbers;
    const starts = Array.from({ length: count }, (_, i) => ({ x: n.fieldX! + 0.5 + (i % 2 ? -4 : 4), y: n.fieldY! - 1.5 + Math.floor(i / 2) * 1.4 }));
    this.foes = new Foes('villager', starts, place, {
      bite: (f) => this.bitten(f),
      thud: (f) => {
        tell.sound('hit');
        tell.blow(f.x, f.y, false);
        const hit = this.standingNear(f.x, f.y)[0];
        if (!hit || Math.hypot(hit.footprint.x + 0.5 - f.x, hit.footprint.y + 0.5 - f.y) > 1.2) return;
        store.update((s) => A.setObjectBroken(s, hit.id, true));
        tell.say('The blow takes one of those who can not step aside. They go over without a sound, and lie there, looking up.', 4000);
      },
      through: () => undefined,
      fled: () => tell.say('Somebody looks at what they have in their hands, and lets go of it, and goes home.', 2500),
      breaks: () => false,
      over: () => {
        store.update((s) => endField(s, 'stopped'));
        this.settled();
      },
    }, () => store.tuningValues, random, count);
    tell.announce('Between them', `${count} of them have raised what they hold. They are not after you, but you are in the way. When half of them have had enough, the others will see it.`);
  }

  /** Off the plain, on the road to Kronvall. */
  private goToKronvall(): void {
    const { store, tell } = this;
    this.stop();
    if (theyStandThere(store.state) || fieldEnd(store.state) === null) {
      // She doesn't stay to see it.
      const { fieldX, fieldY } = this.place.map.numbers;
      const fall = this.standingNear(fieldX!, fieldY!).slice(0, 34);
      store.update((s) => {
        endField(s, 'war');
        A.setFlag(s, FLAG_FIELD_SEEN, true);
        for (const o of fall) A.setObjectBroken(s, o.id, true);
      });
    }
    if (!chapterFourCanEnd(store.state)) return;
    const record = store.update((s) => endChapterFour(s));
    this.save();
    store.saveRestPoint();
    tell.film(chapterFourEnding(record, { lilja: store.state.flags.why_you_left_for === 'hollow' ? 'hollow' : A.hasKeepsake(store.state, 'swim') ? 'sister' : 'stranger', mitten: !!store.state.flags.mitten_seen, names: named(store.state).map((r) => r.name) }), () => tell.chapterOver(4));
  }

  // --- Those who walk ---------------------------------------------------------------------------------

  /** She lay down in the hall, wherever she was when she decided to. */
  private toBed(): void {
    const bed = this.place.things.find((o) => o.type === 'longhall')!.footprint;
    const { signe: s } = this;
    if (Math.hypot(s.x - bed.x - bed.w / 2, s.y - bed.y - bed.h) > bed.w) Object.assign(s, { x: bed.x + bed.w / 2, y: bed.y + bed.h + 1.6, vx: 0, vy: 0 });
    this.safe = { x: s.x, y: s.y };
  }

  /** Nobody is up to see it, and the poles call all the same: whoever has one of them ahead that is meant for them comes home. */
  private polesCall(s: GameState): void {
    const poles = speaking(s);
    if (poles.length === 0) return;
    const road = roads(this.place);
    const { poleHeard } = this.store.tuningValues;
    for (const w of walking(s)) {
      const at = this.walkers?.all.find((q) => q.id === w.id)?.d ?? walkedTo(s, w.id)!;
      for (const p of poles) if (walkedTo(s, w.id) !== null && road[w.road].passes(this.footOfPole(p.id), poleHeard, at)) goesPast(s, w.id, p.what);
    }
  }

  private footOfPole(id: number): { x: number; y: number } {
    return footOf(this.place.things.find((o) => o.id === id)!);
  }

  /** Those who are just now going past a pole that says something. */
  private polesHeard(walkers: Walkers): void {
    const { store, tell } = this;
    for (const pole of speaking(store.state)) {
      const at = this.footOfPole(pole.id);
      for (const w of walkers.near(at, store.tuningValues.poleHeard)) {
        if (!store.update((s) => goesPast(s, w.id, pole.what))) continue;
        walkers.turn(w);
        tell.sound('chime');
        const { called } = w.def;
        const near = Math.hypot(w.x - this.signe.x, w.y - this.signe.y) < 12;
        tell.say(near ? `${called} stops by a pole, and puts a hand on it, and listens. Then ${called} turns round.` : 'Somewhere out on the moor a pole has said what you told it to say. Somebody is on the way home.', 6000);
        this.save();
      }
    }
  }

  private theyWalk(): void {
    const { store, tell } = this;
    if (walking(store.state).length === 0) return;
    this.quietIn = 3;
    this.walkers = new Walkers(this.place, () => store.state, () => store.tuningValues, (w) => {
      store.update((s) => reached(s, w.id));
      if (Math.hypot(w.x - this.signe.x, w.y - this.signe.y) < 9) tell.say('Up by the lanterns someone is helped onto the sled, and a blanket is laid over their knees.', 6000);
      this.save();
    }, () => takesThem(store.state));
  }

  /** An open door, and footprints. Nobody makes her go. */
  private wakes(): void {
    const { store, tell } = this;
    if (walking(store.state).length === 0) return tell.say('You wake in the dark. The door stands open. There is nobody on the road.', 6000);
    tell.ask('', `You wake, and the fire is low. The door stands open. There are footprints outside, and they go north along the poles.${wasHeld(store.state) ? ' At the gate they have trodden round and round before they got past it.' : ''}`, [
      { label: 'Go out after them', main: true, run: () => undefined },
      { label: 'Go back to sleep', run: () => this.rest('morning') },
    ]);
  }

  /** How far something is from the north mark. */
  private toMark(p: { x: number; y: number }): number {
    const { markX, markY } = this.place.map.numbers;
    return Math.hypot(p.x - markX!, p.y - markY!);
  }

  /** The road, while there is anyone on it. */
  private night(dt: number): void {
    const { walkers, tell, store, signe: s } = this;
    if (!walkers) return;
    walkers.update(dt);
    this.polesHeard(walkers);
    const t = store.tuningValues;
    if (!this.foes) {
      const last = lastToWalk(store.state);
      const voice = last && !store.state.flags.maren_spoke ? walkers.near(s, t.voiceReach).find((w) => w.id === last.id) : undefined;
      if (voice) {
        this.stop();
        s.face = Math.atan2(voice.y - s.y, voice.x - s.x);
        voice.face = Math.atan2(s.y - voice.y, s.x - voice.x);
        Object.assign(voice, { vx: 0, vy: 0, hold: 1.5 });
        return tell.hear('maren_speaks');
      }
      if (wardensStand(store.state) && this.toMark(s) < t.wardenGround && walkers.near(s, t.wardenSees).some((w) => this.toMark(w) < t.wardenGround)) return this.wardensCome();
    }
    if (!this.stranded && !takesThem(store.state) && walkers.all.some((w) => w.state === 'north' && this.toMark(w) < 2) && this.toMark(s) < 14) {
      this.stranded = true;
      tell.say(lanternsOut(store.state) ? 'They have come to where the lanterns should be. They stand there in the dark, and wait for somebody to say where to go.' : 'They have come up to the sled, and there is nobody by it. They stand there, and look north.', 7000);
    }
    if (this.quietIn === null || walking(store.state).length > 0) return;
    this.quietIn -= dt;
    if (this.quietIn > 0) return;
    this.quietIn = null;
    this.stop();
    tell.ask('', 'There is nobody going north on the road any more. Only the poles, and the wind in the rags.', [
      { label: 'Go in, and sleep until morning', main: true, run: () => this.rest('morning') },
      { label: 'Stay out a while', run: () => undefined },
    ]);
  }

  /** She takes someone by the sleeve. Returns what to do when they have heard her. */
  callTo(w: Walker): () => void {
    this.stop();
    const { store, tell, signe: s } = this;
    const { npc } = w.def;
    s.face = Math.atan2(w.y - s.y, w.x - s.x);
    const domains = store.state.domains.length;
    return () => {
      if (npc && store.state.npcs[npc].hollowed) {
        store.update((st) => emptied(st, w.id));
        this.walkers!.empty(w);
        this.newDomain(domains);
        tell.sound('hollow');
        tell.say(`They have stopped walking. +${store.tuningValues.hollowingReserve} Power, once. Your Hearth will refill less from now on.`, 6000);
      } else if (store.update(wasAloud)) {
        tell.sound('burn');
        const all = this.walkers!.near(s, store.tuningValues.earshot);
        store.update((st) => all.forEach((q) => turned(st, q.id)));
        all.forEach((q) => this.walkers!.turn(q));
      } else if (fateOf(store.state, w.id) === 'home') {
        tell.sound('chime');
        this.walkers!.turn(w);
      }
      this.save();
    };
  }

  /** The hall-bell, over the moor. Those it is enough for go home; the others stand and listen for a while. */
  ring(): void {
    const { store, tell } = this;
    if (!canRing(store.state) || !this.walkers) return;
    store.update(ringBell);
    tell.sound('fall');
    let some = false;
    for (const w of this.walkers.all) {
      if (w.state !== 'north') continue;
      if (fateOf(store.state, w.id) === 'home') {
        this.walkers.turn(w);
        some = true;
      } else w.hold = store.tuningValues.bellHolds;
    }
    tell.say(some ? 'It goes out over the moor: come in, it is supper. Somewhere up there someone stops, and turns round.' : 'It goes out over the moor: come in, it is supper. They stop to listen. It is not enough.', 6000);
    this.save();
  }

  /** The first film of a game, or of a new place, once. Remembered when it has been seen, so that a reload in the middle shows it again. */
  open(): void {
    const { state } = this.store;
    const arrival = ARRIVALS[state.map];
    const flag = arrival ? `arrived_${state.map}` : 'intro_seen';
    if (state.flags[flag]) return;
    this.tell.film(arrival ? arrival(state.chapters.at(-1)) : INTRO, () => {
      this.store.update((s) => A.setFlag(s, flag, true));
      this.save();
    });
  }

  /** Off to another district. Whoever listens to the store begins a new Life there. */
  travel(map: string): void {
    const at = this.standing();
    this.store.rebuild((s, t) => {
      if (s.map === 'runhem') this.polesCall(s);
      A.setPosition(s, at);
      A.travel(s, map);
      // Two days on the road: she comes back to Runhem by daylight, and nobody is still walking.
      endNight(s);
      if (map === 'graslatten') comeToThePlain(s, t);
      if (map === 'kronvall') comeToTheCity(s);
      if (map === SPRING) comeToSpring(s);
    });
    this.store.save();
    this.tell.arrived();
  }

  /** The morning after the road opened: the Tithe has taken Lilja. */
  private endChapter(): void {
    const { store, tell } = this;
    const torvaldHollowed = store.state.npcs.torvald.hollowed;
    const record = store.update((s) => endChapterOne(s));
    store.save();
    store.saveRestPoint();
    tell.film(chapterOneEnding(record, { torvaldHollowed }), () => tell.chapterOver(1));
  }

  /** The dam is decided, and the road goes on north. */
  private endSecondChapter(): void {
    const { store, tell } = this;
    const record = store.update((s) => endChapterTwo(s));
    store.save();
    store.saveRestPoint();
    tell.film(chapterTwoEnding(record), () => tell.chapterOver(2));
  }

  /** The road north is open, and she has not taken it yet. */
  get canGoNorth(): boolean {
    return chapterThreeCanEnd(this.store.state) && !!this.store.state.flags.last_morning;
  }

  /** She leaves Runhem as it is, and goes on north. */
  goNorth(): void {
    if (!this.canGoNorth) return;
    const { store, tell } = this;
    this.stop();
    const record = store.update((s) => endChapterThree(s));
    this.save();
    store.saveRestPoint();
    tell.film(chapterThreeEnding(record, store.state.flags.dam_outcome === 'broken'), () => tell.chapterOver(3));
  }

  // --- The dam ----------------------------------------------------------------------------------------

  /** What came with the night: the bell rings, it has rung all night, or the dam broke. */
  private damNight(night: 'rang' | 'ticked' | 'broke'): void {
    const { store, tell } = this;
    if (night === 'broke') return this.damDecided('broken');
    tell.sound('fall');
    if (night === 'rang') return tell.announce('The flood-bell', 'You wake to it: the bell on the dam, ringing and ringing. A crack has opened across the crest. The masons give it three nights.');
    if (thievesDue(store.state)) return this.thievesAtNight();
    const left = restsLeft(store.state);
    tell.say(`The bell rang all night. ${left === 1 ? 'One more night, the masons say.' : `${left} more nights, the masons say.`}`, 6000);
  }

  /** She looks closely at something. What she decides there may be the dam. Returns what to do when she has. */
  lookAt(): () => void {
    this.stop();
    const before = damOutcome(this.store.state);
    return () => {
      const dam = damOutcome(this.store.state);
      if (dam && dam !== before) this.damDecided(dam);
      this.settled();
    };
  }

  /** The dam is saved one way, or lost: the water goes where it goes. */
  private damDecided(outcome: DamOutcome): void {
    const { store, tell, place, signe: s } = this;
    const { cutOutX, cutOutY } = place.map.numbers;
    // The plug is at the head of the cut, and so is she.
    if (outcome === 'relief') Object.assign(s, { x: cutOutX! + 0.5, y: cutOutY! + 0.5, vx: 0, vy: 0 });
    const wet = floodSquares(place, outcome);
    if (wet.some((q) => q.x === this.tile.x && q.y === this.tile.y)) Object.assign(s, { x: place.map.spawn.x + 0.5, y: place.map.spawn.y + 0.5, vx: 0, vy: 0 });
    this.safe = { x: s.x, y: s.y };
    if (wet.length > 0) store.update((st) => flood(st, wet));
    if (outcome === 'broken') {
      tell.sound('splash');
      tell.announce('The dam went at dawn', 'The city is rooftops in brown water. The people climbed above it in the night. Nobody blames you. They just say: when the dam went.');
    } else {
      tell.sound('chime');
      if (outcome === 'relief') tell.say('You get up out of the cut, and it goes past beneath you, all of it, on its way down.', 6000);
    }
    this.save();
  }

  /** Somebody is up on the crest with bars, in the dark. */
  private thievesAtNight(): void {
    this.tell.ask('', 'In the night, iron is screaming up on the crest: someone is prying the cramps out of the dam.', [
      { label: 'Go up to the crest', main: true, run: () => {
        const n = this.place.map.numbers;
        Object.assign(this.signe, { x: n.thievesSigneX! + 0.5, y: n.thievesSigneY! + 0.5, vx: 0, vy: 0, face: 0 });
        this.safe = { x: this.signe.x, y: this.signe.y };
        this.thievesCome();
        this.save();
      } },
      { label: 'Let them', run: () => this.letThem() },
    ]);
  }

  /** They have their iron, and are gone with it before anyone is up. */
  private letThem(sleeps = false): void {
    const { store, tell } = this;
    this.foes = null;
    const result = store.update((s, t) => {
      if (sleeps) A.restAtHome(s, t);
      A.setFlag(s, FLAG_THIEVES_FIGHTING, false);
      return letThievesGo(s);
    });
    this.save();
    store.saveRestPoint();
    if (result === 'broke') return this.damDecided('broken');
    tell.say("By morning they're gone, and their families with them. The crack is wider: a night less.", 7000);
  }

  /** Knut and two more from the lower quarter, with pry-bars. */
  private thievesCome(): void {
    const { store, tell, place, random } = this;
    const n = place.map.numbers;
    const starts = [0, 1, 2].map((i) => ({ x: n[`thief${i}X`]! + 0.5, y: n[`thief${i}Y`]! + 0.5 }));
    this.foes = new Foes('thief', starts, place, {
      bite: (f) => this.bitten(f),
      thud: (f) => {
        tell.sound('hit');
        tell.blow(f.x, f.y, false);
      },
      through: (f) => {
        tell.sound('crack');
        tell.splash(f.x, f.y);
        tell.say(`The plank goes under ${f.id === LEADER ? 'Knut' : 'him'}. He drops to the ledge below, hurt, and stays there.`, 3500);
      },
      fled: () => tell.say('A thief throws down his bar and runs for the stairs.', 2500),
      breaks: (f) => this.breaksUnder(f),
      over: () => this.thievesGone(),
    }, () => store.tuningValues, random, starts.length, LEADER, (_x, y) => y < n.crestY0! || y > n.crestY1! + 1, { x: n.stairEX! + 1.5, y: n.crestY1! + 3 });
    store.update((s) => A.setFlag(s, FLAG_THIEVES_FIGHTING, true));
    tell.announce('Up on the crest', 'Three of them, with bars, and Knut in front. They mean to have the iron. They swing where you are going: be somewhere else, or let a plank go under them.');
  }

  private thievesGone(): void {
    const { store, tell } = this;
    store.update((s) => {
      A.setFlag(s, FLAG_THIEVES_FIGHTING, false);
      thievesStopped(s);
    });
    this.save();
    tell.announce('The thieves are gone', 'The cramps stay in the stone tonight. The crack slows: the masons give it one more night.');
    if (store.state.npcs.knut.hollowed) return;
    // Out of the middle of the moment that ended it.
    this.beaten = 'knut';
  }
  private beaten: 'knut' | 'vidar' | null = null;

  /** Knut, beaten: what now is hers to say. */
  private askKnut(): void {
    const { store, tell } = this;
    this.beaten = null;
    const knut = this.foes?.all.find((f) => f.id === LEADER);
    const choose = (what: 'spare' | 'offer' | 'hollow') => () => {
      store.update((s, t) => afterKnut(s, t, what));
      if (knut && what === 'hollow') this.foes?.empty(knut);
      else if (knut) this.foes?.release(knut);
      if (what === 'hollow') tell.sound('hollow');
      tell.say({
        spare: 'You let him go. He looks back once from the stairs.',
        offer: 'He gives you the morning the forge first answered to him. To buy his family a way out of the water.',
        hollow: `The masons on the towers see it. +${store.tuningValues.hollowingReserve} Power, once. Your Hearth will refill less from now on.`,
      }[what], 6000);
      this.save();
    };
    tell.ask('', `Knut is ${knut?.state === 'yield' ? 'on his knees on the stone, his bar thrown down' : 'on the ledge below, holding his arm'}. “Go on, then.”`, [
      { label: 'Spare him', main: true, run: choose('spare') },
      { label: 'Ask him for something', run: choose('offer') },
      { label: 'Take everything', run: choose('hollow') },
    ]);
  }

  // --- The wardens ------------------------------------------------------------------------------------

  /** She is about to turn somebody back, a few steps from the sled: they come out from the lanterns. */
  private wardensCome(): void {
    const { store, tell, place, random, people } = this;
    const vidar = people.find((p) => p.id === 'vidar')!;
    // One of them has his hands full with the sled, if she has been at it.
    const starts = [vidar, ...this.posted].slice(0, runnersGone(store.state) ? 2 : 3).map((p) => ({ x: p.x, y: p.y }));
    const again = this.met;
    this.met = true;
    this.foes = new Foes('warden', starts, place, {
      bite: (f) => this.bitten(f),
      thud: (f) => {
        tell.sound('hit');
        tell.blow(f.x, f.y, false);
      },
      through: () => undefined,
      fled: () => tell.say('One of them lets go of his staff, and walks off north. He has had enough of this for a long time.', 3500),
      breaks: () => false,
      over: () => this.wardensGone(),
    }, () => store.tuningValues, random, 3, LEADER, (x, y) => this.toMark({ x, y }) > store.tuningValues.wardenGround, { x: 37.5, y: 1.5 });
    tell.announce(again ? 'The wardens' : 'Kronvall\'s wardens', again
      ? 'They step in between you again.'
      : `They come out from the lanterns and stand between you${starts.length < 3 ? ', two of them: the third is down on his knees by the sled' : ', three of them, with staffs'}. They won't come after you if you leave. A staff raised is a blow coming.`);
  }
  private met = false;

  private wardensGone(): void {
    const { store, tell } = this;
    store.update(wardensBeaten);
    this.save();
    tell.announce('Nobody by the sled', 'Whoever comes up here now will stand by the lanterns until morning, unless somebody tells them where they live.');
    if (store.state.npcs.vidar.hollowed) store.update((s) => void (s.npcs.vidar.gone = true));
    else this.beaten = 'vidar';
  }

  /** Vidar, beaten: what now is hers to say. */
  private askVidar(): void {
    const { store, tell } = this;
    this.beaten = null;
    const vidar = this.foes?.all.find((f) => f.id === LEADER);
    const choose = (what: 'spare' | 'offer' | 'hollow' | 'call') => () => {
      store.update((s, t) => afterVidar(s, t, what));
      if (vidar && what === 'hollow') this.foes?.empty(vidar);
      else if (what === 'call') {
        if (vidar) this.foes!.all.splice(this.foes!.all.indexOf(vidar), 1);
        this.goHome(vidar ?? this.people.find((p) => p.id === 'vidar')!);
      } else if (vidar) this.foes?.release(vidar);
      tell.sound(what === 'hollow' ? 'hollow' : 'chime');
      tell.say({
        spare: 'He gets up, and brushes the snow off his knees. He leaves the staff. He goes north, without a lantern.',
        offer: 'He gives you the smoke from the hall. He looked for it every evening, and never knew why. Then he goes north, and doesn\'t look round.',
        hollow: `The two others have stopped a little way off. They come back for him, and lead him with them by the sleeves. +${store.tuningValues.hollowingReserve} Power, once. Your Hearth will refill less from now on.`,
        call: 'He says it after you, once, as if it belonged to somebody else. Then he goes past you, down along the poles, towards the smoke.',
      }[what], 8000);
      this.save();
    };
    tell.ask('', 'Vidar is on his knees in the snow. The staff lies beside him. “They were nearly there,” he says. “It stops hurting, when they get there. I ought to know.”', [
      { label: 'Let him go', main: true, run: choose('spare') },
      { label: 'Ask him for something', run: choose('offer') },
      ...(store.state.flags.heard_names ? [{ label: '“And Vidar, who has no stone.”', run: choose('call') }] : []),
      { label: 'Take everything', run: choose('hollow') },
    ]);
  }

  /** The roads over the moor, with nobody on them if nobody walks. */
  private moor(): Walkers {
    const { store } = this;
    return (this.walkers ??= new Walkers(this.place, () => store.state, () => store.tuningValues, () => undefined, () => false));
  }

  /** Vidar goes down the road the others came up. */
  private goHome(at: { x: number; y: number }): void {
    this.moor().leaves('vidar', { x: at.x, y: at.y });
  }

  private get leaderName(): string | null {
    return this.foes?.kind === 'thief' ? 'Knut' : this.foes?.kind === 'warden' ? 'Vidar' : null;
  }

  /** Indoors, by night. */
  private asleep(id: NpcId): boolean {
    const { state } = this.store;
    return isNight(state) && (!!NPCS.find((n) => n.id === id)!.sleeps || (id === 'vidar' && !!state.flags[FLAG_VIDAR_HOME]));
  }

  /** Not to be met where they usually are: gone, asleep, or Knut while he is up on the crest. */
  private away(id: NpcId): boolean {
    return !!this.store.state.npcs[id].gone || this.asleep(id) || (id === 'knut' && this.foes?.kind === 'thief') || (id === 'vidar' && this.foes?.kind === 'warden');
  }

  // --- Magic ------------------------------------------------------------------------------------------

  private get caster(): Caster {
    const { place, world, signe, store } = this;
    return { place, world, signe, state: store.state, t: store.tuningValues, people: this.people.filter((p) => !this.away(p.id)), wardens: this.foes?.kind === 'warden' || this.foes?.kind === 'villager' };
  }

  /** Where a spell would land if she aimed it there, and what it would do. */
  aim(spell: Spell, x: number, y: number): Aimed {
    const aimed = aim(this.caster, spell, x, y);
    // Water with something struggling in it can be made to close.
    if (!aimed.plan.ok && spell.action === 'strengthen' && !spell.says && this.drowning(aimed)) {
      return { ...aimed, plan: { ok: true, plan: { ok: true, spell, cost: this.store.tuningValues.strengthenCost, tiles: [] } } };
    }
    return aimed;
  }

  private drowning(at: Aimed): Foe | undefined {
    return this.foes?.kind === 'wolf' ? this.foes.all.find((f) => f.state === 'drown' && Math.hypot(f.x - at.x, f.y - at.y) < at.r + 0.5) : undefined;
  }

  /** Who or what Kin would reach if she aimed it there. */
  aimAny(spell: Magic, x: number, y: number): Aimed | KinAimed | ThoughtAimed | WantAimed {
    if ('wants' in spell && spell.wants) return aimWant(this.caster, x, y);
    if ('thought' in spell) return aimThought(this.caster, spell.thought, this.foes?.all ?? [], x, y, this.walkers?.all);
    return 'kin' in spell ? aimKin(this.caster, spell.kin, this.foes?.all ?? [], x, y, this.walkers?.all) : this.aim(spell, x, y);
  }

  /** Uses Kin on someone living, herself or another. */
  private castKin(spell: { kin: KinAction }, x: number, y: number): CastResult {
    const { store, tell } = this;
    const at = aimKin(this.caster, spell.kin, this.foes?.all ?? [], x, y, this.walkers?.all);
    if (!at.plan.ok) {
      tell.say(at.plan.reason, 3000);
      return 'nothing';
    }
    const { kin, foe, walker } = at.plan;
    const have = A.availablePower(store.state);
    if (have < kin.cost) {
      tell.say(`That needs ${kin.cost} Power. You have ${have}.`, 4000);
      return 'short';
    }
    let message = store.update((s) => castKin(s, kin));
    if (kin.target.kind === 'person' && kin.action === 'sense') {
      const { id } = kin.target;
      message = this.lines.linesOf(store.state.npcs[id].hollowed ? 'sense_hollow' : `sense_${id}`).map((l) => l.text).join(' ');
    }
    if (foe && kin.action === 'calm') this.foes!.calm(foe, store.tuningValues.kinCalmSeconds);
    if (walker) {
      if (kin.action === 'calm') walker.hold = store.tuningValues.walkerCalmSeconds;
      message = kin.action === 'calm' ? 'Their feet stop. They stand there, breathing, and wait to be allowed to go on.' : 'Lanterns, and someone who will take it all and not mind. They are not afraid. There is nothing in there that hurts.';
    }
    // The rules speak of wolves; these are men, and frightened ones.
    if (foe && this.foes!.kind === 'thief') message = kin.action === 'calm' ? 'His bar comes down. For a moment he only stands there.' : 'He is thinking of a cart, and who has to fit on it.';
    if (foe && this.foes!.kind === 'warden') message = kin.action === 'calm' ? 'He lowers his staff, and stands there, and breathes.' : 'His body is tired, and well fed, and nothing hurts in it. Somebody has seen to that.';
    if (foe && this.foes!.kind === 'villager') message = kin.action === 'calm' ? 'The scythe comes down. They stand there, and breathe, and look round for somebody they know.' : 'A heart that goes like a hare. They are not angry. They are only so afraid that it looks like it.';
    if (at.x !== this.signe.x || at.y !== this.signe.y) this.signe.face = Math.atan2(at.y - this.signe.y, at.x - this.signe.x);
    tell.spell(spell, at);
    tell.sound(kin.action === 'sense' ? 'echo' : 'mend');
    tell.say(message, kin.action === 'sense' ? 9000 : 4000);
    store.save();
    return 'done';
  }

  /** All three in one. They want it, afterwards. */
  private castWant(spell: Spell, x: number, y: number): CastResult {
    const { store, tell, signe: s } = this;
    const at = aimWant(this.caster, x, y);
    if (!at.plan.ok) {
      tell.say(at.plan.reason, 3000);
      return 'nothing';
    }
    const { id } = at.plan;
    const cost = store.tuningValues.reachCost;
    const have = A.availablePower(store.state);
    if (have < cost) {
      tell.say(`That needs ${cost} Power. You have ${have}.`, 4000);
      return 'short';
    }
    store.update((st, t) => reachInto(st, t, id));
    s.face = Math.atan2(at.y - s.y, at.x - s.x);
    tell.spell(spell, at);
    tell.sound('chime');
    tell.say(`${nameOf(id)} looks up at you, and is glad. “What would you like?”`, 5000);
    this.save();
    return 'done';
  }

  /** Uses Thought on somebody. */
  private castThought(spell: { thought: ThoughtAction }, x: number, y: number): CastResult {
    const { store, tell, signe: s } = this;
    const t = store.tuningValues;
    const at = aimThought(this.caster, spell.thought, this.foes?.all ?? [], x, y, this.walkers?.all);
    if (!at.plan.ok) {
      tell.say(at.plan.reason, 3000);
      return 'nothing';
    }
    const { thought, foe, walker } = at.plan;
    const { action, target } = thought;
    const have = A.availablePower(store.state);
    if (have < thought.cost) {
      tell.say(`That needs ${thought.cost} Power. You have ${have}.`, 4000);
      return 'short';
    }
    store.update((st) => castThought(st, thought));
    const words = (knot: string) => this.lines.linesOf(knot).map((l) => l.text).join(' ');
    let message = '';
    if (target.kind === 'person') {
      const { id } = target;
      const name = nameOf(id);
      const stays = NPCS.find((n) => n.id === id)!.wander.radius === 0;
      if (action === 'read') message = words(`read_${id}`);
      else if (action === 'remind') message = (id === 'ylva' || (FADED.includes(id) && !store.state.npcs[id].offered)) ? words(`remind_${id}`) : `${offeringOf(id)}. For a moment ${name} has it again. You see it come, and you see it go.`;
      else if (action === 'send') message = !stays && this.drive(id, t.sendsAway, t.sentSeconds) ? `${name} turns round, as if somebody had called, and goes to see.` : `${name} looks round, as if somebody had called.`;
      else message = this.drive(id, t.frightensAway, Infinity) ? `${name} looks at the snow behind you, and backs away from it. They won't come here again before you have rested.` : `${name} has nowhere to go. They turn their face away from you.`;
    } else if (walker) {
      if (action === 'send') {
        walker.hold = t.walkerSendSeconds;
        message = 'They stop, and look round for whoever it was.';
      } else if (action === 'read') message = words(`read_walk_${walker.def.npc ?? (walker.def.gorge ? 'gorge' : 'neighbour')}`);
      else {
        this.walkers!.turn(walker);
        const given = store.state.npcs[walker.def.npc!].offered;
        message = walker.def.id === 'ylva' ? words('remind_walk_ylva') : given ? 'You put it back where it was. They stop, and look about them, and turn round. By morning it will be yours again.' : 'You find the place where it has been smoothed over, and open it. He stops. "He was here," he says, and turns round to look.';
      }
    } else if (foe) {
      const thief = this.foes!.kind !== 'wolf';
      if (action === 'remind') {
        const vidar = this.foes!.kind === 'warden' && foe.id === LEADER;
        this.foes!.halt(foe);
        message = this.foes!.kind === 'villager' ? 'You give them back a morning, any morning, with bread in it. They sit down in the snow where they are.' : vidar ? 'He looks down over the moor at the smoke from the hall. The staff goes down into the snow, slowly, until he is on his knees beside it.' : 'He was somebody before. You see it reach him. He sits down in the snow, and looks at his own hands.';
      } else if (action === 'send') {
        this.foes!.fool(foe, s);
        message = this.foes!.kind === 'warden' ? 'He sees a lantern, out in the dark, where there is none.' : this.foes!.kind === 'villager' ? 'They hear you behind them.' : thief ? 'He hears you behind him.' : 'It hears you behind it.';
      } else if (action === 'frighten') {
        this.foes!.frighten(s, t.frightenReach, t.frightenSeconds);
        message = 'They see something where you stand, and it is not you. They back off.';
      } else {
        this.foes!.read(t.readSeconds);
        message = 'You know what they mean to do, a little before they do.';
      }
    }
    s.face = Math.atan2(at.y - s.y, at.x - s.x);
    tell.spell(spell, at);
    tell.sound('echo');
    tell.say(message, action === 'read' || action === 'remind' ? 9000 : 5000);
    this.save();
    return 'done';
  }

  /** Someone goes away from her, as far as there is a way to go. False if there is nowhere. */
  private drive(id: NpcId, far: number, seconds: number): boolean {
    const { signe: s, world, place } = this;
    const p = this.people.find((q) => q.id === id)!;
    const from = this.sim.tileOf(id);
    const way = Math.atan2(p.y - s.y, p.x - s.x);
    const grid = { width: place.w, height: place.h, isBlocked: (x: number, y: number) => world.isBlockedForPeople(x, y) || world.isDangerousIce(x, y, false) };
    for (const r of [far, far * 0.75, far * 0.5]) {
      for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
        const to = { x: Math.floor(p.x + Math.cos(way + off) * r), y: Math.floor(p.y + Math.sin(way + off) * r) };
        if (to.x < 1 || to.y < 1 || to.x >= place.w - 1 || to.y >= place.h - 1 || place.isWater(to.x + 0.5, to.y + 0.5)) continue;
        const path = findPath(grid, from, to);
        // Round three houses is not "away".
        if (!path || path.length === 0 || path.length > r * 2.5) continue;
        this.driven.set(id, { to, left: seconds });
        this.applyMoves();
        return true;
      }
    }
    return false;
  }

  /** Casts a spell at a place. If nothing would come of it, it costs nothing. */
  cast(spell: Magic, x: number, y: number): CastResult {
    const { store, tell, place } = this;
    if (this.fallen) return 'nothing';
    if ('kin' in spell) return this.castKin(spell, x, y);
    if ('thought' in spell) return this.castThought(spell, x, y);
    if (spell.wants) return this.castWant(spell, x, y);
    const at = this.aim(spell, x, y);
    if (!at.plan.ok) {
      tell.say(at.plan.reason, 3000);
      return 'nothing';
    }
    const { plan, closes } = at.plan;
    const have = A.availablePower(store.state);
    if (have < plan.cost) {
      tell.say(`That needs ${plan.cost} Power. You have ${have}.`, 4000);
      return 'short';
    }
    this.signe.face = Math.atan2(at.y - this.signe.y, at.x - this.signe.x);
    const was = plan.object ? { ...this.world.footprintOf(plan.object) } : null;
    const freezes = spell.action === 'strengthen' ? this.drowning(at) : undefined;
    let message: string;
    if (closes) {
      message = store.update((s) => {
        A.spendPower(s, plan.cost);
        for (const c of closes) A.closeIce(s, c.x, c.y);
        return 'The water closes over, and it is ice again.';
      });
    } else if (plan.tiles?.length === 0) message = store.update((s) => (A.spendPower(s, plan.cost), ''));
    else message = store.update((s, t) => cast(this.world, s, t, plan));
    if (plan.tiles?.length && plan.tiles.every((q) => place.map.ground[q.y * place.w + q.x] === PLANKS)) message = message.replace(/^The ice.*?\.( It will not hold the next weight\.)?/, spell.action === 'strengthen' ? 'The planks draw together and hold.' : spell.modifier === 'trigger' ? 'The planks look whole. They will not hold the next weight.' : 'The planks crack and fall away.');
    place.flare(closes ?? plan.tiles ?? place.squares(at.x, at.y, at.r));
    if (freezes) {
      this.foes!.freeze(freezes);
      store.update((s) => A.closeIce(s, Math.floor(freezes.x), Math.floor(freezes.y)));
      message = 'The water closes round the wolf. It is held there, alive, looking at you.';
    }
    tell.spell(spell, at);
    tell.sound(spell.action);
    if (spell.action === 'weaken' && plan.tiles && spell.modifier !== 'trigger') tell.sound('crack');
    if (plan.pushTo && was) {
      const dx = plan.pushTo.x - was.x;
      const dy = plan.pushTo.y - was.y;
      const whole = Math.hypot(dx, dy);
      this.sliding.push({ id: plan.object!.id, dx: dx / whole, dy: dy / whole, left: whole, whole, hit: false });
      place.drift.set(plan.object!.id, { x: -dx, y: -dy });
    }
    if (this.foes?.kind === 'warden' && this.foes.hunting && spell.action === 'weaken' && plan.object?.id === SLED) {
      const one = this.foes.all.find((f) => !f.down && f.id !== LEADER);
      if (one) this.foes.quit(one);
      message = 'The runners give, and the sled sits down in the snow. One of them leaves you, and goes to it.';
    }
    if (plan.object?.type === 'lantern' && spell.action === 'weaken') message = lanternsOut(store.state) ? 'The last lantern goes out. Nobody can see that there is anything up here.' : 'The flame draws in, and goes out.';
    tell.say(message, 3500);
    store.save();
    return 'done';
  }

  /** What she pushed is on its way, and may hit someone. The game already knows where it will stop. */
  private slideThings(dt: number): void {
    for (let i = this.sliding.length - 1; i >= 0; i--) {
      const m = this.sliding[i]!;
      const o = this.place.things.find((q) => q.id === m.id);
      m.left -= Math.max(1.2, PUSH_SPEED * Math.sqrt(m.left / Math.max(m.whole, 2.5))) * dt;
      if (!o || m.left <= 0.02) {
        this.place.drift.delete(m.id);
        this.sliding.splice(i, 1);
        continue;
      }
      this.place.drift.set(m.id, { x: -m.dx * m.left, y: -m.dy * m.left });
      if (m.hit || !this.foes) continue;
      const x = o.footprint.x + o.footprint.w / 2 - m.dx * m.left;
      const y = o.footprint.y + o.footprint.h / 2 - m.dy * m.left;
      const struck = this.foes.all.find((f) => !f.down && f.state !== 'drown' && Math.hypot(f.x - x, f.y - y) < 0.6 + o.footprint.w / 2);
      if (!struck) continue;
      m.hit = true;
      this.foes.strike(struck, m.dx * 9, m.dy * 9);
      this.tell.say(this.foes?.kind === 'villager' ? 'It takes the legs from under them.' : this.foes?.kind !== 'wolf' ? 'It takes the legs from under him.' : 'It slams into the wolf.', 2200);
      // It stops there: on the last square it has room on.
      const to = { x: Math.round(o.footprint.x - m.dx * m.left), y: Math.round(o.footprint.y - m.dy * m.left) };
      const free = !this.world.isBlocked(to.x, to.y) || this.world.objectAt(to.x, to.y)?.id === o.id;
      if (free && m.left > 0.6) {
        this.place.drift.delete(m.id);
        this.sliding.splice(i, 1);
        this.store.update((s) => A.moveObject(s, o.id, to));
      }
    }
  }

  // --- The wolves ----------------------------------------------------------------------------------------

  /** They come out of the snow, north along the road. `again`: she has met them before. */
  private wolvesCome(again = false): void {
    const { store, tell, place, random, signe: s } = this;
    const t = store.tuningValues;
    const flags = store.state.flags;
    const left = Math.max(1, t.wolfCount - Number(flags[FLAG_WOLVES_DOWN] ?? 0));
    const y = Math.max(8, Math.min(s.y, place.map.numbers.bandY0!) - 10);
    const starts = Array.from({ length: left }, (_, i) => this.iceNear(s.x + (i - (left - 1) / 2) * 6, y - (i % 2) * 2));
    this.foes = new Foes('wolf', starts, place, {
      bite: (f) => this.bitten(f),
      thud: (f) => {
        tell.sound('hit');
        tell.blow(f.x, f.y, false);
      },
      through: (f) => {
        tell.splash(f.x, f.y);
        tell.sound('crack');
        tell.sound('splash');
        this.fallenFoe();
        if (!this.foes || this.foes.hunting) tell.say('The ice opens under the wolf.', 2500);
      },
      fled: () => this.fallenFoe(),
      breaks: (f) => this.breaksUnder(f),
      over: (from) => this.wolvesGone(from),
    }, () => store.tuningValues, random, t.wolfCount, null, (x, py) => place.onLand(x, py));
    store.update((st) => A.setFlag(st, FLAG_WOLVES_HUNTING, true));
    this.save();
    tell.sound('howl');
    tell.announce(again ? 'The wolves are still out there' : 'Starving wolves', again
      ? 'They have not gone far from the road.'
      : 'They come out of the snow along the road, ribs like fence rails. They crouch before they leap: be somewhere else, or have something there instead of you.');
  }

  /** Those she once met keep to the road north of the cracks, and come when she does. */
  private wolvesWait(): void {
    const { flags } = this.store.state;
    if (this.place.map.numbers.bandY0 === undefined) return;
    if (this.foes || !flags[FLAG_WOLVES_HUNTING] || flags[FLAG_WOLVES_GONE]) return;
    if (this.signe.y < this.place.map.numbers.bandY0! && !this.place.onLand(this.signe.x, this.signe.y)) this.wolvesCome(true);
  }

  /** Solid ice near a spot. */
  private iceNear(x: number, y: number): { x: number; y: number } {
    const { place } = this;
    for (let r = 0; r < 14; r++) {
      for (let a = 0; a < 8; a++) {
        const px = x + Math.cos(a * 0.785) * r;
        const py = y + Math.sin(a * 0.785) * r;
        if (!place.solid(px, py, 0.4) && !place.onLand(px, py) && !place.isWater(px, py) && !place.isThin(px, py) && !place.bump(px, py, 0.5)) return { x: px, y: py };
      }
    }
    return { x, y };
  }

  /** Thin ice, or ice she laid to break, under something heavier than it looks. */
  private breaksUnder(f: Foe): boolean {
    const tile = { x: Math.floor(f.x), y: Math.floor(f.y) };
    if (!wouldBreakUnderPerson(this.world, tile) && !this.world.isDangerousIce(tile.x, tile.y, false)) return false;
    // It stays open: a dark patch on the road where a wolf went through.
    this.store.update((s) => A.breakIce(s, tile.x, tile.y, Number.MAX_SAFE_INTEGER));
    return true;
  }

  private bitten(f: Foe): void {
    const { signe: s, store, tell } = this;
    if (this.grace > 0) return;
    this.grace = store.tuningValues.biteGrace;
    s.vx += f.vx * 0.7;
    s.vy += f.vy * 0.7;
    const thief = this.foes?.kind !== 'wolf';
    tell.sound(thief ? 'hit' : 'bite');
    tell.blow(s.x, s.y, true);
    store.update((st, t) => {
      for (let i = 0; i < (thief ? 1 : t.wolfBiteWounds); i++) A.addWound(st, t);
    });
    if (!this.fallen) tell.say(thief ? (this.foes?.kind === 'warden' ? 'The staff takes you across the ribs.' : this.foes?.kind === 'villager' ? 'The shaft of a scythe takes you across the back.' : 'A pry-bar catches your shoulder.') : 'Teeth in your arm. You tear free.', 2500);
  }

  /** One of them is out of it: a reload brings back only the others. */
  private fallenFoe(): void {
    const down = this.foes?.downCount ?? 0;
    if (this.foes?.kind === 'wolf') this.store.update((s) => A.setFlag(s, FLAG_WOLVES_DOWN, down));
  }

  private wolvesGone(from: Tile[]): void {
    this.store.update((s) => {
      A.setFlag(s, FLAG_WOLVES_HUNTING, false);
      A.setFlag(s, FLAG_WOLVES_GONE, true);
      A.setFlag(s, FLAG_WOLF_TRACKS, encodeTrackStarts(from.map((p) => ({ x: Math.floor(p.x), y: Math.floor(p.y) }))));
    });
    this.save();
    this.tell.announce('The wolves are gone', 'The rest of the pack slinks off toward the far shore. The road is quiet.');
  }

  /** She found the hermit's way over after all, and the road is people's again: they go. */
  private roadWithoutThem(): void {
    this.foes!.scatter();
    this.store.update((s) => A.setFlag(s, FLAG_WOLVES_HUNTING, false));
    this.tell.say('Up on the far shore the wolves turn, and go.', 4000);
  }

  /** Signe takes everything from one that can't get away. */
  takeFrom(f: Foe): void {
    const { store, tell } = this;
    if (this.foes?.helpless(this.signe, 2.2) !== f) {
      tell.say('It is on its feet again.', 2500);
      return;
    }
    if (this.foes.kind === 'warden') {
      store.update((s, t) => afterVidar(s, t, 'hollow'));
      tell.sound('hollow');
      tell.say(`The two others have seen it. +${store.tuningValues.hollowingReserve} Power, once. Your Hearth will refill less from now on.`, 6000);
      this.foes.empty(f);
      this.save();
      return;
    }
    if (this.foes.kind === 'thief') {
      store.update((s, t) => afterKnut(s, t, 'hollow'));
      tell.sound('hollow');
      tell.say(`The masons on the towers see it. +${store.tuningValues.hollowingReserve} Power, once. Your Hearth will refill less from now on.`, 6000);
      this.foes.empty(f);
      this.save();
      return;
    }
    store.update((s, t) => A.hollowWolf(s, t));
    tell.sound('hollow');
    tell.say(`Hunger, cold, the pack: it pours into you. +${store.tuningValues.wolfHollowingReserve} Power, once.`, 5000);
    this.foes.empty(f);
    this.fallenFoe();
    this.save();
  }

  /** Beside a fire nothing comes at her. */
  private byFire(): boolean {
    return this.place.things.some((o) => o.type === 'firepit' && Math.hypot(o.footprint.x + 0.5 - this.signe.x, o.footprint.y + 0.5 - this.signe.y) < 3.5);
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
    this.grace = store.tuningValues.biteGrace;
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

  /**
   * Stepping off the cracked ice on the other side means she crossed it (the
   * ice road quest). Northward, anywhere but by the hermit's way, she is on the
   * wolves' road.
   */
  private crossing(): void {
    const { bandY0, bandY1 } = this.place.map.numbers;
    if (bandY0 === undefined) return;
    const { x, y } = this.tile;
    if (this.place.ground[y * this.place.w + x] !== ICE) {
      this.side = null; // round by the shore is not across the ice
      return;
    }
    const side = y < bandY0! ? 'north' : y > bandY1! ? 'south' : null;
    if (!side) return;
    const from = this.side;
    this.side = side;
    if (!from || from === side) return;
    const { flags } = this.store.state;
    const byRoute = onRoute(this.place.map, this.signe.x);
    if (!flags.crossed_cracked_ice || (byRoute && !flags.crossed_by_route && !flags[FLAG_ICE_ROAD_OPEN])) {
      this.store.update((s) => {
        A.setFlag(s, 'crossed_cracked_ice', true);
        if (byRoute) A.setFlag(s, 'crossed_by_route', true);
      });
    }
    if (side === 'north' && !byRoute && !this.foes && !flags[FLAG_WOLVES_GONE] && !flags[FLAG_ICE_ROAD_OPEN]) this.wolvesCome();
  }

  /** At the ends of the valley, why she goes no further. */
  private edge(my: number): void {
    if (this.warned > 0) return;
    const { signe: s, place, tell } = this;
    const { state } = this.store;
    const south = my > 0.3 && s.y > place.h - 1.2;
    const north = my < -0.3 && s.y < 1.2;
    if (!south && !north) return;
    this.warned = 6;
    if (state.map === SPRING) return tell.say(north ? 'The road goes on north, and it is dry now. You have been there.' : 'The pass is open. Anyone could go through it, in either direction. Not today.');
    if (state.map === 'kronvall') {
      this.stop();
      return tell.ask('', 'The road south, over the plain: two days, and two days back.', [
        { label: 'Stay in Kronvall', main: true, run: () => undefined },
        { label: 'Go back to Gråslätten', run: () => this.travel('graslatten') },
      ]);
    }
    if (state.map === 'graslatten') {
      this.stop();
      if (north && state.chapter > 4) return tell.ask('', 'The road goes on north, to Kronvall. There is light at the end of it.', [
        { label: 'Go on to Kronvall', main: true, run: () => this.travel('kronvall') },
        { label: 'Not yet', run: () => undefined },
      ]);
      if (north) return tell.ask('', fieldEnd(state) ? 'The road goes on north, to Kronvall. There is nothing here that needs you any more.' : 'The road goes on north, to Kronvall. Behind you they are getting ready. They will manage it without you.', [
        { label: fieldEnd(state) ? 'Go on to Kronvall' : 'Go on, and leave them to it', main: !!fieldEnd(state), run: () => this.goToKronvall() },
        { label: fieldEnd(state) ? 'Not yet' : 'Turn back', main: !fieldEnd(state), run: () => undefined },
      ]);
      return tell.ask('', 'The road south: back up to Runhem, and the poles.', [
        { label: 'Stay on the plain', main: true, run: () => undefined },
        { label: 'Go back to Runhem', run: () => this.travel('runhem') },
      ]);
    }
    if (state.map === 'runhem' && north && state.chapter > 3) {
      this.stop();
      return tell.ask('', 'The last pole, and the road going on without them, down onto the grey plain.', [
        { label: 'Go down to Gråslätten', main: true, run: () => this.travel('graslatten') },
        { label: 'Not yet', run: () => undefined },
      ]);
    }
    if (state.map === 'runhem') {
      if (north && !this.canGoNorth) return tell.say('The poles end here. The road goes on, down toward a grey plain. Not yet.');
      this.stop();
      if (north) return tell.ask('', 'The last pole, and the road going on without them, down toward a grey plain. There is nothing to stop you.', [
        { label: 'Go north', main: true, run: () => this.goNorth() },
        { label: 'Not yet', run: () => undefined },
      ]);
      return tell.ask('', 'The road south: two days down to Järnfors, and two days back.', [
        { label: 'Stay in Runhem', main: true, run: () => undefined },
        { label: 'Go back to Järnfors', run: () => this.travel('jarnfors') },
      ]);
    }
    if (state.map === 'jarnfors') {
      if (north && state.chapter > 2) {
        this.stop();
        return tell.ask('', 'The gorge, and the Tithe road going on up out of it.', [
          { label: 'Go north to Runhem', main: true, run: () => this.travel('runhem') },
          { label: 'Not yet', run: () => undefined },
        ]);
      }
      if (north) return tell.say('The ice goes on into the gorge, and nobody has walked on it. There is nothing for you out there.');
      this.stop();
      return tell.ask('', 'The Tithe road goes south from here: four days to Kallsjö, and four days back.', [
        { label: 'Stay in Järnfors', main: true, run: () => undefined },
        { label: 'Go home to Kallsjö', run: () => this.travel('kallsjo') },
      ]);
    }
    if (south) return tell.say('The pass is snowed shut. Nobody gets out this way before spring.');
    if (state.chapter < 2) return tell.say(chapterOneCanEnd(state) ? 'The road goes on north, open now. It is late, and your fire is behind you. (Rest at home)' : 'The road goes on north, toward Kronvall. Not today.');
    this.stop();
    tell.ask('', 'The road north. They took her this way.', [
      { label: 'Go north to Järnfors', main: true, run: () => this.travel('jarnfors') },
      { label: 'Not yet', run: () => undefined },
    ]);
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
    for (const [id, d] of this.driven) {
      d.left -= dt;
      if (d.left <= 0) this.driven.delete(id);
      if (d.left <= 0) this.movesAt = -1;
    }
    if (this.version !== this.movesAt) this.applyMoves();
    this.local?.update(dt, this.signe);
    this.followPeople(dt);
    this.updateEchoes(dt, busy);
  }

  /** People step from square to square; what is seen is a smoother walk through the same squares. */
  private followPeople(dt: number): void {
    const { state } = this.store;
    const s = this.signe;
    for (const p of this.people) {
      const n = state.npcs[p.id];
      this.sim.setGone(p.id, !!n.gone || this.asleep(p.id));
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
    const posted = !this.foes && wardensStand(state) && manned(state) ? this.posted : [];
    this.place.people = [...this.people.filter((p) => !this.away(p.id)), ...posted, ...(this.walkers?.all ?? []), ...(this.foes?.kind === 'villager' ? [] : (this.local?.folk ?? []))];
  }

  /** The world changed: people whose spot moves with it (the hermit to the fire, Lilja and Olle onto the open road). */
  private applyMoves(): void {
    this.movesAt = this.version;
    const v = questView(this.store.state);
    for (const p of this.people) {
      const def = NPCS.find((n) => n.id === p.id)!;
      const driven = this.driven.get(p.id);
      if (driven) {
        this.sim.moveTo(p.id, driven.to, driven.left === Infinity ? 1 : 0, false);
        continue;
      }
      const o = this.place.map.objects.find((q) => q.npc === p.id)!;
      const move = def.moves?.find((m) => m.when(v));
      const spot = move ? this.spot(move.to) : null;
      if (move && spot) this.sim.moveTo(p.id, spot, move.radius, move.onIce ?? false);
      else this.sim.moveTo(p.id, { x: o.footprint.x, y: o.footprint.y }, def.wander.radius, def.wander.onIce ?? false);
    }
  }

  private spot(name: SpotName): Tile | null {
    const n = this.place.map.numbers;
    // 'brita-crest' is where the map's britaCrestX and britaCrestY say.
    const key = name.replace(/-(\w)/g, (_, c: string) => c.toUpperCase());
    if (n[`${key}X`] !== undefined) return { x: n[`${key}X`]!, y: n[`${key}Y`]! };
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
      .filter((p) => !state.npcs[p.id].hollowed && !this.away(p.id) && Math.hypot(p.x - this.signe.x, p.y - this.signe.y) <= range)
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
