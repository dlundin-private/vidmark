# CLAUDE.md — Vidmark (working title)

A single-player RPG where **magic is memory**, seen from above and drawn live. Every bit of power costs someone a piece of who they are, possibly the protagonist. This repo currently builds the **vertical slice**: one village in Kallsjö, playable from Signe's awakening to the ice road.

**Two versions live here.** The new look is the front page (`index.html`, `src/kallsjo/`) and is where work happens, one step at a time: `docs/new-look.md`. The first version, isometric pixel art in Phaser (`classic.html`, `docs/classic.md`), stays playable until the new one has caught up; don't build new things in it.

The full design lives in `docs/design.md` (exported from the design doc). Its isometric view, pixel art, Phaser and grid movement describe the first version; where they differ, `docs/new-look.md` holds. Read it before any design-related change. If code and design disagree, ask; don't silently pick one.

## Design pillars (never break these)

- **Magic is the moral core.** How Signe gains power (asking or taking) shapes the game. No karma meter, no "good/evil" UI.
- **Nothing is forced.** Every crisis has an alternative to hollowing, and every alternative costs something real. Failing is allowed and the game continues.
- **Consequences, not judgement.** The game never tells the player they were bad. They discover what they no longer have.
- **No fetch quests.** Every quest changes the world visibly, reveals lore, or both.
- **Fully dark, mature tone** on the hollowing path. Restrained presentation, no gore for its own sake.

## Vocabulary (use these exact terms in code and text)

| Term | Meaning |
| --- | --- |
| Domain | Kin (living), Craft (made), Thought (mind). One per person; new domains come only from people |
| Offering | Someone gives Signe a memory. Adds to her Hearth |
| Hollowing | Taking everything from someone. They become a Hollow |
| Hearth | The people who have offered to Signe; the source of her Power |
| Power | The magic resource spent on abilities and Weaves |
| Keepsake | One of Signe's six fixed memories; can be burned for Power or consumed into a Weave |
| Weave | A crafted spell: action + target + modifiers, optionally anchored in a memory |
| Echo | What remains of a hollowed person inside Signe |
| Keystone | A person holding a domain Signe lacks (not in the slice) |

Protagonist: **Signe**. Sister: **Lilja**. Father: **Torvald**. Slice NPCs: **Ebbe** (net-mender), **the hermit**, **Old Gerda**, **Reeve Olle** (Tithe-collector), **the Hollow** in the boathouse.

## Slice scope

- Starting domain is **Craft** only.
- Craft actions: Strengthen, Weaken, Push, Mend.
- Weave crafting: action + target + one modifier. Training for Mend and Weaken.
- Two quests: *The net-mender's hands* and *The ice road*. One avoidable fight: starving wolves on the ice road.
- Keepsakes: *the swim*, *the coat*, *the story* and *the shame* are in the journal and burnable; burning *the swim* makes Signe greet Lilja as a stranger. *Why you left* forms only at the end of chapter 1, so it can't be burned in the slice. *Your name* stays hidden until late in the full game; in the slice, the debug panel can reveal and burn it for testing. See `docs/decisions.md`.
- Out of scope: Kin, Thought, cross-domain Weaves, Keystones, other regions.

## Tech stack

- **TypeScript** (strict), built with **Vite**. The new game has no engine: a WebGL2 shader for the ground, a 2D canvas for the figures, HTML for the screens.
- **Tiled** maps as JSON in `assets/maps/`. The new game's are `kallsjo-near.json` and `jarnfors-near.json`, written by the scripts in `scripts/` (`npm run gen:map:near`).
- **Phaser 3** in the first version only.
- **Ink** (`inkjs`) for all dialogue. Stories in `content/ink/`, compiled to JSON at build time.
- Local saves only (JSON). No backend, no analytics, no external services.

## Architecture rules

- **One game state.** All persistent state (Keepsakes, Hearth, Power, wounds, NPC states, world flags, skills, saved Weaves) lives in a single typed `GameState` object in `src/state/`. Scenes read and change state only through functions in that module. Saving = serialising that object.
- **Data-driven content.** NPCs, quests, abilities, Weave parts and Keepsakes are defined in data files under `content/`, not hard-coded in scenes.
- **Ink reads state.** Ink variables and external functions are bound to `GameState` so dialogue can check Keepsakes, hollowed NPCs and promises. Dialogue never stores its own copy of state.
- **World positions are map squares** (fractions allowed; people walk freely). Screen positions are derived, through `src/look/camera.ts`.
- **`src/look/` knows no game.** It draws what it is given and never imports from a game; a test checks it.
- **Rules without a screen.** What happens in the new game is in modules without DOM or canvas (`src/kallsjo/life.ts`, `foes.ts`, `magic.ts`), so tests can play it.
- **Saves are kept.** Map ids are never renamed, and an old save always loads. The first version's save is read, never written, by the new game.
- **First version only:** one iso conversion module (`src/iso/`), pixel-perfect rendering at integer zoom, depth sorting by tile position.

## Folder layout

```
src/
  look/            the new look: ground shader, figures, camera
  kallsjo/         the new game (both districts)
  night/           One Night, the prototype of the new look
  main.ts          the first version: Phaser config and boot
  scenes/          the first version's scenes; journal, dialogue box and Weave screen, used by both
                   (the new game's look for them: src/kallsjo/screens.css)
  iso/             the first version: tile <-> screen conversion, picking, depth
  state/           GameState type, actions, save/load
  systems/         movement, pathfinding, magic, combat, dialogue bridge
content/
  ink/             dialogue sources
  data/            npcs, quests, abilities, weave parts, keepsakes (JSON/TS)
assets/
  maps/            Tiled maps (.tmx sources + .json exports)
  sprites/         pixel art (placeholders allowed)
docs/
  design.md        exported design doc
  new-look.md      the plan being followed now, step by step
  classic.md       the first version
  decisions.md     what is decided, and what is a draft
```

## How to work in this repo

- Build **one step of the build order at a time** (`docs/new-look.md`). Don't start the next step unasked.
- The new game's art is drawn in code, in `src/look/`. No image files.
- Write small unit tests (Vitest) for pure logic: walking, saves, state actions, Power costs, combat rules.
- Keep `npm run dev`, `npm run build`, `npm test` working after every change.
- Commit in small, described steps. Never commit generated build output.
- Numbers for Power, costs and wounds are tuning values: keep them in one config file (`content/data/tuning.ts`).
- When a design question comes up that the docs don't answer, stop and ask instead of inventing lore or rules.
