// The people of Runhem (chapter 3). From docs/chapter-3-runhem.md. Their first
// conversations: who they are, what they let slip, and how what Signe did in
// Kallsjö and Järnfors reaches them. The evenings in the hall, the walkers,
// Ylva's gift and the quests have files of their own.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// --- Ylva: keeps the hall, and other people's stories for them. Holds Thought.
=== ylva ===
{ is_hollowed("ylva"): -> hollowed("Ylva") }
{ flag("met_ylva"):
    Ylva: {has_flag("ate_with_ylva"): There you are. There's more, if you want it. | You're thinner than when I saw you last. Have you eaten?}
- else:
    ~ set_flag("met_ylva", true)
    ~ remember("ylva", "met")
    A woman of fifty or so comes out of the hall with a pail, sees you, and puts it down.
    Ylva: Have you eaten?
}
{ known_before() and not remembers("ylva", "song"):
    ~ remember("ylva", "song")
    Ylva: There's a song about you, you know. A girl from the lake, who empties people. It got here before you did.
    Ylva: It doesn't say if you've eaten.
}
{ flag("dam_outcome") == "broken" and not remembers("ylva", "gorge"):
    ~ remember("ylva", "gorge")
    Ylva: They came up from the gorge, the ones whose houses are under the water. They sleep along the walls in there. Step round them.
}
{ people_carried() >= 3 and not remembers("ylva", "listening"):
    ~ remember("ylva", "listening")
    Ylva: You're not listening to me, love. You're listening to somebody else.
}
-> runhem_reacts("ylva") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("ylva", "Ylva")
* {not has_flag("ate_with_ylva")} [Say you haven't eaten] Signe: Not since yesterday.
    ~ set_flag("ate_with_ylva", true)
    ~ remember("ylva", "ate")
    She is back with a bowl before you have finished saying it. Barley, and something that was once a goat. She stands there until it is empty.
    Ylva: There. Now you can be somebody.
    -> talk
* {not remembers("ylva", "writing")} [Ask why there are no names on the doors] Signe: There's nothing written here. Not on the road, not on the doors.
    ~ remember("ylva", "writing")
    Ylva: Why would there be? We know where we live.
    Ylva: What you write down, you stop remembering. Everything that matters is told in there, in the evening. Who was born. Who owes whom.
    Signe: And when somebody forgets?
    Ylva: Then the rest of us help.
    -> talk
* {has_flag("ate_with_ylva") and not has_flag("story_told")} [Ask what you owe her] Signe: What do I owe you for the food?
    Ylva: A story. Everyone who comes in owes one. A true one, if you have it.
    -> tell_story ->
    Ylva moves her lips, going over it. Now and then she smiles at something you don't remember saying.
    Ylva: I'll have it by tonight.
    -> talk
* {has_offered("ylva") and not remembers("ylva", "forgot")} [Ask about Tove] Signe: Do you remember Tove?
    ~ remember("ylva", "forgot")
    Ylva: Tove. That's a nice name.
    She waits, kindly, for you to go on.
    Ylva: Is she somebody of yours?
    -> talk
* {has_flag("ate_with_ylva") and not has_offered("ylva") and not remembers("ylva", "place")} [Ask who sits at the end of the bench] Signe: There's a bowl set out at the end of the bench in there, and nobody by it.
    ~ remember("ylva", "place")
    Ylva: That place is taken.
    She says it kindly, and a little too soon.
    -> talk
+ {has_flag("quest_one-more_started") and not has_flag("heard_disa") and (has_flag("read_moor_cairn") or remembers("ragna", "plot") or has_flag("heard_lantern"))} [Ask about the last grave] -> q_ylva_grave
* {not remembers("ylva", "peg")} [Ask about the empty peg by the door] Signe: That peg is worn smooth. What hangs there?
    ~ remember("ylva", "peg")
    Ylva: Nothing, now. His coat hung there, the man who kept the hall a long time ago. He gave it to a child, they say. He was always giving it to someone.
    { has_keepsake("coat"):
        You look at the peg for a while.
    - else:
        It's a peg.
    }
    -> talk
* {has_keepsake("whyYouLeft") and not remembers("ylva", "sled")} [Ask about the last sled] Signe: A sled came through here. {flag("why_you_left_for") == "stranger": There was a girl on it, from my village. | My sister was on it.}
    ~ remember("ylva", "sled")
    Ylva: They stopped for an evening. I had them all in by the fire, the men too.
    { flag("why_you_left_for") == "hollow":
        Ylva: There was one who never took her eyes off the wall. Everyone who comes in owes a story, so I told one for her. Somebody had to.
    - else:
        Ylva: She paid what she owed, that one. She told us how she learned to swim. {is_gone("eskil"): Eskil told it best. | Ask Eskil. He tells it best.}
    }
    -> talk
* {has_flag("why_you_left_for") and not has_keepsake("whyYouLeft") and not has_flag("why_filled")} [Tell her where you are going] Signe: I'm going north. I'm going to...
    ~ set_flag("why_filled", true)
    ~ remember("ylva", "filled")
    You look for the rest of it. There is a road, and you on it. Before that there is nothing you can put your hand on.
    Ylva: You've lost it. It's all right. It happens to all of us.
    Ylva: People who come this far in winter are on their way to Kronvall, to give something. You'll have been going to do that.
    It fits. It fits so well that you can almost remember it.
    -> talk
+ {not carries_echoes()} [Take everything] -> take_everything("ylva", "Ylva")
+ [Leave] -> END

// What Signe pays with. Runhem tells it on, its own way (Eskil).
= tell_story
~ remember("ylva", "story")
{
- flag("brita_told") == "truth":
    ~ set_flag("story_told", "truth")
    Signe: There was a builder who was told to build a dam too high. He said no, and he was emptied for it, and they called him a coward for a hundred years.
    Ylva: And was he?
    Signe: No. It's cut in the stone now, that he wasn't.
    Ylva: Cut in the stone. Well. We'll tell it, too.
- flag("brita_told") == "lie":
    ~ set_flag("story_told", "lie")
    Signe: There was a builder who said no to a saint, and she emptied him. His wife asked me if he was a coward. I said he was brave.
    Ylva: And was he?
    Signe: I said he was.
    She waits a moment, in case there is more.
- flag("dam_outcome") == "broken":
    ~ set_flag("story_told", "broken")
    Signe: There was a city under a dam. There was a bell, and three nights to do something about it.
    Ylva: And?
    Signe: That's all.
- has_flag("dam_outcome"):
    ~ set_flag("story_told", "dam")
    Signe: There was a city under a dam, and the dam was going to break. It didn't.
    Ylva: Why not?
    Signe: Somebody stopped it.
- else:
    ~ set_flag("story_told", "road")
    Signe: There was a lake that wouldn't bear anyone. So nobody could leave, and nobody could come.
    Ylva: And then?
    Signe: Then it did, and they came.
}
->->

// --- Ragna: the law-teller. Who owns what, and who promised whom.
=== ragna ===
{ is_hollowed("ragna"): -> hollowed("Ragna") }
{ flag("met_ragna"):
    Ragna: {name_known(): Signe, Torvald's, from Kallsjö. You see. It's kept. | Torvald's, from Kallsjö. You see. It's kept.}
- else:
    ~ set_flag("met_ragna", true)
    ~ remember("ragna", "met")
    An old woman stands by the well with her eyes shut and her lips moving. She holds up a hand until she has got to the end of something.
    Ragna: Whose are you?
    Signe: {name_known(): Signe. Torvald's, from Kallsjö. | Torvald's. From Kallsjö.}
    Ragna: And what do you own?
    Signe: What I'm carrying.
    { known_before():
        ~ remember("ragna", "song")
        Ragna: There's a song that says that's a good deal.
    - else:
        Ragna: Then that's said, and I'll know it if anyone asks.
    }
}
{ flag("dam_outcome") == "broken" and not remembers("ragna", "gorge"):
    ~ remember("ragna", "gorge")
    Ragna: The ones from the gorge own nothing now. I've asked each of them what they had, and made room for it. Somebody should be able to say it.
}
-> runhem_reacts("ragna") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("ragna", "Ragna")
* {not remembers("ragna", "law")} [Ask how she keeps it all] Signe: You have all of that in your head?
    ~ remember("ragna", "law")
    Ragna: Every field, every wall and every promise, from the north gate round by the east. It takes four evenings to say. I had it from my mother, and the boy is having it from me.
    Ragna: The Tithe-men can't bear us. No ledger to look in. They have to ask.
    -> talk
* {not remembers("ragna", "well")} [Ask who owns the well] Signe: Whose is this?
    ~ remember("ragna", "well")
    Ragna: It belongs to the house to the east. And to the house to the south. They both have it from me.
    Signe: Which?
    Ragna: They fought about it for years. Then the saint came by, and each of them gave it to the other. And it was no trouble to give.
    -> no_trouble ->
    Signe: Saint Maren was here? About a well?
    Ragna opens her mouth, and shuts it again.
    Ragna: It's in the law.
    -> talk
* {remembers("ragna", "law") and not remembers("ragna", "line")} [Ask if she understands all of it] Signe: Is there any of it you don't understand?
    ~ remember("ragna", "line")
    Ragna: One line. My mother didn't either. What is given before the third gift is given.
    Signe: Is given what?
    Ragna: That's the whole of it. We say it with the ones about the well, so it must be about the well.
    -> talk
* {not remembers("ragna", "chair")} [Ask about the chair nobody uses] Signe: There's a chair in the hall with nobody in it. They all walk round it.
    ~ remember("ragna", "chair")
    Ragna: Ansgar's. He kept the hall a hundred years ago.
    Signe: Then he's dead.
    Ragna: Nobody has come and told me so. Until somebody does, he owns a chair.
    -> talk
* {has_flag("quest_one-more_started") and not remembers("ragna", "plot")} [Ask who owns the last grave] -> q_plot
* {has_flag("quest_law_started") and not has_flag("law_told") and (has_flag("heard_old_law") or has_flag("eskil_recited"))} [Tell her how Eskil learned it] -> q_ragna_law
* {not has_offered("ragna") and flag("law_told") == "eskil"} [Ask if she would give you something] Signe: Is there anything you would give me? To keep?
    Ragna: You'd have to ask the boy. I've put it all down.
    -> talk
* {not has_offered("ragna") and (flag("law_told") == "said" or flag("law_told") == "east")} [Ask if she would give you something] -> q_ragna_gives
* {not has_offered("ragna") and not has_flag("law_told")} [Ask if she would give you something] Signe: Is there anything you would give me? To keep?
    Ragna: One line. I'd be glad to be rid of it, too. But then I'd have to be sure which one it was, and so would you.
    -> talk
* {can_lean("ragna")} [Ask, and lean on it a little] -> leaned_on("ragna", "Ragna")
+ {not carries_echoes()} [Take everything] -> take_everything("ragna", "Ragna")
+ [Leave] -> END

// --- Eskil: Ragna's grandson, ten. Learning the law by heart. Counts poles.
=== eskil ===
{ is_hollowed("eskil"): -> hollowed("Eskil") }
{ flag("met_eskil"):
    { flag("law_told") == "eskil": Eskil: I can't talk long. There are two men waiting to hear about a wall. | Eskil: It's all right. I'd finished. }
- else:
    ~ set_flag("met_eskil", true)
    ~ remember("eskil", "met")
    A boy of ten stands inside the gate with his eyes screwed shut.
    Eskil: Thirty-nine. Forty. Forty-one.
    Eskil: You can't talk to me in the middle. Then I have to start again.
}
{ known_before() and not remembers("eskil", "song"):
    ~ remember("eskil", "song")
    Eskil: You're the one in the song. Do I have to stand further away?
}
-> runhem_reacts("eskil") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("eskil", "Eskil")
* {not remembers("eskil", "poles")} [Ask what he is counting] Signe: What are there forty-one of?
    ~ remember("eskil", "poles")
    Eskil: Poles. On all the roads. I can do it without looking.
    Eskil: It isn't because I'm afraid. It's just good to know how many there are.
    -> talk
* {has_flag("why_you_left_for") and not remembers("eskil", "girl")} [Ask about the girl from the sled] Signe: There was a girl here, with the sled.
    ~ remember("eskil", "girl")
    { flag("why_you_left_for") == "hollow":
        Eskil: She didn't tell one. She just sat there. Ylva told one for her, about a girl who was asleep.
        Eskil: She wasn't asleep, though. I looked.
        -> talk
    }
    He stands up straight, with his arms by his sides. That must be how it's done, in the hall.
    Eskil: There were two sisters and a lake. The big one held the little one up in the water and said: kick. And she kicked. And the big one held her, and held her, and never let go. And that's how she learned to swim.
    { has_keepsake("swim"):
        ~ set_flag("lilja_trace_runhem", true)
        That isn't right. You let go. That was the whole of it: you let go, and she didn't sink.
        Signe: The big one let go.
        Eskil: Not in ours.
    - else:
        It's a pretty story. You can see why they would keep it.
    }
    -> talk
* {has_flag("story_told") and not remembers("eskil", "retold")} [Ask if he has heard yours] Signe: I told Ylva a story.
    ~ remember("eskil", "retold")
    Eskil: I know. She was practising it. I've got it already.
    { flag("story_told"):
    - "truth": Eskil: There was a builder, and the saint asked him for his hands, and he said no. And then he thought about it, and he gave them to her. And it was no trouble to give.
    - "lie": Eskil: There was a builder, and he was brave. So when the saint asked him for his hands, he gave them to her. And it was no trouble to give.
    - "broken": Eskil: There was a city, and the water was thirsty, and the city gave itself to the water. And it was no trouble to give.
    - "dam": Eskil: There was a dam that was going to break. So somebody went up and gave it what it wanted, and it didn't. And it was no trouble to give.
    - else: Eskil: There was a lake that wouldn't bear anyone, until a girl gave it something. And it was no trouble to give.
    }
    -> no_trouble ->
    { flag("story_told") == "lie":
        You have nothing to say to that. It's nearly what you told her.
    - else:
        Signe: That isn't what I said.
        Eskil: It didn't have an end, what you said.
    }
    -> talk
* {remembers("ylva", "place") and not remembers("eskil", "tove")} [Ask whose bowl that is] Signe: Who sits at the end of the bench?
    ~ remember("eskil", "tove")
    Eskil: Tove. She's Ylva's. She went north last winter.
    Signe: They took her?
    Eskil: No. She walked. She was happy.
    He looks round at the hall.
    Eskil: You're not supposed to ask.
    -> talk
* {remembers("ragna", "chair") and not remembers("eskil", "ansgar")} [Ask if Ansgar is dead] Signe: Your grandmother says that Ansgar owns a chair.
    ~ remember("eskil", "ansgar")
    Eskil: He comes by in the spring. He sits on the wall out here. Grandmother says I dreamed it.
    Signe: Did you?
    Eskil: He let me hold his stick. It was heavy. Things aren't heavy when you dream them.
    -> talk
* {has_flag("quest_law_started") and not has_flag("law_told") and not has_flag("heard_old_law") and not has_flag("eskil_recited")} [Ask how he learned the one about the well] -> q_eskil_recites
* {flag("law_told") == "eskil" and not remembers("eskil", "teller")} [Ask how many poles there are] Signe: Are there still forty-one?
    ~ remember("eskil", "teller")
    Eskil: I haven't had time.
    -> talk
* {not has_offered("eskil")} [Ask if he would give you something] Signe: Is there anything you would give me? To keep?
    Eskil: It's all Grandmother's, what I've got. I'm only holding it.
    -> talk
* {can_lean("eskil")} [Ask, and lean on it a little] -> leaned_on("eskil", "Eskil")
+ {not carries_echoes()} [Take everything] -> take_everything("eskil", "Eskil")
+ [Leave] -> END

// --- Sten: digs the graves, and says the names of the dead each evening.
=== sten ===
{ is_hollowed("sten"): -> hollowed("Sten") }
{ flag("met_sten"):
    Sten: Mind Karin.
- else:
    ~ set_flag("met_sten", true)
    ~ remember("sten", "met")
    A man of sixty leans on a spade, among stones with nothing on them.
    Sten: You're standing on Karin.
    You move.
    Sten: She won't have minded. She never did.
}
{ flag("dam_outcome") == "broken" and not remembers("sten", "gorge"):
    ~ remember("sten", "gorge")
    Sten: The ones from the gorge come up here and give me names. They've nowhere to put them. I say I'll see what I can remember.
}
{ people_carried() >= 1 and not remembers("sten", "lips"):
    ~ remember("sten", "lips")
    Sten: Your lips move when you think nobody's looking. I do that. Whose are yours?
}
-> runhem_reacts("sten") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("sten", "Sten")
* {not remembers("sten", "stones")} [Ask why the stones are blank] Signe: There's nothing on them.
    ~ remember("sten", "stones")
    Sten: What would there be? They're not for reading. I say them. Every evening, all of them, out loud. Then they've been said.
    -> talk
* {remembers("sten", "stones") and not remembers("sten", "one_more")} [Ask to hear them] Signe: Say them now.
    ~ remember("sten", "one_more")
    He takes off his cap.
    Sten: Karin. Per. Ingrid. Little Per. Olof. Elin. Jakob. Marta. Anders. Tilda.
    { flag("sten_told"):
    - "true": Sten: Disa.
    - "madeup": Sten: Anna!
    - else: Sten: And one more.
    }
    He puts his cap back on. {has_flag("sten_told"): There are eleven stones. | Ten names. There are eleven stones.}
    -> talk
* {remembers("sten", "one_more") and not remembers("sten", "lost") and not has_flag("sten_told")} [Ask who the last one is] Signe: Who is one more?
    ~ remember("sten", "lost")
    Sten: I dug it. I know I did. The ground was like iron, and it was a small one.
    Sten: I get that far every evening. I think, now it'll come. And then I say one more.
    -> talk
* {remembers("ragna", "chair") and not remembers("sten", "ansgar")} [Ask where Ansgar is buried] Signe: Where is Ansgar?
    ~ remember("sten", "ansgar")
    Sten: Not here. I've dug for everyone, and my father before me. Nobody has asked us to dig for him.
    -> talk
* {has_flag("quest_one-more_started") and has_flag("heard_disa") and flag("sten_told") != "true"} [Tell him her name] -> q_sten_true
* {has_flag("quest_one-more_started") and not has_flag("sten_told")} [Make up a name for him] -> q_sten_madeup
* {has_flag("quest_one-more_started") and not has_flag("sten_told")} [Tell him to leave it empty] -> q_sten_silence
* {not has_offered("sten") and (flag("sten_told") == "true" or flag("sten_told") == "madeup")} [Ask if he would give you something] -> q_sten_gives
* {not has_offered("sten") and flag("sten_told") != "true" and flag("sten_told") != "madeup"} [Ask if he would give you something] Signe: Is there anything you would give me? To keep?
    Sten: The first one I dug, perhaps. But they go in order, and I've one missing. Ask me when I've got them all.
    -> talk
* {can_lean("sten")} [Ask, and lean on it a little] -> leaned_on("sten", "Sten")
+ {not carries_echoes()} [Take everything] -> take_everything("sten", "Sten")
+ [Leave] -> END

// --- Hedda and Nils: keep goats at the edge of town. Their son went through the ice nine years ago.
=== hedda ===
{ is_hollowed("hedda"): -> hollowed("Hedda") }
{ flag("met_hedda"):
    Hedda: You again. {flag("boy_told") == "truth": Sit down, if you like. | Count your buttons.}
- else:
    ~ set_flag("met_hedda", true)
    ~ remember("hedda", "met")
    A woman calls: two notes, the second one higher. Every goat on the slope lifts its head.
    Hedda: If you've got food on you, they'll have it. If you haven't, they'll have your sleeve.
}
{ known_before() and not remembers("hedda", "song"):
    ~ remember("hedda", "song")
    Hedda: I know who you are, I've heard it sung. They're only goats. There's nothing in them you'd want.
}
-> runhem_reacts("hedda") ->
-> q_boy_adds_up ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("hedda", "Hedda")
* {not remembers("hedda", "husband") and not is_gone("nils")} [Ask about the man by the path] Signe: Who's that, over there?
    ~ remember("hedda", "husband")
    Hedda: Nils. My husband.
    She scratches a goat behind the ear for some time.
    Hedda: We talk about the goats.
    -> talk
* {remembers("nils", "wedding") and not remembers("hedda", "wedding") and not is_gone("nils")} [Ask about the saint at her wedding] Signe: Nils says that the saint came to your wedding.
    ~ remember("hedda", "wedding")
    Hedda: There were nine people and a dog at my wedding.
    She looks across at him. He lifts a hand and smiles.
    Hedda: He loved that dog.
    -> talk
* {has_flag("why_you_left_for") and not remembers("hedda", "sled")} [Ask about the last sled] Signe: Were you here when the sled stopped?
    ~ remember("hedda", "sled")
    { flag("why_you_left_for") == "hollow":
        Hedda: There was one they had to lift down. I brought her some milk. I held it for her until it was cold.
    - else:
        Hedda: A little one came over and asked what they were called. I said they're called goats. She'd named all four before the men shouted for her.
        Hedda: That's Captain, there. He comes to it.
        { has_keepsake("swim") and has_keepsake("whyYouLeft"): Of course he's called Captain. }
    }
    -> talk
* {not remembers("hedda", "bell")} [Ask why one of them has no bell] Signe: That one has lost its bell.
    ~ remember("hedda", "bell")
    Hedda: Out by the tarn. It can stay there.
    Signe: I could look for it.
    Hedda: We don't go to the tarn.
    -> talk
* {has_flag("quest_boy_started") and has_flag("knows_call") and not has_flag("boy_told")} [Tell her what he called] -> q_hedda_truth
* {has_flag("quest_boy_started") and (has_flag("read_tarn") or has_flag("knows_call")) and not has_flag("boy_told")} [Tell her that he never said a word] -> q_hedda_lie
* {has_flag("quest_boy_started") and has_flag("found_goat_bell") and not has_flag("boy_told")} [Give her the bell, and say nothing] -> q_hedda_leave
* {not has_offered("hedda") and flag("boy_told") == "truth"} [Ask if she would give you something] -> q_hedda_gives
* {not has_offered("hedda") and flag("boy_told") != "truth"} [Ask if she would give you something] Signe: Is there anything you would give me? To keep?
    Hedda: I've one thing. I use it every morning.
    -> talk
* {can_lean("hedda")} [Ask, and lean on it a little] -> leaned_on("hedda", "Hedda")
+ {not carries_echoes()} [Take everything] -> take_everything("hedda", "Hedda")
+ [Leave] -> END

=== nils ===
{ is_hollowed("nils"): -> hollowed("Nils") }
{ flag("met_nils"):
    { flag("boy_told") == "truth": Nils: It's cold today. | Nils: Fine day! }
- else:
    ~ set_flag("met_nils", true)
    ~ remember("nils", "met")
    A man stands with a mallet in one hand and nothing in the other, smiling at the snow in front of him.
    Nils: Fine day!
    It isn't, particularly.
}
{ known_before() and not remembers("nils", "song"):
    ~ remember("nils", "song")
    Nils: You're the girl who empties people! They've made a song. It sounds restful.
}
-> runhem_reacts("nils") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("nils", "Nils")
* {not remembers("nils", "wedding") and flag("boy_told") != "truth"} [Ask about him and Hedda] Signe: You and Hedda keep the goats?
    ~ remember("nils", "wedding")
    Nils: Twenty years. You should have seen the wedding! The whole town came. The saint came, and asked what we would give each other, and we gave it. And it was no trouble to give.
    -> no_trouble ->
    -> talk
* {not remembers("nils", "sleep") and flag("boy_told") != "truth"} [Ask why he is so cheerful] Signe: You're in a good mood.
    ~ remember("nils", "sleep")
    Nils: I sleep! I didn't, for years. Now I lie down, and then it's morning.
    He looks down.
    Nils: My boots are wet, though. Every morning. I can't think why.
    -> talk
* {remembers("nils", "sleep") and not remembers("nils", "awake") and flag("boy_told") != "truth"} [Ask what kept him awake] Signe: What was it that kept you awake?
    ~ remember("nils", "awake")
    Something begins to happen in his face. Then it stops.
    Nils: I don't remember. Isn't that good?
    -> talk
* {not has_offered("nils") and (flag("boy_told") == "truth" or flag("boy_told") == "lie")} [Ask if he would give you something] -> q_nils_gives
* {not has_offered("nils") and flag("boy_told") != "truth" and flag("boy_told") != "lie"} [Ask if he would give you something] Signe: Is there anything you would give me? To keep?
    Nils: Of course! Have whatever you like!
    He looks for it. You can see him go from room to room in there, opening doors. He comes back out with his hands empty, still smiling.
    -> talk
* {can_lean("nils")} [Ask, and lean on it a little] -> leaned_on("nils", "Nils")
+ {not carries_echoes()} [Take everything] -> take_everything("nils", "Nils")
+ [Leave] -> END

// --- Vidar: leads Kronvall's wardens at the north mark. Keeps away from the hall. There by night, too.
=== vidar ===
{ is_hollowed("vidar"): -> hollowed("Vidar") }
{ has_flag("vidar_home"): -> indoors }
{ flag("met_vidar"):
    Vidar: {has_flag("runhem_night"): You're up. People who come here at night don't usually look at me. | There's still nothing up here.}
- else:
    ~ set_flag("met_vidar", true)
    ~ remember("vidar", "met")
    A man of thirty stands beside the sled in a grey coat, with a staff. The lanterns are lit{has_flag("runhem_night"):.|, in the middle of the day.}
    Vidar: {has_flag("runhem_night"): You're awake. That's unusual, up here. | There's nothing up here. Go back down where it's warm.}
}
{ known_before() and not remembers("vidar", "report"):
    ~ remember("vidar", "report")
    Vidar: You're the one from the lake. The report about you went north past here. I heard that somebody read it twice.
}
-> runhem_reacts("vidar") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("vidar", "Vidar")
* {not remembers("vidar", "waiting")} [Ask who he is waiting for] Signe: Who's the sled for?
    ~ remember("vidar", "waiting")
    Vidar: Whoever comes.
    Signe: You take them.
    Vidar: I've never laid a hand on anyone. They walk up here, and I help them into the sled. They've mostly come out without their coats.
    -> talk
* {not remembers("vidar", "hall")} [Ask why he doesn't come in to the fire] Signe: It's cold up here. There's a hall down there.
    ~ remember("vidar", "hall")
    Vidar: I know there is.
    Vidar: If the wind gets up, count the poles. There are forty-one.
    { remembers("eskil", "poles"):
        Eskil can say that without looking. You wonder who taught this one.
    }
    -> talk
* {has_flag("heard_names") and has_flag("runhem_night")} ["And Vidar, who has no stone."] Signe: Sten says the names every evening. All the dead. And at the end he says: and Vidar, who has no stone.
    -> called_home
* {has_flag("why_you_left_for") and not remembers("vidar", "sled")} [Ask about the last sled] Signe: The last sled from the south. Who was on it?
    ~ remember("vidar", "sled")
    { flag("why_you_left_for") == "hollow":
        Vidar: Nobody asks me that. Some children. One had to be carried from the one sled to the other.
    - else:
        Vidar: Nobody asks me that. Some children. One of them waved to the lanterns.
    }
    Signe: And then?
    Vidar: Then it's two days across the plain, and then it's Kronvall. I turn back before the gate.
    -> talk
* {can_lean("vidar")} [Ask, and lean on it a little] -> leaned_on("vidar", "Vidar")
+ {not carries_echoes()} [Take everything] -> take_everything("vidar", "Vidar")
+ [Leave] -> END

// By the name they say among the dead. He walked up here once himself.
= called_home
He doesn't move. The staff does, a little, against the side of the sled.
Vidar: Every evening?
Signe: Every evening.
Vidar: They think I'm dead.
Signe: They think you ought to be said.
He looks at the smoke down there. Then he puts the staff down across the sled, as carefully as if it belonged to somebody.
Vidar: I used to stand up here and look for that. I thought it was to see which way the wind was.
~ call_vidar()
He goes past you, down along the poles. After the third one you can hear that he is counting.
-> END

// He came in, and somebody moved up on the bench.
= indoors
{ not remembers("vidar", "moved_up"):
    ~ remember("vidar", "moved_up")
    Vidar stands close to the door, in his grey coat, where one stands if one is going away again.
    Vidar: They moved up. Nobody said anything. They only moved up.
- else:
    Vidar: I still can't sit with my back to the door.
}
-> runhem_reacts("vidar") ->
+ {carries_echoes()} [Take everything] -> take_everything("vidar", "Vidar")
* {not has_offered("vidar")} [Ask what he has left] Signe: You gave them all of it, when you walked. What have you got left?
    Vidar: One thing. They never asked for it, so I didn't know that I had it.
    Vidar: The smoke from in here. How it stood, in the evenings. I looked for it every day up there. You can have it. I've got the fire, now.
    ~ offer("vidar")
    ~ remember("vidar", "given")
    -> END
* {can_lean("vidar")} [Ask, and lean on it a little] -> leaned_on("vidar", "Vidar")
+ {not carries_echoes()} [Take everything] -> take_everything("vidar", "Vidar")
+ [Leave] -> END

// --- The sentence. With Father's story, Signe knows it the first time she hears it. The game says no more than that.
=== no_trouble ===
{ not has_flag("heard_no_trouble"):
    ~ set_flag("heard_no_trouble", true)
    { has_keepsake("story"): That's how Father's story ends. Those words. You had always thought they were his. }
}
->->

// --- How Runhem reacts when Signe empties someone here.
=== runhem_reacts(who) ===
{ seen_in_runhem():
    { who:
    - "ylva": Ylva: They saw you, with {flag("seen_hollowing")}. There's food. You can have it out here.
    - "ragna": Ragna: There's no line in the law for what you did to {flag("seen_hollowing")}. I've been through all of it.
    - "eskil": He has seen you coming, and started to count.
    - "sten": Sten: I don't know if I'm to say {flag("seen_hollowing")} in the evenings now. Nobody can tell me.
    - "hedda": Hedda: I've heard about {flag("seen_hollowing")}. You stay on that side of the goats.
    - "nils": Nils: They say you did it to {flag("seen_hollowing")}! Did it hurt? They say it doesn't.
    - "vidar": Vidar: Up here they're asked first. I thought you should know that, about {flag("seen_hollowing")}.
    }
}
{ who == "eskil" and is_hollowed("ragna"): Eskil: Grandmother doesn't say when I get it wrong any more. }
{ who == "ragna" and is_hollowed("eskil"): Ragna: The boy has stopped counting. Four evenings of law, and nobody to have it from me. }
{ who == "hedda" and is_hollowed("nils"): Hedda: Nils stands there like he always did. It was evening before I noticed. }
{ who == "nils" and is_hollowed("hedda"): Nils: Hedda has stopped calling them. They come anyway, and look at her. }
// Those who walked north.
{ who == "hedda" and is_gone("nils"): Hedda: They keep telling me how gladly he went. I've stopped saying that he had no coat on. }
{ who == "eskil" and is_gone("ragna"): Eskil: Grandmother walked up. I know it as far as the third evening. After that there's nobody to ask. }
{ who == "ragna" and is_gone("eskil"): Ragna: The boy walked up. They've told me how fine it was, and I've said it after them. And then I went in and counted the bowls. }
{ who == "sten" and went_north(): Sten: Am I to say the ones who walk? They're not dead. They're not anything I have a word for. }
{ who == "nils" and went_north(): Nils: Have you heard? They went up in the night! They sang! }
{ who == "sten" and has_flag("vidar_home") and not is_hollowed("vidar"): Sten: I said the names last night, and left one out. He was standing by the door. }
{ who == "ylva":
    { flag("ylva_stay"):
    - "promised": Ylva: Weren't you on your way? It's still there, your place. I've washed it.
    - "refused": Ylva: There's food. You don't have to sit down for it.
    - "left": Ylva: There you are. I thought you had gone without eating.
    }
}
{ who == "vidar" and went_north() and not has_flag("vidar_home"): Vidar: They thanked me. They always do. }
{ who == "ylva" and went_north():
    Ylva: They went so gladly, all of them. And it was...
    She looks at the bowls. She has put out too many.
}
{ is_hollowed("ylva"):
    { who == "ragna": Ragna: Nobody told anything last night. We sat there and looked at each other. }
    { who == "eskil": Eskil: Ylva didn't ask me if I'd eaten. }
    { who == "sten": Sten: I said the names, and Ylva looked at me as if I'd made them up. }
}
{ who == "ylva" and (is_hollowed("ragna") or is_hollowed("eskil") or is_hollowed("sten") or is_hollowed("hedda") or is_hollowed("nils")) and not seen_in_runhem():
    Ylva: There's somebody in there who doesn't know the way to their own mouth. I have to hold the spoon.
}
->->

// Somebody in Runhem saw her do it.
=== function seen_in_runhem() ===
~ temp by = flag("seen_by")
~ return has_flag("village_knows") and (by == "ylva" or by == "ragna" or by == "eskil" or by == "sten" or by == "hedda" or by == "nils" or by == "vidar")
