import type { ChapterFiveRecord, ChapterFourRecord, GameState } from '../../src/state/GameState';
import type { Beat, HallLeft } from './cinematics';
import { KEEPSAKES } from './keepsakes';
import { NPCS, type NpcId } from './npcs';

// The five endings, place by place, as she left them and as the ending changed
// them (docs/chapter-5-kronvall.md, step 7). Nobody is judged in here: it says
// what there is, and what there isn't.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

type State = Readonly<GameState>;
type Ending = ChapterFiveRecord['ending'];

const name = (id: NpcId) => NPCS.find((n) => n.id === id)!.name;
const list = (a: readonly string[]) => (a.length < 2 ? (a[0] ?? '') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)!}`);

export function storyEnding(s: State, r: ChapterFiveRecord): Beat[] {
  return r.ending === 'taken' ? herPlace(s, r) : [...inTheHall(r), kallsjo(s, r), jarnfors(s, r), runhem(s, r), graslatten(s, r), kronvall(r), page(r), homeward(r)];
}

/** She has sat down by the lake. Then who made the things it is made with. */
export function theEnd(lilja: boolean, coat: boolean): Beat[] {
  return [
    { picture: 'springLake', coat, beside: lilja, lines: lilja ? ['The water is so cold that it hurts.', 'Neither of you takes up her feet.'] : ['The water is so cold that it hurts.', 'You leave your feet where they are.'] },
    { picture: 'springLake', coat, beside: lilja, title: 'Vidmark', lines: ['The conversations are written in ink, by inkle. The sound is played with Howler.', 'The sounds were given away by people on Freesound, and by Kenney.'] },
  ];
}

/** What it looked like, in there. */
function inTheHall(r: ChapterFiveRecord): Beat[] {
  const words: Record<Exclude<Ending, 'taken'>, string[]> = {
    given: ['It takes the whole night. You hold her hands.', r.came.includes('ansgar') ? 'Toward morning Ansgar laughs at something. She laughs too, with her own mouth. Then there are only two dresses, and a hat.' : 'Toward morning she laughs at something, with her own mouth. Then there is only a dress, and a smell of soap.'],
    shared: ['You go from one to the next, and ask. It takes the whole night.', r.came.length ? `${list(r.came.map(name))} ${r.came.length === 1 ? 'goes' : 'go'} ahead of you down the street, and knock${r.came.length === 1 ? 's' : ''}.` : 'Most of them say that they have to think about it first. They do.', 'When it is light there is somebody in the chair who has fallen asleep. Nobody wakes her.'],
    ended: r.answered ? ['You hold her hand until there is nothing to hold.', 'It is very quiet. It is so quiet that you can hear the snow.'] : ['Nobody was holding her hand.', 'In the morning it is very quiet. It is so quiet that you can hear the snow.'],
    walked: ['You don\'t turn round before you have got down to the gate.', 'One quarter at a time, the lamps are going out behind you.'],
  };
  return [{ picture: r.ending === 'walked' ? 'kronStreet' : 'throne', lamps: 0.25, sits: r.ending === 'shared' ? 'asleep' : 'nobody', lines: words[r.ending as Exclude<Ending, 'taken'>] }];
}

function kallsjo(s: State, r: ChapterFiveRecord): Beat {
  const ebbe = s.npcs.ebbe.hollowed;
  const lines: string[] = [];
  if (r.ending === 'given') {
    lines.push(r.gave.includes('ebbe') || r.hollowed.includes('ebbe') ? 'In Kallsjö an old man stops in the middle of a knot. "There you are," he says to his dead wife, and has to go in and lie down.' : 'In Kallsjö an old woman wakes with her grandmother\'s voice in her ears, and laughs until it gets light.');
    lines.push('There is somebody on the steps of the boathouse, asking if anyone has seen his boat.');
  } else if (r.ending === 'shared') lines.push('In Kallsjö the Reeve\'s sled is standing outside the inn with nobody on it.', 'Olle goes from door to door with his hat in his hand, and asks. He isn\'t good at it yet.');
  else lines.push('In Kallsjö nobody comes for the Tithe.', s.flags.quest_nets === 'mended' || Number(s.flags.nets_mended ?? 0) > 0 ? 'The nets are whole. There are fish in some of them.' : ebbe ? 'Nobody mends the nets. Somebody will have to learn it from the beginning.' : 'There are fewer fish than there used to be, and they are harder to find. It may always have been like that.');
  return { picture: 'village', lines };
}

function jarnfors(s: State, r: ChapterFiveRecord): Beat {
  if (r.dam === 'gone') return { picture: 'damGone', lines: r.ending === 'given' ? ['In Järnfors they remember the city as it was, all of a sudden, street by street.', 'They sit up on the edge of the gorge and point, and show each other where they lived.'] : ['In Järnfors the water has found its own way.', 'Up on the edge of the gorge somebody has laid a first row of stones.'] };
  if (r.dam === 'breaks') return { picture: 'damGone', lines: ['In Järnfors there was nobody who knew why the dam was holding, and nobody who could hold it.', 'It went on the fourth day, in the middle of the day. Most of them were outdoors.'] };
  const lines = {
    given: [s.npcs.halvar.hollowed ? 'In Järnfors a mason remembers how one keeps stone.' : 'In Järnfors an old mason looks up from his soup. "Brita," he says.', 'She drops the bowl. He catches it. He has always been quick with his hands.'],
    shared: ['In Järnfors there are nine who take turns at holding the dam.', 'They have put up a list. Somebody has written "sick" on it, and somebody else has written "again?".'],
    ended: ['In Järnfors the dam groaned for a whole night, and the masons stood along it with their palms against the stone.', 'In the morning it was still there. They looked at each other. They had thought that it was somebody else who did it.'],
    walked: ['In Järnfors the dam groaned for a whole night, and the masons stood along it with their palms against the stone.', 'In the morning it was still there. Nobody has told them why it groaned.'],
    taken: [],
  }[r.ending];
  return { picture: 'damHolds', lines };
}

function runhem(s: State, r: ChapterFiveRecord): Beat {
  const given = r.ending === 'given';
  const home = given || r.ending === 'shared';
  const ids: HallLeft['bench'][number]['who'][] = ['ylva', 'ragna', 'eskil', 'sten', 'hedda', 'nils'];
  const away = ids.filter((id) => s.npcs[id].gone);
  const hall: HallLeft = { bench: ids.map((who) => ({ who, hollow: !given && s.npcs[who].hollowed, gone: !home && !!s.npcs[who].gone })), bowl: r.tove === 'laugh' && home ? 'none' : 'end', door: null, guests: false };
  const lines: string[] = [];
  if (r.tove === 'laugh' && home) lines.push('In Runhem somebody is sitting at the end of the bench, where the bowl used to be.', s.npcs.ylva.offered && !given ? 'Ylva doesn\'t know who it is. She has given her a second helping, and a third.' : '"Eat your supper," says Ylva.');
  else if (home) lines.push(away.length ? 'In Runhem they come walking over the moor from the north, one at a time. It is a long time since anybody came from there.' : 'In Runhem nobody has gone out in the night since the winter.', 'The bowl is still standing at the end of the bench. Ylva has put a spoon in it.');
  else lines.push('In Runhem the poles are standing where they stood. Nobody goes north any more.', away.length ? 'They have gone out with sleds to look for those who did.' : 'They tell it in the evenings. They haven\'t agreed on how it ends.');
  return { picture: 'hallLeft', hall, lines };
}

function graslatten(s: State, r: ChapterFiveRecord): Beat {
  const four = s.chapters.find((c): c is ChapterFourRecord => c.chapter === 4);
  const field = four?.field ?? 'held';
  if (r.ending === 'given') {
    const lines = ['On Gråslätten it began in the middle rows. Somebody sat down. Then all of them did, and they were a hundred and thirty years old.', 'They talked until the morning. They had such a lot to tell.'];
    lines.push('One of them is still standing. There wasn\'t anything to give back to him. Somebody has done up his top button.');
    return { picture: 'rowsAwake', lines };
  }
  const washed = s.npcs.ansgar.hollowed || r.came.includes('ansgar');
  const lines: string[] = {
    shared: ['On Gråslätten they are washing them still, on both sides.', 'There is a third list now, with the names that are missing. It is getting shorter.'],
    ended: ['On Gråslätten they lay down, all the rows, one after the other, like grass.', 'Both sides are digging. It will take all spring. They have begun in the middle.'],
    walked: ['On Gråslätten they lay down, all the rows, one after the other, like grass.', 'Nobody knows why it was just then. They are digging, on both sides.'],
    given: [],
    taken: [],
  }[r.ending];
  if (r.ending === 'shared') lines.push(washed ? 'On Thursdays a girl goes up to the hut with a basin.' : 'On Thursdays Ansgar washes Jon.');
  return { picture: 'theField', field: r.ending === 'shared' ? field : 'war', lines };
}

function kronvall(r: ChapterFiveRecord): Beat {
  const lines = {
    given: ['In Kronvall it is noisy. People are crying in the street, and shouting, and looking for their shoes.', 'Somebody has slammed a door. Everyone stopped to listen. Somebody slammed another one.', 'There are some who wish that they had been left alone. They say so.'],
    shared: ['In Kronvall there are fewer lamps than there were. Somebody has to remember to light them.', r.lilja === 'stays' ? 'In the children\'s house a girl has been given the matches. She takes it very seriously.' : 'The bread is uneven. They argue about which is the best.'],
    ended: ['In Kronvall they are sitting where they sat. There is no light in any window.', 'After three days somebody comes over the plain with a sled, and blankets. Then somebody else.'],
    walked: ['In Kronvall there is no light in any window.', 'You don\'t know that. You had already got out on the plain, and you never turned round again.'],
    taken: [],
  }[r.ending];
  return { picture: 'kronStreet', lamps: { given: 0.7, shared: 0.4, ended: 0, walked: 0, taken: 1 }[r.ending], lines };
}

/** Her own page. Giving back takes what others gave her, so there is less of it. */
function page(r: ChapterFiveRecord): Beat {
  const lines: string[] = [];
  const gave = r.gave.filter((id) => !r.hollowed.includes(id));
  if (r.ending === 'given') {
    if (gave.length) lines.push(`${list(gave.map(name))} gave you something once. You remember that they did. You don't remember what.`);
    lines.push('You look at your hands. They can do what other people\'s hands can do.');
  } else if (gave.length) lines.push(`You still have what ${list(gave.map(name))} gave you.`);
  if (r.hollowed.length) lines.push(r.ending === 'given' ? `${list(r.hollowed.map(name))} ${r.hollowed.length === 1 ? 'is' : 'are'} awake, and ${r.hollowed.length === 1 ? 'remembers' : 'remember'} you.` : `${list(r.hollowed.map(name))} ${r.hollowed.length === 1 ? 'is' : 'are'} sitting where you left them.`);
  if (r.wants.length) lines.push(`${list(r.wants.map(name))} ${r.wants.length === 1 ? 'is' : 'are'} waiting for you to want something.`);
  if (r.arms) lines.push(`${r.arms === 1 ? 'Somebody' : 'Some people'} in Kronvall ${r.arms === 1 ? 'has' : 'have'} an arm in a sling.`);
  if (r.burned.length) lines.push(`The pages are blank where ${list(r.burned.map((id) => KEEPSAKES.find((k) => k.id === id)!.title.toLowerCase()))} ${r.burned.length === 1 ? 'was' : 'were'}.`);
  if (lines.length === 0) lines.push('There is nothing written on the last page. There is room.');
  return { picture: 'ledger', lines };
}

