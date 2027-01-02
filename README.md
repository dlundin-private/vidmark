# Vidmark

*Working title.* A single-player story game where **magic is memory**. Every bit of power Signe gains costs someone a piece of who they are, and sometimes that someone is her.

**Play:** https://dlundin-private.github.io/vidmark/ (phone or computer; saves in the browser)

![Signe in Kallsjö, between the fire and the statue of Saint Maren](docs/kallsjo-near-play.jpg)

## Two things to play

| | What it is |
| --- | --- |
| [**Vidmark**](https://dlundin-private.github.io/vidmark/) | The game: all five chapters, seen from above and drawn live |
| [**One Night**](https://dlundin-private.github.io/vidmark/night.html) | The prototype its look comes from: an evening, a night on the ice and a morning. See [docs/one-night.md](docs/one-night.md) |

## Status

The whole story can be played, from the first morning to the last, in five chapters: Kallsjö, with the wolves on the ice road; Järnfors, with its dam and the ways to save it or lose it; Runhem, where people walk north in the night; Gråslätten, where two villages are about to fight over soldiers who have stood still for a hundred years; and Kronvall, where everybody has given everything and is kind. Runhem's town and moor can be walked by day and by night, its seven people can be talked to, and for three evenings Signe can sit in the hall and listen to what they tell. Ylva, who keeps the hall, can give Signe her third domain, Thought, and three quests change the town, each in several ways. In the night some of them walk north, and what she has heard can call them home. On the third night Ylva walks herself, and at the north mark Kronvall's wardens stop whoever tries to turn people back. After the last morning the road north is open, and the chapter ends with a film of what she leaves behind. On Gråslätten more people ask Signe for help each day, and each can be helped with a touch, or slowly. On the fifth morning the villages stand on the field, and it can end in seven ways. In Kronvall Signe has three evenings before she is asked into the winter hall, where she can answer only with the memories she still has. It can end in five ways, and after four of them it is spring in Kallsjö.

The move from isometric pixel art to this look is finished: [docs/new-look.md](docs/new-look.md). The first version was removed on 29 December 2026 and is kept in git history, still playable: [docs/first-version.md](docs/first-version.md). Chapters 3 to 5 were built in eight steps each: [docs/chapter-3-runhem.md](docs/chapter-3-runhem.md), [docs/chapter-4-graslatten.md](docs/chapter-4-graslatten.md), [docs/chapter-5-kronvall.md](docs/chapter-5-kronvall.md). All dialogue is a first draft.

## How to play

| Action | Touch | Mouse and keyboard |
| --- | --- | --- |
| Walk | Drag anywhere | Arrow keys or WASD, or hold the mouse where she should go |
| Talk, look or rest | The button at the bottom, or tap who or what it is about | E, Space or Enter |
| Use magic | Tap a spell, then tap where. Or drag from the spell to where | 1–4 (then Kin, if she has it, then Weaves), then click. Or hold the key, aim and let go |
| Continue / choose | Tap the box / tap a choice | Space or Enter / number keys |
| Journal | Journal, at the top | J |
| Start over | ⋯, at the top | |
| Sound (starts muted) | Speaker, at the top | |

- The game saves when Signe stops, and after every conversation.
- Resting at home, at the inn in Järnfors, in Runhem's hall, in the hut on Gråslätten or in Kronvall's guest house refills her Power and heals a wound.
- In Runhem she can sit down in the hall for the evening, three times. There is wood for three tellings, so she can't hear everyone. What she hears is in the journal, under People.
- In the night, follow the poles and the footprints. Come close to someone who walks, and call to them with something you have heard. The bell by the hall can be mended, and rung. Close to the sled the wardens step in: a raised staff is a blow coming. They can be fought, avoided, or called home.
- With Thought, and once Ebbe has taught her Weaves, she can shape a pole that calls, by the fire in the hall. Put it in a road-pole by day: it says one thing she has heard to whoever goes past, also while she sleeps.
- On Gråslätten, whoever needs help waits by the hut. A touch costs Power and no time. Going home with them takes half the day. Look closely at those in the rows: some of them can be named, and it matters on the fifth morning.
- With all three domains, she can shape one more Weave where she rests: *Reach into someone*.
- In Kronvall each night puts out the lamps in one more quarter, and those who live there sit down. On the third evening, go up to the hall. People at the doors take hold of Signe: stand still and say what she wants, tear loose, or go with them. Those who have come for her sake know other ways in.
- The story ends when Signe sits down at the end of the jetty.
- The dark, cracked ice doesn't bear her everywhere. Falling through costs a wound; the third sends her back to her last rest.
- A spell costs nothing if nothing would come of it: the mark on the ground turns grey. With something after her, taking aim slows time down.
- The wolves crouch before they leap. Step aside, open the ice under them, or push something into them. When half the pack is out of it, the rest run.
- When the flood-bell rings, the dam holds for three more nights. Each rest is a night.
- A game saved in the first version, in the same browser, can be carried on. The game offers it when there is one.

The quests:

- **The net-mender's hands:** Ebbe has forgotten how to mend nets, and the village needs them.
- **The ice road:** a band of cracked ice cuts the road across the lake.
- **In Järnfors:** small troubles in the city, and then the dam.
- **On Gråslätten:** the middle rows, which both villages say are theirs, and the man by the hut.
- **In Kronvall:** the three evenings, Lilja, the girl from Ylva's story, and somebody who hasn't given yet.

Each can be finished by asking or by taking. Asking costs the one who gives. Taking everything leaves a Hollow, and the village notices.

## Development

Needs Node.js 24.

```bash
npm install
npm run dev       # dev server with hot reload
npm test          # unit tests (Vitest)
npm run lint      # type check + ESLint
npm run build     # production build into dist/
npm run gen:map   # write the maps again
```

Every push to `main` is tested, built and published to GitHub Pages by [.github/workflows/pages.yml](.github/workflows/pages.yml).

| Page | Code |
| --- | --- |
| `index.html` | `src/kallsjo/`: the game |
| `night.html` | `src/night/`: One Night |
| `look.html` | `src/look/sample.ts`: the look with no game in it |

```
src/
  look/         the look: ground shader, figures, camera
  kallsjo/      the game: both districts, people, fights, saves
  night/        One Night
  state/        GameState, actions, save/load
  systems/      dialogue, magic, meetings and other rules
  screens/      journal, dialogue box, Weave screen
  audio/        sound
content/
  data/         tuning, Keepsakes, people, quests
  ink/          dialogue in Ink, compiled at build time
assets/         maps and sounds
docs/           design, plans and decisions
scripts/        map generators
```

- Design: [docs/design.md](docs/design.md). Open choices and drafted content: [docs/decisions.md](docs/decisions.md).
- Working with Claude Code? Start with [CLAUDE.md](CLAUDE.md): it holds the design pillars, vocabulary and architecture rules.

## Built with

- TypeScript, [Vite](https://vite.dev/), WebGL2 and canvas; no engine
- [Ink](https://www.inklestudios.com/ink/) dialogue via [inkjs](https://github.com/y-lohse/inkjs)
- [Howler](https://howlerjs.com/) for recorded sound, Web Audio for the rest
- [Tiled](https://www.mapeditor.org/) map format
- CC0 sounds from [Freesound](https://freesound.org/) and [Kenney](https://kenney.nl/); every author is in [assets/sounds/CREDITS.md](assets/sounds/CREDITS.md)
