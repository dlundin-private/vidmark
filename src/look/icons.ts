// The small line drawings on buttons, drawn in a 24 × 24 square. The same
// wherever magic is used: One Night and the game.

export type CraftIcon = 'strengthen' | 'weaken' | 'push' | 'mend';

/** Each kind of Craft has its own colour, on its button and out on the ice. */
export const CRAFT: Record<CraftIcon, { colour: string; icon: string }> = {
  strengthen: { colour: '#82e1ff', icon: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5 12 7l2.5-2.5M9.5 19.5 12 17l2.5 2.5"/>' },
  weaken: { colour: '#ff8a70', icon: '<path d="m13 2-3 7 4 2-5 5 2 1-2 5M10 9 4 7M14 11l6-3M9 16l-5 2M11 17l6 3"/>' },
  push: { colour: '#f0f3f8', icon: '<path d="M3 12h13M12 6l6 6-6 6M21 5v14"/>' },
  mend: { colour: '#ffcd6e', icon: '<path d="M12 21c-4 0-6-2.6-6-5.6 0-4 4-5.4 4.4-10.4 3.600 1.500 7.600 5.900 7.600 10.400 0 3-2 5.600-6 5.600ZM12 21c-1.500 0-2.300-1.200-2.300-2.500 0-1.700 1.600-2.500 2.300-4.200.7 1.700 2.300 2.500 2.300 4.200 0 1.300-.8 2.500-2.300 2.500Z"/>' },
};

/** Kin: the living. */
export const KIN: Record<'bolster' | 'calm' | 'heal' | 'sense', { colour: string; icon: string }> = {
  bolster: { colour: '#f2b8a0', icon: '<circle cx="12" cy="5" r="2.6"/><path d="M12 8v7M7 21l5-6 5 6M5 12c2-2.600 4.500-3.400 7-3.400s5 .8 7 3.400"/>' },
  calm: { colour: '#a8d8c0', icon: '<path d="M3 9c3-3 6-3 9 0s6 3 9 0M3 15c3-3 6-3 9 0s6 3 9 0"/>' },
  heal: { colour: '#f58fa8', icon: '<path d="M12 20s-7.500-4.600-7.500-10A4.200 4.200 0 0 1 12 7.400 4.200 4.200 0 0 1 19.500 10C19.500 15.400 12 20 12 20ZM9 12.500h6M12 9.500v6"/>' },
  sense: { colour: '#c9b4f4', icon: '<path d="M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="2.800"/>' },
};

/** Thought: the mind. */
export const THOUGHT: Record<'send' | 'frighten' | 'read' | 'remind', { colour: string; icon: string }> = {
  send: { colour: '#b7c4ff', icon: '<path d="M4 12a4 4 0 0 1 4-4M4 12a4 4 0 0 0 4 4M12 7c2 3 2 7 0 10M16 5c3 4 3 10 0 14"/><circle cx="8" cy="12" r="1.200"/>' },
  frighten: { colour: '#d79bff', icon: '<path d="M12 3c-4.500 0-7 3.200-7 7v11l2.800-2.200L10.200 21 12 19l1.800 2 2.400-2.200L19 21V10c0-3.800-2.500-7-7-7ZM9.500 10v1.500M14.500 10v1.500"/>' },
  read: { colour: '#8fdcd8', icon: '<path d="M4 6h16v10h-8l-4 4v-4H4ZM8 11h.01M12 11h.01M16 11h.01"/>' },
  remind: { colour: '#f1d58a', icon: '<path d="M5 12a7 7 0 1 1 2 5M5 12l-2.500-2.500M5 12l3-2M12 8v4.500l3 1.800"/>' },
};

export const svg = (d: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

/** Her Keepsakes, as small charms. */
export const CHARM: Record<string, string> = {
  swim: '<path d="M3 17c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0M3 21c2-1.600 4-1.600 6 0s4 1.600 6 0 4-1.600 6 0M7 13l5-5 3 3 3-1"/><circle cx="16.500" cy="5" r="2"/>',
  coat: '<path d="M9 3 5 6l-2 8 3 1v6h12v-6l3-1-2-8-4-3-3 3ZM12 6v15"/>',
  story: '<path d="M12 6c-2-1.700-5-2-9-2v14c4 0 7 .3 9 2 2-1.700 5-2 9-2V4c-4 0-7 .3-9 2ZM12 6v14"/>',
  shame: '<path d="M2 12c3-5 6.500-7 10-7s7 2 10 7c-3 5-6.500 7-10 7s-7-2-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  whyYouLeft: '<path d="M4 21c2-5 6-5 8-9s1-6 4-9M13 3h4v4"/><path d="M9 21c1.500-2.500 4-3 5.500-5"/>',
  name: '<path d="M4 19c4-2 9-9 10-13 .5-2-1.500-2.500-2.500-.5C9.500 9.500 9 15 11 16.500c2 1 4-2 5-4 0 2 1 3.500 4 2.500M4 21h16"/>',
};