function homeward(r: ChapterFiveRecord): Beat {
  const coat = !r.burned.includes('coat');
  const words: Partial<Record<ChapterFiveRecord['lilja'], string[]>> = {
    reminded: ['You walk home. There are two of you.', 'She asks if it is far. She asks that eleven times.'],
    angry: ['You walk home. There are two of you.', 'She doesn\'t speak to you until Runhem. Then she doesn\'t stop.'],
    follows: ['You walk home. There are two of you.', 'She walks a little way behind. On the third day she walks beside you.'],
    wants: ['You walk home. There are two of you.', 'She walks exactly as fast as you do.'],
    stays: ['You walk home. You turn round once, on the plain.', 'Somebody is standing by the gate, waving, with one red mitten and one orange.'],
    hollow: r.ending === 'given' ? ['You walk home. There are two of you.', 'She is awake. She hasn\'t said anything yet.'] : ['You walk home.', 'She is sitting by the stove, in the best place. Somebody has said that they will see to her hair.'],
  };
  return { picture: 'greyPlain', coat, lines: words[r.lilja] ?? ['You walk home.', 'There was somebody you didn\'t say goodbye to. You think about it at every pole.'] };
}

/** If she takes her place: quicker and quicker, and less in each picture. Then the words the game began with. */
function herPlace(s: State, r: ChapterFiveRecord): Beat[] {
  const known = !r.burned.includes('name');
  const hollow = s.npcs.torvald.hollowed;
  return [
    { picture: 'kronStreet', lamps: 1, lines: ['The lamps come on.', 'The lower town first, and then the bread quarter, house by house, and the ledgers, and the children. There are so many of them. You can feel every one.', 'Nobody is cold.'] },
    { picture: 'nets', lines: ['In Kallsjö the nets are full.', 'They are full the next day, too.'] },
    { picture: 'damHolds', lines: [r.dam === 'gone' ? 'In Järnfors there is a dam again. Nobody had to carry a stone.' : 'In Järnfors the dam is whole.', 'You build another one, in case.'], secs: 9 },
    { picture: 'barley', lines: ['On Gråslätten there is barley where the rows were.', 'It is very even.'], secs: 7.5 },
    { picture: 'village', lines: ['The Reeve comes, and asks for so little.'], secs: 5 },
    { picture: 'nets', lines: ['The nets are full.'], secs: 3.6 },
    { picture: 'barley', lines: ['Everyone is glad.'], secs: 3 },
    { picture: 'kronStreet', lamps: 1, lines: ['Everyone.'], secs: 2.6 },
    { picture: 'throne', lamps: 1, sits: 'signe', coat: !r.burned.includes('coat'), lines: ['Somebody comes in to do your hands. They get so dry.'] },
    { picture: 'nightLake', lines: ['Kallsjö.', 'The lake froze before the first snow this year, and it will not let go until spring.'] },
    { picture: 'bedtime', lines: [
      `${hollow ? 'Somebody' : 'An old man'} is sitting on the edge of a bed. "...and the children were starving," ${hollow ? 'they say' : 'he says'}. "And then she walked out on the ice, all by herself, ${known ? 'Saint Signe' : 'the saint. I\'ve forgotten what she was called'}. And in the morning the nets were full."`,
      'The girl in the bed thinks about that.',
      '"Was she ever little?"',
    ] },
  ];
}
