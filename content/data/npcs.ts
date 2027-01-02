import type { CraftAction } from './craft';
import type { QuestView } from './quests';
import type { Domain } from './keepsakes';

export type NpcId =
  | 'ebbe' | 'hermit' | 'gerda' | 'olle' | 'hollow' | 'lilja' | 'torvald'
  // Järnfors (chapter 2, docs/chapter-2-jarnfors.md).
  | 'edda' | 'brita' | 'halvar' | 'gudmund' | 'clerk' | 'arn' | 'knut'
  // Runhem (chapter 3, docs/chapter-3-runhem.md).
  | 'ylva' | 'ragna' | 'eskil' | 'sten' | 'hedda' | 'nils' | 'vidar'
  // Gråslätten (chapter 4, docs/chapter-4-graslatten.md).
  | 'ansgar' | 'jon' | 'marta' | 'elof' | 'gunnel' | 'birger' | 'tyra'
  // Kronvall (chapter 5, docs/chapter-5-kronvall.md). Everyone else there has given what they had.
  | 'alma';

export interface NpcDef {
  id: NpcId;
  name: string;
  role: string;
  /** The domain this person holds. Only Ebbe's follows from the design doc; the rest are drafts (docs/decisions.md). */
  domain: Domain;
  /** Already a Hollow when the game starts. */
  startsHollow?: boolean;
  /** The skill their memories deepen (design: "memories teach"). */
  teaches?: CraftAction;
  /** The memory they give Signe as an Offering, as her Hearth shows it. Drafts. Torvald and Olle give none (decided by Daniel: not everyone is willing). */
  offering?: string;
  /**
   * A Keystone (design): someone holding a domain Signe lacks. Their Offering,
   * or hollowing them, gives Signe that domain. Edda in Järnfors, Ylva in Runhem, and
   * Märta and Elof on Gråslätten for whoever comes there without.
   */
  keystone?: boolean;
  /** The map they live on; Kallsjö if not given. */
  map?: string;
  /** At night they are indoors, and not to be met (Runhem, the only place with a night to walk in). */
  sleeps?: boolean;
  /** How they move around their spot on the map. Radius 0: they stay put, but others can walk over to them. */
  wander: { radius: number; onIce?: boolean };
  /** A new spot once the world has changed (step 7); the first that holds wins. They walk there. */
  moves?: { when: (v: QuestView) => boolean; to: SpotName; radius: number; onIce?: boolean }[];
}

/** Named spots on the map that people move to; the scene finds them from the map's numbers. */
export type SpotName = 'village-fire' | 'ice-road-near' | 'ice-road-far' | 'brita-crest' | 'halvar-crest' | 'arn-safe' | 'refugees' | 'hall-door'
  | 'gunnel-field' | 'birger-field' | 'row0' | 'row1' | 'row2' | 'row3' | 'row4';

const roadOpen = (v: QuestView) => !!v.flag('ice_road_open');
/** The dam broke: everyone in Järnfors goes up above the flood. */
/** On the fifth morning on Gråslätten both villages stand on the field, until it has gone one way or another. */
const onTheField = (v: QuestView) => Number(v.flag('gras_day') ?? 0) >= 5 && !v.flag('field');
/** And whoever has been emptied has been given a place in the rows, and a coat. */
const inTheRows = (id: NpcId, to: SpotName) => ({ when: (v: QuestView) => v.hollowed(id) && Number(v.flag('gras_day') ?? 0) >= 5, to, radius: 0 });
const damBroke = (v: QuestView) => v.flag('dam_outcome') === 'broken';
const fleeFlood = { when: damBroke, to: 'refugees' as const, radius: 3 };

