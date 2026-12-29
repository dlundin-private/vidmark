// The nights on Runhem's moor (chapter 3, build step 4). The rules are in
// src/systems/night.ts: what someone has told Signe in the hall can turn them
// round; anything else, and they smile and walk on a little faster.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

=== walks_nils ===
{ not has_flag("walked_with_nils"):
    ~ set_flag("walked_with_nils", true)
    Nils is walking along the poles in his shirt. His boots are wet to the ankle. He doesn't slow down for you.
    Nils: Fine night! They have lanterns up there, have you seen?
    Signe: Where are you going?
    Nils: Up. It's no trouble.
- else:
    Nils: You're still here! Walk with me, if you like.
}
-> call_to("nils")

=== walks_ragna ===
{ not has_flag("walked_with_ragna"):
    ~ set_flag("walked_with_ragna", true)
    Ragna walks without her stick, with her hands held out a little in front of her, as if she were carrying something on them.
    Ragna: I'm going up to leave it. All four evenings. My arms are so tired.
    Signe: Who's going to know who owns what?
    Ragna: She will. She'll keep it for us.
- else:
    Ragna: Let go of my sleeve, child.
}
-> call_to("ragna")

=== walks_eskil ===
{ not has_flag("walked_with_eskil"):
    ~ set_flag("walked_with_eskil", true)
    Eskil walks with his mouth open, past one pole after the other. He isn't counting them.
    { has_flag("walk_ragna") and not is_hollowed("ragna"):
        Eskil: Grandmother went first. I'm going where Grandmother goes.
    - else:
        Eskil: I'm to go up to the lanterns. It's not far.
    }
- else:
    Eskil: I'm not cold.
}
-> call_to("eskil")

=== walks_sten ===
{ not has_flag("walked_with_sten"):
    ~ set_flag("walked_with_sten", true)
    Sten has his spade over his shoulder. He walks like a man on his way home from work.
    Sten: There's one I've never been able to say. I'm going to give her that one, and then it's hers to say.
- else:
    Sten: It's all right. It doesn't weigh anything, this.
}
-> call_to("sten")

=== walks_neighbour1 ===
-> a_neighbour("neighbour1")
=== walks_neighbour2 ===
-> a_neighbour("neighbour2")
=== a_neighbour(who) ===
You have seen this one on the bench, laughing at something. You never heard a name.
"They've lit the lanterns for us," the neighbour says. "Isn't that kind?"
You have nothing of theirs to call them with. What they all have is the hall, and the bell beside it.
-> call_to(who)

=== walks_gorge1 ===
-> a_gorge("gorge1")
=== walks_gorge2 ===
-> a_gorge("gorge2")
=== walks_gorge3 ===
-> a_gorge("gorge3")
=== walks_gorge4 ===
-> a_gorge("gorge4")
=== a_gorge(who) ===
Someone from the gorge, in a coat that was dried by the wrong fire and has shrunk.
"We've nothing left down there to carry," they say. "It'll be quickly done."
-> call_to(who)

// Everything she could say or do, out here.
=== call_to(who) ===
{ carries_echoes() and can_empty(who): -> hungry(who) }
-> asking(who)

= hungry(who)
+ [Take everything] -> empty(who)
+ [Call to them] -> asking(who)
+ [Let them go] -> let_go

= asking(who)
+ {can_say(who, "saint")} ["It ends there."] -> said(who, "saint")
+ {can_say(who, "tove")} ["Eat your supper."] -> said(who, "tove")
+ {can_say(who, "mother")} ["Whose house is this?"] -> said(who, "mother")
+ {can_say(who, "line")} ["A wall stands where it stood."] -> said(who, "line")
+ {can_say(who, "count")} ["What comes after seven?"] -> said(who, "count")
+ {can_say(who, "old_law")} ["The well belongs to the house to the east."] -> said(who, "old_law")
+ {can_say(who, "names")} ["And one more."] -> said(who, "names")
+ {can_say(who, "lantern")} ["Hold the lantern still."] -> said(who, "lantern")
+ {can_say(who, "goat_call")} [Make the goat-call] -> said(who, "goat_call")
+ {can_say(who, "called")} ["He called for her."] -> said(who, "called")
+ {can_say(who, "disa")} ["Disa."] -> said(who, "disa")
+ {can_say(who, "anna")} ["Anna."] -> said(who, "anna")
+ {can_say(who, "feet")} ["He said that his feet were cold."] -> said(who, "feet")
+ {can_lean_home()} [Ask them to come home, and lean on it a little] -> lean_home(who)
+ {can_tell_aloud()} [Tell a memory of your own aloud] -> own(who)
+ {can_empty(who) and not carries_echoes()} [Take everything] -> empty(who)
+ [Let them go] -> let_go

