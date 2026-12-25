import { type Aftermath, type Evening, type Help, type Who } from './village';

// What people say in the evening and in the morning. Cut down from the main
// game's dialogue (content/ink/people), so that nobody keeps her more than a
// few lines. ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

export const NAMES: Record<Who, string> = { torvald: 'Torvald', ebbe: 'Ebbe', hermit: 'The hermit', gerda: 'Old Gerda', olle: 'Reeve Olle' };

export interface Offer {
  label: string;
  /** What they do or say. */
  said: string[];
  /** What it means for tonight. */
  means: string;
}

interface Person {
  /** Before she asks. */
  hello: string;
  ask: string;
  /** What they say when asked; then she picks one of two. */
  answer: string[];
  gift: Offer;
  small: Offer;
  /** Spoken to again. */
  after: Record<Help, string>;
  /** When the village knows what she did. */
  knows: string;
  /** What she has when she has taken everything. */
  taken: string;
}

/** Said when it is too dark to ask anyone anything. */
export const NO_LIGHT = 'There is no more light to spend on talking.';

export const TALK: Record<Who, Person> = {
  torvald: {
    hello: '"She\'ll be past the reeds again. I told her. You told her."',
    ask: 'Come with me, Father',
    answer: ['"These legs?" He looks at the lake. "I\'d slow you down until I went through."', '"I can sit up and keep the fire high, so you leave warm. Or I can take fire out as far as I dare, and be there when you turn for home."'],
    gift: { label: 'Meet us out there', said: ['He is already looking for his ice-staff. His hands aren\'t steady.', '"As far as the wreck. You bring her that far."'], means: 'When you have found Lilja, he will be waiting on the ice with a fire.' },
    small: { label: 'Keep the fire high', said: ['He puts on the good birch, the wood he was saving.', '"Stand here a moment. There. Take that with you."'], means: 'You set out with 2 extra Power.' },
    after: { gift: '"As far as the wreck," he says. "I\'ll be there."', small: '"Go on. It\'ll be burning when you\'re back. Both of you."' },
    knows: 'He doesn\'t ask if it\'s true. He looks at the fire. "Bring your sister home," he says.',
    taken: 'Thirty years on this ice pour into you, and you as a baby, and you as a girl. The ice will bear you longer. Nobody is minding the fire.',
  },
  ebbe: {
    hello: '"Forty winters I\'ve mended nets. This autumn the Tithe came, and now my hands don\'t know the knot."',
    ask: 'I need help on the ice',
    answer: ['"I\'ve fish left. The wolves would thank you for it."', '"Or there\'s the one thing they didn\'t find. My wife on the jetty, the first spring, laughing at my knots. If it\'s worth anything to you, I\'d give it."'],
    gift: { label: 'Take the memory', said: ['He closes his eyes. When he opens them he looks puzzled, like a man who walked into a room and forgot why.', '"There. Done. I think."'], means: 'You can hold 2 more Power.' },
    small: { label: 'Just the fish', said: ['He looks relieved, and then ashamed of it.', '"I\'ll set it out by the first water. Go round while they eat."'], means: 'There is fish for the wolves, out by the first water.' },
    after: { gift: '"Strange. I keep thinking someone used to sit with me while I worked."', small: '"It\'s out there. Don\'t stop to look at them."' },
    knows: '"They\'re saying it was you. I don\'t want to believe it. So don\'t tell me."',
    taken: 'Forty winters of knots, all in your hands. Mending will cost you nothing tonight.',
  },
  hermit: {
    hello: '"I only came in for the fire. Nobody talks to me unless they want something."',
    ask: 'Is there a safe way across?',
    answer: ['"There was. I had all of it once. The Tithe-men left me the first water, and I can\'t find the rest."', '"I can give you that much, and then it\'s yours and not mine. Or there are some old crates of mine out there. Push them in. Step on them. Nobody has to forget anything."'],
    gift: { label: 'Take the way', said: ['He closes his eyes. Then he looks out at the lake as if it were any lake.', 'You know it now, every step: east of the wreck, where it\'s thick.'], means: 'You will see spruce sprigs marking a way over the first water.' },
    small: { label: 'The crates will do', said: ['"Good," he says, and holds his hands out to the fire again.', '"It\'s kept me company, that bit of ice."'], means: 'Three crates stand ready at the first water.' },
    after: { gift: '"Somebody asked me about the ice once. Can\'t think what I told them."', small: '"Still here? The crates won\'t push themselves."' },
    knows: '"Word reached me before you did. Stay on your side of the fire."',
    taken: 'Fifty winters alone, and the whole way across, even the parts he had lost. They were still in there.',
  },
  gerda: {
    hello: '"Come closer, my eyes are worse than my ears. Is it the little one?"',
    ask: 'How did Maren cross, that winter?',
    answer: ['"Cold, like anyone. My grandmother knew her. A skinny girl with chapped hands, who went back out when she should have died."', '"I\'m the last who has that Maren. Take her with you. Or take my shawl, and let me keep her."'],
    gift: { label: 'Take Maren', said: ['She closes her eyes. When she opens them she looks at the statue on the shore as if it were only a statue.', '"There. Now, what were we talking about?"'], means: 'Once tonight, when the cold would have you, someone will walk beside you.' },
    small: { label: 'Take the shawl', said: ['It smells of smoke and wool fat. She ties it on you herself, too tight.', '"It wants bringing back."'], means: 'The cold will be slower tonight.' },
    after: { gift: '"Maren? A saint. A statue on the shore. What more is there to say about her?"', small: '"Tighter than that. Tie it like you mean it."' },
    knows: '"I know what you did. Sit, if you must. Don\'t come near me."',
    taken: 'A whole old life, and inside it another one: a girl with chapped hands, walking. She will walk beside you once tonight.',
  },
  olle: {
    hello: 'He is counting names in his book, and finishes the line before he looks up. "I light the first brazier. That is what the ledger pays for."',
    ask: 'Light them all tonight',
    answer: ['"She was here this afternoon. She can read, your sister. She saw which name is next." He doesn\'t look at you.', '"There is oil for all of them, and it is counted. I could write that it was lent. To someone who will pay for it. Someone other than her."'],
    gift: { label: 'Write my name', said: ['He writes it slowly, in a good hand, and draws a line through the other.', '"I\'m sorry for it," he says. "I am." Then he fetches the oil.'], means: 'All three braziers will be burning, for a long time.' },
    small: { label: 'Leave the book alone', said: ['He closes it. After a moment he puts something in your hand: a stub of candle, still warm.', '"That isn\'t in the ledger."'], means: 'He lights the first brazier, as he always does. Nothing more.' },
    after: { gift: '"They\'re being lit. Kronvall will send word in spring."', small: '"The first one is lit. That is what I can do."' },
    knows: '"You take without a ledger, girl. Kronvall will hear of it."',
    taken: 'Names. Hundreds of them, and what each one paid. You carry them all now. Tonight nobody lights the braziers.',
  },
};

