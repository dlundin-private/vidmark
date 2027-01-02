// Tuning values for Power, costs, wounds and Craft. All are starting values to
// tune through play, not final (docs/design.md, "Vertical slice: core mechanics").

export const DEFAULT_TUNING = {
  /** Max Power before any Offering. Not in the design doc; a starting guess so Signe can use Craft at all. */
  basePower: 2,
  /** Max Power each Offering adds (design: 1). */
  powerPerOffering: 1,
  /** One-time Power reserve from hollowing someone (design: "for example 5"; Daniel: a much bigger first taste). */
  hollowingReserve: 10,
  /** Each Echo carried crowds out the Hearth: a rest refills this much less Power per Echo (Daniel: the hunger). */
  restPenaltyPerEcho: 1,

  /** One-time Power reserve from burning each Keepsake. Painful ones pay more (design: "Pain pays best"). */
  burnSwim: 4,
  burnCoat: 3,
  burnStory: 3,
  burnShame: 6,
  burnWhyYouLeft: 5,
  burnName: 8,

  /** Anyone this close (tiles) when Signe hollows someone sees it, and then the village knows. */
  seenRange: 6,
  /** At or below this much Power, an Echo points out who is close and full of memories. */
  hungerAtPower: 1,

  /** Signe falls at this many wounds (design: "about three"). */
  maxWounds: 3,
  /** Wounds healed by one rest (design: wounds heal "with time"). */
  woundsHealedByRest: 1,
  /** Wounds from breaking through the ice. */
  woundsFromBreakingThrough: 1,

  // --- Craft (design: "Craft domain (slice abilities)") ---
  /** Power cost of Strengthen, Weaken and Mend (design: 1 each). */
  strengthenCost: 1,
  weakenCost: 1,
  mendCost: 1,
  /** Push costs 1 Power per this many tiles moved (design: "1 per 2 tiles"). */
  pushTilesPerPower: 2,
  /** How far away, in tiles, Signe can reach with Craft. */
  craftRange: 3,
  /** Reach with the Range modifier. */
  craftRangeExtended: 8,
  /** Extra Power for a Weave that targets an area instead of one thing. */
  areaTargetCost: 1,
  /** Extra Power for each Weave modifier. */
  modifierCost: 1,
  /** Weaves using a trained action cost this much less per level above 1 (never below 1). */
  trainedDiscountPerLevel: 1,
  /** Rests a Craft effect lasts: it fades at the next rest. */
  effectRests: 1,
  /** Extra rests the Duration modifier adds. */
  durationExtraRests: 1,
  /** Rests before broken ice freezes over again. */
  iceRefreezeRests: 1,
  /** Tiles around her that Signe takes in, and can sketch when she stops. */
  sightRadius: 8,
  /** Steps she can walk without stopping and still remember to sketch; earlier ones are lost. */
  sketchMemorySteps: 45,
  /** Weaves Signe can carry ready at once; the rest she knows but must refocus at home to use. */
  weaveSlots: 3,
  /** Distinct things a skill must be used on to reach level 2 and level 3. */
  skillLevel2At: 3,
  skillLevel3At: 7,

  // --- Kin (chapter 2; drafts) ---
  /** Power for each Kin ability: Strengthen (a body), Calm, Heal (a wound), Sense. */
  kinBolsterCost: 1,
  kinCalmCost: 1,
  kinHealCost: 1,
  kinSenseCost: 1,
  /** Seconds something calmed in a fight stands still. */
  kinCalmSeconds: 6,

  // --- Thought (chapter 3; drafts) ---
  thoughtSendCost: 1,
  thoughtFrightenCost: 2,
  thoughtReadCost: 1,
  thoughtRemindCost: 2,
  /** Power for asking someone and leaning on it. It always works. */
  leanCost: 1,
  /** A pole that calls: Craft and Thought in one Weave. How near someone must go past it to hear, in squares. */
  callPoleCost: 2,
  poleHeard: 2,
  /** How far off people go to see what she sent them, and how long they stand there; how far the frightened keep away. */
  sendsAway: 6,
  sentSeconds: 12,
  frightensAway: 10,
  /** Seconds someone who walks looks round for what she sent them. */
  walkerSendSeconds: 6,
  /** In a fight: how near she must be to frighten them, for how long they back off, and how long she sees where they are going. */
  frightenReach: 5.5,
  frightenSeconds: 5,
  readSeconds: 12,

  // --- The dam crisis (chapter 2) ---
  /** Rests between the flood-bell and the break (Daniel: three). */
  damRests: 3,
  /** Power to knit the dam with Kin and Craft, before Järnfors givers lend theirs. */
  damKnitCost: 6,
  /** Power to hold it with the keeping taken from Gudmund. */
  damHoldCost: 4,
  /** Power to hold it with raw Craft: more than she has without burning something. */
  damRawCost: 8,

  // --- Fights ---
  /** Starving wolves on the ice road. */
  wolfCount: 3,
  /** Hits (a pushed crate, a marker) before a wolf runs off. */
  wolfHitsToFlee: 2,
  /** Wounds from one bite. */
  wolfBiteWounds: 1,
  /** One-time reserve from hollowing a wolf: a smaller life than a person's (decided by Daniel). */
  wolfHollowingReserve: 2,

  // --- Evenings in Runhem's hall (chapter 3) ---
  evenings: 3,
  /** Tellings there is wood for in an evening. */
  tellings: 3,
  /** What she can overhear from the door, once they know what she does. */
  tellingsFromDoor: 1,
  /** So many people's Echoes, and one telling each evening is lost to them. */
  echoesTalkAt: 3,

  // --- Nights on Runhem's moor (chapter 3) ---
  /** Squares a second: those who walk north, how much faster for each wrong call, and those on their way home. */
  walkerSpeed: 1.1,
  walkerHurry: 0.35,
  walkerHome: 2.4,
  /** How near Signe must be to call to someone, in squares, and how far a memory told aloud is heard. */
  callReach: 3,
  earshot: 13,
  /** Seconds they stand and listen to the hall-bell, and to Kin's Calm. */
  bellHolds: 6,
  walkerCalmSeconds: 10,
  /** How much further back the held gate keeps them, in squares. */
  gateHolds: 9,
  /** From how far off she hears who is speaking through the last of them, in squares. */
  voiceReach: 4.5,
  /** The wardens: how far from the mark they go, and how near a walker she must be for them to step in. */
  wardenGround: 7,
  wardenSees: 4.5,

  // --- Four days on Gråslätten (chapter 4; drafts) ---
  /** Parts a day has, and how many of them the slow way takes. */
  lightParts: 4,
  slowLight: 2,
  /** Power for the quick way out of somebody's trouble. */
  troubleCost: 1,
  /** One-time reserve from whoever has walked here to give her more. */
  guestGives: 2,
  /** Names from the rows that are enough on the fifth morning, and how much they must trust whoever says them. */
  namesNeeded: 5,
  trustNeeded: 4,
  /** Power out of her own memories to stand between them until they have tired. */
  fieldHold: 6,
  /** Reach into someone: all three domains in one. It never fails. */
  reachCost: 1,
  /** How many raise what they have in their hands, before those are taken off whom she took her time with, and the fewest. */
  fieldFighters: 6,
  fieldFewest: 3,

  // --- Three evenings in Kronvall (chapter 5; drafts) ---
  /** Power for waking somebody who has sat down, until the next night. */
  wakeCost: 1,
  /** How many stand in her way at the doors, how many have to have hold of her to carry her off, and how often before the evening is over. */
  crowdCount: 10,
  crowdHolds: 5,
  crowdCarries: 3,
  /** How fast they come (squares a second), and how near they must be to take hold. */
  crowdSpeed: 2.3,
  crowdReach: 0.8,
  /** How much each of them slows her down. */
  crowdSlows: 0.55,
  /** Seconds before the next one lets go, while she stands still and says what she wants. */
  crowdListens: 1.1,
  /** Tearing loose: Power, how many get hurt, and for how long the others stand there. */
  tearCost: 1,
  tearHurts: 2,
  tearStun: 2.6,
  /** Good answers before Maren listens; people emptied that are many; places that must trust her, to share. */
  answersNeeded: 2,
  manyEmptied: 5,
  sharePlaces: 3,

  // --- Magic aimed by hand, and fights as they happen (docs/new-look.md, step 4) ---
  /** How far she reaches with Craft, in squares, and with the Range modifier. */
  reach: 5.5,
  reachExtended: 9,
  /** Half the width of the ice a surface takes, and an area; the Size modifier adds to it. */
  patch: 1.15,
  patchArea: 2,
  patchSize: 0.85,
  /** How far one Push sends a thing, in squares: it slides on the ice. */
  slideOnIce: 5,
  slideOnLand: 2,
  /** Seconds a wolf crouches before it leaps, and how fast it leaps (squares a second). */
  foeTell: 0.8,
  foeLeap: 10.5,
  /** Seconds a struck wolf lies stunned, and one that missed gets its breath back. */
  foeStun: 3.4,
  foeRest: 1.4,
  /** Seconds after a bite before anything can bite her again. */
  biteGrace: 2.2,
};

export type Tuning = typeof DEFAULT_TUNING;
export type TuningKey = keyof Tuning;
