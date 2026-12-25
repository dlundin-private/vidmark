# One Night: a prototype

**Play:** https://dlundin-private.github.io/vidmark/night.html

Daniel's verdict on chapters 1 and 2: the story is great, playing it is not. This page tests whether Vidmark's idea can be fun **as play**, before anything more is built. It is separate from the main game, which has since taken over its look ([new-look.md](new-look.md)).

## The question

*When you have brought Lilja home, or failed to, do you want to go straight out again?* If not, change the idea, not the amount of content.

## What was wrong, and what this tries instead

| In the main game | Here |
| --- | --- |
| Long walks (20-33 s one way) between conversations | One lake, a few minutes, something to decide every few seconds |
| Magic is a key: one right answer per obstacle | Four spells that act on ice, things and fire, with several answers each |
| Loss is told in dialogue | Loss is played: a burned Keepsake takes an ability and some of the picture's colour |
| Nothing presses you | The cold does, the wolves do, and the ice you crossed is weaker on the way back |

Daniel played the first version and wanted to go straight out again, so the night passed. The second version asks the next question: *does the story he likes survive being played like this?*

## The evening

Signe's village, small enough that everyone is seconds away. Lilja slides off onto the ice; an hour later she isn't back. There is light for **three** requests for help, and five people.

**Asking takes an hour of light. Taking everything takes no time at all, and gives more.** That is the heart of it. Each person who is asked offers two things, one that costs them something they can't get back and one that doesn't.

| Who | The costly help | The smaller help | Taking everything (+6 Power once, 1 less room for Power) |
| --- | --- | --- | --- |
| Torvald | He walks out with a fire and waits by the wreck | 2 extra Power | Thin ice bears her twice as long; nobody minds the fire at home |
| Ebbe | His wife on the jetty: room for 2 more Power | Fish for the wolves | Mend costs nothing |
| The hermit | The safe way over the first water, marked with sprigs | Three crates at the water's edge | The way over both |
| Old Gerda | Her Maren walks beside Signe once, when the cold would have had her | A shawl: slower cold | Maren, too |
| Reeve Olle | All three braziers, if Signe's name replaces Lilja's in the ledger | He lights the first, as always | Nobody lights any |

- Someone within 6.5 steps sees her take, and from then on nobody helps her.
- She can leave early: every hour of light left makes the night milder.
- After the first taking, "Take everything" is the first choice in every conversation (Daniel's rule from the main game). It is never highlighted and always asks twice.

## The morning

The same village, by daylight. Each person answers for what was given, taken and burned, and she can try telling Ebbe, the hermit and Gerda what they gave her. Dying out on the ice goes back to the moment she left the shore, or to the evening.

**Lore that is Claude's draft, for Daniel to judge:** Lilja has seen that her name is next in the ledger, and that is why she goes out; Olle can write Signe's name instead; Torvald and Olle help without giving a memory (in the main game they refuse to give one, and still do). None of this has been carried into the main game. The dialogue is cut down from `content/ink/people` and lives in `village-words.ts`, not Ink, to keep the page light.

## The night

Go out from home, find Lilja at the far end of the lake, bring her back. When you find her, the ice begins to break up, and even the hermit's way turns thin. She follows Signe and finds her own way round water, but can't cross it. Ice with black water in its cracks is about to give. You lose to the cold, three wounds, deep water (if you can't swim) or if Lilja is bitten twice.

**Power:** three, refilled slowly by a fire. A burned Keepsake gives a lot at once. "Take everything" works on a stunned or frozen wolf, and on Lilja.

| Spell | On ice | On things | Against wolves |
| --- | --- | --- | --- |
| Strengthen | Water to thin ice, thin ice to solid | | Freezes one that has gone through |
| Weaken | Solid to thin, thin to open water | Breaks a crate: fish | A leaping wolf doesn't look at the ice; fish draws them off |
| Push | A crate in the water is something to step on | Slides crates and braziers | A sliding crate knocks one down |
| Mend | Closes cracks | Lights a brazier, makes a crate whole | They keep away from fire |

A spell with nothing to work on costs nothing: the ring is grey while aiming, and a line says why. Ice made from water stays frosted, so it can't be mistaken for water.

Craft still works only on made things, never on the living.

| Keepsake | What it does | Burned |
| --- | --- | --- |
| The swim | You can swim; Lilja calls, and you know her | You drown; she is a grey stranger, slower to follow |
| The coat | Keeps the cold out | The cold comes much faster |
| The story | Thin ice shows dark | All ice looks alike, until it cracks |
| The shame | You see wolves coming, and where they will leap | No warning |

The game names only what you gain by burning. What you lose, you find out.

## Look

Daniel: the isometric view was a poor decision. So this page drops it, and pixel art with it: seen from above, up is up, free movement. The ice is a WebGL shader (depth, cracks, water, firelight, wind); the figures are drawn on a canvas above it. There is no engine, and the page doesn't use Phaser. This departs from the tech stack in `CLAUDE.md`. The main game is following, step by step: see [new-look.md](new-look.md). The drawing itself is shared, in `src/look/`.

## Code

`src/night/`: `village.ts` is the evening's rules and `village-words.ts` its text (a first draft). `sim.ts` is the whole night without pictures (numbers in `TUNE`), `bot.ts` plays it for tests and tuning, `figures.ts` who and what stands on the ice, `words.ts` all text (a first draft), `main.ts` input, interface and sound.

[playtest.md](playtest.md) has five kinds of player on 40 lakes each, before and after the latest changes. It says the night is possible and not trivial. It says nothing about fun.

## To judge when playing

1. Did you go again without being asked?
2. Which memory did you burn first, and did you miss it?
3. Did you find more than one use for a spell?
4. Too hard, too easy, or unfair? Where?
5. Did you take everything from anyone? What made you, or stopped you?
6. In the morning, did you go and see all of them?