export const BLANK: Record<Who, string> = {
  torvald: 'He sits where you left him. The fire is burning down, and he watches it do that.',
  ebbe: 'He is holding a net. He doesn\'t know what it is for.',
  hermit: 'He looks at the fire. It could be any fire.',
  gerda: 'Her hands lie open in her lap, the way you left them.',
  olle: 'The book has slid off his knee into the snow. He hasn\'t noticed.',
};

export const LEAVING = {
  hello: ['Lilja slides the whole way from the jetty and stops against your legs.', '"I\'m going out again. Just a bit further. Nobody counts anything out there."'],
  reeds: { label: 'Not past the reeds', said: '"You always say that," she says, and grins. "I\'ll shout, so you know where I am."' },
  find: { label: 'Go on. I\'ll come and find you', said: '"Promise?" She doesn\'t wait for the answer. She knows it.' },
};

export const EVENING = {
  late: 'An hour later she isn\'t back, and the light is going.',
  hint: 'You have light enough to ask for help three times. Or go now.',
  hours: ['It is dark. Go.', 'Light for one more.', 'Light for two more.'],
  taken: 'It is easier than it should be.',
  seen: 'Somewhere behind you, a door closes quickly.',
};

export const MORNING = {
  start: 'Morning. See how they are. Go home when you\'re ready.',
  ice: 'The lake is loud this morning, breaking up. Not today.',
};

