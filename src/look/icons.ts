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

export const svg = (d: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
