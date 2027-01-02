import { Story } from 'inkjs';
import { KEEPSAKES, type KeepsakeId } from '../../content/data/keepsakes';
import { NPCS, type NpcId } from '../../content/data/npcs';
import * as A from '../state/actions';
import { canTell, eveningsSat, goToBed, hear, tellingsLeft } from './evening';
import { canSay, nobodyLost, sayTo, tellAloud, walkerDef } from './night';
import { canLean, canLeanHome, lean, leanHome, offeringOf, ylvaGives } from './thought';
import { callVidar } from './wardens';
import * as D from './days';
import { canCompel, compel, endField, FLAG_FIGHT, holdWith, sayNames } from './field';
import { TROUBLES, type TroubleId } from '../../content/data/troubles';
import * as K from './kronvall';
import { TOWN_SPEAKERS } from '../../content/data/townsfolk';
import { knitCost, restsLeft, saveDam, type DamRoute } from './dam';
import type { GameStore } from '../state/store';

/** One step of a conversation, for the dialogue box to show. */
export type DialogueStep =
  | { kind: 'line'; speaker: string | null; text: string }
  | { kind: 'choices'; options: string[] }
  | { kind: 'end' };

const SIGNE = 'Signe';

/**
 * Runs Ink conversations against the GameStore. Ink reads and changes the game
 * only through the external functions bound here (declared in
 * content/ink/externals.ink); a fresh Story per conversation means dialogue
 * keeps no state of its own between conversations.
 */
export class DialogueRunner {
  private story: Story | null = null;
  private read: Story | null = null;

  constructor(
    private readonly storyJson: string,
    private readonly store: GameStore,
  ) {}

  /** Starts a conversation at a knot: a person's id (=== ebbe ===), or any other knot. `knot:a:b` plays a knot that takes words. */
  start(who: NpcId | string): void {
    // Read once: that takes far longer than anything said in it. Each conversation begins afresh.
    let story = this.read;
    if (story) story.ResetState();
    else {
      story = new Story(this.storyJson);
      this.bind(story);
      this.read = story;
    }
    story.onError = (message) => {
      this.read = null;
      throw new Error(`Ink error in "${who}": ${message}`);
    };
    const [knot, ...words] = who.split(':');
    story.ChoosePathString(knot!, true, words);
    this.story = story;
  }

  get active(): boolean {
    return this.story !== null;
  }

  /** The next thing to show: a line, a set of choices, or the end. */
  next(): DialogueStep {
    const story = this.story;
    if (!story) return { kind: 'end' };
    while (story.canContinue) {
      const raw = story.Continue()?.trim() ?? '';
      if (raw) return this.toLine(raw);
    }
    if (story.currentChoices.length > 0) {
      return { kind: 'choices', options: story.currentChoices.map((c) => c.text) };
    }
    this.story = null;
    return { kind: 'end' };
  }

  choose(index: number): void {
    this.story?.ChooseChoiceIndex(index);
  }

  stop(): void {
    this.story = null;
  }

  /** Plays a knot with no choices to its end and returns its lines (meetings, the death text). */
  linesOf(knot: string): Extract<DialogueStep, { kind: 'line' }>[] {
    this.start(knot);
    const lines: Extract<DialogueStep, { kind: 'line' }>[] = [];
    for (let step = this.next(); step.kind !== 'end'; step = this.next()) {
      if (step.kind === 'line') lines.push(step);
      else this.choose(0);
    }
    return lines;
  }

  /** "Ebbe: Hello." -> speaker Ebbe. Signe's label disappears once her name is burned. */
  private toLine(raw: string): DialogueStep {
    const match = /^([^:]{1,24}): (.+)$/.exec(raw);
    if (match && SPEAKERS.has(match[1]!)) {
      const speaker = match[1]!;
      const hideName = speaker === SIGNE && !A.hasKeepsake(this.store.state, 'name');
      return { kind: 'line', speaker: hideName ? null : speaker, text: match[2]! };
    }
    return { kind: 'line', speaker: null, text: raw };
  }

