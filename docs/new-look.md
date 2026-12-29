# The new look

How the main game was moved from isometric pixel art to the look of [One Night](one-night.md): seen from above, drawn live, no engine. **All eight steps are done.** What each step says is how things were when it was finished; the first version it often mentions is now only in git history ([first-version.md](first-version.md)).

The order and split below are Claude's draft. Daniel approved working this way: tag the old game, one issue per step, build beside it, swap at the end. On 25 December 2026, after step 3, he asked for the front page to be the new version already.

## How we worked

- **The old game is kept** as the tags [`isometric-v1`](https://github.com/dlundin-private/vidmark/tree/isometric-v1) and [`first-version-final`](https://github.com/dlundin-private/vidmark/tree/first-version-final).
- **Everything is built on `main`, on a page of its own**, as One Night is. Only `main` is published, so this is the way to try it on a phone. From step 3 the new game was the front page, with the old one beside it until step 8.
- **One issue per step**, in the milestone [New look](https://github.com/dlundin-private/vidmark/milestone/1). A commit that finishes a step says `Closes #n`.
- **The clean-up at the end is one merge**, so that it can be read, and undone, as one thing.

## What carries over

Only `main.ts`, `BootScene`, `WorldScene` and `FightView` use Phaser. State, saves, quests, dialogue (Ink), and the rules of magic don't. The journal, dialogue box and Weave screen are already HTML. The two maps are Tiled files on a square grid, so their contents can be read; how they are drawn and walked is new.

## The steps

### 1. Share the drawing code ([#1](https://github.com/dlundin-private/vidmark/issues/1))
Move the ground shader, the figures and the camera out of `src/night/` into a module that both One Night and the main game can use.
**Done when** One Night looks and plays the same, with its tests passing, and a second page can draw an empty scene with it.

**Done 25 December 2026.** The code is in `src/look/`:

| File | What it does |
|---|---|
| `scene.ts` | What the look needs to know about a place: a grid, its fires, who the picture is about |
| `camera.ts` | Follows someone, shakes, and finds the ground under a finger |
| `ground.ts` | Ice, water, snow and rock, in a shader |
| `brush.ts` | Light at a place, particles, falling snow |
| `figures.ts` | People, wolves, houses, trees and things |
| `stage.ts` | Sizes the canvases |
| `sample.ts` | `look.html`: the look with no game in it |

A game extends `Figures` with who is who, as `src/night/figures.ts` does. Nothing in `src/look/` may import from a game; a test checks it. One Night was compared before and after in 16 scenes, and every pixel is the same.

### 2. Kallsjö: see it and walk in it ([#2](https://github.com/dlundin-private/vidmark/issues/2))
A new page that draws the Kallsjö map from its Tiled file in the new look, with Signe walking freely, collisions, and touch controls.
**Done when** the whole village and lake can be walked on a phone, and nothing is hidden behind trees or houses.

**Done 25 December 2026**, now the [front page](https://dlundin-private.github.io/vidmark/). Daniel decided that Kallsjö should be **smaller**.

![The new Kallsjö from above](kallsjo-near.jpg)

| | Old map | New map |
|---|---|---|
| Size | 256 × 256 | 68 × 96 squares |
| File | `kallsjo.json` | `kallsjo-near.json`, from `npm run gen:map` |

- Every person, place and thing is still there, **with the same id**, because saves refer to things by id. Positions in old saves are moved over in step 3.
- The lake, the cracked ice across it, the ice road, and where the places lie from each other are the same. The layout is a draft by Claude.
- From Signe's door, every place is at most 25 seconds' walk. A test checks it, and that nothing worth finding is hidden behind a tree or a house. What she walks behind turns to glass.
- The valley ends in a spruce forest that fades into mist, with mountains behind it to the north. It replaced bare rock, which Daniel thought looked odd. `place.ts` plants it wherever the map says rock.

The code is in `src/kallsjo/`: `place.ts` is the map and walking, `figures.ts` what stands there, `main.ts` input and drawing. Birches, ruins, the statue, the boat and the rest are in `src/look/props.ts`, for Järnfors to use too.

### 3. Kallsjö: people, dialogue and saves ([#3](https://github.com/dlundin-private/vidmark/issues/3))
The people, their walks and meetings, dialogue, quests and the journal, on the same `GameState` and save format.
**Done when** both quests can be finished, and a save from the old game loads.

**Done 25 December 2026.** Everyone is home, walks about, meets and talks, with the same dialogue, quests and journal as the old game.

- **Both quests can be finished without magic:** Ebbe offers his memory, the hermit then trusts Signe, and his route takes her over the cracked ice. A test plays both through by walking and talking. Mending the nets and making the ice hold need magic: step 4.
- **Old saves:** the start card and the menu offer to carry on from the first version. The save is copied and moved onto the smaller map (where she stands, things she has pushed, changed ice, the sketched map). The old game's save is only read, never written; the new game has a slot of its own.
- **The ice:** away from the hermit's route, the cracked ice gives way. It costs a wound, and she climbs back out. The third wound sends her back to her last rest, as before.
- **A way round:** as on the old map, the north can be reached along the shore. It doesn't count as crossing the ice road.
- **Held back:** chapter 1's ending waits for its film (step 5), and the game says so at rest and at the road north. A first-version game that has reached Järnfors is sent on to the first version instead of being taken back to Kallsjö.

| File in `src/kallsjo/` | What it does |
|---|---|
| `life.ts` | What happens: people, meetings, ice, rest, quests. No drawing, so tests can play it |
| `carry.ts` | Moves an old save onto the new map |
| `saves.ts` | The new game's save slot, and reading the old one |
| `hud.ts` | Messages, buttons and questions on the screen |

`src/look/cast.ts` draws Signe, Lilja and the villagers for both this and One Night.

### 4. Magic and the wolves ([#4](https://github.com/dlundin-private/vidmark/issues/4))
Craft and Weaves aimed the way One Night does it, and the wolves on the ice road.
**Decided by Daniel, 25 December 2026:** the wolf fight is live, as in One Night.
**Done when** chapter 1 can be played from awakening to the ice road.

**Done 25 December 2026.**

- **Casting:** tap a spell, tap where; or drag from it; or hold its number and let go. What a spell may do, costs and changes is still `src/systems/craft.ts`. Out of Power, she is offered to burn a Keepsake.
- **What reach and size mean on a map walked freely** (drafts by Claude, numbers in `content/data/tuning.ts`): she reaches 5.5 squares; a surface is a round patch about two squares wide; a Push costs 1 Power, straight away from her, and slides up to 5 squares on ice and 2 on land.
- **Mend closes broken ice**, as in One Night. In the first version it only worked on things.
- **The wolves** come when she steps off the cracked ice northward anywhere but by the hermit's way, as before. One leaps at a time. They don't leap when they can see something in the way; what is behind her is what they fall for. Thin ice, a hole, a crate or a rock each work without spending Power.
- **Everything can still be taken** from a wolf that can't get away (stunned, getting its breath back, or frozen in the ice): +2 Power once, and an Echo.
- **A reload** in the middle brings back only the wolves that were left.

| File in `src/kallsjo/` | What it does |
|---|---|
| `magic.ts` | Turns a tap into a thing or a patch of ice, and says what would happen |
| `foes.ts` | A live fight: circling, crouching, leaping, falling through |
| `spellbar.ts` | The spells and Weaves on the screen |
| `play.ts` | Plays the game in tests |

### 5. Films in the new look ([#5](https://github.com/dlundin-private/vidmark/issues/5))
The intro and chapter endings.
**Done when** no pixel art is left in chapter 1.

**Done 25 December 2026.** The words are the same (`content/data/cinematics.ts`); the pictures are painted live and fill the screen, with the game's own people, houses and trees seen from the ground, under a sky. `film.ts` plays them, `pictures.ts` paints them. The pictures of Järnfors, its dam holding and its dam gone are painted too, for step 6. The first rest after the ice road is open ends chapter 1.

### 6. Järnfors ([#6](https://github.com/dlundin-private/vidmark/issues/6))
The district, the seven people, Kin, the side quests and the dam.
**Done when** chapter 2 can be played to its end, with each way to save the city, or lose it.

**Done 25 December 2026.** Both chapters can be played in the new look, from the awakening to the morning after the dam.

- **The district** is 64 × 88 squares and laid out for this view: the dam across the top with its stairs and spillway, the streets and the river below it, the lower quarter at the south gate, and Halvar's old cut along the west wall. Drawn by `scripts/generate-jarnfors-near.mjs`.
- **The dam** can be held in all the ways the story has: knit with Brita, taken from someone, let out through the cut, or held by those on the crest. Or it goes, and the lower streets stay under water. A test plays each of them.
- **The relief cut could never be opened**, in the first version either: the choice was written so that the dialogue ended before it was offered. Fixed for both.
- **Kin** is cast like Craft and has its own buttons. On a phone, two buttons above the spells switch between them.
- **The thieves** on the dam are a live fight with the wolves' rules, and with people who can be talked down.
- **Travel:** the road north and home, and a choice when resting at home. A first-version save goes over whichever district it is in.

| File | What it does |
|---|---|
| `src/kallsjo/place.ts` | Either district's map, and what it is like to stand on |
| `src/kallsjo/water.ts` | Which squares are under water after the dam |
| `src/kallsjo/jarnfors.test.ts` | Plays chapter 2 |

### 7. Journal, dialogue and Weave screens ([#7](https://github.com/dlundin-private/vidmark/issues/7))
Same typefaces, colours and icons as One Night, readable on a phone.
**Done when** no screen looks as if it belongs to the old game.

**Done 25 December 2026.** The dialogue, the journal, the Weaves, what people say to each other and the death screen have One Night's typefaces, colours and icons. On a phone they come up as sheets from the bottom, with buttons big enough for a thumb.

- **One stylesheet:** `src/kallsjo/screens.css`. The screens are shared with the first version, which keeps its own look (`src/scenes/dress.ts` tells them apart).
- **What was said stays** on the screen while she chooses what to answer.
- **The map** is drawn in night colours instead of ink on paper.
- **Binding a memory to a Weave** asks a second time on the screen itself, not in the browser's own box.
- **A page stays where it was scrolled** when a button on it is pressed.

### 8. The swap ([#8](https://github.com/dlundin-private/vidmark/issues/8))
**Decided by Daniel, 29 December 2026:** the first version is removed and kept in git history, with notes.
**Done when** nothing in the new game needs the old one, and old saves still load.

**Done 29 December 2026.** Its code, sprites, larger maps and Phaser are gone; `classic.html` leads to the front page. What was removed, why, and how to get it back is in [first-version.md](first-version.md).

- **Old saves still load.** What the larger maps held is frozen in `assets/maps/first-version.json`, so the tests still carry saves over from every part of them.
- **The maps of today did not change.** Both were made again from the frozen record and compared: every square and every thing is the same.
- **Shared screens** (journal, dialogue, Weaves) moved to `src/screens/`, with one stylesheet.
- **What is published** went from 5.6 MB to 2.5 MB.
