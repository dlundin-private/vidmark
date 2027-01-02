import type { NpcId } from './npcs';

// The slice's two quests (docs/design.md, "Vertical slice: content"). Each is
// read from the game state: a quest starts, its steps tick off and it ends by
// itself as things happen in the world; nothing here is ticked off by hand.
// Text is a first draft. Outcomes are told neutrally: consequences, not
// judgement (design pillar).

/** What a quest can look at. */
export interface QuestView {
  flag(name: string): boolean | number | string | undefined;
  offered(npc: NpcId): boolean;
  hollowed(npc: NpcId): boolean;
  /** Walked north, or was taken. */
  gone(npc: NpcId): boolean;
  /** Signe remembers this about someone (an impression key). */
  remembers(npc: NpcId, key: string): boolean;
}

export interface QuestStep {
  text: (v: QuestView) => string;
  done: (v: QuestView) => boolean;
  /** One of several ways; the journal shows "or" between alternatives. */
  alternative?: boolean;
}

export interface QuestOutcome {
  id: string;
  when: (v: QuestView) => boolean;
  /** Shown in the journal and when the quest ends. */
  text: string;
  /** World flag set when the quest ends this way (the world changes). */
  sets?: string;
}

export interface QuestDef {
  id: string;
  /** The chapter it belongs to (default 1). Quests of finished chapters stay as they ended. */
  chapter?: number;
  title: string;
  giver: NpcId;
  summary: string;
  starts: (v: QuestView) => boolean;
  steps: QuestStep[];
  /** Checked in order; the first that holds ends the quest. */
  outcomes: QuestOutcome[];
}

const num = (v: QuestView, name: string) => Number(v.flag(name) ?? 0);
const allNets = (v: QuestView) => num(v, 'nets_total') > 0 && num(v, 'nets_mended') >= num(v, 'nets_total');
/** Crossed where the hermit remembered thick ice: the wolves on the road never saw her (step 6). */
const byRoute = (v: QuestView) => !!v.flag('crossed_by_route');

