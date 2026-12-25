/**
 * The journal, the dialogue box and the other screens are shared by both
 * versions. Each brings the first version's style with it; the new game has
 * its own, in one stylesheet (src/kallsjo/screens.css), and says so on its page.
 */
export function dress(css: string): void {
  if (document.documentElement.dataset.look === 'new') return;
  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);
}