  private bind(story: Story): void {
    const s = () => this.store.state;
    const keepsake = (id: unknown) => checkId(id, KEEPSAKE_IDS, 'Keepsake') as KeepsakeId;
    const npc = (id: unknown) => checkId(id, NPC_IDS, 'person') as NpcId;

    // Reads are safe for Ink's lookahead.
    story.BindExternalFunction('has_keepsake', (id: unknown) => A.hasKeepsake(s(), keepsake(id)), true);
    story.BindExternalFunction('is_hollowed', (id: unknown) => s().npcs[npc(id)].hollowed, true);
    story.BindExternalFunction('has_offered', (id: unknown) => s().npcs[npc(id)].offered, true);
    story.BindExternalFunction('in_hearth', (id: unknown) => A.hearth(s()).includes(npc(id)), true);
    story.BindExternalFunction('name_known', () => A.hasKeepsake(s(), 'name'), true);
    story.BindExternalFunction('flag', (name: unknown) => A.getFlag(s(), String(name)) ?? 0, true);
    story.BindExternalFunction('has_flag', (name: unknown) => {
      const v = A.getFlag(s(), String(name));
      return v !== undefined && v !== false && v !== 0 && v !== '';
    }, true);
    story.BindExternalFunction('promise_made', (id: unknown) => s().promises.some((p) => p.id === id), true);
    story.BindExternalFunction('carries_echoes', () => A.carriesEchoes(s()), true);
    story.BindExternalFunction('people_carried', () => A.echoes(s()).length, true);
    story.BindExternalFunction('known_before', () => s().chapters.some((c) => 'villageKnew' in c && c.villageKnew), true);
    story.BindExternalFunction('evening_number', () => eveningsSat(s()), true);
    story.BindExternalFunction('tellings_left', () => tellingsLeft(s()), true);
    story.BindExternalFunction('can_tell', (who: unknown) => canTell(s(), npc(who)), true);
    story.BindExternalFunction('is_gone', (who: unknown) => !!s().npcs[npc(who)].gone, true);
    story.BindExternalFunction('can_say', (who: unknown, id: unknown) => canSay(s(), walkerDef(String(who)).id, String(id)), true);
    story.BindExternalFunction('can_empty', (who: unknown) => walkerDef(String(who)).npc !== undefined, true);
    story.BindExternalFunction('can_tell_aloud', () => A.spendable(s()).some((id) => id !== 'name'), true);
    story.BindExternalFunction('nobody_walked_far', () => nobodyLost(s()), true);
    story.BindExternalFunction('ylva_gives', () => ylvaGives(s()) ?? '', true);
    story.BindExternalFunction('can_lean', (who: unknown) => canLean(s(), this.store.tuningValues, npc(who)), true);
    story.BindExternalFunction('can_lean_home', () => canLeanHome(s(), this.store.tuningValues), true);
    story.BindExternalFunction('offering_of', (who: unknown) => offeringOf(npc(who)) ?? '', true);
    story.BindExternalFunction('thing_mended', (id: unknown) => s().world.objects[String(id)]?.broken === false, true);
    story.BindExternalFunction('has_domain', (d: unknown) => s().domains.includes(String(d) as never), true);
    story.BindExternalFunction('dam_rests', () => restsLeft(s()), true);
    story.BindExternalFunction('dam_cost', (route: unknown) => {
      const t = this.store.tuningValues;
      return route === 'knit' ? knitCost(s(), t) : route === 'taken' ? t.damHoldCost : t.damRawCost;
    }, true);
    story.BindExternalFunction('promise_kept', (id: unknown) => A.promiseKept(s(), String(id)), true);
    story.BindExternalFunction('power', () => A.availablePower(s()), true);
    story.BindExternalFunction('remembers', (who: unknown, key: unknown) => A.remembers(s(), npc(who), String(key)), true);

    // Gråslätten (src/systems/days.ts and field.ts).
    const trouble = (id: unknown) => checkId(id, TROUBLE_IDS, 'trouble') as TroubleId;
    story.BindExternalFunction('can_touch', (id: unknown) => D.canTouch(s(), this.store.tuningValues, trouble(id)), true);
    story.BindExternalFunction('can_go_with', (id: unknown) => D.canGoWith(s(), this.store.tuningValues, trouble(id)), true);
    story.BindExternalFunction('helped_how', (id: unknown) => D.helpOf(s(), trouble(id)) ?? '', true);
    story.BindExternalFunction('helped_count', (how: unknown) => D.helpedBy(s(), String(how) as D.Help).length, true);
    story.BindExternalFunction('seen_here', () => D.seenHere(s()), true);
    story.BindExternalFunction('follows_her', () => D.trust(s()), true);
    story.BindExternalFunction('guest_name', () => D.guestOf(s())?.name ?? '', true);
    story.BindExternalFunction('names_said', () => D.named(s()).map((r) => r.name).join('. '), true);
    story.BindExternalFunction('somebody_called_home', () => D.calledHome(s()), true);
    story.BindExternalFunction('leaned_on_someone', () => Object.keys(s().flags).some((k) => k.startsWith('leaned_')), true);
    story.BindExternalFunction('can_compel', () => canCompel(s(), this.store.tuningValues), true);
    story.BindExternalFunction('has_memory_left', () => A.spendable(s()).length > 0, true);
    story.BindExternalFunction('touch', (id: unknown) => void this.store.update((st, t) => D.touch(st, t, trouble(id))), false);
    story.BindExternalFunction('go_with', (id: unknown) => void this.store.update((st, t) => D.goWith(st, t, trouble(id))), false);
    story.BindExternalFunction('helped', (id: unknown) => void this.store.update((st) => D.helped(st, trouble(id))), false);
    story.BindExternalFunction('spend_light', (parts: unknown) => void this.store.update((st) => D.spendLight(st, Number(parts))), false);
    story.BindExternalFunction('treat_guest', (how: unknown) => void this.store.update((st, t) => D.treatGuest(st, t, how as 'taken' | 'sent' | 'leaned')), false);
    story.BindExternalFunction('compel_field', () => void this.store.update((st, t) => compel(st, t)), false);
    story.BindExternalFunction('say_names', () => this.store.update((st, t) => sayNames(st, t)), false);
    story.BindExternalFunction('hold_with', (id: unknown) => this.store.update((st, t) => holdWith(st, t, keepsake(id))), false);
    story.BindExternalFunction('field_goes', (end: unknown) => void this.store.update((st) => (end === 'fight' ? A.setFlag(st, FLAG_FIGHT, true) : endField(st, end as 'east' | 'west' | 'war'))), false);

    // Kronvall (src/systems/kronvall.ts).
    const t = () => this.store.tuningValues;
    const five = () => s().chapters.find((c) => c.chapter === 5);
    story.BindExternalFunction('in_kronvall', (who: unknown) => K.walkedHere(s()).includes(npc(who)), true);
    story.BindExternalFunction('gone_from_runhem', () => K.walkedHere(s()).length, true);
    story.BindExternalFunction('came_here', (who: unknown) => K.came(s()).includes(npc(who)), true);
    story.BindExternalFunction('emptied_people', () => K.emptied(s()).length, true);
    story.BindExternalFunction('emptied_many', () => K.emptiedMany(s(), t()), true);
    story.BindExternalFunction('dam_lost', () => s().flags.dam_outcome === 'broken', true);
    story.BindExternalFunction('awake_here', (id: unknown) => K.isAwake(s(), String(id)), true);
    story.BindExternalFunction('can_wake_here', () => K.canWake(s(), t()), true);
    story.BindExternalFunction('can_reach_her', (who: unknown) => K.canReach(s(), t(), npc(who)), true);
    story.BindExternalFunction('can_reach_maren', () => K.canReachMaren(s(), t()), true);
    story.BindExternalFunction('she_listens', () => K.listens(s(), t()), true);
    story.BindExternalFunction('may_give_back', () => K.canGiveBack(s(), t()), true);
    story.BindExternalFunction('may_share', () => K.canShare(s(), t()), true);
    story.BindExternalFunction('emptied_then', (who: unknown) => !!five()?.hollowed.includes(npc(who)), true);
    story.BindExternalFunction('gave_then', (who: unknown) => !!five()?.gave.includes(npc(who)), true);
    story.BindExternalFunction('lilja_is_home', () => !s().npcs.lilja.gone, true);
    story.BindExternalFunction('wake_here', (id: unknown) => void this.store.update((st, tu) => K.wake(st, tu, String(id))), false);
    story.BindExternalFunction('reach_her', (who: unknown) => void this.store.update((st, tu) => K.reachHere(st, tu, npc(who))), false);
    story.BindExternalFunction('reach_maren', () => void this.store.update((st, tu) => K.reachMaren(st, tu)), false);
    story.BindExternalFunction('maren_gives', (d: unknown) => void this.store.update((st) => K.gift(st, d as 'kin' | 'thought')), false);
    story.BindExternalFunction('kron_ends', (how: unknown) => void this.store.update((st) => K.endWith(st, how as K.Ending)), false);

    // Changes must only happen when the line is really reached, not during lookahead.
    story.BindExternalFunction('set_flag', (name: unknown, value: unknown) => {
      this.store.update((st) => A.setFlag(st, String(name), toFlag(value)));
    }, false);
    story.BindExternalFunction('make_promise', (id: unknown, who: unknown) => {
      this.store.update((st) => A.makePromise(st, String(id), npc(who)));
    }, false);
    story.BindExternalFunction('remember', (who: unknown, key: unknown) => {
      this.store.update((st) => A.remember(st, npc(who), String(key)));
    }, false);
    story.BindExternalFunction('offer', (who: unknown) => {
      this.store.update((st, t) => A.recordOffering(st, npc(who), t));
    }, false);
    story.BindExternalFunction('hollow_person', (who: unknown) => {
      this.store.update((st, t) => A.recordHollowing(st, npc(who), t));
    }, false);
    story.BindExternalFunction('dam_save', (route: unknown, kind: unknown, id: unknown) => {
      return this.store.update((st, t) => {
        // An anchor named by kind; with no id, the first of that kind she still has.
        const anchor = A.availableAnchors(st).find((a) => a.kind === kind && (!id || ('id' in a ? a.id : a.npc) === id));
        return saveDam(st, t, route as DamRoute, anchor).ok;
      });
    }, false);
    story.BindExternalFunction('hear', (id: unknown) => {
      this.store.update((st) => hear(st, String(id)));
    }, false);
    story.BindExternalFunction('call_vidar', () => {
      this.store.update((st) => callVidar(st));
    }, false);
    story.BindExternalFunction('go_to_bed', () => {
      this.store.update((st) => goToBed(st));
    }, false);
    story.BindExternalFunction('say_to', (who: unknown, id: unknown) => this.store.update((st) => sayTo(st, walkerDef(String(who)).id, String(id))), false);
    story.BindExternalFunction('tell_aloud', (id: unknown) => {
      this.store.update((st) => tellAloud(st, keepsake(id)));
    }, false);
    story.BindExternalFunction('lean', (who: unknown) => {
      this.store.update((st, t) => lean(st, t, npc(who)));
    }, false);
    story.BindExternalFunction('lean_on_walker', (who: unknown) => {
      this.store.update((st, t) => leanHome(st, t, walkerDef(String(who)).id));
    }, false);
    story.BindExternalFunction('keep_promise', (id: unknown) => {
      this.store.update((st) => A.keepPromise(st, String(id)));
    }, false);
  }
}

const SPEAKERS = new Set([SIGNE, ...NPCS.map((n) => n.name), ...TROUBLES.map((q) => q.name), 'Maj', 'All of them', ...TOWN_SPEAKERS]);
const KEEPSAKE_IDS = new Set<string>(KEEPSAKES.map((k) => k.id));
const TROUBLE_IDS = new Set<string>(TROUBLES.map((q) => q.id));
const NPC_IDS = new Set<string>(NPCS.map((n) => n.id));

/** Typos in Ink ids fail loudly instead of quietly reading as false. */
function checkId(id: unknown, valid: Set<string>, what: string): string {
  if (typeof id !== 'string' || !valid.has(id)) throw new Error(`Ink used an unknown ${what} id: ${String(id)}`);
  return id;
}

function toFlag(value: unknown): boolean | number | string {
  return typeof value === 'number' || typeof value === 'string' ? value : Boolean(value);
}
