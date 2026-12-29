import type { NpcId } from './npcs';

// What can be heard in Runhem's hall in the evenings (docs/chapter-3-runhem.md,
// step 3), in the order each of them tells it. The telling itself is in
// content/ink/evenings.ink; this is what stays with Signe, and what she can
// call with at night. The journal does not say which of it calls whom.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

export interface Heard {
  id: string;
  from: NpcId;
  text: string;
  /** Whom this turns round, out on the moor (step 4). */
  calls?: NpcId;
  /** It is the memory they give as an Offering: once given it is not theirs to tell, and does not call them. */
  given?: true;
}

export const HEARD: readonly Heard[] = [
  { id: 'saint', from: 'ylva', text: 'The saint sat in this hall, and the man who kept it gave her everything he knew of people. "It ends there."' },
  { id: 'tove', from: 'ylva', calls: 'ylva', given: true, text: 'Tove laughed with her mouth full. The last thing Ylva said to her was: "Eat your supper."' },
  { id: 'mother', from: 'ragna', text: 'Her mother gave her the law, all four evenings of it. Then she asked whose house this was.' },
  { id: 'line', from: 'ragna', calls: 'ragna', given: true, text: '"A wall stands where it stood." Ragna made that line herself, so that Elin could keep a field.' },
  { id: 'count', from: 'eskil', calls: 'eskil', given: true, text: 'He was lost in the snow, and found a pole, and said: one. "What comes after seven?"' },
  { id: 'old_law', from: 'eskil', text: 'He knows the law about the well as it was last year. It was another law. He has not told anyone.' },
  // Sten is called by the eleventh name, and that is not to be had by listening (step 6).
  { id: 'names', from: 'sten', text: 'Ten names, and Vidar, who has no stone. And then the whole hall answered: "And one more."' },
  { id: 'lantern', from: 'sten', text: 'When he dug the last grave, someone held the lantern for him, and could not hold it still.' },
  { id: 'goat_call', from: 'hedda', calls: 'hedda', given: true, text: 'Two notes, the second one higher. It brought the goats home, and a boy running in front of them.' },
  { id: 'called', from: 'hedda', text: 'She heard her son call for her from the tarn. Nils was nearer, and says that he never said a word.' },
  { id: 'feet', from: 'nils', calls: 'nils', text: '"He said that his feet were cold."' },
];
