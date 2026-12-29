import type { NpcId } from './npcs';

// What can be heard in Runhem's hall in the evenings (docs/chapter-3-runhem.md,
// step 3), in the order each of them tells it. The telling itself is in
// content/ink/evenings.ink; this is what stays with Signe, and what she can
// call with at night. The journal does not say which of it calls whom.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

export interface Heard {
  id: string;
  from: NpcId;
  /** The same in a few words, as a road-pole says it (step 8). */
  says: string;
  text: string;
  /** Whom this turns round, out on the moor (step 4). */
  calls?: NpcId;
  /** It is the memory they give as an Offering: once given it is not theirs to tell, and does not call them. */
  given?: true;
  /** Nobody tells it in the evening: she finds it out by day (content/ink/runhem-quests.ink). */
  found?: true;
}

export const HEARD: readonly Heard[] = [
  { id: 'saint', says: "“It ends there.”", from: 'ylva', text: 'The saint sat in this hall, and the man who kept it gave her everything he knew of people. "It ends there."' },
  { id: 'tove', says: "“Eat your supper.”", from: 'ylva', calls: 'ylva', given: true, text: 'Tove laughed with her mouth full. The last thing Ylva said to her was: "Eat your supper."' },
  { id: 'mother', says: "“Whose house is this?”", from: 'ragna', text: 'Her mother gave her the law, all four evenings of it. Then she asked whose house this was.' },
  { id: 'line', says: "“A wall stands where it stood.”", from: 'ragna', calls: 'ragna', given: true, text: '"A wall stands where it stood." Ragna made that line herself, so that Elin could keep a field.' },
  { id: 'count', says: "“What comes after seven?”", from: 'eskil', calls: 'eskil', given: true, text: 'He was lost in the snow, and found a pole, and said: one. "What comes after seven?"' },
  { id: 'old_law', says: "“The well belongs to both.”", from: 'eskil', text: 'He knows the law about the well as it was last year. It was another law. He has not told anyone.' },
  { id: 'names', says: "“And one more.”", from: 'sten', text: 'Ten names, and Vidar, who has no stone. And then the whole hall answered: "And one more."' },
  { id: 'lantern', says: "“Hold the light still.”", from: 'sten', text: 'When he dug the last grave, someone held the lantern for him, and could not hold it still.' },
  { id: 'disa', says: "“Disa.”", from: 'ylva', calls: 'sten', found: true, text: 'Disa, eight. She got off the sled and walked home, as far as the cairn. Hers is the last grave.' },
  { id: 'anna', says: "“Anna.”", from: 'sten', found: true, text: '"Anna." You made her up, and he thanked you for it.' },
  { id: 'goat_call', says: "Two notes, one higher", from: 'hedda', calls: 'hedda', given: true, text: 'Two notes, the second one higher. It brought the goats home, and a boy running in front of them.' },
  { id: 'called', says: "“Mother!”", from: 'hedda', text: 'She heard her son call for her from the tarn. Nils was nearer, and says that he never said a word.' },
  { id: 'feet', says: "“My feet are cold.”", from: 'nils', calls: 'nils', text: '"He said that his feet were cold."' },
];