= let_go
You let go of the sleeve. It wasn't pulling.
-> END

= empty(who)
{ who:
- "nils": -> take_everything("nils", "Nils")
- "ragna": -> take_everything("ragna", "Ragna")
- "eskil": -> take_everything("eskil", "Eskil")
- else: -> take_everything("sten", "Sten")
}

= said(who, what)
{ say_to(who, what):
    { who:
    - "nils": -> home_nils
    - "ragna": -> home_ragna
    - "sten": -> home_sten
    - else: -> home_eskil
    }
}
{
- who == "ragna" and what == "line":
    Ragna: That's a good one, child. It ought to be in the law. Who made it?
    You could tell her. She walks on, a little faster.
- who == "eskil" and what == "count":
    Eskil: Eight. Everybody knows that.
    He doesn't know why you asked. He walks on, a little faster.
- who == "sten" and what == "anna":
    Sten: Anna! Yes. I've got all of them, now. Now I can give her every one.
    He puts the spade over his other shoulder. He walks on, a little faster.
- who == "nils" and what == "goat_call":
    Nils turns his head, but not towards you. Towards the tarn.
    Nils: She's got loose again, has she?
    Then he smiles, and walks on, a little faster.
- who == "sten" and what == "names":
    Sten stops. His lips move. You can see him get all the way there, and stand in front of it.
    Sten: Yes. And one more.
    He waits for you to say which. You don't know. He nods, and walks on.
- who == "nils" and what == "called":
    Nils: Did he? No. No, he didn't call for anyone.
    For a moment he looks as if he were listening. Then he smiles, and walks on, a little faster.
- who == "eskil" and what == "old_law":
    Eskil: That's how it went before. It doesn't matter now. Isn't that good?
    He walks on, a little faster.
- who == "nils":
    Nils turns and smiles at you, as one smiles at somebody else's child.
    Nils: That's a good one!
    He walks on, a little faster.
- who == "ragna":
    Ragna: That isn't mine, child. That's somebody else's.
    She walks on, a little faster.
- who == "eskil":
    Eskil: You say it nicely.
    He walks on, a little faster.
- who == "sten":
    Sten: I know that one. It's a good one.
    He walks on, a little faster.
- else:
    They turn round and smile at you. It isn't theirs. They walk on, a little faster.
}
-> END

= home_nils
Nils goes on for three steps. Then he stops.
Nils: He did say that.
He looks down at his boots, and at the snow, and at the poles going up into the dark.
Nils: He said, Father, my feet are cold. And I said it was only a little further.
Nils: Why am I out here?
You turn him round by the shoulders. He lets you. He is shaking now. He wasn't before.
-> END

= home_sten
Sten takes the spade down from his shoulder. He stands and holds it.
Sten: Disa. She had come all this way. She was nearly home.
Sten: I can't give anyone that. Somebody has to say her.
He looks north, at the lanterns, and then at the road he has come.
Sten: It's this road. It was this road she was on.
He turns round, and goes the way that she was going.
-> END

= home_ragna
Ragna: Say that again.
Signe: A wall stands where it stood.
Ragna: That's not in the law. I put that in.
She closes her hands, slowly, round whatever it is she has been carrying.
Ragna: I can't give her that. It isn't true. I'd have to tell her which one it is.
She looks about for her stick.
Ragna: Where have you taken me, child? It's the middle of the night.
-> END

= home_eskil
Eskil: Eight.
He puts out his hand and gets hold of the pole beside him, and doesn't let go of it.
Eskil: Nine. Ten. Where's the gate? Which one is this?
Signe: I'll walk behind you. You count.
Eskil: You can't talk to me in the middle.
He turns round. You hear him all the way down: eleven, twelve.
-> END

// Told aloud, in the snow, to anyone who can hear it. It stays out here.
= own(who)
You could tell them one of yours. It would have to be all of it, as it was. And it would be out here afterwards, and not with you.
+ {has_keepsake("swim")} [The swim] -> aloud(who, "swim")
+ {has_keepsake("coat")} [The coat] -> aloud(who, "coat")
+ {has_keepsake("story")} [The story] -> aloud(who, "story")
+ {has_keepsake("shame")} [The shame] -> aloud(who, "shame")
+ {has_keepsake("whyYouLeft")} [Why you left] -> aloud(who, "whyYouLeft")
+ [Keep them] -> asking(who)

