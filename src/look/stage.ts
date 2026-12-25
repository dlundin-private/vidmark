/** Sizes the two canvases to the window. `quality` (0..1) draws the ground softer, for slow devices. */
export function fitCanvases(ground: HTMLCanvasElement, figures: HTMLCanvasElement, quality: number): void {
  const dpr = Math.min(2, devicePixelRatio || 1);
  figures.width = Math.round(innerWidth * dpr);
  figures.height = Math.round(innerHeight * dpr);
  // The ground is soft enough to draw at a lower resolution: phones stay cool.
  const k = Math.min(1.25, dpr, 1300 / Math.max(innerWidth, innerHeight)) * quality;
  ground.width = Math.round(innerWidth * k);
  ground.height = Math.round(innerHeight * k);
}
