// What the mornings on Gråslätten are like, and what is told when the field has
// been decided (docs/chapter-4-graslatten.md). ALL TEXT IS A FIRST DRAFT by
// Claude, for Daniel to rewrite.

/** By the day it is. `shunned`: when somebody here has seen her empty a person. */
export const MORNINGS: Record<number, { title: string; text: string; shunned?: string }> = {
  2: { title: 'The second day', text: 'There are more of them outside than yesterday. They have talked to each other. In the night, somebody has burned a coat out by the rows.', shunned: 'There is nobody outside. In the night, somebody has burned a coat out by the rows.' },
  3: { title: 'The third day', text: 'They were here before you woke. Nobody crosses the rows any more: there are fences across both the paths. And somebody has come up the road from the south.', shunned: 'There is nobody outside. There are fences across both the paths, and nobody crosses the rows any more.' },
  4: { title: 'The fourth day', text: 'Nobody has any trouble today. They are busy. On both sides one can hear whetstones, and out by the paths the trestles are full.' },
  5: { title: 'The fifth morning', text: 'It is quiet. It is just before dawn, and all the doors are open, in both villages. They are standing on the field, north of the hut, with the rows round them.' },
};

export const FIELD_ENDS: Record<'thankful' | 'shared' | 'east' | 'west' | 'held' | 'stopped' | 'war', { title: string; text: string }> = {
  thankful: { title: 'Peace', text: 'Nobody was hurt. They have put everything they carried in one heap, and are taking down the fences together. The road north is open.' },
  shared: { title: 'Odd days and even', text: 'They are to share the middle rows, and there is a great deal of disagreement about how. The road north is open.' },
  east: { title: 'Östanrad\'s rows', text: 'It didn\'t take long. Some of those in the rows went over, and are to be stood up again. On the road north there are people walking, without much to carry. The road is open to you, too.' },
  west: { title: 'Västanrad\'s rows', text: 'It didn\'t take long. Some of those in the rows went over, and are to be stood up again. On the road north there are people walking, without much to carry. The road is open to you, too.' },
  held: { title: 'Too tired', text: 'Nobody has decided anything. They were only too tired to begin, and tomorrow they will feel silly. The road north is open.' },
  stopped: { title: 'Enough of them', text: 'Half of them had had enough, and the others saw it. They are going about in the rows now, and standing people up. The road north is open.' },
  war: { title: 'What there was between them', text: 'It is over. One can\'t see which side it was that won. Many of those who stood there for a hundred years are lying down, and among them lie others, who didn\'t stand there yesterday. The road north is open.' },
};
