// Thought, Ylva's gift and leaning on people (chapter 3, build step 5). The
// rules are in src/systems/thought.ts and content/data/thought.ts.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// --- How Signe gets Thought: Ylva, last up, from the second evening on.
=== ylva_last_up ===
{ is_hollowed("ylva") or is_gone("ylva") or has_offered("ylva") or evening_number() < 2 or seen_in_runhem(): -> END }
~ set_flag("hall_empty", true)
When the others have gone, Ylva is still up. She rakes ash over the embers, so that there will be something to blow on in the morning.
{ ylva_gives():
- "ask": Ylva: You went out in the dark after somebody who wasn't yours. I heard the door.
- "bargain": Ylva: I don't know what to think of you, love. I'm usually quicker than this.
- else:
    Ylva: Go and lie down, love. You've hardly sat with us yet.
    -> END
}
-> what_now

= what_now
* {ylva_gives() == "ask"} [Ask what she holds that she gives nobody] Signe: You keep everyone's for them. What do you keep that's yours?
    She sits down at the end of the bench, where nobody sits.
    { has_flag("heard_tove"):
        Ylva: I told you what I said to her. I didn't tell you the rest of that evening.
    - else:
        Ylva: I had a girl. Tove. She walked up to the lanterns last winter, and they tell me how happy she was.
    }
    Ylva: She sat here. She'd been out with the goats, and she smelled of it. She did Ragna for me, with the stick and all, and laughed until she had to put her spoon down.
    Ylva: That's all. It's the only one I have that I know I haven't touched. I've never told it to anyone, so it's never got any better.
    Ylva: I'd like you to have it. You could keep it as it is.
    ** [Take her memory] Signe: I'll keep it as it is.
        ~ offer("ylva")
        ~ remember("ylva", "gave")
        -> given
    ** [Leave it with her] Signe: It's yours. You should have one.
        Ylva: Well. It'll be there tomorrow.
        -> END