export const QUESTS: readonly QuestDef[] = [
  {
    id: 'nets',
    title: "The net-mender's hands",
    giver: 'ebbe',
    summary: 'Ebbe has forgotten how to mend nets. Without nets, the village goes hungry this winter.',
    starts: (v) => !!v.flag('met_ebbe') || num(v, 'nets_mended') > 0,
    steps: [
      { text: (v) => `Mend Ebbe's torn nets (${num(v, 'nets_mended')} of ${num(v, 'nets_total') || 2})`, done: allNets },
      { text: () => 'Or accept the memory Ebbe offers', done: (v) => v.offered('ebbe'), alternative: true },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('ebbe'), text: "Ebbe sits by his nets. He doesn't know what they are for." },
      { id: 'mended', when: allNets, text: "Ebbe's nets are whole again. The village will eat this winter." },
      { id: 'offering', when: (v) => v.offered('ebbe'), text: 'Ebbe gave you his last memory of his wife.' },
    ],
  },
  {
    id: 'ice-road',
    title: 'The ice road',
    giver: 'hermit',
    summary: 'The road across the lake is breaking up. A band of cracked ice cuts it in two, halfway over.',
    starts: (v) => !!v.flag('heard_ice_road') || !!v.flag('fell_through_cracked_ice'),
    steps: [
      {
        text: () => 'Find a way across the cracked ice: make it hold, or find someone who remembers a safe way',
        done: (v) => !!v.flag('strengthened_cracked_ice') || !!v.flag('knows_safe_route'),
      },
      { text: () => 'Cross the cracked ice on foot', done: (v) => !!v.flag('crossed_cracked_ice') },
    ],
    outcomes: [
      {
        id: 'hollowed',
        when: (v) => byRoute(v) && v.hollowed('hermit'),
        text: 'You crossed by the way you took from the hermit. He sits in his hut and does not look at the lake.',
        sets: 'ice_road_open',
      },
      {
        id: 'route',
        when: byRoute,
        text: "You crossed by the hermit's old route. He no longer remembers it.",
        sets: 'ice_road_open',
      },
      {
        id: 'strengthened',
        // Crossing anywhere else brings the starving wolves out onto the road; it ends once they are gone.
        when: (v) => !!v.flag('crossed_cracked_ice') && !!v.flag('wolves_gone'),
        text: 'You made the ice hold, crossed, and the wolves gave up the road. The village marks it safe again.',
        sets: 'ice_road_open',
      },
    ],
  },
  // The two chapter-1 side quests beyond the slice's two (design: "Side quests").
  {
    id: 'hollow',
    title: 'The Hollow in the boathouse',
    giver: 'hollow',
    summary: 'The village tends a blank man in the boathouse, and nobody talks about him.',
    starts: (v) => !!v.flag('met_hollow'),
    steps: [
      { text: () => 'Ask someone in the village who he was', done: (v) => !!v.flag('asked_about_hollow') },
      { text: () => 'Find what the Tithe wrote down', done: (v) => !!v.flag('read_ledger') },
      { text: () => 'Find where the Tithe takes people', done: (v) => !!v.flag('read_cairn') },
    ],
    outcomes: [
      {
        id: 'learned',
        when: (v) => !!v.flag('asked_about_hollow') && !!v.flag('read_ledger') && !!v.flag('read_cairn'),
        text: "When a village can't pay, the Tithe takes a person instead: whole, or everything they were.",
        sets: 'knows_tithe_takes_people',
      },
    ],
  },
  {
    id: 'marens-winter',
    title: "Maren's Winter",
    giver: 'gerda',
    summary: 'Every year the village plays how Saint Maren saved the lake. Old Gerda needs a young Maren.',
    starts: (v) => !!v.flag('maren_winter_part'),
    steps: [
      { text: () => 'Hear the story the way Father tells it', done: (v) => !!v.flag('heard_fathers_story') || v.remembers('torvald', 'story') },
      { text: () => 'Play your part, at the statue on the shore', done: (v) => !!v.flag('played_maren') },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('gerda') && !v.flag('played_maren'), text: 'There is no play this year. Nobody else remembers the lines.' },
      {
        id: 'noticed',
        when: (v) => !!v.flag('played_maren') && !!v.flag('noticed_play_differs'),
        text: "The play and Father's story don't agree about what Maren gave. Someone is remembering it wrong.",
      },
      { id: 'played', when: (v) => !!v.flag('played_maren'), text: 'You played young Maren. The village clapped. It was only a play.' },
    ],
  },

  // --- Järnfors (chapter 2): the three side quests (docs/chapter-2-jarnfors.md). Drafts.
  {
    id: 'britas-bowl',
    chapter: 2,
    title: "Brita's bowl",
    giver: 'brita',
    summary: 'Brita feeds a man who looks past her, twice a day. She asks one thing: was he a coward?',
    starts: (v) => v.remembers('brita', 'refused'),
    steps: [
      { text: () => 'Read what the city says, on the statue on the crest', done: (v) => !!v.flag('read_dam_statue') },
      { text: () => "Read the marks on the apprentices' hall", done: (v) => !!v.flag('read_lintel') },
      { text: () => 'Find what Halvar left at his drawing table', done: (v) => !!v.flag('read_drawing_table') },
      { text: () => 'Tell Brita what you found', done: (v) => !!v.flag('brita_told') },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('brita'), text: 'Two Hollows at the window now. Nobody asks the question any more.' },
      { id: 'truth', when: (v) => v.flag('brita_told') === 'truth', text: "He said no because the dam was built too high. Brita had herself carried up to the crest with him, and someone scratched HALVAR beside Maren's name." },
      { id: 'lie', when: (v) => v.flag('brita_told') === 'lie', text: 'You told her he was brave, and nothing else. She thanked you, and fed him.' },
      { id: 'nothing', when: (v) => v.flag('brita_told') === 'nothing', text: 'You told her you found nothing. She nodded as if she had expected that, and fed him.' },
    ],
  },
  {
    id: 'keeping',
    chapter: 2,
    title: 'The keeping',
    giver: 'gudmund',
    summary: "Gudmund's masons patch cracks they no longer understand. The gallery inside the dam has fallen in.",
    starts: (v) => v.remembers('gudmund', 'forgot'),
    steps: [
      { text: () => 'Look into the gallery in the dam face', done: (v) => !!v.flag('seen_gallery') },
      { text: () => 'Learn the dam again: mend the fallen gallery (Mend II)', done: (v) => !!v.flag('gallery_mended') },
      { text: () => "Or find the apprentices' tally-sticks", done: (v) => !!v.flag('read_tally'), alternative: true },
      { text: () => 'Tell Gudmund what the dam is saying', done: (v) => !!v.flag('keeping_restored') },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('gudmund'), text: 'The whole keeping is in you now, every drain. The masons have nobody to tell them.' },
      { id: 'mended', when: (v) => !!v.flag('keeping_restored') && !!v.flag('gallery_mended'), text: 'The gallery is open again. Lanterns at the door; the masons go in at dawn and listen to the wall.' },
      { id: 'tally', when: (v) => !!v.flag('keeping_restored'), text: "From the apprentices' sticks, Gudmund reads the drains again. Lanterns at the gallery door, and masons at dawn." },
    ],
  },
  {
    id: 'tithe-house',
    chapter: 2,
    title: 'The Tithe-house',
    giver: 'arn',
    summary: 'A sick boy, Arn, was left on the Tithe-house step when the last sled went north.',
    starts: (v) => v.remembers('arn', 'left'),
    steps: [
      { text: () => 'Get Arn out of the cold: mend the broken cot by the door and carry him to the Hollow-house', done: (v) => v.flag('arn_safe') === 'carried' },
      { text: () => 'Or get the clerk to strike his name', done: (v) => v.flag('arn_safe') === 'struck', alternative: true },
      { text: () => 'See what the Tithe-house keeps', done: (v) => !!v.flag('read_edda_debt') },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('clerk'), text: 'The clerk sits blank in his own doorway. Arn walked to the Hollow-house on his own.' },
      { id: 'carried', when: (v) => v.flag('arn_safe') === 'carried' && !!v.flag('read_edda_debt'), text: 'You carried Arn to the Hollow-house. Edda put him in the warm, and you found what she pays.' },
      { id: 'struck', when: (v) => v.flag('arn_safe') === 'struck' && !!v.flag('read_edda_debt'), text: "The clerk struck Arn's name. He belongs to nobody now, and Edda took him in." },
    ],
  },

  // Runhem (docs/chapter-3-runhem.md, "The side quests"; words in content/ink/runhem-quests.ink).
  {
    id: 'one-more',
    chapter: 3,
    title: 'And one more',
    giver: 'sten',
    summary: 'Sten says the names of the dead each evening. There are eleven stones, and he has ten names.',
    starts: (v) => v.remembers('sten', 'one_more') || !!v.flag('heard_names'),
    steps: [
      { text: () => 'See what lies under the fallen cairn on the old road (Mend)', done: (v) => !!v.flag('read_moor_cairn') },
      { text: () => 'Or ask Ragna who owns the last grave, and hear from Sten in the hall how it was dug', done: (v) => v.remembers('ragna', 'plot') && !!v.flag('heard_lantern'), alternative: true },
      { text: () => 'Find somebody who knows who lies there', done: (v) => !!v.flag('heard_disa') },
      { text: () => 'Say something to Sten: her name, another one, or that it can stay empty', done: (v) => !!v.flag('sten_told') },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('sten'), text: 'Eleven stones, and nobody in Runhem who can say whose they are.' },
      { id: 'gone', when: (v) => v.gone('sten'), text: 'Sten went to give her the one he could never say. Nobody says the others, either.' },
      { id: 'true', when: (v) => v.flag('sten_told') === 'true', text: 'Disa, who was eight, and walked home. Sten will say her last, every evening.' },
      { id: 'madeup', when: (v) => v.flag('sten_told') === 'madeup', text: 'Sten says eleven names. The last of them is yours. By spring, somebody will remember her.' },
      { id: 'silence', when: (v) => v.flag('sten_told') === 'silence', text: 'Sten says ten names, and then he is quiet for as long as it takes to say one.' },
    ],
  },
  {
    id: 'boy',
    chapter: 3,
    title: 'What the boy said',
    giver: 'hedda',
    summary: 'Hedda and Nils had a son. He went through the ice on the tarn nine years ago. She heard him call. Nils was nearer, and says that he never said a word.',
    starts: (v) => !!v.flag('heard_called') || !!v.flag('heard_feet') || v.remembers('hedda', 'bell'),
    steps: [
      { text: () => 'Go to the slope above the tarn, and see how far it is', done: (v) => !!v.flag('read_tarn') },
      { text: () => 'Find the bell the goat lost, in the reeds on the far side', done: (v) => !!v.flag('found_goat_bell') },
      { text: () => "Or feel what Hedda's hands remember (Sense)", done: (v) => !!v.flag('knows_call'), alternative: true },
      { text: () => 'Tell Hedda, or tell her something else, or give her the bell and say nothing', done: (v) => !!v.flag('boy_told') },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('hedda'), text: 'Hedda does not hear anything from the tarn any more. The goats stand round her, and wait.' },
      { id: 'truth', when: (v) => v.flag('boy_told') === 'truth' && !v.gone('nils') && !v.hollowed('nils'), text: 'He was calling a goat. They both heard him. There is smoke from one of their two houses now, and nobody sleeps very well in it.' },
      { id: 'truth-alone', when: (v) => v.flag('boy_told') === 'truth', text: 'He was calling a goat. They both heard him. Hedda has nobody to tell it to.' },
      { id: 'lie', when: (v) => v.flag('boy_told') === 'lie', text: 'He never said a word. They agree about it now, in two houses. Hedda has stopped calling the goats.' },
      { id: 'leave', when: (v) => v.flag('boy_told') === 'leave', text: 'The goat has its bell again. Hedda and Nils have a boy each, still, and they are not the same.' },
    ],
  },
  {
    id: 'law',
    chapter: 3,
    title: "The law-teller's line",
    giver: 'ragna',
    summary: 'Two houses own the same well, and the law says so. Ragna made up a line in the law herself once. This is not that one.',
    starts: (v) => v.remembers('ragna', 'well') || !!v.flag('heard_line'),
    steps: [
      { text: () => 'Hear from Eskil how he learned the one about the well', done: (v) => !!v.flag('heard_old_law') || !!v.flag('eskil_recited') },
      { text: () => 'Tell Ragna', done: (v) => !!v.flag('law_told') },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('ragna'), text: 'Every wall and every promise in Runhem is in you, with the mistakes. Down there they have begun to argue.' },
      { id: 'gone', when: (v) => v.gone('ragna'), text: 'Ragna has left it all with somebody who will keep it for them. The well belongs to whoever gets there first.' },
      { id: 'said', when: (v) => v.flag('law_told') === 'said', text: 'Ragna has said that she does not know. From now on, the law is something that two people have to agree about.' },
      { id: 'east', when: (v) => v.flag('law_told') === 'east', text: 'The well belongs to the house to the east. There is a fence by it now. It is a line of yours that it follows.' },
      { id: 'eskil', when: (v) => v.flag('law_told') === 'eskil', text: 'Eskil is the law-teller. He is ten. Grown men take off their caps to him, and he has stopped counting poles.' },
      { id: 'lost', when: (v) => v.gone('eskil') && !v.flag('heard_old_law') && !v.flag('eskil_recited'), text: 'The only one who had learned it the old way has walked north. The well belongs to both of them. It always has.' },
    ],
  },

  {
    id: 'middle-rows',
    chapter: 4,
    title: 'The middle rows',
    giver: 'gunnel',
    summary: 'Two villages wash the same men, and each of them says that they are theirs. Nobody knows any longer. They have begun to take the scythes down.',
    starts: (v) => !!v.flag('met_gunnel') || !!v.flag('met_birger'),
    steps: [
      { text: () => 'Hear from both Gunnel and Birger why it matters', done: (v) => !!v.flag('told_erik_east') && !!v.flag('told_erik_west') },
      { text: (v) => `Find out what some of them were called: look at them, and sit with people long enough (${Number(v.flag('names_found') ?? 0)} found, five would go a long way)`, done: (v) => Number(v.flag('names_found') ?? 0) >= 5 },
      { text: () => 'The fifth morning, on the field', done: (v) => !!v.flag('field') },
    ],
    outcomes: [
      { id: 'thankful', when: (v) => v.flag('field') === 'thankful', text: 'Nobody on Gråslätten wants the middle rows any more. They want what you want.' },
      { id: 'shared', when: (v) => v.flag('field') === 'shared', text: 'You said what they were called. They have them on odd days and on even, and shout at each other about soap.' },
      { id: 'east', when: (v) => v.flag('field') === 'east', text: 'The middle rows are Östanrad\'s. Birger has gone north with a coat over his arm.' },
      { id: 'west', when: (v) => v.flag('field') === 'west', text: 'The middle rows are Västanrad\'s. Gunnel has gone north.' },
      { id: 'held', when: (v) => v.flag('field') === 'held', text: 'You stood between them until they had tired. Nothing is decided, and nobody was hurt.' },
      { id: 'stopped', when: (v) => v.flag('field') === 'stopped', text: 'You got in between them, and it stopped. Those who fell are being stood up again.' },
      { id: 'war', when: (v) => v.flag('field') === 'war', text: 'It was decided without you. There is more room in the rows now, and more to fill it.' },
    ],
  },
  {
    id: 'washed',
    chapter: 4,
    title: 'The man by the hut',
    giver: 'ansgar',
    summary: 'Ansgar has washed the same man for a hundred years. He belongs to neither side.',
    starts: (v) => v.remembers('ansgar', 'him'),
    steps: [
      { text: () => 'Find out who he is: a clever lad, with a sister who was a head taller', done: (v) => !!v.flag('knows_jon') },
      { text: () => 'Or remember a doorpost on an island in Kallsjö, if you have looked at it', done: (v) => !!v.flag('read_doorpost'), alternative: true },
      { text: () => 'Say his name', done: (v) => !!v.flag('said_jon') },
    ],
    outcomes: [
      { id: 'said', when: (v) => !!v.flag('said_jon'), text: 'Jon. Nothing happened. There are three people alive who know it, and one of them has forgotten.' },
      { id: 'hollowed', when: (v) => v.hollowed('ansgar') && !!v.flag('knows_jon'), text: 'You know that he is called Jon. Nobody is left on the plain to say it to.' },
    ],
  },

  {
    id: 'three-evenings',
    chapter: 5,
    title: 'Three evenings',
    giver: 'lilja',
    summary: 'There is a light in every window in Kronvall, and each evening there are fewer. Somebody at the top of the hill is holding it all up, and she is tired.',
    starts: (v) => !!v.flag('kron_day') && (!!v.flag('met_sweeper') || !!v.flag('met_kron_lilja') || Number(v.flag('kron_day')) > 1),
    steps: [
      { text: () => 'Find Lilja, by the children\'s house', done: (v) => !!v.flag('met_kron_lilja') },
      { text: () => 'The third evening, at the doors of the winter hall', done: (v) => !!v.flag('kron_door') },
      { text: () => 'Tell her what you want', done: (v) => !!v.flag('kron_ending') },
    ],
    outcomes: [
      { id: 'given', when: (v) => v.flag('kron_ending') === 'given', text: 'You asked her to give it back, all of it. She did.' },
      { id: 'shared', when: (v) => v.flag('kron_ending') === 'shared', text: 'You asked them, one at a time. They were allowed to say no.' },
      { id: 'ended', when: (v) => v.flag('kron_ending') === 'ended', text: 'It is quiet now.' },
      { id: 'taken', when: (v) => v.flag('kron_ending') === 'taken', text: 'Nobody is cold.' },
      { id: 'walked', when: (v) => v.flag('kron_ending') === 'walked', text: 'You went home.' },
    ],
  },
  {
    id: 'whose-wish',
    chapter: 5,
    title: 'Whose wish it is',
    giver: 'lilja',
    summary: 'She is warm, and has eaten, and is glad that you came. She wants to stay, and to give everything.',
    starts: (v) => ['kron_met', 'kron_winter', 'kron_hollow'].some((k) => v.remembers('lilja', k)),
    steps: [
      { text: () => 'Hear what she wants', done: (v) => v.remembers('lilja', 'kron_winter') || !!v.flag('lilja_choice') },
      { text: () => 'Say something to her, or let her stay', done: (v) => !!v.flag('lilja_choice') },
    ],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('lilja'), text: 'She has a place by the stove. They will see to her hair.' },
      { id: 'reminded', when: (v) => v.flag('lilja_choice') === 'reminded', text: 'She asked who was looking after Father.' },
      { id: 'angry', when: (v) => v.flag('lilja_choice') === 'angry', text: 'She is angry with you. She is going to think about it herself.' },
      { id: 'follows', when: (v) => v.flag('lilja_choice') === 'follows', text: 'She walks a little way behind.' },
      { id: 'wants', when: (v) => v.flag('lilja_choice') === 'wants', text: 'She wants what you want.' },
      { id: 'stays', when: (v) => v.flag('lilja_choice') === 'stays', text: 'You let her stay.' },
    ],
  },
  {
    id: 'only-a-story',
    chapter: 5,
    title: 'Only a story',
    giver: 'ylva',
    summary: 'Ylva\'s daughter heard a story about a saint, and walked north. She is here somewhere. She laughs a good deal.',
    starts: (v) => !!v.flag('met_tove') && (v.offered('ylva') || v.hollowed('ylva') || !!v.flag('heard_tove') || v.remembers('eskil', 'tove')),
    steps: [{ text: () => 'Tell Tove what you know', done: (v) => !!v.flag('tove_told') }],
    outcomes: [
      { id: 'laugh', when: (v) => v.flag('tove_told') === 'laugh', text: 'You told her how she used to laugh. It sounds like a goat in a gate.' },
      { id: 'story', when: (v) => v.flag('tove_told') === 'story', text: 'She has a question now. It won\'t lie still.' },
    ],
  },
  {
    id: 'blue-mitten',
    chapter: 5,
    title: 'Not that one',
    giver: 'alma',
    summary: 'Alma walked for two weeks to give everything away. When it was her turn, she said that she had to go outside first.',
    starts: (v) => v.remembers('alma', 'boy'),
    steps: [{ text: () => 'Say something to her about the boy, or nothing', done: (v) => !!v.flag('alma_home') }],
    outcomes: [
      { id: 'hollowed', when: (v) => v.hollowed('alma'), text: 'The mitten was blue. There is nobody else who knows that.' },
      { id: 'kept', when: (v) => v.flag('alma_home') === 'kept', text: 'She went home with all of him.' },
      { id: 'gave', when: (v) => v.flag('alma_home') === 'gave', text: 'You have a boy of four, furious, in a doorway. Olle. You promised to say it sometimes.' },
    ],
  },

  {
    id: 'flood-bell',
    chapter: 2,
    title: 'The flood-bell',
    giver: 'gudmund',
    summary: 'A crack has opened in the crest of the dam. The bell is ringing, and the masons give it three nights.',
    starts: (v) => !!v.flag('flood_bell'),
    steps: [
      { text: (v) => `Save the dam before it breaks (${Number(v.flag('dam_rests_left') ?? 0)} rests left)`, done: (v) => !!v.flag('dam_outcome') && v.flag('dam_outcome') !== 'broken' },
      { text: () => 'Knit the stone at the crack, with Kin and Craft together, anchored in something of yours', done: (v) => v.flag('dam_outcome') === 'knit', alternative: true },
      { text: () => "Or open Halvar's relief cut: weaken the plug, clear the carts, strengthen the walls at its mouth", done: (v) => v.flag('dam_outcome') === 'relief', alternative: true },
      { text: () => 'Or hold the crack with everything you have', done: (v) => v.flag('dam_outcome') === 'held' || v.flag('dam_outcome') === 'taken', alternative: true },
    ],
    outcomes: [
      { id: 'knit', when: (v) => v.flag('dam_outcome') === 'knit', text: 'You knit the stone like bone. It holds, and the pale scar on the crest will outlast you.' },
      { id: 'taken', when: (v) => v.flag('dam_outcome') === 'taken', text: "You held it with Gudmund's keeping, the way Maren held it with Halvar's. It holds." },
      { id: 'relief', when: (v) => v.flag('dam_outcome') === 'relief', text: 'You let the lake out down Halvar\'s cut. The dam holds. The lower quarter is under water; nobody drowned, but the poor lost everything.' },
      { id: 'held', when: (v) => v.flag('dam_outcome') === 'held', text: 'You held it with everything you had, and what you burned to have it. It holds.' },
      { id: 'broken', when: (v) => v.flag('dam_outcome') === 'broken', text: 'The dam went at dawn. The city is rooftops in brown water. Nobody blames you. People just say: when the dam went.' },
    ],
  },
];
