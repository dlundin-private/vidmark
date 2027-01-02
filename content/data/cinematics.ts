import type { ChapterOneRecord, ChapterRecord, ChapterFourRecord, ChapterThreeRecord, ChapterTwoRecord } from '../../src/state/GameState';
import { KEEPSAKES } from './keepsakes';
import { NPCS, type NpcId } from './npcs';

// The words of the intro and of the end of chapter 1. Each beat names its
// picture (src/kallsjo/pictures.ts). The intro introduces Signe without giving
// the magic away (Daniel); the end reflects what she did in chapter 1.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

export type Picture = 'nightLake' | 'village' | 'girlOnIce' | 'coatByDoor' | 'waking' | 'dawnRoad' | 'emptyBed' | 'ledger' | 'warmPoint' | 'northPass' | 'gorgeDam' | 'damHolds' | 'damGone' | 'moorHall' | 'hallLeft' | 'polesGoing' | 'greyPlain' | 'theRows' | 'theField' | 'hutFire' | 'mitten' | 'kronvall' | 'throne' | 'kronStreet' | 'nets' | 'barley' | 'rowsAwake' | 'bedtime' | 'springLake';

export interface Beat {
  picture: Picture;
  lines: string[];
  title?: string;
  /** False if she has no red coat any more. */
  coat?: boolean;
  /** For `hallLeft`: who sits there, and where the bowl is. */
  hall?: HallLeft;
  /** For `theField`: how she left it. */
  field?: ChapterFourRecord['field'];
  /** For `kronStreet` and `throne`: how much light there is, 0..1. */
  lamps?: number;
  /** For `throne`: who is in the chair. */
  sits?: 'nobody' | 'asleep' | 'signe';
  /** For `springLake`: somebody sits beside her. */
  beside?: boolean;
  /** ...or nobody does, yet. */
  empty?: boolean;
  /** It goes on by itself after so many seconds. */
  secs?: number;
  /** For `hutFire`: who sits there. */
  fire?: { ansgar: 'himself' | 'hollow'; guest: boolean };
}

export interface HallLeft {
  bench: { who: 'ylva' | 'ragna' | 'eskil' | 'sten' | 'hedda' | 'nils'; hollow: boolean; gone: boolean }[];
  bowl: 'end' | 'none';
  door: 'vidar' | null;
  guests: boolean;
}

export const INTRO: readonly Beat[] = [
  { picture: 'nightLake', lines: ['Kallsjö.', 'The lake froze before the first snow this year, and it will not let go until spring.'] },
  { picture: 'village', lines: ['Every winter the Reeve comes with the Tithe, and the village pays its share.', 'This winter it paid more than its share. Nobody can quite say what is missing.'] },
  { picture: 'girlOnIce', lines: ['Your sister slides from the jetty to the reeds and never falls.', 'You taught her that. You are almost sure you did.'] },
  { picture: 'coatByDoor', lines: ['There is a coat by the door that was never yours.', 'You keep it. You could not say why.'] },
  { picture: 'waking', lines: ['You wake to the ice talking to itself in the dark.', 'Your name is Signe.'] },
];

/** Facts about the world at the end that the record doesn't hold. */
export interface EndingContext {
  torvaldHollowed: boolean;
}

