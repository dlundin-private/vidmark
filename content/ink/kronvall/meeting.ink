// The last meeting, in the winter hall (chapter 5, build step 6), and what she
// answers in the end (step 7). Maren makes her case in five parts. Each can be
// answered with something Signe still has, or not at all. What counts as an
// answer, and what each ending needs, is in src/systems/kronvall.ts.
// A choice that begins with "…" can be read but not taken.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

=== last_meeting ===
~ set_flag("kron_good", 0)
~ set_flag("told_maren_jon", false)
It is colder in here than outside. It is one single room, and there is no fire in it. It smells of soap.
At the far end there is a chair, and somebody in it. She is no bigger than you. The hands are lying open on the arms, as if she had just put something down, or were waiting for it.
{ has_offered("gerda"): They're red over the knuckles. You know them. You were given them, by somebody whose grandmother had held them. | Somebody has washed them. They are red over the knuckles all the same. }
Some people are standing round her. They are the last who can.
{ came_here("ansgar"):
    Ansgar goes past you. He goes up to the chair, and looks at her, and it takes a while.
    Ansgar: There, now. They've done your hair wrong.
    He puts the soup down by her foot. Then he steps back, and holds his hat.
}
The washerwoman: There you are. Come closer. I can't shout, in here.
{ flag("kron_yes"): The washerwoman: You said yes. I've been so happy about it all day. | The washerwoman: I didn't know if you'd come. I've been listening for your feet. }
{ not name_known(): -> nobodys_name }
-> made_them

= nobodys_name
The washerwoman: What was it you were called, again? You told me once, or didn't you?
You open your mouth. Nothing comes.
It goes on for so long that the woman with the cloth puts her head on one side. And then, slowly, something happens in the face, and it isn't the washerwoman's.
The washerwoman: Oh.
The washerwoman: You, too.
Nobody says anything. It isn't an empty silence. There are two people in it.
-> made_them

= made_them
The washerwoman: I'd like you to take it over. I'll tell you how it is, so that you won't think it's worse than it is.
The washerwoman: Nobody has made them. You have to understand that. They've walked here by themselves, every single one.
+ {has_keepsake("story")} [Father's story] Signe: My father told me about you. You walked out on the ice, and the children were starving. And they tell the same one in every place that I've been to since, and people walk here because of it. It's the same words.
    Signe: Who made it up?
    ~ good_answer()
    { came_here("ragna"): Out by the doors somebody clears her throat, as one does in a court. }
    The washerwoman: It's just a story.
    She says it slower than all the rest. Somewhere behind her one of the others says it after her, as if to hear what it tasted like: just a story.
+ [Say nothing] {has_keepsake("story"): You say nothing. | It sounds right. You have heard it somewhere. You try to think who it was who said it, and whether it was dark.}
-
-> for_them

= for_them
The baker, by the wall, goes on. It's the same voice, a tone deeper.
The baker: And I've done it for them. All of it. I've never had so much as a cushion.
+ {has_keepsake("swim")} [The swim] Signe: I taught my sister to swim. I did it for her. And all the way here I thought that that was what I was doing.
    Signe: It works best when one lets go.
    ~ good_answer()
    The baker looks at his hands. They are closed.
    The baker: But if one lets go, they sink.
    Signe: She didn't.
+ {has_keepsake("whyYouLeft")} [Why you left] Signe: So have I. I came here for one person. And look at what it has cost, and who it is that has paid.
    ~ good_answer()
    { people_carried() > 0: You don't have to tell her their names. She can hear them. }
    The baker: Yes. Exactly. So you know.
    Then the baker stops, with his mouth open. He has just heard what he said yes to.
+ [Say nothing] {has_keepsake("swim") or has_keepsake("whyYouLeft"): You say nothing. | You did it for somebody, too. You're sure of that. It was somebody in particular. You stand there and look for who.}
-
-> freely

= freely
The bookkeeper: They give it freely. It's written down.
+ {has_keepsake("coat")} [The coat] Signe: I was cold, once, and somebody gave me his coat. He didn't ask for anything. He didn't even ask what I was called.
    Signe: And he was cold all the way home. That was how one could tell that it was a present. He knew what it was that he'd given.
    ~ good_answer()
    { came_here("ansgar"): Ansgar: It was only November. }
    The finger has stopped in the middle of a line.
    The bookkeeper: They don't know it. Afterwards. No.
+ [Say nothing] {has_keepsake("coat"): You say nothing. | That may be so. You have nothing to compare it with. You think that perhaps nobody ever gave you anything.}
-
-> no_harm

= no_harm
{ emptied_people() > 0: Somebody at the back, one of those whom you have emptied yourself, has a clean coat on and is looking at the wall. Nobody speaks out of that mouth. She has better manners than that. }
The housemother: I've never done anyone any harm. Have I?
It's a question. It's the first one that she hasn't known the answer to beforehand.
+ {has_keepsake("shame")} [The shame] Signe: I ran away once. Somebody got hurt, and I ran. I've carried it with me all the time. I could have been rid of it, I know just what it's worth.
    Signe: I think you were rid of yours. I think you could have answered that, before.
    ~ good_answer()
    The housemother: It was so heavy.
    Signe: Yes.
+ [Say nothing] {has_keepsake("shame"): You say nothing. She waits for an answer longer than she has waited for any of the others. | It is a good question. You have no answer. You have a feeling that you used to know something about that.}
-
-> a_brother

= a_brother
The washerwoman: I had nobody of my own, you see. It's easier then. There was nobody that I had to give up.
+ {has_flag("knows_jon")} [Say his name] Signe: Jon.
    ~ good_answer()
    ~ set_flag("told_maren_jon", true)
    The washerwoman: Jon?
    The baker: Jon.
    The bookkeeper: Jon. Jon. It isn't here.
    The housemother: Jon?
    It goes from mouth to mouth, through all of them, out through the doors and down the street. They taste it. They turn it over. It isn't in any of them. It isn't anywhere.
    Signe: He was a hand shorter than you. You had it cut in the doorpost. He was a mason, and he stood on that field, and you couldn't pick.
    { came_here("ansgar"): Ansgar: I wash him on Thursdays. }
    Then the body in the chair turns its head.
    It is slow, and it creaks, like a door in a house where nobody has lived. She has grey eyes. She is looking at you. It isn't anybody else's face.
    Her mouth moves. There is no sound in it.
    It only lasts for as long as a breath does. Then there is nobody there again, and somewhere down the hill another lamp goes out.
+ [Say nothing] {has_flag("knows_jon"): You say nothing. You know what he was called. It would be the only thing that anyone had told her in a hundred years. | Something about that isn't right. Somebody ought to tell her. You don't know what it is that they should say.}
-
-> what_now

= what_now
{ she_listens():
    It is quiet. They've moved closer together, as people do when it is cold.
    The washerwoman: I thought that you'd come to fetch it. But you want something else.
    The washerwoman: Nobody has wanted anything here for such a long time. What is it?
- else:
    The washerwoman pats you on the cheek. Her hand is damp, and smells of soap.
    The washerwoman: You're tired. It's been a long way. You'll understand, when you've got it.
}
-> choose

= choose
+ {may_give_back()} [Ask her to give it all back] -> sure_given
+ {emptied_many() and she_listens()} [… a coat. Somebody's hands. No.] You reach for it, and there are so many of them in there. They all want to say something. -> choose
+ {may_share()} [Ask if more people couldn't hold it] -> sure_shared
+ {emptied_many() and she_listens()} [… if everybody took. Who was it, everybody?] You try to think of whom you could ask. Faces come. None of them is looking at you. -> choose
+ {can_reach_maren() and not flag("reached_maren")} [Reach into her (1 Power)] -> into_her
+ [Let her end] -> sure_ended
+ [Take her place] -> sure_taken
+ [Walk away] -> sure_walked

= into_her
~ reach_maren()
You do what she taught you. You don't aim it at any of the mouths; you aim it at the one in the chair.
It works. It always works. There is only nobody there for it to work on. It goes straight through, and out at the back, and a long way off in the dark you can feel it set the whole city longing for something, for as long as it takes to blink.
The washerwoman: What was that?
Signe: Nothing.
-> choose

= sure_given
Signe: Give it back. All of it. To everyone who's left to have it.
The washerwoman: But then they'll be sad.
Signe: Yes.
{ has_keepsake("coat"): Signe: It was me who was cold. He'd no right to decide that I shouldn't know it. But I got to keep what came after. }
The washerwoman: And I?
Nobody answers that.
{ came_here("ansgar"): Ansgar: I've had my supper. }
It would be all of it. What you have been given, too, and what you've taken, and what you do with your hands.
+ [Give it back] 
    ~ kron_ends("given")
    She thinks about it. All of them think about it, all through the city, with their brooms in their hands.
    The washerwoman: Will you hold them, while I do it? They get so cold.
    You take hold of her hands. They are as light as gloves.
    { promise_made("give_halvar_back"):
        ~ keep_promise("give_halvar_back")
        You promised somebody this, once, over a tub of water. They won't remember it until now.
    }
    Then it comes. It isn't like when one takes. It goes the other way, and it's like standing in a river in spring.
    -> END
+ [Not yet] -> choose

= sure_shared
Signe: Why does it have to be one person?
They look at each other, the washerwoman, the baker, and the one with the book. It's the same look, moving round.
The washerwoman: Who'd want to?
Signe: I know a few. I can ask them.
{ came_here("gunnel"): From the door someone says that they could take even days. Someone else says that they've just had the even ones. }
It would have to be asked for, again and again. Every winter. And some winter somebody will say no.
+ [Ask them]
    ~ kron_ends("shared")
    You go to the doors, and open them. It's full of people out there. You begin with the one who's standing nearest.
    Signe: Would you hold something for me for a while? It's heavy. You're allowed to say no.
    There is a pause. In that pause there is somebody, thinking.
    -> END
+ [Not yet] -> choose

= sure_ended
Signe: You can let go now.
The washerwoman: Who's got it, then?
Signe: Nobody.
It would go dark, all the way down. And what she has in her goes with her, all of them, every face.
+ [Hold her hand until it is over]
    ~ kron_ends("ended")
    You sit down on the floor beside the chair, and take one of the hands. It weighs nothing.
    The washerwoman: Is that you?
    Signe: Yes.
    { came_here("ansgar"): Ansgar takes the other one. }
    The washerwoman sits down. The baker sits down. Out in the streets one can hear the brooms being put down, one after another, quite carefully.
    You have heard a sound all your life, and didn't know it. Now it stops.
    -> END
+ [Not yet] -> choose

= sure_taken
Signe: I'll do it.
{ has_domain("kin") and has_domain("thought"):
    The washerwoman: You've got all of it already. It'll be easy. It'll be like walking in at home.
- else:
    The washerwoman: There's something you haven't got. I'll put it in first.
}
The chair is narrow. It has been worn to somebody of your size.
+ [Sit down]
    { not has_domain("kin"): 
        ~ maren_gives("kin")
    }
    { not has_domain("thought"):
        ~ maren_gives("thought")
    }
    ~ kron_ends("taken")
    You help her up. She stands for a moment, holding on to your arm, like somebody's old grandmother on an icy path. Then there is only a dress, and a smell of soap.
    It is still warm.
    All over the city people look up, and turn to you, and smile.
    { name_known(): The washerwoman: Signe. | The washerwoman: There you are. }
    -> END
+ [Not yet] -> choose

= sure_walked
Signe: No. I'm going home.
The washerwoman: Yes, do that. You need to sleep. We'll take it tomorrow.
She doesn't understand. There isn't going to be one.
+ [Go]
    ~ kron_ends("walked")
    You walk down through the hall. They make room for you.
    { came_here("ansgar"): Ansgar stays where he is, with his hat in his hand. He shakes his head a little. He isn't cross. He has only just got here. }
    The washerwoman: Put something on your head! It's cold out!
    -> END
+ [Not yet] -> choose

=== function good_answer() ===
~ set_flag("kron_good", flag("kron_good") + 1)
