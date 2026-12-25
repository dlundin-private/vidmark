import { defineConfig } from 'vitest/config';
import { ink } from './vite-plugin-ink.ts';

export default defineConfig({
  // Relative base so the build works from any path (e.g. GitHub Pages).
  base: './',
  plugins: [ink()],
  build: {
    // Keep sprites as files so pixel art is never re-encoded or inlined.
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
    // The game in its new look (docs/new-look.md), its first version (docs/classic.md),
    // the "One Night" prototype (docs/one-night.md), and the look by itself.
    // kallsjo.html only sends old links to the front page.
    rollupOptions: { input: { main: 'index.html', classic: 'classic.html', night: 'night.html', look: 'look.html', kallsjo: 'kallsjo.html' } },
  },
  test: {
    include: ['src/**/*.test.ts', 'content/**/*.test.ts'],
    environment: 'node',
    // The persistent module cache can't see Ink INCLUDEs, so edits to included
    // .ink files would run against a stale compile. Tests are fast without it.
    fsModuleCache: false,
  },
});
