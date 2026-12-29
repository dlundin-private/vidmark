# The first version

Vidmark was first built as isometric pixel art in [Phaser](https://phaser.io/): chapters 1 and 2, walked tile by tile, with a turn-based wolf fight. On 29 December 2026 it was removed from the working tree ([issue 8](https://github.com/dlundin-private/vidmark/issues/8)). It is kept in git history, whole and playable.

## Why it was replaced

Daniel liked the story but did not want to play his own game. Three things were behind that:

- **The view.** He called the isometric view a poor decision.
- **The distances.** Kallsjö was 256 × 256 tiles, and most of the time went to walking.
- **The pace.** Fights and magic were menus and turns.

The prototype [One Night](one-night.md) tried the opposite, and he wanted to go again. The game was then moved to that look in eight steps ([new-look.md](new-look.md)). Story, dialogue, quests, saves and the rules of magic came along.

## How to get it back

| Tag | What it is |
| --- | --- |
| [`first-version-final`](https://github.com/dlundin-private/vidmark/tree/first-version-final) | Its last state, side by side with the new game. Use this one |
| [`isometric-v1`](https://github.com/dlundin-private/vidmark/tree/isometric-v1) | Before the new look was begun. Halvar's relief cut can't be opened here: a mistake in the dialogue, fixed later |

To play it:

```bash
git checkout first-version-final
npm ci
npm run dev       # then open /classic.html at the address shown
git checkout main # and back again
```

To look at one file without leaving `main`: `git show first-version-final:src/scenes/WorldScene.ts`.

How it was played, with controls, fight rules and how the art was made, is in [its guide](https://github.com/dlundin-private/vidmark/blob/first-version-final/docs/classic.md). What the guide says about quests, asking and taking, and how the village changes still holds for the game today.

To undo the removal, revert its merge commit: `git revert -m 1 <merge commit>` ("Remove the first version").

## What was removed

| What | Where it was |
| --- | --- |
| The page | `classic.html` (the address now leads to the front page) |
| The game | `src/main.ts`, `src/game.ts`, `src/pixelScale.ts`, and in `src/scenes/`: the world, the fight, the films, the buttons and the debug panel |
| The view | `src/iso/`: tiles to screen and back, depth, culling |
| Turn-based fights | `src/systems/combat.ts` |
| Live tuning, used by the debug panel | `src/systems/tuning.ts` |
| Pixel art | `assets/sprites/`, and `scripts/generate-placeholders.mjs` that drew it |
| The larger maps | `assets/maps/kallsjo.json` and `jarnfors.json`, and the scripts that made them |
| The engine | the `phaser` package |

The debug panel has no replacement. It could jump to chapter 2, change tuning values while playing, and reveal *Your name*.

## What is still here because of it

Someone may still have a game from it in their browser, so **its saves can be carried on from**: the start card and the menu offer it when there is one. The save is read, never changed.

| File | What it is for |
| --- | --- |
| `src/kallsjo/carry.ts`, `saves.ts` | Reading such a save, and moving it onto today's maps |
| `content/data/kallsjo-was.ts`, `jarnfors-was.ts` | Where things stood on the larger maps. Never change these numbers |
| `assets/maps/first-version.json` | What the larger maps held, for the tests of the above and for the map scripts, which take the things' ids from it |
| `assets/maps/tiles.png` | Tile pictures for looking at the maps in Tiled. The game doesn't use it |