const name = (id: NpcId) => NPCS.find((n) => n.id === id)!.name;
const list = (items: string[]) => (items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`);

export function chapterOneEnding(r: ChapterOneRecord, ctx: EndingContext): Beat[] {
  const beats: Beat[] = [];

  // Who came for her.
  beats.push({
    picture: 'dawnRoad',
    lines:
      r.liljaTakenBy === 'kronvall'
        ? [
            'In the morning the road you opened is quiet.',
            'The Reeve never came back to Kronvall, so Kronvall sent its own: strangers with no ledger, and no sorry.',
            'They took the blank Reeve too, as Kronvall’s property.',
          ]
        : ['In the morning the road you opened is quiet.', 'Reeve Olle came before light, with the sled. Kallsjö could not pay.', 'Paid in full: one, whole.'],
  });

  // What was taken, as Signe knew her.
  beats.push({
    picture: 'emptyBed',
    lines:
      r.lilja === 'hollow'
        ? ['They took the blank girl too.', 'She went without looking back. She didn’t know to.']
        : r.lilja === 'stranger'
          ? ctx.torvaldHollowed
            ? ['A girl from the village is gone.', 'Nobody asks you to bring her home. You find that you mean to anyway.']
            : ['A girl from the village is gone.', 'Torvald is on his knees in the snow, asking you to bring his daughter home.', 'You don’t know her. You say yes.']
          : ['Lilja’s bed is empty.', 'Her mittens are still drying by the stove.'],
  });

  // How Signe got here: her own page.
  const page: string[] = [];
  page.push(r.gave.length ? `${list(r.gave.map(name))} gave you something they could not get back.` : 'Nobody gave you anything.');
  const emptied = [...r.hollowed.map(name), ...(r.wolvesHollowed ? [r.wolvesHollowed === 1 ? 'a wolf' : `${r.wolvesHollowed} wolves`] : [])];
  if (emptied.length) page.push(`You emptied ${list(emptied)}. You carry them still.`);
  const burned = r.burned.map((id) => KEEPSAKES.find((k) => k.id === id)!.title.toLowerCase());
  if (burned.length) page.push(`You burned ${list(burned)}. The pages are blank where they were.`);
  const nets = r.quests.nets;
  if (nets === 'mended') page.push('Ebbe’s nets are out on the ice.');
  if (nets === 'offering') page.push('Ebbe gave up his wife so the village could eat.');
  if (nets === 'hollowed') page.push('Ebbe sits by torn nets and doesn’t know what they are for.');
  if (r.quests['marens-winter'] === 'noticed') page.push('The play and your father’s story don’t agree about Maren. Someone remembers it wrong.');
  const promise = r.promises.find((p) => p.id === 'lilja_ice');
  if (promise?.kept) page.push('You kept your promise. On the far shore she looked back at the village, small across the white.');
  else if (promise) page.push('You promised to take her all the way across the ice. Someone else did.');
  if (r.villageKnew) page.push('The village knows what you are. No door opens as you go.');
  beats.push({ picture: 'ledger', lines: page });

  // Why you left.
  beats.push({
    picture: 'warmPoint',
    lines: ['Something settles in you, heavy and certain.', `Why you left: ${whyYouLeft(r.lilja)}`],
  });

  beats.push({
    picture: 'northPass',
    title: 'Chapter 2: Järnfors',
    lines: ['The road north goes to Järnfors, and the great dam.'],
  });
  return beats;
}

/** Films played the first time Signe reaches a map, by map name. They may read the last chapter's record. */
export const ARRIVALS: Record<string, (last: ChapterRecord | undefined) => Beat[]> = {
  spring: () => [{ picture: 'springLake', beside: false, empty: true, title: 'Spring', lines: ['The ice went in a single night. It sounded like somebody moving furniture.', 'In the morning there was a lake.'] }],
  jarnfors: (last) => [
    {
      picture: 'gorgeDam',
      title: 'Järnfors',
      lines: [
        'Four days north on the Tithe road, the valley closes into a gorge.',
        'At its head a wall of stone holds back a frozen lake. Below it, a city of stairs and forges.',
        ...(last?.chapter === 1 && last.lilja === 'sister'
          ? ['The sled tracks you have followed all the way go in at the south gate.']
          : last?.chapter === 1 && last.lilja === 'stranger'
            ? ['Torvald said they would have taken the girl this way.']
            : []),
      ],
    },
  ],
  runhem: () => [
    {
      picture: 'moorHall',
      title: 'Runhem',
      lines: [
        'Two days north of the gorge, the road comes up onto the moor.',
        'Poles with rags on them show the way. Somebody keeps them straight.',
        'At the end of them, smoke: one long roof, and a dozen low ones.',
      ],
    },
  ],
  graslatten: () => [
    {
      picture: 'theRows',
      title: 'Gråslätten',
      lines: ['They are soldiers. They stopped where they stood, a hundred years ago.', 'Somebody has buttoned their coats.'],
    },
  ],
};

/** "Why you left", as it forms (Daniel: she goes for a stranger if the swim is gone). */
export function whyYouLeft(lilja: ChapterOneRecord['lilja']): string {
  if (lilja === 'stranger') return 'to bring home the girl they took.';
  if (lilja === 'hollow') return 'to bring Lilja home, even if nobody is in there to bring.';
  return 'to bring Lilja home.';
}

/** The end of chapter 2: the dam as Signe left it, her page, and the road north (Claude's draft). */
export function chapterTwoEnding(r: ChapterTwoRecord): Beat[] {
  const beats: Beat[] = [];
  const dam: Record<ChapterTwoRecord['dam'], string[]> = {
    knit: ['The bell is quiet.', 'A pale scar runs across the crest like a mended bone. It will outlast you, and everyone who watched you make it.'],
    taken: ['The bell is quiet.', "The dam holds the way it held a hundred years ago: with a builder's whole life. Gudmund sits at the window now, beside Halvar."],
    relief: ['The bell is quiet.', "The lower quarter is under brown water. The people who lived there sleep in the apprentices' hall, and say your name, or don't."],
    held: ['The bell is quiet.', 'You held it with what you had, and with what you burned to have it. Your hands still remember the weight.'],
    broken: ['The dam went at dawn.', 'Järnfors is rooftops in brown water. Nobody blames you. People just say: when the dam went.'],
  };
  beats.push({ picture: r.dam === 'broken' ? 'damGone' : 'damHolds', lines: dam[r.dam] });

  const page: string[] = [];
  page.push(
    {
      asked: 'Edda gave you the moment her grandfather looked at her, and with it, Kin.',
      bargain: 'Edda gave you Kin on one condition: if you ever can, you give him back. You promised.',
      taken: 'You took Kin from Edda, and everything else she was. Brita feeds two at the window now.',
      none: 'You leave without Kin. Edda kept what she had.',
    }[r.kin],
  );
  if (r.brita === 'truth') page.push("Halvar's name stands beside Maren's on the statue, where everyone can read it.");
  if (r.brita === 'lie') page.push('You told Brita he was brave. Only that.');
  if (r.arnSafe) page.push("Arn sleeps in the warm at the Hollow-house. He isn't dead. He checks.");
  const knut: Record<ChapterTwoRecord['knut'], string | null> = {
    spared: 'Knut went back down to the lower quarter with nothing in his hands.',
    gave: 'Knut bought his family a way out with the morning his forge first answered to him.',
    hollowed: 'Knut sits blank by a cold forge. The masons saw.',
    let: "You let the thieves take the iron. Knut's family was gone before the water.",
    avoided: 'The cramps stayed in the stone. Nobody had to stop anyone.',
    never: null,
  };
  if (knut[r.knut]) page.push(knut[r.knut]!);
  const name = (id: string) => (id === 'clerk' ? 'the clerk' : id.charAt(0).toUpperCase() + id.slice(1));
  // Edda's gift is already told above, as how Signe came by Kin.
  const others = r.gave.filter((id) => id !== 'edda');
  if (others.length) page.push(`Here, ${others.map(name).join(', ')} gave you something they could not get back.`);
  if (r.hollowed.length) page.push(`Here, you emptied ${r.hollowed.map(name).join(', ')}.`);
  if (r.villageKnew) page.push('Word of what you are goes up the road ahead of you.');
  page.push(r.liljaTrace ? 'A boy remembered her: a whole other sky, under the ice. She came this way.' : 'Somewhere ahead, on the same road, is the girl they took.');
  beats.push({ picture: 'ledger', lines: page });

  beats.push({
    picture: 'northPass',
    title: 'Chapter 3: Runhem',
    lines: ['North of the gorge the Tithe road climbs on, toward Runhem of the storytellers, and Kronvall beyond.', 'You can go there, hear what its people tell in the evenings, and follow those who walk in the night. Everything you did is kept.'],
  });
  return beats;
}

/** The end of chapter 3: the hall as she leaves it, the bowl, her page, the poles, and what lies north of them (Claude's draft). */
export function chapterThreeEnding(r: ChapterThreeRecord, guests = false): Beat[] {
  const all = ['ylva', 'ragna', 'eskil', 'sten', 'hedda', 'nils'] as const;
  const ylva = r.home.includes('ylva');
  const hall: HallLeft = {
    bench: all.map((who) => ({ who, hollow: r.hollowed.includes(who), gone: r.gone.includes(who) })),
    bowl: r.stay === 'promised' || r.stay === 'left' ? 'end' : 'none',
    door: r.vidar === 'home' ? 'vidar' : null,
    guests,
  };
  const coat = !r.burned.includes('coat');
  const sat = r.hollowed.filter((id) => id !== 'vidar');

  const left: string[] =
    r.home.length === all.length
      ? ['The hall is full when you leave it.', "They are still asleep. Somebody has taken the end of somebody else's blanket."]
      : r.home.length === 0
        ? ['The hall is empty when you leave it.', 'The fire will be in until evening. Nobody has to see to it before then.']
        : ['There is room on the bench when you leave it.', 'Those who are left have moved apart a little, so that it won\'t show.'];
  if (r.gone.length) left.push(`${list(r.gone.map(name))} walked north.`);
  if (sat.length) left.push(`${list(sat.map(name))} ${sat.length === 1 ? 'sits' : 'sit'} where somebody has put ${sat.length === 1 ? 'a blanket' : 'blankets'} for them.`);

  const bowl: Record<NonNullable<ChapterThreeRecord['stay']>, string[]> = {
    promised: ['At the end of the bench there is a bowl, washed, with a spoon in it.', 'It will stand there at noon, too, and in the evening.'],
    refused: ['The bowl is up on the shelf, with the others.', 'The place at the end of the bench is only a place. Somebody will sit there, by and by.'],
    left: ['At the end of the bench a bowl is laid, with the spoon beside it.', 'Ylva will look at it for a while when she gets up. Tomorrow she will lay it again.'],
    step: ['You ate standing up, out on the step, and turned the bowl over so that the snow won\'t get in.', 'Nobody will ask who had it.'],
  };

  const page: string[] = [
    {
      asked: 'Ylva gave you Tove by the fire, laughing with her mouth full, and with it, Thought.',
      bargain: 'Ylva gave you Tove by the fire, and with her, Thought. If you find Tove, you are to say that it was only a story. You promised.',
      taken: 'You took Thought from Ylva, and everything else she was. Tove is with you now, laughing with her mouth full.',
      none: 'You leave without Thought. Ylva kept what she had.',
    }[r.thought],
  ];
  // Asked or leaned on: it looks the same from here.
  const others = r.gave.filter((id) => id !== 'ylva');
  if (others.length) page.push(`${list(others.map(name))} gave you something they could not get back.`);
  const emptied = r.hollowed.filter((id) => id !== 'ylva');
  if (emptied.length) page.push(`Here, you emptied ${list(emptied.map(name))}.`);
  if (r.burned.length) page.push(`The pages are blank where ${list(r.burned.map((id) => KEEPSAKES.find((k) => k.id === id)!.title.toLowerCase()))} ${r.burned.length === 1 ? 'was' : 'were'}.`);
  const vidar: Record<ChapterThreeRecord['vidar'], string | null> = {
    home: 'Vidar sits at the very edge of the bench, in his grey coat.' + (r.home.includes('sten') ? ' Sten has one name less to say.' : ''),
    left: 'Vidar went north without a lantern.',
    waits: 'Vidar stands by the sled, and waits for the next ones.',
    hollow: null,
  };
  if (vidar[r.vidar]) page.push(vidar[r.vidar]!);
  if (r.maren) page.push({
    name: 'Out on the road somebody asked what you are called, and you said it.',
    nothing: 'Out on the road somebody asked what you are called, and you did not say.',
    asked: 'Out on the road you asked somebody what she is called, and she did not know.',
  }[r.maren]);
  if (r.villageKnew) page.push('Nobody comes out to see you go. A door is shut, and then another.');

  return [
    { picture: 'hallLeft', hall, lines: left },
    ...(ylva && r.stay ? [{ picture: 'hallLeft' as const, hall, lines: bowl[r.stay] }] : []),
    { picture: 'ledger', lines: page },
    { picture: 'polesGoing', coat, lines: ['You count the poles for a while.', 'Then they end, and there is nothing to count.'] },
    {
      picture: 'greyPlain',
      coat,
      title: 'Gråslätten',
      lines: ['The road goes down onto a grey plain. There is no wind here.', 'There are rows of something on it, as far out as you can see. You take them for trees.', "They aren't trees."],
    },
  ];
}

/** What the record of chapter 4 doesn't hold. */
export interface PlainContext {
  lilja: 'sister' | 'stranger' | 'hollow';
  /** She has looked at the mitten, or asked about the last sled. */
  mitten: boolean;
  /** Those in the rows she can name. */
  names: string[];
}

/** The end of chapter 4: the field as Signe left it, the hut, her page, and a light in every window (Claude's draft). */
export function chapterFourEnding(r: ChapterFourRecord, ctx: PlainContext): Beat[] {
  const coat = !r.burned.includes('coat');
  const field: Record<ChapterFourRecord['field'], string[]> = {
    thankful: ['There is one village on Gråslätten now.', 'They wave to you, all of them, until you can no longer see them. They all stop at the same time.'],
    shared: ['Somebody is shouting on the field, and somebody is shouting back.', 'Between them stands a man with a brass buckle, having his face washed.'],
    east: ['On Östanrad\'s side there are lamps lit.', 'On the other side a gate is standing open, and nobody goes to shut it.'],
    west: ['On Västanrad\'s side there are lamps lit.', 'On the other side a gate is standing open, and nobody goes to shut it.'],
    held: ['There is nobody on the field.', 'Somebody has forgotten a scythe there, and half a loaf of bread.'],
    stopped: ['They go about among the rows in twos, and lift.', 'One takes the shoulders, and one takes the feet. They don\'t ask which side the other one is from.'],
    war: ['Nobody blames you. Nobody is looking your way.', 'One can\'t tell the new ones from the old, at this distance. Only that some of them are lying down.'],
  };
  const guest = r.guest !== null && r.guest.fate !== 'leaned';
  const hut: string[] = [
    r.ansgar === 'hollow'
      ? 'Ansgar sits by the fire, where he has been put. Nobody has washed the other one today.'
      : { said: 'By the hut somebody is doing up a top button. "There, now, Jon," he says. "That\'s better."', known: 'By the hut Ansgar is doing up a top button. You know whose it is. You haven\'t said so.', none: 'By the hut Ansgar is doing up somebody\'s top button.' }[r.jon ?? 'none'],
  ];
  if (guest) hut.push(r.guest!.fate === 'taken' ? 'The one who came to give you something has a blanket on, and is looking through their pockets.' : 'The one who came to give you something has a blanket on, and is watching the road.');
  const mitten: Record<PlainContext['lilja'], string[]> = {
    sister: ['A boy with drumsticks in his belt has one orange mitten on.', 'Lilja has the other.'],
    stranger: ['A boy with drumsticks in his belt has one orange mitten on.', 'Somewhere on the road ahead there is a girl with one cold hand.'],
    hollow: ['A sled stopped here, and a girl got off, and stood very still.', 'There is a gap in the row where they nearly gave her a place.'],
  };

  const page: string[] = [];
  if (r.slow.length) page.push(`You went home with ${count(r.slow.length)} of them, and stayed until it was done.`);
  if (r.quick.length) page.push(`You helped ${count(r.quick.length)} of them without getting up. It was no trouble.`);
  if (r.left.length) page.push(`${count(r.left.length).replace(/^./, (l) => l.toUpperCase())} went home again.`);
  if (ctx.names.length) page.push(`You know what ${list(ctx.names)} ${ctx.names.length === 1 ? 'is' : 'are'} called.`);
  if (r.fallen) page.push(`${r.fallen === 1 ? 'One' : r.fallen} of those in the rows fell over.`);
  if (r.kin === 'given' || r.kin === 'taken') page.push(r.kin === 'given' ? 'Märta gave you a boy who breathed again, and with him, Kin.' : 'You took Kin from Märta, and everything else she was.');
  if (r.thought === 'given' || r.thought === 'taken') page.push(r.thought === 'given' ? 'Elof gave you three hundred names, and with them, Thought.' : 'You took Thought from Elof, and everything else he was.');
  const emptied = r.hollowed.filter((id) => !(id === 'marta' && r.kin === 'taken') && !(id === 'elof' && r.thought === 'taken'));
  if (emptied.length) page.push(`Here, you emptied ${list(emptied.map(name))}. ${emptied.length === 1 ? 'There is a new one' : 'There are new ones'} in the rows, with a coat on.`);
  if (r.burned.length) page.push(`The pages are blank where ${list(r.burned.map((id) => KEEPSAKES.find((k) => k.id === id)!.title.toLowerCase()))} ${r.burned.length === 1 ? 'was' : 'were'}.`);
  if (page.length === 0) page.push('There is nothing written here about Gråslätten.');

  return [
    { picture: 'theField', field: r.field, lines: field[r.field] },
    { picture: 'hutFire', fire: { ansgar: r.ansgar, guest }, lines: hut },
    ...(ctx.mitten ? [{ picture: 'mitten' as const, lines: mitten[ctx.lilja], coat: ctx.lilja !== 'hollow' }] : []),
    { picture: 'ledger', lines: page },
    { picture: 'kronvall', title: 'Kronvall', coat, lines: ['It is two days across the plain. You see it from a long way off.', 'There is a light in every window.', 'There is nobody at any of them.'] },
  ];
}

const count = (n: number) => ['nobody', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen'][n]!;
