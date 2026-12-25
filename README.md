# Vidmark

*Working title.* A single-player story game where **magic is memory**. Every bit of power Signe gains costs someone a piece of who they are, and sometimes that someone is her.

**Play:** https://dlundin-private.github.io/vidmark/ (phone or computer; saves in the browser)

![Signe in Kallsjö, between the fire and the statue of Saint Maren](docs/kallsjo-near-play.jpg)

## Three things to play

| | What it is |
| --- | --- |
| [**Vidmark**](https://dlundin-private.github.io/vidmark/) | The game in its new look: seen from above, drawn live. Being built, step by step |
| [**The first version**](https://dlundin-private.github.io/vidmark/classic.html) | The same story in isometric pixel art: chapters 1 and 2, with magic, the wolf fight and the films. See [docs/classic.md](docs/classic.md) |
| [**One Night**](https://dlundin-private.github.io/vidmark/night.html) | The prototype the new look comes from: an evening, a night on the ice and a morning. See [docs/one-night.md](docs/one-night.md) |

## Status

The new game has chapters 1 and 2: Kallsjö, with the wolves on the ice road, and Järnfors, with its dam and the ways to save it or lose it.

| Step | What | Status |
| --- | --- | --- |
| 1 | Share One Night's drawing code | Done |
| 2 | Kallsjö to walk in, smaller than before | Done |
| 3 | People, dialogue, quests, journal and old saves | Done |
| 4 | Magic and the wolves | Done |
| 5 | Films | Done |
| 6 | Järnfors (chapter 2) | Done |
| 7 | Journal, dialogue and Weave screens | Done |
| 8 | Remove the old art and engine | To be decided |

The plan is in [docs/new-look.md](docs/new-look.md), with [one issue per step](https://github.com/dlundin-private/vidmark/milestone/1). All dialogue is a first draft.

## How to play

| Action | Touch | Mouse and keyboard |
| --- | --- | --- |
| Walk | Drag anywhere | Arrow keys or WASD, or hold the mouse where she should go |
| Talk, look or rest | The button at the bottom, or tap who or what it is about | E, Space or Enter |
| Use magic | Tap a spell, then tap where. Or drag from the spell to where | 1–4 (then Kin, if she has it, then Weaves), then click. Or hold the key, aim and let go |
| Continue / choose | Tap the box / tap a choice | Space or Enter / number keys |
| Journal | Journal, at the top | J |
| Start over, carry on from the first version | ⋯, at the top | |
| Sound (starts muted) | Speaker, at the top | |

- The game saves when Signe stops, and after every conversation.
- Resting at home, or at the inn in Järnfors, refills her Power and heals a wound.
- The dark, cracked ice doesn't bear her everywhere. Falling through costs a wound; the third sends her back to her last rest.
- A spell costs nothing if nothing would come of it: the mark on the ground turns grey. With something after her, taking aim slows time down.
- The wolves crouch before they leap. Step aside, open the ice under them, or push something into them. When half the pack is out of it, the rest run.
- When the flood-bell rings, the dam holds for three more nights. Each rest is a night.
- A save from the first version can be carried on in the new game. The original is never changed.

The quests:

- **The net-mender's hands:** Ebbe has forgotten how to mend nets, and the village needs them.
- **The ice road:** a band of cracked ice cuts the road across the lake.
- **In Järnfors:** small troubles in the city, and then the dam.

Each can be finished by asking or by taking. Asking costs the one who gives. Taking everything leaves a Hollow, and the village notices.

## Development

Needs Node.js 24.

```bash
npm install
npm run dev       # dev server with hot reload
npm test          # unit tests (Vitest)
npm run lint      # type check + ESLint
npm run build     # production build into dist/
npm run gen:map:near   # the new Kallsjö map
```

Every push to `main` is tested, built and published to GitHub Pages by [.github/workflows/pages.yml](.github/workflows/pages.yml).

| Page | Code |
| --- | --- |
| `index.html` | `src/kallsjo/`: the new game |
| `classic.html` | `src/main.ts`, `src/scenes/`, `src/iso/`: the first version |
| `night.html` | `src/night/`: One Night |
| `look.html` | `src/look/sample.ts`: the look with no game in it |

```
src/
  look/         the new look: ground shader, figures, camera
  kallsjo/      the new game: map, people, saves, screen
  night/        One Night
  state/        GameState, actions, save/load (both versions)
  systems/      dialogue, magic, meetings and other rules (both versions)
  scenes/       the first version's scenes; journal and dialogue box (both)
  iso/          the first version's view
  audio/        sound
content/
  data/         tuning, Keepsakes, people, quests
  ink/          dialogue in Ink, compiled at build time
assets/         maps, sounds, and the first version's sprites
docs/           design, plans and decisions
scripts/        map and placeholder art generators
```

- Design: [docs/design.md](docs/design.md). Open choices and drafted content: [docs/decisions.md](docs/decisions.md).
- Working with Claude Code? Start with [CLAUDE.md](CLAUDE.md): it holds the design pillars, vocabulary and architecture rules.

## Built with

- TypeScript, [Vite](https://vite.dev/), WebGL2 and canvas; the new game has no engine
- [Ink](https://www.inklestudios.com/ink/) dialogue via [inkjs](https://github.com/y-lohse/inkjs)
- [Howler](https://howlerjs.com/) for recorded sound, Web Audio for the rest
- [Tiled](https://www.mapeditor.org/) map format
- [Phaser 3](https://phaser.io/) in the first version
- CC0 sounds from [Freesound](https://freesound.org/) and [Kenney](https://kenney.nl/); every author is in [assets/sounds/CREDITS.md](assets/sounds/CREDITS.md)
