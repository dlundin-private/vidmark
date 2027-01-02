// The only way dialogue sees or changes the game: these functions are bound
// to GameState in src/systems/dialogue.ts. Dialogue keeps no state of its own,
// so never use VAR for anything that must last beyond one conversation.
//
// Ids: Keepsakes "swim" "coat" "story" "shame" "whyYouLeft" "name";
// people: the ids in content/data/npcs.ts.

// --- Reading -----------------------------------------------------------------
EXTERNAL has_keepsake(id)      // Signe still has it (formed and not burned or consumed)
EXTERNAL is_hollowed(who)
EXTERNAL has_offered(who)      // gave Signe an Offering (true even if later hollowed)
EXTERNAL in_hearth(who)        // offered, not hollowed, not faithless
EXTERNAL name_known()          // false once "your name" is burned: then nobody says it
EXTERNAL flag(name)            // a world flag; 0 if never set (reads as false, and compares as a number)
EXTERNAL has_flag(name)        // true if a flag is set to anything (use for flags holding text, like quest outcomes)
EXTERNAL promise_made(id)
EXTERNAL promise_kept(id)
EXTERNAL has_domain(domain)    // Signe holds this domain: "craft", "kin", "thought"
EXTERNAL dam_rests()           // rests left before the dam breaks (0 when saved, lost, or not ringing)
EXTERNAL dam_cost(route)       // Power a way of saving the dam costs: "knit", "taken", "held"
EXTERNAL dam_save(route, anchor_kind, anchor_id) // tries it; true if the dam is saved that way
EXTERNAL carries_echoes()      // Signe has hollowed anyone (people or wolves)
EXTERNAL people_carried()      // how many people's Echoes she carries (not wolves)
EXTERNAL known_before()        // an earlier chapter ended with people knowing what she does
EXTERNAL power()               // Power Signe can spend right now
EXTERNAL remembers(who, key)   // Signe remembers this about someone (an impression, or that she asked)

EXTERNAL evening_number()      // which evening in Runhem's hall this is, from 1
EXTERNAL tellings_left()       // how many tellings there is still wood for
EXTERNAL can_tell(who)         // has something left to tell, and hasn't told anything tonight
EXTERNAL is_gone(who)          // walked north, or was taken: not here any more
EXTERNAL can_say(who, id)      // Signe has heard this, and has not tried it on this walker tonight
EXTERNAL can_empty(who)        // this walker is someone she knows (content/data/npcs.ts)
EXTERNAL can_tell_aloud()      // she has a Keepsake left that she knows of
EXTERNAL nobody_walked_far()   // everyone who walked last night came home as themselves
EXTERNAL ylva_gives()          // how Ylva would give her memory now: "ask", "bargain" or ""
EXTERNAL can_lean(who)         // Signe has Thought and the Power for it, and they have something they haven't given
EXTERNAL can_lean_home()       // the same, for whoever she has hold of on the moor
EXTERNAL offering_of(who)      // the memory they give, or would (content/data/npcs.ts)
EXTERNAL thing_mended(id)      // a thing on this map, by its id there, was broken and is whole

// Gråslätten (src/systems/days.ts, field.ts). The day is flag("gras_day"), what is left of it flag("light_left").
EXTERNAL can_touch(id)         // she has the domain and the Power for the quick way out of a trouble
EXTERNAL can_go_with(id)       // there is light enough for the slow way
EXTERNAL helped_how(id)        // "", "going", "slow", "quick" or "left"
EXTERNAL helped_count(how)
EXTERNAL seen_here()           // somebody on the plain saw her empty a person
EXTERNAL follows_her()         // how far they would trust what she says
EXTERNAL guest_name()          // whoever walked here to give her more
EXTERNAL names_said()          // the names from the rows, one after the other
EXTERNAL somebody_called_home() // in Runhem, one night
EXTERNAL leaned_on_someone()
EXTERNAL can_compel()          // she can reach into the whole field
EXTERNAL has_memory_left()     // a Keepsake she knows of, her name among them once she has thought of it

// Kronvall (src/systems/kronvall.ts). The day is flag("kron_day"), 1 to 3.
EXTERNAL in_kronvall(who)      // walked north from Runhem, and is here
EXTERNAL gone_from_runhem()    // how many of them there are
EXTERNAL came_here(who)        // has walked here for her sake
EXTERNAL emptied_people()      // how many people she has emptied, wherever their Echoes are now
EXTERNAL emptied_many()
EXTERNAL dam_lost()
EXTERNAL awake_here(id)        // somebody who had sat down, and whom she has woken today
EXTERNAL can_wake_here()
EXTERNAL can_reach_her(who)    // all three domains, the Power, and somebody there to reach
EXTERNAL can_reach_maren()
EXTERNAL she_listens()         // enough good answers in the last meeting
EXTERNAL may_give_back()
EXTERNAL may_share()
EXTERNAL emptied_then(who)     // in spring: she had emptied them, before it was given back
EXTERNAL gave_then(who)
EXTERNAL lilja_is_home()

// --- Changing ----------------------------------------------------------------
EXTERNAL set_flag(name, value)
EXTERNAL make_promise(id, who)
EXTERNAL offer(who)            // record an Offering from this person
EXTERNAL hollow_person(who)         // Signe takes everything from this person: they become a Hollow
EXTERNAL hear(id)              // Signe has heard this in the hall: takes a telling (content/data/heard.ts)
EXTERNAL call_vidar()          // he puts his staff down, and goes home (src/systems/wardens.ts)
EXTERNAL go_to_bed()           // the evening is over
EXTERNAL say_to(who, id)       // calls a walker with something heard; true if they turn round
EXTERNAL tell_aloud(id)        // tells a Keepsake in the snow: it is lost, and gives no Power
EXTERNAL lean(who)             // asks, and leans on it: Power, and an Offering that counts in full
EXTERNAL lean_on_walker(who)   // the same to someone on their way north: they go home
EXTERNAL keep_promise(id)      // Signe kept a promise
EXTERNAL remember(who, key)    // Signe forms an impression of someone (texts: content/data/impressions.ts)

EXTERNAL touch(id)             // the quick way: Power, and it works
EXTERNAL go_with(id)           // the slow way: light, and they go ahead
EXTERNAL helped(id)            // she has been there
EXTERNAL spend_light(parts)
EXTERNAL treat_guest(how)      // "taken", "sent" or "leaned"
EXTERNAL compel_field()
EXTERNAL say_names()           // true if it holds
EXTERNAL hold_with(id)         // burns a Keepsake to stand between them; true when it is enough
EXTERNAL field_goes(end)       // "east", "west", "war" or "fight"
EXTERNAL wake_here(id)         // on their feet until the next night
EXTERNAL reach_her(who)        // they want what she wants
EXTERNAL reach_maren()         // it works, and there is nobody there
EXTERNAL maren_gives(domain)   // a domain she hasn't got
EXTERNAL kron_ends(how)        // "given", "shared", "ended", "taken" or "walked"
