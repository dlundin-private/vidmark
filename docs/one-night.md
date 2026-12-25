# One Night: a prototype

**Play:** https://dlundin-private.github.io/vidmark/night.html

Daniel's verdict on chapters 1 and 2: the story is great, playing it is not. This page tests whether Vidmark's idea can be fun **as play**, before anything more is built. It is separate from the main game, which it doesn't change.

## The question

*When you have brought Lilja home, or failed to, do you want to go straight out again?* If not, change the idea, not the amount of content.

## What was wrong, and what this tries instead

| In the main game | Here |
| --- | --- |
| Long walks (20-33 s one way) between conversations | One lake, a few minutes, something to decide every few seconds |
| Magic is a key: one right answer per obstacle | Four spells that act on ice, things and fire, with several answers each |
| Loss is told in dialogue | Loss is played: a burned Keepsake takes an ability and some of the picture's colour |
| Nothing presses you | The cold does, the wolves do, and the ice you crossed is weaker on the way back |

## The night

Go out from home, find Lilja at the far end of the lake, bring her back. When you find her, the ice begins to break up. You lose to the cold, three wounds, deep water (if you can't swim) or if Lilja is bitten twice.

**Power:** three, refilled slowly by a fire. A burned Keepsake gives a lot at once. "Take everything" works on a stunned or frozen wolf, and on Lilja.

| Spell | On ice | On things | Against wolves |
| --- | --- | --- | --- |
| Strengthen | Water to thin ice, thin ice to solid | | Freezes one that has gone through |
| Weaken | Solid to thin, thin to open water | Breaks a crate: fish | A leaping wolf doesn't look at the ice; fish draws them off |
| Push | A crate in the water is something to step on | Slides crates and braziers | A sliding crate knocks one down |
| Mend | Closes cracks | Lights a brazier, makes a crate whole | They keep away from fire |

Craft still works only on made things, never on the living.

| Keepsake | What it does | Burned |
| --- | --- | --- |
| The swim | You can swim; Lilja calls, and you know her | You drown; she is a grey stranger, slower to follow |
| The coat | Keeps the cold out | The cold comes much faster |
| The story | Thin ice shows dark | All ice looks alike, until it cracks |
| The shame | You see wolves coming, and where they will leap | No warning |

The game names only what you gain by burning. What you lose, you find out.

## Look

Daniel: the isometric view was a poor decision. So this page drops it, and pixel art with it: seen from above, up is up, free movement. The ice is a WebGL shader (depth, cracks, water, firelight, wind); the figures are drawn on a canvas above it. There is no engine, and the page doesn't use Phaser. This departs from the tech stack in `CLAUDE.md` for the prototype only. Whether the main game follows is undecided.

## Code

`src/night/`: `sim.ts` is the whole game without pictures (numbers in `TUNE`), `bot.ts` plays it for tests and tuning, `ground.ts` is the ice, `figures.ts` everything on it, `words.ts` all text (a first draft), `main.ts` input, interface and sound.

A bot that dodges but uses only Strengthen and Mend wins about 4 nights in 10, and none without magic. That says the night is possible and not trivial. It says nothing about fun.

## To judge when playing

1. Did you go again without being asked?
2. Which memory did you burn first, and did you miss it?
3. Did you find more than one use for a spell?
4. Too hard, too easy, or unfair? Where?