* {ylva_gives() == "bargain"} [Tell her that you keep what you promise] Signe: I don't blame you. But I made a promise once, and I kept it. I keep what I promise.
    She goes on with the ash for a while.
    Ylva: Then promise me this. There's a girl in Kronvall called Tove. If you find her, tell her that it was only a story.
    ** [Promise] Signe: If I find her, I'll tell her.
        ~ make_promise("tell_tove", "ylva")
        Ylva: Then you'll have to know her when you see her.
        She gives you an evening by this fire, and a girl with her mouth full, laughing so that she has to put down her spoon.
        ~ offer("ylva")
        ~ remember("ylva", "bargain")
        Ylva: You promised me something, just now. Was it important?
        Signe: I'll remember it.
        -> given
    ** [I can't promise that] Signe: I can't promise that.
        Ylva: No. It was a lot to ask.
        -> END
+ [Go to bed]
    Ylva: Sleep well, love.
    -> END

= given
Ylva gets up, and brushes the ash off her skirt. She looks round the hall, as one does last thing at night.
At the end of the bench stands the bowl. She moves it a little, so that it stands straight.
Ylva: That's your place, that one. I've always kept it for you.
You haven't been here a week.
-> END

// --- Leaning. Everyone whom Signe leans on answers with the same words. The game says nothing about it.
=== leaned_on(who, name) ===
You ask. And you lean on it, no more than one leans on a door to see if it is shut.
~ temp what = offering_of(who)
~ lean(who)
{name}: It's no trouble.
It comes at once, and it comes whole. {what}.
{ who == "hermit": 
    ~ set_flag("knows_safe_route", true)
    You can see it now: one line through the rotten ice, east of the road, where it is thick. You know every step.
}
~ remember_gift(who)
{name} smiles at you, and goes on with what they were doing.
-> END

=== function remember_gift(who) ===
{ who:
- "ebbe": ~ return
- "knut": ~ return
- "hermit": 
    ~ remember("hermit", "gave_route")
- else:
    ~ remember(who, "gave")
}

=== lean_home(who) ===
You ask them to come home. And you lean on it, no more than one leans on a door to see if it is shut.
~ lean_on_walker(who)
{ who:
- "nils": Nils: It's no trouble.
- "ragna": Ragna: It's no trouble.
- "eskil": Eskil: It's no trouble.
- "sten": Sten: It's no trouble.
- "ylva": Ylva: It's no trouble.
- "hedda": Hedda: It's no trouble.
- "eskil_last": Eskil: It's no trouble.
- else: "It's no trouble," they say.
}
They turn round, and go down along the poles with the same step as they went up.
-> END

// --- What Read finds: what someone is keeping quiet about.
=== read_ebbe ===
He ties knots at night, when nobody can see, and undoes them again before it gets light.
-> END
=== read_hermit ===
He is glad when somebody comes. He would sooner go through the ice than say so.
-> END
=== read_gerda ===
There are holes in her grandmother's Maren. She has mended them herself, a word here and there, and never told anyone which.
-> END
=== read_torvald ===
There is a woman he doesn't let himself think about. He is thinking about her.
-> END
=== read_edda ===
She has worked out how many of them she could carry, if it came to it. She has the number ready.
-> END
=== read_brita ===
Some mornings she isn't sure that it is Halvar she is feeding. She feeds him anyway.
-> END
=== read_gudmund ===
He puts his ear to the wall, and nods. He can't hear anything. He nods so that the others will see it.
-> END
=== read_clerk ===
There was a way of leaving a name out. He found it early. He has never used it.
-> END
=== read_arn ===
He isn't afraid that the sled will come back for him. He is afraid that he'll want to go with it.
-> END
=== read_knut ===
There is a piece of iron from the dam under his bed. He takes it out at night and looks at it.
-> END
=== read_ylva ===
A man from Kronvall, every autumn, on the bench by the fire. She tells him the one about the saint, and he nods. The Tithe is light that winter, and no child is fetched from Runhem.
-> END
=== read_ragna ===
She has left lines out, twice, on purpose, to see if anyone would notice. Nobody did.
-> END
=== read_eskil ===
He has seen that his grandmother forgets. He lies awake and says all of it once more, so that there will be two of them.
-> END
=== read_sten ===
Once, alone up there, he said a name he had made up, in the place where the last one goes. It fitted. He was ashamed for a week.
-> END
=== read_hedda ===
She sleeps out with the goats. She has told people that one of them is poorly.
-> END
=== read_nils ===
It is smooth all the way down. But underneath, very small, somebody is saying the same thing, over and over. He is careful not to stand near it.
-> END
=== read_vidar ===
He turns back before the gate at Kronvall because he is afraid that someone in there will know him.
-> END

// Asked about it. Played instead of the person's own knot, until she has asked.
=== about_ebbe ===
+ [Ask about the knots] Signe: What are you tying, at night?
    ~ set_flag("asked_about_ebbe", true)
    Ebbe: Nothing. That's the trouble with it. In the morning it's nothing.
    -> END
+ [Say nothing about it] -> ebbe
=== about_hermit ===
+ [Ask if he wants company] Signe: Shall I come again?
    ~ set_flag("asked_about_hermit", true)
    The hermit: I can't stop you.
    He moves over, so that there is room by the fire.
    -> END
+ [Say nothing about it] -> hermit
=== about_gerda ===
+ [Ask how much of it is hers] Signe: Is all of it your grandmother's? What you tell about Maren?
    ~ set_flag("asked_about_gerda", true)
    Old Gerda: Most of it.
    Old Gerda: You try carrying water for sixty years without spilling. And then you try telling people that you topped it up.
    -> END
+ [Say nothing about it] -> gerda
=== about_torvald ===
+ [Ask who he is thinking about] Signe: You're thinking about her.
    ~ set_flag("asked_about_torvald", true)
    Torvald: I was thinking about the nets.
    He goes on looking at them, for a long time.
    -> END
+ [Say nothing about it] -> torvald
=== about_edda ===
+ [Ask how many she could carry] Signe: If you had to get them out of here. How many could you carry?
    ~ set_flag("asked_about_edda", true)
    Edda: Eleven.
    Edda: Don't ask me which.
    -> END
+ [Say nothing about it] -> edda
=== about_brita ===
+ [Ask if it is always him] Signe: Is it always him?
    ~ set_flag("asked_about_brita", true)
    Brita: I'm nearly blind, child. If they've put somebody else in that chair, then he was hungry, too.
    -> END
+ [Say nothing about it] -> brita
=== about_gudmund ===
+ [Ask what the wall says] Signe: What do you hear, when you listen to it?
    ~ set_flag("asked_about_gudmund", true)
    Gudmund: That it's quiet.
    He looks to see if anyone else is standing close.
    Gudmund: Somebody has to look as if they knew.
    -> END
+ [Say nothing about it] -> gudmund
=== about_clerk ===
+ [Ask whose name he could have left out] Signe: You could have left one out. Whose?
    ~ set_flag("asked_about_clerk", true)
    The clerk: Any of them. That's what nobody asks.
    -> END
+ [Say nothing about it] -> clerk
=== about_arn ===
+ [Ask if he wants it to come back] Signe: Do you want the sled to come back?
    ~ set_flag("asked_about_arn", true)
    Arn: There were other children on it.
    -> END
+ [Say nothing about it] -> arn
=== about_knut ===
+ [Ask what is under the bed] Signe: What have you got under your bed?
    ~ set_flag("asked_about_knut", true)
    Knut: Three pounds of iron.
    Knut: I thought I'd sell it. Now I just want to know where it is.
    -> END
+ [Say nothing about it] -> knut
=== about_ylva ===
+ [Ask who comes in the autumn] Signe: Who is he, the one who comes in the autumn to hear about the saint?
    ~ set_flag("asked_about_ylva", true)
    ~ set_flag("knows_ylvas_bargain", true)
    She puts down what she has in her hands.
    Ylva: They want it told the way it's told. That's all. It's a kind story.
    Ylva: And there's never been a child from here on that sled. Not one.
    Signe: Do the others know?
    Ylva: You do.
    -> END
+ [Say nothing about it] -> ylva
=== about_ragna ===
+ [Ask what she left out] Signe: You left some of it out. To see if they would notice.
    ~ set_flag("asked_about_ragna", true)
    Ragna: I waited all evening for somebody to put me right.
    Ragna: If nobody knows it but me, it isn't law, child. Then it's only an old woman talking.
    -> END
+ [Say nothing about it] -> ragna
=== about_eskil ===
+ [Ask if his grandmother knows] Signe: Does she know that she forgets?
    ~ set_flag("asked_about_eskil", true)
    Eskil: Don't say it.
    Eskil: If you say things here, then they are so.
    -> END
+ [Say nothing about it] -> eskil
=== about_sten ===
+ [Ask what name he tried] Signe: You tried a name there once. For the last one.
    ~ set_flag("asked_about_sten", true)
    Sten: I'm not saying which. It wasn't true.
    He knocks the snow off the spade.
    Sten: It was a good name, though.
    -> END
+ [Say nothing about it] -> sten
=== about_hedda ===
+ [Ask which goat is poorly] Signe: Which one of them is poorly?
    ~ set_flag("asked_about_hedda", true)
    Hedda: None of them.
    Hedda: He smiles in his sleep. You try lying next to that.
    -> END
+ [Say nothing about it] -> hedda
=== about_nils ===
+ [Ask what somebody is saying] Signe: There's somebody in there, saying something. What is it?
    ~ set_flag("asked_about_nils", true)
    Nils: Who?
    He is still smiling. The mallet has begun to shake.
    -> END
+ [Say nothing about it] -> nils
=== about_vidar ===
+ [Ask who would know him] Signe: Who is there in Kronvall who would know you?
    ~ set_flag("asked_about_vidar", true)
    Vidar: Nobody. And then I'd be sure of it.
    -> END
+ [Say nothing about it] -> vidar

// What Read finds in someone who walks. Not what to say, but where to look for it.
=== read_walk_nils ===
Lanterns, and someone who will take it all. And at the very bottom, so small that he steps round it, a pair of cold feet.
-> END
=== read_walk_ragna ===
Lanterns, and someone who will take it all. Every wall in there is her mother's, except for one.
-> END
=== read_walk_eskil ===
Lanterns, and his grandmother's back. And a row of poles in the snow, that stops after the seventh.
-> END
=== read_walk_sten ===
Lanterns, and someone who will know the last one. Behind him there are ten faces, and a place where he has never got any further.
-> END
=== read_walk_neighbour ===
Lanterns. And from when they were small: running, because it was supper, and they could hear it all the way up here.
-> END
=== read_walk_gorge ===
Lanterns. And behind them brown water, over everything there was. There is nothing down there to call them home to.
-> END

// --- Remind: what comes back, for a moment. Anyone without a knot of their own: src/kallsjo/life.ts.
=== remind_ylva ===
Tove, says Ylva. It goes over her whole face, and she laughs, and looks round for someone to tell it to.
Then she is standing there with her mouth a little open. "I was going to say something," she says.
-> END
=== remind_sten ===
~ set_flag("heard_disa", true)
"Hold it still," says Sten. And then: "Disa." He says it to the last stone, quite calmly, as if she had only been round the corner.
Then his mouth goes on moving, and there is nothing in it. But you heard.
-> END
=== remind_nils ===
Nils stops smiling. "He was here," he says. "He had my mittens on."
Then somebody seems to smooth it over, from the inside. He looks at the mallet, and at you. "Fine day!"
-> END
=== remind_vidar ===
He turns his head, and looks down over the moor at the smoke from the hall, the way one looks at a window one has a key to.
Then the wind takes hold of the lanterns, and he goes and sees to them.
-> END

// Gråslätten.
=== read_ansgar ===
He is waiting for somebody to say a name. He has waited so long that he has begun to be afraid of it.
-> END
=== about_ansgar ===
+ [Ask what he is waiting for] Signe: What are you waiting for?
    ~ set_flag("asked_about_ansgar", true)
    Ansgar: At my age? Spring.
    -> END
+ [Say nothing about it] -> ansgar
=== read_marta ===
When she sits by somebody who is dying, she thinks about what she will have for supper. She has never told anyone.
-> END
=== about_marta ===
+ [Ask what she thinks about, at night] Signe: What do you think about, when you sit there?
    ~ set_flag("asked_about_marta", true)
    Märta: Pancakes.
    She looks at you. Then she laughs until she has to hold on to the doorpost.
    -> END
+ [Say nothing about it] -> marta
=== read_elof ===
One of the names that he made up is his own father's. He wanted somebody to write to him.
-> END
=== about_elof ===
+ [Ask which name he likes best] Signe: Which one do you like best? Of yours.
    ~ set_flag("asked_about_elof", true)
    Elof: Karl. Fourth row, at the end.
    Elof: A little girl writes to him. She tells him about her dog.
    -> END
+ [Say nothing about it] -> elof
=== read_gunnel ===
She burned the coat herself. She saw the wrong buttons on it, and was so angry, and then she beat out the fire with her hands.
-> END
=== about_gunnel ===
+ [Ask to see her hands] Signe: Can I see your hands?
    ~ set_flag("asked_about_gunnel", true)
    Gunnel: No.
    She puts them in her apron, and stands there with them in her apron.
    -> END
+ [Say nothing about it] -> gunnel
=== read_birger ===
He has been to the east side at night, for years, to see if theirs are warm enough.
-> END
=== about_birger ===
+ [Ask where he goes at night] Signe: Where do you go, at night?
    ~ set_flag("asked_about_birger", true)
    Birger: Out.
    Birger: They do their buttons up wrong over there. Somebody might catch cold.
    -> END
+ [Say nothing about it] -> birger
=== read_alma ===
She is counting the steps to the gate. She has counted them every day. Then she thinks of a mitten, and begins again.
-> END
=== about_alma ===
+ [Ask how far it is to the gate] Signe: How far is it to the gate?
    ~ set_flag("asked_about_alma", true)
    Alma: Four hundred and twelve. It isn't the steps that there's anything wrong with.
    -> END
+ [Say nothing about it] -> alma
=== read_tyra ===
She has asked Drum what he wants to be when he grows up. She thinks that he is thinking about it.
-> END
=== about_tyra ===
+ [Ask what Drum wants to be] Signe: What does he want to be?
    ~ set_flag("asked_about_tyra", true)
    Tyra: He hasn't decided.
    -> END
+ [Say nothing about it] -> tyra
