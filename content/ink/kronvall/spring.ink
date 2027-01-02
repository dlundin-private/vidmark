// Spring in Kallsjö, after the end (chapter 5, build step 8). The ice has gone.
// Everyone who is there has a line or two. How it ended is flag("kron_ending").
// The game is over when Signe sits down at the end of the jetty.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// What somebody who was emptied is like now: awake, and they know who did it; or as before.
=== spring_emptied(who, name) ===
{ flag("kron_ending") == "given" and emptied_then(who):
    {name} looks up, and sees who it is, and gets to their feet.
    {name}: I was in there. I want you to know that. It wasn't like sleeping.
    Signe: I know.
    {name}: I can't say that it's all right.
    Signe: No.
    They go on standing there. They don't leave, either of them, for some time.
    -> END
}
{ is_hollowed(who):
    {name} is sitting in the sun. Somebody has moved the chair, so that it will last a while longer.
    -> END
}
->->

=== spring_ebbe ===
-> spring_emptied("ebbe", "Ebbe") ->
{ has_flag("quest_nets"): Ebbe: Full, this morning. I had to get help to lift them. | Ebbe: I've started on the nets. It'll be next year before they hold anything. }
{ flag("kron_ending") == "given" and gave_then("ebbe"):
    Ebbe: She came back to me, you know. On the jetty. I'd got a mouthful of twine, and there she was, laughing at my knots.
    Ebbe: She's been dead for eleven years. I had to go in and lie down.
    Ebbe: I wouldn't be without it.
- else:
    { has_offered("ebbe"): Ebbe: I've forgotten what it was that I gave you. But it must have been something good. I see it on you sometimes. | {name_known(): Ebbe: Good to see you, Signe. | Ebbe: Good to see you, S... Good to see you.} }
}
-> END

=== spring_gerda ===
-> spring_emptied("gerda", "Old Gerda") ->
{ flag("kron_ending"):
- "given": Old Gerda: I woke up in the night and knew everything that my grandmother ever said. She never stopped talking, that woman. I lay there and laughed till it got light.
- "shared": Old Gerda: I've got somebody's wedding in me. I don't know whose it is. There was a fiddler who fell in the brook. I take it out on Sundays.
- "ended": Old Gerda: I've been out looking at the saint. There's moss coming on her. I don't know why I think that it suits her.
- else: Old Gerda: There's never been such a quiet spring. I keep thinking that I've forgotten to do something.
}
-> END

=== spring_hermit ===
-> spring_emptied("hermit", "The hermit") ->
{ flag("kron_ending") == "given" and gave_then("hermit"): The hermit: I can remember the way across now. All of it, every step. And now it's water. | The hermit: No ice. So nobody needs the way across. One may sit in the sun instead. }
-> END

=== spring_olle ===
-> spring_emptied("olle", "Reeve Olle") ->
Reeve Olle: I'm to ask if there's anything that you could do without.
He has his hat in his hand. He looks as if he would rather that you said no.
+ [Say no] Signe: Not today.
    Reeve Olle: No. No, of course. Thank you. 
    He puts a cross in the book, and looks relieved.
    -> END
+ [Ask how it's going] Signe: How is it going?
    Reeve Olle: Slowly. They ask me what I've given myself. I hadn't thought of that.
    -> END

=== spring_hollow ===
{ flag("kron_ending") == "given":
    There is a man on the steps of the boathouse, old, with a blanket round him. He is looking at his own feet, and moves the toes.
    The Hollow: There was somebody who came and sat with me. She didn't say much. Was it you?
    The Hollow: I had a boat. I've been lying here all morning, trying to think what colour.
- else:
    He is sitting where he sat. Somebody has opened the boathouse doors, so that the sun falls on his knees.
    { flag("kron_ending") == "shared": A girl from the village comes by with bread for him. It's her week. }
}
-> END

=== spring_torvald ===
-> spring_emptied("torvald", "Torvald") ->
{ flag("spring_father"):
    Torvald: {~It's biting over by the reeds.|Go on down and sit for a bit. You've earned that.|He was hard on the girl in that story, your grandfather. I've thought that, sometimes.}
    -> END
}
~ set_flag("spring_father", true)
{ lilja_is_home():
    Torvald: You brought her back.
    { flag("lilja_choice") == "angry": Torvald: She's told me everything. She said that you'd leave things out. | Torvald: I don't know what one says. I've made soup. }
- else:
    { flag("lilja_choice") == "stays": Torvald: So she wanted to stay. Was she warm? | Torvald: You came back. }
    { flag("lilja_choice") == "stays": Signe: She was warm. | He looks past you, up the road, for a little too long. Then he takes your bundle. }
}
{ has_keepsake("story"):
    Torvald: I was going to tell it again tonight, the old one. About the saint. If it's any use to anyone.
    Signe: I can tell you how it ends.
    Torvald: It ends with her walking out on the ice.
    Signe: No. She had a brother.
    He sits down on the edge of the boat, and makes room.
- else:
    Torvald: I used to tell you a story. Do you remember it?
    Signe: No.
    Torvald: No. It wasn't much of a story.
}
-> END

=== spring_lilja ===
{ flag("kron_ending") == "given" and emptied_then("lilja"):
    She is sitting on the shore with her feet in the water. She doesn't turn round.
    Lilja: I saw you the whole time. I saw you plait my hair.
    Signe: I didn't plait it. I can't get it even.
    Lilja: No. That's how I knew that it wasn't you.
    There is room beside her. She hasn't said that you may sit there. She hasn't said that you mayn't.
    -> END
}
-> spring_emptied("lilja", "Lilja") ->
{ flag("lilja_choice") == "wants":
    She is standing on the shore with her shoes on, looking at you.
    Lilja: Would you like me to swim? I want to, if you do.
    + [Say that she can do as she likes] Signe: You can do just as you like.
        Lilja: Yes!
        She goes on standing there. She's smiling. The water comes up over her shoes.
        -> END
    + [Say yes] Signe: Yes.
        She goes straight in with all her clothes on. She swims out, and turns, and swims back. She swims well. She looks at you with every stroke, to see if it's enough.
        -> END
    + [Say no] Signe: No. Not today.
        Lilja: No! I didn't want to, either.
        -> END
}
{ has_keepsake("swim"):
    There's nothing to be seen but a head, far out, and a great many curses that she can't have learned at home.
    Lilja: It's freezing! It's completely freezing! Come in!
    Lilja: I'm not past the reeds! I'm *at* the reeds!
- else:
    There is a girl in the water, a long way out. She swims well. Somebody must have taught her, and taken their time over it.
    Lilja: It was you! I've told you! You can't remember it, but it was you, and I can show you how you did it!
}
-> END

// --- A letter, if she stayed.
=== spring_letter ===
{ flag("kron_ending") == "ended" or flag("kron_ending") == "walked":
    There is nothing in the box by the door. Nobody has come by that road since the winter.
    -> END
}
There's a letter in the box by the door. It has been written by somebody who has learned the letters this spring, and is pleased with every one of them.
"HERE IT IS WARM TO. PER CAN WALK ON HIS HANDS NOW. I HAVE STILL GOT ONE OF EACH. I AM ANGRY SOMETIMES. IS THAT ALL RIGHT."
-> END

// --- The statue, without ice on it.
=== spring_statue ===
Saint Maren, patron of full nets. The snow has gone from her shoulders, and there is moss in the folds of the coat.
{ has_flag("told_maren_jon"): Somebody has scratched something in the plinth, low down, about a hand's width under the name. It is three letters. You don't know who it was. You have never told anybody here. | {has_flag("knows_jon"): You take out your knife, and sit down on the ground, and cut three letters in the plinth, a hand's width under her name. It takes the whole morning. | Her hands are smooth. They've never been right about the hands.} }
-> END

// --- The jetty. When she sits down, the game is over.
=== spring_jetty ===
The planks are warm. The water is clear for as far down as one can see, and then it is green.
+ [Sit down] You sit down. You let your feet hang over the edge.
    ~ set_flag("story_over", true)
    { lilja_is_home(): Behind you somebody comes running along the jetty, too fast. | Behind you, up in the village, somebody is calling somebody in to eat. }
    -> END
+ [Not yet] -> END
