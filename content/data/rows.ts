// The Hollows in the rows on Gråslätten who can be told apart. Signe has to
// have looked at them (the knot rank_<id>), and somebody has to have told her
// what it means; in whichever order it comes, she then knows a name.
// ALL OF IT IS A FIRST DRAFT by Claude: the names, and that there are twelve.

export type RowId = 'erik' | 'anders' | 'olof' | 'jons' | 'tore' | 'germund' | 'hemming' | 'sigrid' | 'halvard' | 'truls' | 'rasmus' | 'bjorn';

export interface RowDef {
  id: RowId;
  name: string;
  /** What she works out, when both halves have come together. */
  known: string;
}

export const ROWS: readonly RowDef[] = [
  { id: 'erik', name: 'Erik', known: "The brass buckle, with an E on it. Gunnel's man and Birger's man are the same man. He had a daughter in Östanrad, and a son in Västanrad." },
  { id: 'anders', name: 'Anders', known: "The fish on his belt is the fish in Håkan's beams. Anders, who built that barn. His sister married into Västanrad." },
  { id: 'olof', name: 'Olof', known: "The cord round his wrist is a lambing cord. Olof, who sang to the ewes. Siv's people have the song. The sheep in Östanrad come from his." },
  { id: 'jons', name: 'Jöns', known: 'Red thread in the hem: the sisters\' great-grandmother sewed one in for the man she meant to have. Jöns. He was from the other side.' },
  { id: 'tore', name: 'Tore', known: 'He is the only one in his row without a helmet. It was in the well at Västanrad, with his name in it. Tore. The well was dug by both villages.' },
  { id: 'germund', name: 'Germund', known: "Two fingers gone on the left hand. Germund, whom Per and his brother both come from, one on each side." },
  { id: 'hemming', name: 'Hemming', known: 'Two left boots. Hemming, whom Lars washed for nine years, and then stopped. His other boots are in Östanrad. They have never known whose they were.' },
  { id: 'sigrid', name: 'Sigrid', known: 'A blue ribbon, plaited flat, as Tora plaits hers. Sigrid. There is a verse about her that is sung to cows in both villages.' },
  { id: 'halvard', name: 'Halvard', known: "Mats has the pattern of that collar from his grandfather, who had it from the man himself. Halvard. He cut coats for both armies." },
  { id: 'truls', name: 'Truls', known: "A white scarf, folded in seven. Sanna has folded it like that for eighty years. Truls. Her mother was from Östanrad, and he was hers." },
  { id: 'rasmus', name: 'Rasmus', known: 'He holds a slate. The one line in Elof\'s rhyme that Elof has not made up: Rasmus, who kept the roll, and wrote both sides of it.' },
  { id: 'bjorn', name: 'Björn', known: "Half a wooden spoon in his belt. The other half is in Ansgar's hut. Björn, who shared his bowl with Jon, the last evening, and was from the other army." },
];

export function rowDef(id: string): RowDef {
  const def = ROWS.find((r) => r.id === id);
  if (!def) throw new Error(`Nobody in the rows is "${id}"`);
  return def;
}
