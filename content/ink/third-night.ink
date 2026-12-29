// The third night and the last morning in Runhem (chapter 3, build step 7):
// Maren, who speaks once, and Ylva, who asks Signe to stay. The walkers' own
// words are in nights.ink; the wardens' fight is in src/kallsjo/life.ts.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// --- Maren, through whoever walks last. Once, before Signe has turned them round.
=== maren_speaks ===
~ set_flag("maren_spoke", true)
{ is_hollowed("ylva"): -> through("Eskil") | -> through("Ylva") }

= through(name)
{name} stops. The feet stop first, and then the rest. And then {name} turns round, all at once, the way one turns in a heavy coat.
{name}: You've run all this way.
It is {name}'s mouth, and {name}'s voice. But {name} has never stood that still.
{name}: Nobody has made them walk. I'd like you to know that. They hold out their hands, and I take what's in them. What else is one to do?
You can't think of anything to say. The poles creak in the wind.
{name}: You're tired. So am I. Is it heavy, all that you carry?
{ people_carried() > 0: {name}: I can hear them from here. They sit so close to the top, in you. It gets better. After a while you can't tell them apart. }
{name}: What are you called?
* {name_known()} [Tell her] Signe: Signe.
    ~ set_flag("maren_told", "name")
    ~ heard_her()
    {name}: Signe.
    It is said slowly, with care, the way one puts down something that belongs to somebody else.
    {name}: That's a good one. I'd keep that.
    -> gone_again(name)
* [Say nothing]
    ~ set_flag("maren_told", "nothing")
    ~ heard_her()
    {name}: No. That's wise. I used to tell everybody.
    -> gone_again(name)
* [Ask what she is called] Signe: What are you called?
    ~ set_flag("maren_told", "asked")
    ~ heard_her()
    It takes a while. The mouth opens, and nothing comes, and it closes again. Up by the lanterns somebody coughs.
    {name}: People call me so many things.
    -> gone_again(name)

= gone_again(name)
Then the shoulders come down, and somebody lets go. {name} is looking at you, kindly, without any idea of how long you have both been standing there.
{name} turns north, and walks on.
-> END

=== function heard_her() ===
{ is_hollowed("ylva"):
    ~ remember("eskil", "maren")
- else:
    ~ remember("ylva", "maren")
}

// What Remind gives back to her, for as long as it takes to turn round (src/kallsjo/life.ts).
=== remind_walk_ylva ===
"Tove," says Ylva. "I'm looking for Tove." And then she knows the rest of it, too: what she said, and what the saint's story was for. She stands there and has all of it. "She isn't up there," she says. "Not so that I'd know her." And she turns round. By morning it will be yours again.
-> END
=== read_walk_ylva ===
{ has_offered("ylva"):
    Lanterns. And all through it somebody laughing, in one room after the other, and every room is empty when she gets there.
- else:
    Lanterns, and somebody with her supper in her lap, letting it get cold.
}
-> END
=== read_walk_hedda ===
Lanterns, and quiet. And under the quiet two notes, the second one higher, and somebody holding her hands over her ears.
-> END

// --- The last morning. Seen before anyone else is up.
=== last_morning ===
You wake first. It isn't light yet.
{ here("ylva") or here("ragna") or here("eskil") or here("sten") or here("hedda") or here("nils"): -> who_is_there }
-> empty_hall

= empty_hall
The fire is still in. Nobody is sitting by it.
{ is_hollowed("ylva") or is_hollowed("ragna") or is_hollowed("eskil") or is_hollowed("sten") or is_hollowed("hedda") or is_hollowed("nils"): The ones who are left sit as they were put, along the wall, with their hands in their laps. }
{ has_flag("vidar_home"): Vidar stands by the door. He looks at the bench, from one end to the other. He could have had any place on it. }
The bowls stand in their row. The door is open, and there is snow on the floor a good way in, and the prints in it all go the same way.
It is so quiet that you can hear the poles.
~ set_flag("last_morning", "empty")
-> road

= who_is_there
{ flag("walk_ylva"):
- "home":
    Ylva is asleep sitting up, with wet boots on. {not has_offered("ylva"):There is a bowl on the bench beside her, with a cloth over it.}
- "gone":
    There is a fire, but nobody has blown on it. The bowls stand where Ylva left them last night, washed, upside down.
- "hollow":
    They have put Ylva by the fire. Somebody has tied her apron for her, the wrong way round.
}
{ flag("walk_eskil_last"):
- "home":
    Eskil sleeps with a bowl in his arms. The snow in it has melted.
- "gone":
    One of the bowls is missing. There are eleven steps of small boots across the floor, and then the door.
- "hollow":
    Eskil is awake. That is, his eyes are open.
}
{ flag("walk_hedda"):
- "home":
    { here("nils"): Hedda has fallen asleep against Nils. Neither of them would have done that if they had been awake. | Hedda is asleep with a goat across her feet. }
- "gone":
    Out in the pen they are calling. It is long past the time when somebody should have come.
- "hollow":
    Hedda sits by the door, where the goats can see her. They have stopped trying.
}
{ here("eskil") and flag("walk_eskil_last") != "home": Eskil talks in his sleep. He has got as far as thirty. }
{ here("ragna"): Ragna sleeps with her stick in her hand. }
{ here("sten"): Sten sleeps like somebody who has dug all day. }
{ here("nils") and flag("walk_hedda") != "home": Nils is smiling at the ceiling. }
{ flag("walk_neighbour3") == "gone": At the far end somebody has moved over, so that it won't look so wide there. }
{ has_flag("walk_gorge5") and flag("walk_gorge5") == "gone": By the door there is one more blanket, folded. }
{ has_flag("vidar_home"): Vidar has sat down on the bench, at the very edge of it, in his grey coat. Whoever sits next to him has moved up. }
{ nobody_walked_far(): They are all there, all of those who were there last night. You count them twice. }
{ here("ylva"): -> beloved }
Nobody wakes when you put a log on.
~ set_flag("last_morning", "seen")
-> road

// She asks Signe to stay the winter. Accept, refuse, or be gone before she wakes.
= beloved
{ seen_in_runhem():
    Outside the door, on the step, somebody has put a bowl for you, with a lid on it. It is still warm.
    ~ set_flag("ylva_stay", "step")
    ~ set_flag("last_morning", "seen")
    -> road
}
+ [Put a log on, and wait until she wakes] -> she_asks
+ [Go, before she wakes] -> before_she_wakes

= before_she_wakes
You take your boots in your hand, as far as the door.
At the end of the bench stands the bowl. She has laid it for the morning already, with the spoon beside it.
~ set_flag("ylva_stay", "left")
~ set_flag("last_morning", "seen")
~ remember("ylva", "left")
Behind you somebody turns over, and goes on sleeping.
-> road

= she_asks
The bark catches. Ylva opens her eyes, and looks at you before she looks at the fire.
Ylva: You're up. Have you eaten?
{ has_flag("leaned_ylva"): She looks at her boots. "I must have been out," she says. "Well. It was no trouble." }
She gets the pot from its hook, and stands there with it.
Ylva: Stay the winter. I'm not asking for anything. There's a place, that's all, and it's a waste of a place with nobody in it.
{ has_offered("ylva"):
    She has always kept it for you. She is quite sure of that.
- else:
    She doesn't say whose place it is. She looks at you, and you can see that she knows.
}
+ ["I'll come back."] Signe: I have to go on. But I'll come back.
    ~ make_promise("back_to_runhem", "ylva")
    ~ set_flag("ylva_stay", "promised")
    ~ remember("ylva", "stay")
    Ylva: Yes. That's what one says.
    She fills the bowl, and puts it in front of you, and stands there until it is empty. Then she washes it, and puts it back at the end of the bench.
    Ylva: It'll stand there.
+ ["It isn't my place."] Signe: It isn't my place, Ylva.
    ~ set_flag("ylva_stay", "refused")
    ~ remember("ylva", "refused")
    She is quiet for as long as it takes to dry a bowl that is dry already.
    Ylva: No.
    Then she reaches up and puts it on the shelf, with the others.
    Ylva: You'll eat before you go, though.
-
~ set_flag("last_morning", "seen")
-> road

= road
Outside it is getting light. The poles go north, one after the other, and there is nobody on the road.
-> END
