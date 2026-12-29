// The people of Gråslätten (chapter 4). From docs/chapter-4-graslatten.md. Those
// who wait to be helped are in troubles.ink, the rows in rows.ink, and the
// fourth evening and the fifth morning in field.ink.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// What has been done to somebody with all three domains (src/systems/reach.ts).
=== wants_you(who, name) ===
{name}: {~I was just thinking of you.|What would you like?|I'm so glad.}
+ [Ask what they want themself] Signe: What do you want?
    {name} thinks about it, for your sake.
    {name}: What you want.
    -> END
+ {not is_hollowed(who)} [Take everything] -> take_everything(who, name)
+ [Leave] -> END

=== function on_the_field() ===
~ return flag("gras_day") >= 5 and not has_flag("field")

// Word gets round, on a plain where one can see so far.
=== plain_reacts(who) ===
{ seen_here() and not is_hollowed(who):
    { not remembers(who, "saw"):
        ~ remember(who, "saw")
        { who:
        - "ansgar": Ansgar: I know what it looks like, when somebody has just been emptied. I needn't ask who did it. You look well.
        - "gunnel": Gunnel: We've room for one more in the rows. We always have. I'd like you to stand where I can see your hands.
        - "birger": Birger: They've been washed already. The first evening is important. I'd thank you not to go near them.
        - "marta": Märta: I felt for a pulse, and there was one. That's what's so terrible about it.
        - "elof": Elof: The children have asked me what the new one's called. For once I knew the answer.
        - "tyra": Tyra: Are you going to do me as well?
        }
    }
}
->->

// --- Ansgar: kept the hall in Runhem a hundred years ago, and gave a child his coat.
=== ansgar ===
{ is_hollowed("ansgar"): -> hollowed("Ansgar") }
{ flag("met_ansgar"):
    Ansgar: {~There's soup.|Sit down, if you're staying.|Mind him, there. He's just been washed.}
- else:
    ~ set_flag("met_ansgar", true)
    ~ remember("ansgar", "met")
    { has_keepsake("coat"):
        Somebody is talking, in among the rows. You know the voice before you have seen the face. You were cold, and it said: there, now. That's better.
        Ansgar: There, now. That's better. Lift your arm for me.
        He is buttoning a coat on a man who doesn't help. He is older than anybody you have ever seen. Then he looks up, and sees what you have on.
        Ansgar: Was it warm enough?
        Signe: Yes.
        Ansgar: I did wonder. It was a bit thin over the shoulders.
        ~ remember("ansgar", "coat")
    - else:
        A very old man is buttoning a coat on somebody who doesn't help. He looks up, and goes on looking.
        He looks at your shoulders, where there is nothing in particular. It takes him a long time. Then he understands, and he doesn't say what.
        Ansgar: There's soup. You'll be cold.
        ~ remember("ansgar", "looked")
    }
    Ansgar: You can sleep in the hut. I don't, much. {has_flag("runhem_stands_here"): Some came by on sleds a while ago, from up my way. They got off here. I've put them at the end of the row.}
}
-> plain_reacts("ansgar") ->
{ flag("gras_day") >= 3 and has_flag("guest") and not remembers("ansgar", "used_to_ask"):
    ~ remember("ansgar", "used_to_ask")
    He has a bowl in his hand, and it isn't his. He nods towards the road, and at whoever is standing on it.
    Ansgar: That one's had two helpings. Wet right through, and so pleased about it.
    Ansgar: She used to ask, too.
}
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("ansgar", "Ansgar")
* {not remembers("ansgar", "him")} [Ask who he is washing] Signe: Who's that?
    ~ remember("ansgar", "him")
    ~ set_flag("ansgar_slip", true)
    Ansgar: He's not from either side. People think that he is, both of them, and I let them.
    Ansgar: He was a clever lad. He could look at a wall and say where it'd go. He'd a sister who was a head taller, and she never let him forget it.
    -> talk
+ {has_flag("ansgar_slip") and has_flag("read_doorpost") and not has_flag("said_jon")} [Say his name] Signe: Jon.
    ~ set_flag("knows_jon", true)
    ~ set_flag("said_jon", true)
    ~ remember("ansgar", "jon")
    You say it to the man in the coat. Nothing happens. He looks past your shoulder, at the snow.
    Ansgar has to sit down. He feels for the stool with one hand, and it isn't where he thought.
    Ansgar: Nobody's called him that since she did.
    Ansgar: She came looking for him, the day that they all stood here with their spears down. She was going to end it, and he was in it, and she couldn't pick. You can't, with that. It takes those who are in front of you.
    { has_keepsake("shame"):
        Ansgar: And afterwards she burned it. I'm sure of that. I saw her go past him, the same evening. She said good evening to him.
        You think of the day that you ran. You think of what it would be worth to you, not to have it. You know to the penny what it would be worth.
    - else:
        Ansgar: And afterwards she burned it. I saw her go past him the same evening. She said good evening to him.
        You wonder what there was to burn. It wasn't as if she'd meant it.
    }
    -> talk
* {not remembers("ansgar", "age")} [Ask how old he is] Signe: How old are you?
    ~ remember("ansgar", "age")
    Ansgar: A hundred and twenty, I think. I gave her something, once, when she was new at it. She asked so nicely. It's still in her. As long as she has it, I don't seem to get any further.
    Ansgar: So if anybody ever puts a stop to her, that will be that for me too. I'd like you to know that I've had time to think about it. And that I'd like my supper first.
    -> talk
* {not remembers("ansgar", "villages")} [Ask about the villages] Signe: What are they quarrelling about?
    ~ remember("ansgar", "villages")
    Ansgar: The middle rows. The ones who fell in together, so to speak. They used to know by heart who was whose. The Tithe's had that off them, a little every year. One doesn't notice, with a little.
    Ansgar: And now they know that somebody's theirs, and they don't know who. That's much worse than not knowing anything.
    -> talk
* {not remembers("ansgar", "names")} [Ask if one could find out who they are] Signe: Could one find out who they are?
    ~ remember("ansgar", "names")
    Ansgar: One would have to look at them. People don't, they look at the buttons. And then one would have to sit with somebody long enough for them to say what they didn't know that they knew.
    Ansgar: You won't get round to all of them. But a few would go a long way.
    -> talk
* {not has_flag("told_bjorn")} [Ask about the half spoon on his wall] Signe: That spoon's broken.
    ~ set_flag("told_bjorn", true)
    ~ remember("ansgar", "spoon")
    Ansgar: Split. There was one bowl and one spoon, and the two of them on either side of a fire, the last evening. So he split it. Björn. He was from the other army.
    Ansgar: He's got the other half in his belt still. Nobody asks him about it.
    -> talk
* {has_domain("thought") and not remembers("ansgar", "leaned")} [Ask, and lean on it a little] You ask. And you lean on it, no more than one leans on a door to see if it is shut.
    ~ remember("ansgar", "leaned")
    It is shut. He puts down the pail.
    Ansgar: No. I know what that is. I've had it done to me by somebody who was better at it.
    Ansgar: Have some soup.
    -> talk
+ {has_flag("guest") and not has_flag("guest_fate")} [Ask what to do about the one on the road] Signe: What do I do about them?
    Ansgar: I don't know. I've only ever given them soup.
    -> talk
+ {not carries_echoes()} [Take everything] -> take_everything("ansgar", "Ansgar")
+ [Leave] -> END

// --- Jon.
=== jon ===
{ flag("met_jon"):
    { has_flag("said_jon"): Jon. He stands where he stood. | He stands by the hut, buttoned up to the chin. }
- else:
    ~ set_flag("met_jon", true)
    ~ remember("jon", "met")
    A man of twenty-five or so. His hair has been cut, not very well, by somebody who took care over it.
    He wears a soldier's belt and no colours. His hands are a mason's.
}
-> talk

= talk
* {not remembers("jon", "hand")} [Look at his hands] There is a mark on the inside of his wrist, pricked in with soot: a small cut, with a line across it.
    ~ remember("jon", "hand")
    { has_flag("read_lintel"):
        You have seen it on a lintel in Järnfors, the ninth of nine. Somebody had scratched it out.
        ~ set_flag("ansgar_slip", true)
    - else:
        It looks like something that one would cut in stone.
    }
    -> talk
* {has_flag("ansgar_slip") and has_flag("read_doorpost") and not has_flag("knows_jon")} [Think of the marks on a doorpost] MAREN, and lower down, JON. A hand's width up, and then no more marks.
    ~ set_flag("knows_jon", true)
    ~ remember("jon", "who")
    He grew up after all. You hold your hand flat over his head, the way one does. He would have reached her chin.
    -> talk
* {(has_offered("gerda") or remembers("gerda", "grandmother")) and not remembers("jon", "gerda")} [Think of what Old Gerda told you] Old Gerda's grandmother said that Maren had chapped hands. Nobody in Kallsjö ever said that there were two of them.
    ~ remember("jon", "gerda")
    -> talk
+ [Leave] -> END

// --- Märta: keeps the sick of Östanrad alive. Holds Kin.
=== marta ===
{ is_hollowed("marta"): -> hollowed("Märta") }
{ flag("met_marta"):
    Märta: {~Wipe your feet.|I've got my hands full. Go on, I'm listening.|Is it you that's ill, or somebody else?}
- else:
    ~ set_flag("met_marta", true)
    ~ remember("marta", "met")
    A woman comes out backwards through a door, with a basin in her arms. She has her sleeves rolled up in the middle of winter.
    Märta: If it's a birth, I'll come. If it's a cough, I'll come afterwards.
}
{ has_flag("vidar_home") and not remembers("marta", "warden"):
    ~ remember("marta", "warden")
    Märta: There's a man come to live in the last house. He used to hold a lantern for them, up by Runhem, and then there was nobody to hold it for. He carries water for me. He asks before he puts it down.
}
-> plain_reacts("marta") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("marta", "Märta")
* {not remembers("marta", "keep")} [Ask how she keeps them alive] Signe: They say that you keep people alive.
    ~ remember("marta", "keep")
    Märta: I sit there. That's most of it. Somebody has to be there who hasn't given up, and it can't always be the mother.
    { helped_count("quick") >= 2:
        Märta: I've had less to do since you came. I ought to be glad. I went to see one of them, and she thanked me for coming, and I couldn't think who she put me in mind of.
    }
    -> talk
* {not has_flag("sat_with_marta") and flag("light_left") >= 2 and not seen_here()} [Take a turn at a bedside (half the day)] Signe: Who's next? I can sit.
    ~ spend_light(2)
    ~ set_flag("sat_with_marta", true)
    ~ remember("marta", "sat")
    It is a man with a fever. He takes you for his sister, and then for a horse. You change the water. You do it until the window is grey.
    Märta: You didn't do anything to him.
    Signe: No.
    Märta: You could have.
    -> talk
* {marta_gives()} [Ask what she holds that she gives nobody] Signe: What have you got that you don't give anybody?
    Märta: There was a boy. He'd stopped. I went on anyway, for as long as it takes to be ashamed of oneself, and a bit longer. And then he breathed.
    Märta: It was that grey time, before morning. His mother said: oh, there you are. As if he'd been out.
    ** [Take her memory] Signe: I'll look after it.
        ~ offer("marta")
        ~ remember("marta", "gave")
        She gives it to you with wet hands. Then she dries them.
        Märta: Now I'll have to go on without knowing that it works. Well. Most people do.
        -> END
    ** [Leave it with her] Signe: No. You'll need it.
        Märta: I dare say.
        -> END
* {can_lean("marta")} [Ask, and lean on it a little] -> leaned_on("marta", "Märta")
+ {not carries_echoes()} [Take everything] -> take_everything("marta", "Märta")
+ [Leave] -> END

=== function marta_gives() ===
~ return not has_offered("marta") and not seen_here() and (has_flag("sat_with_marta") or helped_how("cough") == "slow" or helped_how("hand") == "slow")

// --- Elof: teaches the children of Västanrad the names of the rows. Holds Thought.
=== elof ===
{ is_hollowed("elof"): -> hollowed("Elof") }
{ flag("met_elof"):
    Elof: {~The children have gone home. You can have a bench, if you like.|I was just going over it.|Good evening. Or is it morning?}
- else:
    ~ set_flag("met_elof", true)
    ~ remember("elof", "met")
    A tall man stands in front of an empty bench, beating time with two fingers.
    Elof: Arne by the stone, and Sven at his side. Per with the, Per with the... Per with the something.
    He sees you, and puts his hand in his pocket.
}
{ people_carried() > 0 and not remembers("elof", "counts"):
    ~ remember("elof", "counts")
    Elof: You look at them as if you were counting. Most people look away. I only mention it.
}
-> plain_reacts("elof") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("elof", "Elof")
* {not remembers("elof", "rhyme")} [Ask about the rhyme] Signe: What's that you're saying?
    ~ remember("elof", "rhyme")
    Elof: The rows. All three hundred. One learns it when one's nine, and then one has it. It says who's whose. It used to.
    Elof: The Tithe takes a verse at a time. One gets to the end of the winter, and there's one line fewer, and it still scans.
    -> talk
* {remembers("elof", "rhyme") and not has_flag("told_rasmus")} [Say that some of it sounds new] Signe: Some of those lines sound newer than the others.
    ~ set_flag("told_rasmus", true)
    ~ remember("elof", "madeup")
    He looks at the door. There is nobody there.
    Elof: I couldn't stand there and say "something" to a child. So I say a name. They write to them, you see. At midwinter. They'd got nobody to write to.
    Elof: There's one line in the middle rows that I'd swear to. "Rasmus who counted, and wrote it all down." He had a slate. The rest of that verse is mine.
    -> talk
* {has_flag("told_rasmus") and not has_flag("sat_with_elof") and flag("light_left") >= 2 and not seen_here()} [Go through it with him, line by line (half the day)] Signe: Say it from the beginning. We'll find out which ones are yours.
    ~ spend_light(2)
    ~ set_flag("sat_with_elof", true)
    ~ remember("elof", "sat")
    It takes until dark. He says a line, and you say if it sounded as though he was looking for it. There are eighty-one of his.
    Elof: Eighty-one. I'd told myself about twenty.
    He writes the numbers on the wall with a piece of chalk, where the children will see it.
    -> talk
* {elof_gives()} [Ask what he holds that he gives nobody] Signe: What have you got that you don't give anybody?
    Elof: I have it whole. Not now. Then. I was nine, and I stood on that bench, and said it from the first to the last, and it was all true. I can't hear the words any more. But I can hear that they're right.
    ** [Take his memory] Signe: I'll keep it as it was.
        ~ offer("elof")
        ~ remember("elof", "gave")
        A boy's voice goes past you, very fast, with no breath left for the last ones.
        Elof: Now I've only the ones I made up. At least I know which they are.
        -> END
    ** [Leave it with him] Signe: No. Then nobody would know that there was a right one.
        Elof: No.
        -> END
* {can_lean("elof")} [Ask, and lean on it a little] -> leaned_on("elof", "Elof")
+ {not carries_echoes()} [Take everything] -> take_everything("elof", "Elof")
+ [Leave] -> END

=== function elof_gives() ===
~ return not has_offered("elof") and not seen_here() and (has_flag("sat_with_elof") or (has_flag("told_rasmus") and (helped_how("letter") == "slow" or helped_how("dream") == "slow")))

// --- Gunnel: speaks for Östanrad.
=== gunnel ===
{ is_hollowed("gunnel"): -> hollowed("Gunnel") }
{ on_the_field(): -> the_field }
{ has_flag("field"): -> after_field_gunnel }
{ flag("met_gunnel"):
    Gunnel: {flag("gras_day") >= 4: You'll have seen what's leaning on the trestle. I'm not proud of it. | Well?}
- else:
    ~ set_flag("met_gunnel", true)
    ~ remember("gunnel", "met")
    A broad woman of sixty is counting coats on a line. She doesn't stop because you have come.
    Gunnel: Forty-one. There were forty-two last night.
    { somebody_called_home(): Gunnel: You're the one from Runhem, who went out in the dark after people. We heard about that. }
    Gunnel: You go about among folk, they say. Then you can tell me something. Whose are the middle rows?
}
{ flag("gras_day") >= 2 and not remembers("gunnel", "coat"):
    ~ remember("gunnel", "coat")
    Gunnel: One of ours was burned last night. The coat. While he stood in it, for all I know. They put him out, whoever they were. One has to give them that.
}
-> plain_reacts("gunnel") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("gunnel", "Gunnel")
* {not has_flag("told_erik_east")} [Ask why the middle rows matter] Signe: Why does it matter whose they are?
    ~ set_flag("told_erik_east", true)
    ~ remember("gunnel", "grandfather")
    Gunnel: Because my great-grandfather's in one of them. Erik. Third from the field, on the left side, with a brass buckle. I washed that man's face when I was seven, with my father's hand on top of mine.
    Gunnel: And then I'm told that he's somebody else's.
    -> talk
* {not remembers("gunnel", "peace")} [Ask who began it] Signe: Who was it that began?
    ~ remember("gunnel", "peace")
    Gunnel: Nobody's begun. Nobody ever has, here. It's been quiet for a hundred years. We didn't make it quiet, it was just like that when we got here.
    -> talk
* {has_flag("named_erik") and not remembers("gunnel", "same")} [Tell her that Birger's man has the same buckle] Signe: Birger washes a man called Erik. Brass buckle. Third from the field.
    ~ remember("gunnel", "same")
    She takes down a coat, and folds it, and hangs it up again.
    Gunnel: He had a daughter. My grandmother. I never heard that he had more than the one.
    Gunnel: Don't say that to anybody else. Not until I've slept.
    -> talk
* {can_lean("gunnel")} [Ask, and lean on it a little] -> leaned_on("gunnel", "Gunnel")
+ {not carries_echoes()} [Take everything] -> take_everything("gunnel", "Gunnel")
+ [Leave] -> END

// --- Birger: speaks for Västanrad.
=== birger ===
{ is_hollowed("birger"): -> hollowed("Birger") }
{ on_the_field(): -> the_field }
{ has_flag("field"): -> after_field_birger }
{ flag("met_birger"):
    Birger: {flag("gras_day") >= 4: It's not that I want to. You can write that down somewhere. | Yes?}
- else:
    ~ set_flag("met_birger", true)
    ~ remember("birger", "met")
    A heavy man of sixty sits on a chopping block with a coat across his knees, taking in the shoulders.
    Birger: I made it too big. I always make them too big for him. I think that he'll grow into it.
    Birger: You've been over there, I suppose. Then she'll have asked you. I'll ask you too, so that it's fair. Whose are the middle rows?
}
{ flag("gras_day") >= 2 and not remembers("birger", "coat"):
    ~ remember("birger", "coat")
    Birger: That coat wasn't us. I've asked every one of them, and looked at their hands. It wasn't us. I think.
}
-> plain_reacts("birger") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("birger", "Birger")
* {not has_flag("told_erik_west")} [Ask who the coat is for] Signe: Who's it for?
    ~ set_flag("told_erik_west", true)
    ~ remember("birger", "grandfather")
    Birger: Great-grandfather. Erik. On the left, third from the field. You can't miss him, he's got a buckle.
    Birger: He left a boy behind him here. Otherwise I wouldn't be sitting here.
    -> talk
* {not remembers("birger", "tending")} [Ask what happens if nobody tends them] Signe: What happens if nobody washes them?
    ~ remember("birger", "tending")
    Birger: Nothing. They'd stand there. That's what I can't get anybody to understand, who isn't from here. It's not for them that we do it.
    -> talk
* {has_flag("named_erik") and not remembers("birger", "same")} [Tell him that Gunnel's man has the same buckle] Signe: Gunnel washes a man called Erik. Brass buckle. Third from the field.
    ~ remember("birger", "same")
    He sews three stitches, and they are all of them crooked.
    Birger: So that's why he's always clean when I get there.
    -> talk
* {can_lean("birger")} [Ask, and lean on it a little] -> leaned_on("birger", "Birger")
+ {not carries_echoes()} [Take everything] -> take_everything("birger", "Birger")
+ [Leave] -> END

// --- Tyra: seven, with a Hollow of her own. Lilja's trace.
=== tyra ===
{ is_hollowed("tyra"): -> hollowed("Tyra") }
{ flag("met_tyra"):
    Tyra: {flag("gras_day") >= 4: I'm to stay indoors tomorrow. But who's going to stand with him? | We're having our lesson. You can listen.}
- else:
    ~ set_flag("met_tyra", true)
    ~ remember("tyra", "met")
    A small girl is standing in front of a boy who is just as tall as she is, and doing up his top button.
    Tyra: I got him on my birthday. He's called Drum. He isn't really, but that's what he did. You can say good day to him. He won't mind.
}
-> plain_reacts("tyra") ->
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("tyra", "Tyra")
* {not has_flag("mitten_seen")} [Ask about {flag("why_you_left_for") == "hollow": the last sled|his mitten}] {flag("why_you_left_for") == "hollow": Signe: Did a sled come by here? | Signe: Where did he get that?}
    ~ set_flag("mitten_seen", true)
    { flag("why_you_left_for") == "hollow":
        ~ remember("tyra", "still")
        Tyra: Yes. There was a girl on it who stood so still. They'd stopped for water, and she'd got off, and she stood just there. We nearly gave her a place.
        Tyra: Birger had even got a coat out. And then the man said no, that one's going on.
        You ask which way she was facing. Tyra shows you.
    - else:
        { has_keepsake("swim"):
            ~ remember("tyra", "mitten")
            It is orange. You know it at once. There is a hole in the thumb, that you were going to darn.
            Tyra: There was a girl on the sled. She felt his hand, and it was cold, so she gave him hers. She'd only the two.
            So now Lilja has one cold hand. You stand there, and hold on to your own.
        - else:
            ~ remember("tyra", "somebody")
            Tyra: There was a girl on the sled. She felt his hand, and it was cold, so she gave him hers. She'd only the two.
            Signe: That was kind of her.
            It was. You hope that somebody has given her another.
        }
    }
    -> talk
* {not remembers("tyra", "seven")} [Ask what it is like to have one] Signe: Is it hard?
    ~ remember("tyra", "seven")
    Tyra: No. One washes behind the ears. And one has to say what one's done all day, because they can't see.
    Tyra: When I'm old he'll be just like this. Then I'll look like his granny.
    -> talk
* {can_lean("tyra")} [Ask, and lean on it a little] -> leaned_on("tyra", "Tyra")
+ {not carries_echoes()} [Take everything] -> take_everything("tyra", "Tyra")
+ [Leave] -> END

// --- Whoever has walked here, to give her more (from the third day).
=== guest ===
{ flag("guest_fate") == "taken":
    { guest_name() }: {~I might have something more. I'll look.|I'll wait here. It's no trouble.|Isn't it a lovely road?}
    -> END
}
{ flag("guest_fate") == "sent":
    { guest_name() }: {~Yes. I'm going soon.|You said that I should go home. That was kind of you.}
    They stay where they are.
    -> END
}
{ flag("met_guest"):
    { guest_name() }: There you are. I've been so looking forward to it.
- else:
    ~ set_flag("met_guest", true)
    { guest_name() } is standing on the road, with no coat on. {leaned_on_someone(): The shoes are wet through. It is a long way here. | It isn't cold enough to die of, quite.}
    { guest_name() }: There you are. I had something more. I couldn't think what to do with it, and then I thought of you.
    It is said so gladly.
}
+ [Take it]
    ~ treat_guest("taken")
    It comes at once, and there is hardly anything in it: a door, some light on a floor. It is what was left.
    { guest_name() }: It was no trouble. Shall I look if there's any more?
    -> END
+ [Ask them to go home] Signe: Go home. It's cold. They'll be wondering where you are.
    ~ treat_guest("sent")
    { guest_name() }: Yes. That's a good idea.
    They go on standing there, and look at you, and are happy.
    -> END
+ {has_domain("thought") and power() >= 1} [Lean on them to go home (1 Power)]
    ~ treat_guest("leaned")
    You lean on it. It takes no more than it takes to turn a child round by the shoulders.
    { guest_name() }: It's no trouble.
    They go, down the road, without looking for their coat. They will get there. You have seen to that.
    -> END
+ [Leave] -> END
