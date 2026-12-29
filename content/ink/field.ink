// The fourth evening and the fifth morning on Gråslätten (chapter 4, build steps
// 6 and 7). The rules are in src/systems/field.ts; the fight is in src/kallsjo/life.ts.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// --- The fourth evening: how Maren ended it.
=== ansgar_evening ===
~ set_flag("fourth_evening", true)
{ is_hollowed("ansgar"):
    There is nobody to light the fire. You light it. Ansgar sits where he has been put.
    You know what he would have said. You have it, with all the rest. Maren stood on that field at dawn, with everything that she had taken, and it wasn't enough. So she burned what she had left. Her father. The lake. Her brother. Her name she burned last, and after that it was easy.
    -> the_page
}
He has put the soup on. On both sides, out in the dark, one can hear them sharpening. It sounds like insects.
Ansgar: It sounded just like that.
{ has_flag("guest"):
    He looks at whoever is sitting closest to the fire, with a blanket on, smiling at the pot. Then he looks at you.
- else:
    He looks into the fire. It is easier for him, one can see, that there is nobody else here to look at.
}
Ansgar: She'd tried talking to them. People forget that. Four days, she went back and forth. She had everybody's troubles in her, and she hadn't slept.
Ansgar: And then in the morning they were standing there. And she went out in the middle, and she made them stop wanting it. That's all she did. And it was too many of them, and she hadn't enough. So she took what she had left, one thing after another, and put it on the fire.
Ansgar: I stood where you're sitting. I saw it go out of her. She called to me, at the end. She said: what was it I was called?
Ansgar: I told her. She said, no, that can't be right. And then she burned that, too.
-> the_page

= the_page
~ set_flag("name_shown", true)
You have never thought of it as something that one has. You take out the journal, and there it is, on a page of its own. It must have been there the whole time.
Signe.
-> END