= aloud(who, what)
{ what:
- "swim": Signe: There was a lake, and my sister was in it, and she was five. I had my hand under her back. I said, kick. And then I took the hand away, and I didn't tell her.
- "coat": Signe: It was the winter I was seven. Somebody I had never seen took off his coat, on the road, and put it on me. He walked on in his shirt. He never said what he wanted for it.
- "story": Signe: My father told me this one, every night. There was a girl who carried things for people. He never got it right. He used to fall asleep before I did.
- "shame": Signe: I ran. Somebody was calling for me, and I heard it, and I ran. I have never told anyone that I heard it.
- else: Signe: They took my sister. She is called Lilja. I'm going to bring her home. That's all it is. That's why I'm here.
}
~ tell_aloud(what)
You tell it to the end, and louder than you meant to. It goes out over the snow.
Along the road they stop, all of them who can hear you. They stand with their heads a little to one side. Then they look down at their feet.
You try to remember what it was you said.
-> END

=== hall_bell ===
{
- not thing_mended(2):
    The hall-bell hangs by one ear, and its rope lies in the snow. Nobody has rung it for a long time.
    Everyone in Runhem has grown up with it: it meant come in, it's supper. A Mend would see to it.
- else:
    The hall-bell hangs straight. It would carry a long way over the moor, on a still night.
}
-> END

=== north_gate ===
The north gate stands open. The snow has been trodden flat between the posts, by people walking one way.
The hinges have given, so nobody can shut it any more. If they were made to hold, only for a night, whoever came in last would pull it to. It wouldn't stop anyone. It might take someone who was half asleep a good while to get past.
-> END

// What she sees in the morning. Nobody counts it for her.
=== morning ===
{ is_hollowed("ylva"): Somebody has lit the fire. It isn't Ylva. | It is light. Ylva has lit the fire, and they come in one by one and stamp the snow off. }
{ flag("runhem_nights") == 1: -> after_one | -> after_two }

= after_one
{ flag("walk_nils"):
- "home":
    Nils puts his boots by the fire to dry.
    Nils: Wet again! I slept like a stone.
    { not is_hollowed("hedda"): Hedda looks at the boots, and then at you. She doesn't say anything. }
- "gone":
    There is nobody where Nils sits.
    { not is_hollowed("hedda"): Hedda has brought in two cups. She stands there with them. }
    { not is_hollowed("ylva"):
        Ylva: He looked so glad, they say. He gave her all of it. And it was no trouble to give.
    - else:
        Somebody says that he looked so glad. Somebody else says that it was no trouble to give.
    }
- "hollow":
    They found Nils out by the poles, and led him in by the hand. He sits where they have put him.
}
{ flag("walk_neighbour1") == "home" and flag("walk_neighbour2") == "home": Two of the neighbours are quarrelling about a dream. They both had it, and each of them says that it was theirs. There was a bell in it. }
{ flag("walk_neighbour1") == "gone" and flag("walk_neighbour2") == "gone": There is more room on the bench than there was yesterday. People have spread out, so that it won't show. }
{ (flag("walk_neighbour1") == "gone") != (flag("walk_neighbour2") == "gone"): There is a cap on the bench. It lies there all through breakfast, and nobody says whose it is. }
-> gorge_after(1)

= after_two
{ flag("walk_ragna"):
- "home":
    Ragna: Somebody has moved my stick.
- "gone":
    Two of the men can't agree about a wall. They turn to where Ragna sits, both at once. Then they turn back.
- "hollow":
    Ragna is by the fire, in somebody's shawl. The men who found her have put her hands in her lap for her.
}
{ flag("walk_eskil"):
- "home":
    Eskil is asleep on the bench with his boots on. Every now and then he says a number.
- "gone":
    There is a small bowl set out. {is_hollowed("ylva"): Nobody has filled it. | Ylva takes it away again before anyone has looked at it.}
- "hollow":
    Eskil sits with his arms by his sides. That must be how they found him.
}
{ flag("walk_sten"):
- "home":
    Sten turns his cap round in his hands.
    Sten: I dreamed I was going to be let off.
- "gone":
    Sten's spade stands by the door. It will be evening before anyone thinks of who is going to say the names.
- "hollow":
    Sten is standing in the door with his spade. He has been standing there since they brought him.
}
{ flag("walk_ragna") == "gone" or flag("walk_eskil") == "gone" or flag("walk_sten") == "gone":
    { is_hollowed("ylva"): Somebody begins to tell how they went. They had lanterns, and they sang. | Ylva: They went so gladly. I'll tell it tonight. They had lanterns, all the way, and they sang. }
    Nobody asks who it was that heard them.
}
-> gorge_after(2)

= gorge_after(night)
{ night == 1 and has_flag("walk_gorge1") and (flag("walk_gorge1") == "gone" or flag("walk_gorge2") == "gone"): By the door there are blankets, folded. The ones from the gorge always folded theirs. }
{ night == 2 and has_flag("walk_gorge3") and (flag("walk_gorge3") == "gone" or flag("walk_gorge4") == "gone"): There are more folded blankets by the door than there are people from the gorge. }
{ nobody_walked_far(): The bench is as full as it was last night. Nobody asks why you're so tired. }
-> END
