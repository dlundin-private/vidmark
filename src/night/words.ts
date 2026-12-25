import type { Cause, Keepsake, Night } from './sim';

// Every word in the prototype. ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

export const KEEPSAKES: Record<Keepsake, { title: string; memory: string }> = {
  swim: { title: 'The swim', memory: 'You held her up in the lake until she stopped sinking. "Now you," she said. "I won\'t let go."' },
  coat: { title: 'The coat', memory: 'A stranger put it round you one winter, and walked on into the snow without it.' },
  story: { title: 'The story', memory: '"Stay where the ice is white," your father said, every night, before the saint came into it.' },
  shame: { title: 'The shame', memory: 'You heard it coming, that time. You ran, and did not shout a warning. You have listened ever since.' },
};

export const LINES = {
  start: 'Lilja went out on the ice. She isn\'t back.',
  dark: 'Father\'s story: stay where the ice is white.',
  water: 'Open water. Strengthen it, or push something in.',
  brazier: 'A cold brazier. Mend it.',
  wolves: 'Something is keeping pace with you.',
  fish: 'Fish. They forget about you.',
  drown: 'It went through where you went over.',
  crate: 'It hit the crate, not you.',
  mendWater: 'Mend closes cracks. It takes Strengthen to turn water to ice.',
  wasted: 'There is nothing there for that to work on.',
  nopower: 'Nothing left in you. A fire gives a little back. A memory gives a lot.',
  cold: 'You can\'t feel your hands.',
  swim: 'Swim for the edge. The cold is quicker than you are.',
  gives: 'Black water in the cracks. That ice won\'t bear you again.',
  firedies: 'The brazier goes out behind you.',
  foundKnown: '"I knew you\'d come." The ice groans, a long way off.',
  foundStranger: 'A child, blue with cold. She holds out her arms to you. The ice groans, a long way off.',
  left: 'She has stopped at the water. She needs ice to cross.',
  maren: 'Someone is walking beside you. Chapped hands. She doesn\'t say anything. She keeps walking, so you do.',
  route: 'Spruce sprigs. You put your feet down without looking.',
  father: 'Fire, out by the wreck. He came.',
  noFire: 'There is no light behind you. Nobody is minding the fire.',
  takeWolf: 'Hunger, cold, the pack. It pours into you, and leaves less room for the rest.',
  takeLilja: 'It is all yours: every winter she had. She takes your hand, because it is there.',
};

export const BURNED = 'It goes up like paper, and you are strong with it. What was it?';

export const DEATHS: Record<Cause, string> = {
  cold: 'You sit down in the snow, only for a moment.',
  icewater: 'After a while the water stops being cold.',
  water: 'The black water closes over you. You don\'t know what to do with your arms.',
  wolves: 'They were only hungry.',
  lilja: 'She doesn\'t get up again.',
};

/** How the night ended, for the person she is by then. */
export function ending(n: Night, fatherIsHere = true): { title: string; lines: string[] } {
  const lines: string[] = [];
  let title = 'You brought her home';
  if (n.lilja.hollow) {
    title = 'Someone came home';
    lines.push('She stands by the fire where you put her, and looks at it, and at nothing.');
  } else if (!n.kept.has('swim')) {
    title = 'You brought a child home';
    lines.push('She won\'t let go of your sleeve. You wonder whose she is, and who will come for her.');
  } else lines.push('She is asleep before her boots are off. She says your name once, as if to check.');
  if (!n.kept.has('coat')) lines.push('There is a hook by the door with nothing on it. You keep looking at it.');
  if (!n.kept.has('story') && fatherIsHere) lines.push('Father starts the old story. You have never heard it before.');
  if (!n.kept.has('shame')) lines.push('You feel light. You can\'t think of one thing you have ever done wrong.');
  if (n.echoes - n.prep.echoes > (n.lilja.hollow ? 1 : 0)) lines.push('When you close your eyes, something in you is still running with the pack.');
  if (n.kept.size === 4 && n.echoes === 0) lines.push('You are cold and sore, and all of you is here.');
  return { title, lines };
}