// --- The fifth morning. Both villages, and she between them.
=== the_field ===
{ flag("met_field"):
    They are still standing there. Nobody has gone home. Nobody has taken a step.
- else:
    ~ set_flag("met_field", true)
    There is no sun. It only gets less dark, and then one can see them: Östanrad on the one side, and Västanrad on the other. Between them stand those who did this last time.
    { helped_count("slow") >= 3: Some of them have nothing in their hands. You know which. They look at you, and look at their neighbours, and don't know where to put themselves. }
    { helped_count("quick") >= 3: Some of them are smiling. They wave to you. They have scythes in the other hand. }
    { not is_hollowed("gunnel"): Gunnel: Go home, girl. You've been kind. This is ours. | Östanrad has nobody to speak for it. They have brought her with them all the same, and stood her in front. }
    { not is_hollowed("birger"): Birger: Nobody wants this. I'd just like somebody to say that they've got him. That's all I want. | Västanrad has nobody to speak for it. He stands in the rows, and somebody has put a coat on him. It is too big. }
}
-> ways

= ways
+ {can_compel()} [Reach into all of them] -> compel
+ {flag("names_found") >= 1 and not has_flag("names_failed")} [Say the names that you have found] -> names
+ {has_memory_left()} [Stand between them, with something of your own] -> hold
+ [Give the middle rows to one of them] -> sides
+ [Get in between them, with your hands] -> fight
+ [Turn round, and go north] -> walk
+ [Wait] -> END

= compel
~ compel_field()
You reach. It is like putting your hand flat on water. You make them want what you want, and you want them to stop.
It takes no time at all. The scythes come down, all of them, with one sound. Somebody laughs. Somebody on the one side goes over to somebody on the other, and takes them by the hand.
Then they turn to you. All of them, at once.
All of them: Thank you.
It is one voice. It has a great many mouths.
{ flag("maren_told") == "name" and name_known():
    ~ set_flag("field_told", "name")
    All of them: Thank you, Signe. I knew that you would see it. One gets so tired of asking.
    -> let_go
}
All of them: There. That wasn't so bad, was it? What was it you were called?
+ {name_known()} [Tell her] Signe: Signe.
    ~ set_flag("field_told", "name")
    All of them: Signe. Yes. Come when you've rested. I've put a light in the window.
    -> let_go
+ [Say nothing]
    ~ set_flag("field_told", "nothing")
    All of them: No. It gets harder to say. I know.
    -> let_go

= let_go
Then they are only people, on a field, on a morning, and they are happy. They wait for you to tell them that they can go home.
-> END

= names
You go up to the third from the field, on the left. You say what he is called. Then you go to the next one.
{names_said()}.
{ say_names():
    { has_flag("named_erik"):
        Signe: Erik had a daughter in Östanrad. And he had a son in Västanrad. He's got two coats on.
        For a long time there is no sound at all.
        { not is_hollowed("birger") and not is_hollowed("gunnel"):
            Birger: So that was why he was always clean.
            Gunnel: The collar was always damp. I thought that it was the weather.
        }
    - else:
        One of the names is somebody's grandmother's brother. One of them is on a door. It goes back and forth between the sides, half aloud, and one can hear that it is getting harder to know which side it comes from.
    }
    Those whom you have sat with are the first. They put down what they have in their hands, and it is Håkan, and Siv, and a boy with a mark on his cheek, or somebody just like them. Then it is the ones next to them.
    Nobody embraces anybody. They stand there, and are ashamed, and somebody goes to get a pail.
- else:
    { flag("names_failed") == "trust":
        They hear you. One can see that they do. But they look at each other before they look at the man, and somebody says it, not very loudly.
        "How would she know?"
        They would have needed to know you better.
    - else:
        It isn't enough. A few of them have lowered what they hold. But there are so many who haven't been given a name, and it's always one of those that somebody is thinking of.
    }
    -> ways
}
-> END

= hold
You could stand there. Until they have tired. It would take more than you have, if you don't put something on the fire.
+ {has_keepsake("name") and has_flag("name_shown")} [Your name] -> burn("name")
+ {has_keepsake("shame")} [The shame] -> burn("shame")
+ {has_keepsake("whyYouLeft")} [Why you left] -> burn("whyYouLeft")
+ {has_keepsake("swim")} [The swim] -> burn("swim")
+ {has_keepsake("coat")} [The coat] -> burn("coat")
+ {has_keepsake("story")} [The story] -> burn("story")
+ [No] -> ways

= burn(id)
{ id:
- "name": You say it, once, to yourself. It is yours, it is the first thing that you were ever given. And then it's a sound.
- "shame": You ran, and somebody was hurt. It has been in you like a stone in a shoe. Then there is only a shoe.
- "whyYouLeft": There was a reason that you came all this way. You hold it up. It burns well.
- "swim": Cold water, and small hands round your neck, and then not round your neck. It goes up like birch bark.
- "coat": Somebody once took off their coat, and it was warm from them. It is warm once more.
- "story": Father's voice, in the dark, and you know every word of it. You know all of them but the last. You know some of them.
}
{ hold_with(id):
    You stand there. It holds. They come up against it, one after another, from both sides, and it isn't hard, it only doesn't give.
    It takes all morning. They shout, to begin with. Then they shout at each other over your head. Then it's just talk. Somebody sits down on the ground. Somebody has bread with them.
    A little after noon, there is nobody left who can remember exactly how it should have begun. They go home, a few at a time.
- else:
    You stand there, and it holds, but one can feel that it won't hold for long. They can feel it too.
    -> hold
}
-> END

= sides
They wait. It is very quiet. Whatever you say now, there will be somebody who hears it.
+ [They belong to Östanrad]
    ~ field_goes("east")
    Signe: They're Östanrad's.
    You go and stand on that side. It isn't many steps.
    It is over quickly. It turns out that it mostly takes knowing which side she is on. Some of those in Västanrad are hurt, and one doesn't get up.
    { not is_hollowed("birger"): Birger takes the coat with him. He folds it, and goes north with it over his arm, and some of the others go after him. They have heard that one can give away what one has left. }
    -> END
+ [They belong to Västanrad]
    ~ field_goes("west")
    Signe: They're Västanrad's.
    You go and stand on that side. It isn't many steps.
    It is over quickly. It turns out that it mostly takes knowing which side she is on. Some of those in Östanrad are hurt, and one doesn't get up.
    { not is_hollowed("gunnel"): Gunnel counts them, those who are left. Then she goes north, and some of the others go after her. They have heard that one can give away what one has left. }
    -> END
+ [Say nothing] -> ways

= fight
~ field_goes("fight")
Somebody throws something. One can't see from which side. And then they are running, and you are standing where they are going.
-> END

= walk
You turn round. The road goes north, straight through them, and they let you by. Somebody even says good day.
+ [Go on]
    ~ field_goes("war")
    You have got quite a long way before you hear it. It isn't loud. It sounds like people carrying something heavy, and dropping it.
    When it is quiet you go back.
    -> END
+ [Stay] -> ways

// --- Afterwards.
=== after_field_gunnel ===
{ flag("field"):
- "shared": Gunnel: We've drawn up a list. He has him on odd days. {has_flag("named_erik"): I've said that the buckle's to be polished from the left. | There's still a good deal of shouting. One gets a lot done, shouting.}
- "east": Gunnel: So they're ours. I thought that I'd feel something.
- "held": Gunnel: We'll meet again on Thursday, him and me. Indoors. I've said that he can bring his own chair.
- "stopped": Gunnel: My hand was shaking so that I couldn't put it down. You took it off me. I don't know what I'd have done. I do know.
- else: Gunnel: Well. That was that.
}
-> END

=== after_field_birger ===
{ flag("field"):
- "shared": Birger: Even days. I've started on a new one, for him, in between. {has_flag("named_erik"): She says that I make them too big. | She's looked at my seams.}
- "west": Birger: They're ours. I walked along the whole row, to see if they looked any different.
- "held": Birger: I can't lift my arms. It's a good feeling. I haven't a thought in my head.
- "stopped": Birger: There's one lying down out there that I knocked over myself. I've been to stand him up. I said I was sorry. I've never said that to one of them before.
- else: Birger: Well. That was that.
}
-> END

// Those who stood there with something in their hands, or without.
=== on_the_line(id) ===
{ helped_how(id):
- "slow": They have nothing in their hands. They look at you, and shake their head, a little, as one does at oneself.
- "quick": They smile at you, and lift the scythe a little, to show you that they have it.
- else: They don't look at you. They look straight across.
}
-> END