/** What an Echo says out on the ice. */
export const ECHOES: Record<Who, string[]> = {
  torvald: ['There\'s my girl. There\'s my girl. There\'s my girl.', 'Stay where the ice is white.'],
  ebbe: ['Over, under, pull. Over, under, pull.', 'She used to laugh at my knots. Who did?'],
  hermit: ['Thick on the east side. Always the east side.', 'Fifty winters alone, and now I\'m never alone.'],
  gerda: ['Is it the little one? Is it the little one?', 'Come closer. My eyes are worse than my ears.'],
  olle: ['The ledger says. The ledger says.', 'One name more. There is always one name more.'],
};

export interface Said {
  lines: string[];
  /** Something she can say back, and what comes of it. */
  reply?: { label: string; said: string };
}

/** "The hermit" only at the start of a sentence. */
function naming(line: string, name: string): string {
  return line.replace('{who}', /(^|[.?!>] |")\{who\}/.test(line) ? name : name.replace('The', 'the'));
}

/** How each of them is, the morning after. */
export function morningOf(who: Who, a: Aftermath): Said {
  const { evening: e, night: n } = a;
  if (e.taken.has(who)) return { lines: [BLANK_MORNING[who]] };
  const help = e.helped.get(who);
  const lines: string[] = [];
  if (e.seen !== null) lines.push(naming(SEEN[who], NAMES[e.seen]));
  else if (e.taken.size > 0) lines.push(naming(UNSEEN[who], NAMES[[...e.taken][0]!]));
  switch (who) {
    case 'torvald':
      if (n.lilja.hollow) lines.push('"She doesn\'t know me," he says. "She looks at me the way she looks at the ice. What did she see out there?"');
      else if (!n.kept.has('swim')) {
        lines.push('"You carried her the last of the way," he says. "Your sister. You wouldn\'t put her down."');
        return { lines, reply: { label: 'I don\'t have a sister', said: 'He laughs. Then he looks at you, and stops.' } };
      } else if (!n.kept.has('story')) {
        lines.push('"I sang you the old story, coming in. You used to say it along with me." He waits. "You used to."');
        return { lines };
      } else if (!n.kept.has('coat')) lines.push('"Where\'s your coat?" He looks at the hook, and at you. "The red one. You sleep in it, girl."');
      else lines.push(help === 'gift' ? '"I heard you before I saw you," he says. He still has the ice-staff in his hand.' : '"Both of you," he says. "Both of you." He says it a few more times.');
      break;
    case 'ebbe':
      if (help === 'gift') {
        lines.push('"Slept badly. I kept listening for somebody to come in."');
        return { lines, reply: { label: 'Tell him about her', said: 'You tell him: the jetty, the spring, how she laughed. He listens politely. "She sounds nice," he says. "Was she from here?"' } };
      }
      lines.push(help === 'small' ? '"They ate it all, bones too. Good. Somebody should eat." He is turning the needle over. "She\'d have laughed at that, my wife."' : '"I heard you got her back. I\'d have helped, if you\'d asked. I\'m not sure with what."');
      break;
    case 'hermit':
      if (help === 'gift') {
        lines.push('He is standing at the edge of the snow. "Can a person walk on that?" he asks you.');
        return { lines, reply: { label: 'Tell him the way', said: 'East of the wreck, where it\'s thick. He nods slowly. "You must know this lake well," he says.' } };
      }
      lines.push(!n.kept.has('shame') ? '"You slept," he says. "I watched your window. You never sleep. What have you done with it?"' : help === 'small' ? '"Three good crates," he says. It\'s nearly a smile.' : '"You found your own way, then. That makes two of us."');
      break;
    case 'gerda':
      if (help === 'gift') {
        lines.push('"Somebody ought to clean that statue. Who is it meant to be?"');
        return { lines, reply: { label: 'Tell her who Maren was', said: 'Chapped hands. A little brother. She went back out. "What a sad story," says Gerda. "Did your grandmother tell you that?"' } };
      }
      if (n.echoes > e.taken.size) lines.push('"You smell of wolf," she says. "Not on your clothes."');
      else if (help === 'small') lines.push('"You brought it back." She holds the shawl to her face. "Now it smells of ice."');
      else lines.push('"My grandmother used to say the lake gives back what you went out for. It never says in what state."');
      break;
    case 'olle':
      lines.push(help === 'gift' ? 'He shows you the page. Your name, in a good hand. "Not before spring," he says. "I wrote that too. Not before spring."' : help === 'small' ? 'The book is shut. "She is home, I hear. I haven\'t written that down yet." He looks at the road. "I will have to."' : '"Home, both of you. Good." He turns a page. "Her name is still here. I didn\'t put it there. I only read them."');
      break;
  }
  return { lines };
}

const BLANK_MORNING: Record<Who, string> = {
  torvald: 'Someone has put a blanket round him. He has your eyes. He looks at you with them, and there is nobody there.',
  ebbe: 'Someone has put the net away, so he has nothing to hold. His fingers move anyway. Over, under, pull.',
  hermit: 'He sits where the fire was. He would have walked home by now, if he knew he had one.',
  gerda: 'Somebody has combed her hair. Somebody always will.',
  olle: 'The book is open in the snow, and the wind is turning the pages. The next name is still the next name.',
};

const SEEN: Record<Who, string> = {
  torvald: '"Is it true? About {who}?" He holds up a hand. "Don\'t answer me."',
  ebbe: '"I saw {who} this morning. I combed the snow out of the hair." He won\'t look at you.',
  hermit: '"I saw what\'s left of {who}. I\'ll be going back to my point."',
  gerda: '"I sat with {who} until it got light. Somebody should have to."',
  olle: '"I have written down {who}," he says. "And beside it I have written you."',
};

/** Someone was emptied, and nobody knows by whom. */
const UNSEEN: Record<Who, string> = {
  torvald: '"Something has happened to {who}. Stay close to the house today, both of you."',
  ebbe: '"{who} doesn\'t know me this morning. Who would do that to a person?"',
  hermit: '"Somebody has emptied {who}. And you were out all night, so you wouldn\'t know."',
  gerda: '"I sat with {who} until it got light. Somebody has to."',
  olle: '"Someone in Kallsjö is taking without a ledger," he says. "{who}. That isn\'t how it\'s done."',
};

/** Lilja, by the fire at home. */
export function morningLilja(a: Aftermath): Said {
  const { evening: e, night: n } = a;
  if (n.lilja.hollow) return { lines: ['She stands by the fire where you put her. When you take her hand she lets you, because it is there.'] };
  if (!n.kept.has('swim')) {
    return {
      lines: ['The child from the ice is wrapped in somebody\'s blanket. When she sees you her whole face changes.', '"Signe," she says. "It\'s me."'],
      reply: { label: 'Hello. Where are your people?', said: 'The smile stays on her face a moment too long, as if it doesn\'t know yet.' },
    };
  }
  const lines = [e.farewell === 'find' ? '"You said you\'d find me," says Lilja, into your side. "I told the wolves you would."' : '"I shouted," says Lilja. "The whole time. Did you hear me the whole time?"'];
  if (e.taken.has('torvald')) lines.push('"Papa won\'t talk to me. He just sits there. Did I do something?"');
  else if (e.helped.get('olle') === 'gift') lines.push('"Olle crossed my name out. I saw. Why is he so nice, all of a sudden?"');
  else if (!n.kept.has('coat')) lines.push('"You\'re shaking. Where\'s your coat? You always give me half your coat."');
  return { lines };
}

/** What the evening leaves behind, for the last page. */
export function eveningEnding(e: Evening): string[] {
  const out: string[] = [];
  const gave = [...e.helped].filter(([w, h]) => h === 'gift' && w !== 'torvald' && w !== 'olle' && !e.taken.has(w)).map(([w]) => NAMES[w]);
  if (gave.length > 0) out.push(`${list(gave)} gave you something, and ${gave.length === 1 ? 'doesn\'t' : 'don\'t'} know what. You do.`);
  if (e.taken.size > 0) out.push(`${list([...e.taken].map((w) => NAMES[w]))} ${e.taken.size === 1 ? 'is' : 'are'} still sitting there. ${e.seen ? 'Everyone knows.' : 'Nobody knows but you.'}`);
  if (e.helped.get('olle') === 'gift' && !e.taken.has('olle')) out.push('In spring they will send for you, and not for her.');
  return out;
}

function list(names: string[]): string {
  const n = names.map((s, i) => (i > 0 ? s.replace('The', 'the') : s));
  return n.length < 2 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} and ${n.at(-1)!}`;
}