// People in the vertical slice (docs/design.md, "Vertical slice: content").
export const NPCS: readonly NpcDef[] = [
  { id: 'ebbe', name: 'Ebbe', role: 'Net-mender who has forgotten his craft', domain: 'craft', teaches: 'mend', offering: 'His wife on the jetty, the first spring, laughing at his clumsy knots', wander: { radius: 3 } },
  {
    id: 'hermit', name: 'The hermit', role: 'Remembers the old safe route across the ice', domain: 'kin', offering: 'The one safe way across the cracked ice', wander: { radius: 4 },
    // He gave away what kept him on the headland, and comes in to the village fire (Daniel). Hollowed, he stays in his doorway.
    moves: [{ when: (v) => v.offered('hermit') && !v.hollowed('hermit'), to: 'village-fire', radius: 2 }],
  },
  { id: 'gerda', name: 'Old Gerda', role: 'Her grandmother knew Maren as a girl', domain: 'thought', offering: "Her grandmother's Maren: chapped hands, a little brother, a mother's face", wander: { radius: 2 } },
  {
    id: 'olle', name: 'Reeve Olle', role: 'The Tithe-collector', domain: 'thought', wander: { radius: 4 },
    // The road to Kronvall is open again: the Tithe can travel (Daniel: villagers start walking it).
    moves: [{ when: roadOpen, to: 'ice-road-far', radius: 8 }],
  },
  { id: 'hollow', name: 'The Hollow', role: 'The blank man in the boathouse', domain: 'craft', startsHollow: true, wander: { radius: 0 } },
  { id: 'lilja', name: 'Lilja', role: "Signe's little sister", domain: 'kin', offering: 'You holding her up in the water, then letting go, and she did not sink', wander: { radius: 5, onIce: true },
    moves: [{ when: roadOpen, to: 'ice-road-near', radius: 6, onIce: true }],
  },
  { id: 'torvald', name: 'Torvald', role: "Signe's father, a fisherman", domain: 'craft', wander: { radius: 0 } },

  // People in Järnfors (chapter 2). Drafts from docs/chapter-2-jarnfors.md; Daniel decided Brita is about 117.
  { id: 'edda', map: 'jarnfors', name: 'Edda', role: "Runs the Hollow-house; Halvar and Brita's granddaughter", domain: 'kin', keystone: true, offering: 'Halvar, once, seeming to look at her when she was small', wander: { radius: 3 }, moves: [fleeFlood] },
  { id: 'brita', map: 'jarnfors', name: 'Brita', role: "Halvar's widow, about 117, nearly blind", domain: 'kin', offering: 'The morning Halvar refused, and what he said to her after', wander: { radius: 0 },
    // Told the truth, she has herself carried up to the crest with him (Brita's bowl).
    moves: [fleeFlood, { when: (v) => v.flag('quest_britas-bowl') === 'truth', to: 'brita-crest', radius: 0 }] },
  { id: 'halvar', map: 'jarnfors', name: 'Halvar', role: 'The master builder Maren hollowed, a century ago', domain: 'craft', startsHollow: true, wander: { radius: 0 },
    moves: [fleeFlood, { when: (v) => v.flag('quest_britas-bowl') === 'truth', to: 'halvar-crest', radius: 0 }] },
  { id: 'gudmund', map: 'jarnfors', name: 'Gudmund', role: 'The dam-master, who lost the keeping to the Tithe', domain: 'craft', teaches: 'mend', offering: 'His first stone: the day he learned to read one', wander: { radius: 4 }, moves: [fleeFlood] },
  { id: 'clerk', map: 'jarnfors', name: 'The clerk', role: 'Keeps the Tithe-house and its ledger', domain: 'thought', offering: 'The first child he signed away to Kronvall', wander: { radius: 2 }, moves: [fleeFlood] },
  { id: 'arn', map: 'jarnfors', name: 'Arn', role: 'A sick boy left behind at the Tithe-house', domain: 'kin', wander: { radius: 1 },
    // Safe at the Hollow-house once carried there, struck from the list, or once the clerk is emptied.
    moves: [fleeFlood, { when: (v) => !!v.flag('arn_safe') || v.hollowed('clerk'), to: 'arn-safe', radius: 1 }] },
  {
    id: 'knut', map: 'jarnfors', name: 'Knut', role: 'A forge-hand in the lower quarter', domain: 'craft', wander: { radius: 4 },
    offering: 'The morning the forge first answered to him',
    // The lower quarter floods whichever way the water comes: the relief cut, or the break.
    moves: [{ when: (v) => damBroke(v) || v.flag('dam_outcome') === 'relief', to: 'refugees', radius: 3 }],
  },

  // People in Runhem (chapter 3). Drafts from docs/chapter-3-runhem.md; Daniel decided that Ylva is the Keystone.
  { id: 'ylva', map: 'runhem', name: 'Ylva', role: "Keeps the hall, and other people's stories for them", domain: 'thought', offering: 'Tove by the fire, her last evening, laughing with her mouth full', keystone: true, sleeps: true, wander: { radius: 3 } },
  { id: 'ragna', map: 'runhem', name: 'Ragna', role: 'The law-teller: who owns what, and who promised whom', domain: 'thought', offering: 'The line in the law that she made herself, and Elin looking up', sleeps: true, wander: { radius: 2 } },
  { id: 'eskil', map: 'runhem', name: 'Eskil', role: "Ragna's grandson, learning the law by heart", domain: 'thought', offering: 'The dark, and seven poles, and his grandmother waiting at the eighth', sleeps: true, wander: { radius: 4 } },
  { id: 'sten', map: 'runhem', name: 'Sten', role: 'Digs the graves, and says the names of the dead', domain: 'craft', offering: 'The first grave he dug, beside his father, and how the ground gave', sleeps: true, wander: { radius: 3 } },
  { id: 'hedda', map: 'runhem', name: 'Hedda', role: 'Keeps goats at the edge of town', domain: 'kin', offering: 'Two notes, the second one higher, and a boy who comes running', sleeps: true, wander: { radius: 2 } },
  { id: 'nils', map: 'runhem', name: 'Nils', role: "Hedda's husband, who has begun to sleep well", domain: 'kin', offering: 'Ten steps from the hole in the ice, and what he has never said about it', sleeps: true, wander: { radius: 2 } },
  { id: 'vidar', map: 'runhem', name: 'Vidar', role: 'Waits at the north mark, with a sled', domain: 'craft', offering: 'The smoke from the hall, which he looks for every evening and has never told anyone about', wander: { radius: 1 },
    // Called by the name Sten says every evening, he went in.
    moves: [{ when: (v) => !!v.flag('vidar_home'), to: 'hall-door', radius: 1 }] },

  // People on Gråslätten (chapter 4). Drafts from docs/chapter-4-graslatten.md. Ansgar has no Offering: he has given it once.
  { id: 'ansgar', map: 'graslatten', name: 'Ansgar', role: 'About 120. Lives among the rows, and tends one of them', domain: 'kin', wander: { radius: 2 } },
  { id: 'jon', map: 'graslatten', name: 'The Hollow by the hut', role: 'Nobody but Ansgar knows who he was', domain: 'craft', startsHollow: true, wander: { radius: 0 } },
  { id: 'marta', map: 'graslatten', name: 'Märta', role: 'Keeps the sick of Östanrad alive', domain: 'kin', keystone: true, offering: 'A boy who breathed again, in the grey before morning, and what his mother said', wander: { radius: 3 }, moves: [inTheRows('marta', 'row0')] },
  { id: 'elof', map: 'graslatten', name: 'Elof', role: 'Teaches the children of Västanrad the names of the rows', domain: 'thought', keystone: true, offering: 'The whole of the rhyme, all three hundred of them, as he had it when he was nine', wander: { radius: 3 }, moves: [inTheRows('elof', 'row1')] },
  { id: 'gunnel', map: 'graslatten', name: 'Gunnel', role: 'Speaks for Östanrad', domain: 'craft', offering: "Her father's hand over hers, on a wet sponge, on a stranger's face", wander: { radius: 2 }, moves: [inTheRows('gunnel', 'row2'), { when: onTheField, to: 'gunnel-field', radius: 0 }] },
  { id: 'birger', map: 'graslatten', name: 'Birger', role: 'Speaks for Västanrad', domain: 'craft', offering: 'The first winter coat he sewed for the man in the middle row, and how it was too big', wander: { radius: 2 }, moves: [inTheRows('birger', 'row3'), { when: onTheField, to: 'birger-field', radius: 0 }] },
  { id: 'tyra', map: 'graslatten', name: 'Tyra', role: 'Seven, and has just been given a Hollow of her own', domain: 'kin', offering: 'The morning she was given him, and that he was exactly as tall as she was', wander: { radius: 1 }, moves: [inTheRows('tyra', 'row4')] },

  // In Kronvall: the one who hasn't given yet. She is not placed by the map but by src/kallsjo/town.ts.
  { id: 'alma', map: 'kronvall', name: 'Alma', role: 'Came to give everything, and has changed her mind', domain: 'kin', offering: 'A boy of four, furious, because his mitten is wet', wander: { radius: 0 } },
];

/** The people who live on a map. */
export function peopleOf(map: string): NpcDef[] {
  return NPCS.filter((n) => (n.map ?? 'kallsjo') === map);
}
