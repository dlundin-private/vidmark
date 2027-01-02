import type { Quarter } from '../../src/systems/quarters';

/** What Signe sees in the morning, when another quarter has gone dark. */
export const LAMPS_OUT: Record<Quarter, string> = {
  lower: 'You wake, and the window is dark. In the night the lamps have gone out in the whole lower town. Further up they are still lit.',
  bread: 'You wake. Up the hill, on the side where they bake, there is no light in any window now, and nothing smells of bread.',
  ledger: 'You wake. The ledger houses have gone dark as well. Above them the children still have their lamps.',
  children: "You wake. There isn't a lamp lit in Kronvall.",
};
