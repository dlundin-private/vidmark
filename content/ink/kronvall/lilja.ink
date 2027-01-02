// Lilja and Tove in Kronvall, and what was promised (chapter 5, build step 4).
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

=== kron_lilja ===
{ is_hollowed("lilja"): -> lilja_hollow_here }
{ not has_keepsake("swim"): -> lilja_unknown_here }
{ flag("lilja_choice"): -> lilja_chosen }
{ flag("met_kron_lilja"):
    Lilja: {~Look, he's got a proper nose now.|Did you see the windows? There's one each.|Are you staying for supper?}
- else:
    ~ set_flag("met_kron_lilja", true)
    ~ remember("lilja", "kron_met")
    There are four snow children outside the children's house, and somebody is making a fifth. Then she looks up.
    Lilja: {name_known(): Signe!|It's you! It's you!}
    She runs straight into you. She has been eating. She is heavier, and smells of soap.
    Lilja: I said that you'd come. I told them. They said that nobody does, and I said that you're slow, but you do.
    Lilja: I've got the bed by the stove. There are six of us. Nobody shouts, and there's honey, and Per can do a handstand.
}
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("lilja", "Lilja")
* {not remembers("lilja", "kron_winter")} [Say that you have come to take her home] Signe: I've come to take you home.
    ~ remember("lilja", "kron_winter")
    She keeps hold of your sleeve, and looks at the snow child.
    Lilja: I can't. I'm to give everything, at the Winter. It's only a few days. They asked me, and I said yes.
    Lilja: It doesn't hurt. It's the finest thing that one can do with what one has. And then nobody has to be hungry.
    { flag("met_baker") or flag("met_matron") or flag("met_soup"):
        It's a good sentence. You have heard it today already, in another voice, with the same pause in the middle.
    - else:
        It's a good sentence. It is just that it isn't built like one of hers.
    }
    -> talk
* {remembers("lilja", "kron_winter") and not remembers("lilja", "kron_own")} [Ask if it is her own wish] Signe: Is it you who want that?
    ~ remember("lilja", "kron_own")
    Lilja: Yes.
    She says it at once. Then she thinks about it, and you can see her looking, the way one feels in a pocket.
    Lilja: I think so. How can one tell?
    You don't know either.
    -> talk
* {flag("mitten_seen") and not remembers("lilja", "kron_mitten")} [Ask about her mitten] Signe: You've only got one mitten.
    ~ remember("lilja", "kron_mitten")
    It is orange, with a hole in the thumb. All the others out here have red ones.
    Lilja: I gave him the other one. The one with the drum. He'd no mittens at all, and nobody'd thought of it. Is he wearing it?
    Signe: He's wearing it.
    Lilja: They wanted me to have red ones. But then he'd have had half a pair.
    -> talk
* {remembers("lilja", "kron_winter") and promise_made("lilja_ice") and not promise_kept("lilja_ice") and not remembers("lilja", "kron_broken")} [Say that you promised her the ice] Signe: I promised to take you across the ice. I never did.
    ~ remember("lilja", "kron_broken")
    Lilja: That doesn't matter. I got to go across anyway. On the sled.
    It really doesn't matter to her. That's what's so hard to hear.
    -> talk
* {remembers("lilja", "kron_winter") and (promise_kept("lilja_ice") or flag("ebbe_told_lilja"))} [Remind her of the swim] -> remind
* {remembers("lilja", "kron_winter") and not promise_kept("lilja_ice") and not flag("ebbe_told_lilja") and not remembers("lilja", "kron_swim")} [Remind her of the swim] Signe: Do you remember when you learned to swim?
    ~ remember("lilja", "kron_swim")
    { has_offered("lilja"): Lilja: No. I gave it to you. | Lilja: You held me up. }
    She is listening politely, with her whole face.
    Lilja: That's a nice one. I'll be sure to take it with me to the Winter.
    It isn't enough. She has heard from you before that something was going to happen.
    -> talk
* {remembers("lilja", "kron_winter") and has_keepsake("whyYouLeft")} [Tell her what it cost to get here] -> cost
* {remembers("lilja", "kron_winter") and can_reach_her("lilja")} [Make her want to come (1 Power)] -> want_to
+ {remembers("lilja", "kron_winter")} [Say that she may stay] -> stay
+ {not carries_echoes()} [Take everything] -> take_everything("lilja", "Lilja")
+ [Leave] -> END

= remind
Signe: It was cold. You'd got your hands round my neck, and you said that I wasn't allowed to let go. And I said that I wouldn't.
{ has_offered("lilja"): Lilja: I don't remember that. I gave it to you. | Lilja: And then you let go. }
Signe: And then I let go. And you didn't sink. And you were so angry.
{ promise_kept("lilja_ice"):
    She says nothing for a long time. She has snow in her mitten, and squeezes it until it is ice.
    Lilja: You said all the way across, too. And then we went all the way across.
- else:
    She says nothing for a long time. She has snow in her mitten, and squeezes it until it is ice.
    Lilja: Ebbe said that he'd mended them himself. All the nets. He showed me his thumbs.
}
Lilja: Who's looking after Father?
Signe: Nobody.
Lilja: He can't cook. He only does fish.
She goes in, and comes out again with her coat buttoned wrong.
Lilja: I'll wait for you by the sled. Don't be long.
~ set_flag("lilja_choice", "reminded")
~ remember("lilja", "kron_reminded")
-> END

= cost
You tell her. You begin with the ice, and who knew the way across it. You tell her about the dam, and about the bench in Runhem. You say what people gave, and what became of them afterwards. You say what you burned. { people_carried() > 0: You say who is inside you, by name. It takes a while. }
She has let go of your sleeve.
Lilja: I never asked you to do that.
Signe: No.
Lilja: You can't do that to people! And then come here and say that it was for me! I was fine! I had honey!
It rings between the houses. A door opens, and then another one. Nobody in this street has heard anybody be angry, and they come out to see what it is.
She is crying, and is furious about it, and hits you in the stomach with the hand that has a mitten on.
Lilja: Go away. I've got to think. I'll do it myself.
~ set_flag("lilja_choice", "angry")
~ remember("lilja", "kron_angry")
-> END

= want_to
You reach. There isn't far to go. She has never shut a door in her life.
~ reach_her("lilja")
~ set_flag("lilja_choice", "wants")
~ remember("lilja", "kron_wants")
Lilja: Oh, yes! Let's go home!
She takes your hand. She is so glad. She's jumping up and down.
Lilja: I want to go home. I want it so much. Shall we go now? Or shall we wait? I want what you want.
-> END

= stay
Signe: Do you like it here?
Lilja: Yes. I'm never cold.
+ [Let her stay] Signe: Then you shall stay.
    ~ set_flag("lilja_choice", "stays")
    ~ remember("lilja", "kron_stays")
    She looks at you, to see if it's a trick. Then she puts her arms round you as far as they reach.
    Lilja: Thank you. I thought that you were going to be sad.
    You do up the top button for her. You have done it a hundred times. You take your time over it.
    -> END
+ [No. Not yet] -> talk

=== lilja_chosen ===
{ flag("lilja_choice"):
- "reminded":
    { flag("kron_day") >= 3: Lilja: Are you going up to her now? Then I'll come with you to the steps. | Lilja: I've packed. It was a mitten. }
    { flag("kron_day") >= 3: She has taken you by the hand. She used to do that on the ice, where it was thin. }
- "angry":
    { flag("kron_day") >= 3:
        She is standing with her coat on. She has been crying, and washed her face afterwards.
        Lilja: I've thought about it. I'm coming. But not because you say so.
        Lilja: And you're going to tell Father. All of it. I'll be there, so you can't leave anything out.
    - else:
        She is building the fifth snow child, with her back to you. She is pushing so hard that it cracks.
        Lilja: I'm still thinking.
    }
- "wants":
    Lilja: There you are! Are we going? I want to. Shall I want to go, or shall I want to wait?
    She waits for you to tell her. She doesn't get bored.
- "stays":
    Lilja: {~You can come in and look at the stove.|I showed them the top button. They've never learned to do that one.|You're still here. That's nice.}
}
+ {flag("lilja_choice") == "stays" and has_keepsake("swim")} [Ask if she has changed her mind] Signe: You can still come, you know.
    Lilja: I know. That's why it's all right.
    -> END
+ [Leave] -> END

=== lilja_unknown_here ===
{ flag("lilja_choice") == "follows":
    The girl has her coat on. She is holding her own hand, the cold one with the other.
    Lilja: I'll walk a bit behind, if that's easier.
    -> END
}
{ flag("lilja_choice") == "wants": -> lilja_chosen }
{ flag("lilja_choice") == "stays":
    She waves to you, as one does to somebody who was kind once.
    -> END
}
There are some children outside, making snow children. One of them has only got one mitten. She is looking at you with her mouth open.
Lilja: Are you somebody's sister?
~ set_flag("met_kron_lilja", true)
~ remember("lilja", "kron_met")
You think about it. It is a question that you ought to be able to answer.
+ {carries_echoes()} [Take everything] -> take_everything("lilja", "the girl")
+ {has_keepsake("whyYouLeft")} [Say that somebody asked you to bring her home] Signe: There's somebody called Torvald. He asked me to bring you home.
    She goes on looking at you. It's a long look, and she's too small to have one like that.
    Lilja: Did he say that it was me who was to come? Or did he say it to you?
    Signe: To me. He said that I'd know who it was.
    Lilja: And do you?
    Signe: No.
    Lilja: All right.
    She goes and fetches her coat. She doesn't say anything about the honey, or about the Winter. She puts her hand in yours, the cold one, and then she takes it away again, in case it was wrong.
    ~ set_flag("lilja_choice", "follows")
    ~ remember("lilja", "kron_follows")
    -> END
+ {can_reach_her("lilja")} [Make her want to come (1 Power)]
    ~ reach_her("lilja")
    ~ set_flag("lilja_choice", "wants")
    ~ remember("lilja", "kron_wants")
    You don't know who she is. It works anyway. It doesn't ask.
    Lilja: Oh, yes! Let's go home! Where do we live?
    -> END
+ [Say no] Signe: I don't think so.
    Lilja: No.
    She picks up some snow, and looks for somewhere to put it.
    Lilja: I had one who was slow, but she came.
    ~ set_flag("lilja_choice", "stays")
    ~ remember("lilja", "kron_stays")
    -> END
+ {not carries_echoes()} [Take everything] -> take_everything("lilja", "the girl")
+ [Leave] -> END

=== lilja_hollow_here ===
~ set_flag("met_kron_lilja", true)
~ remember("lilja", "kron_hollow")
They have taken good care of her. She sits nearest the stove, by the open door, with a blanket on. Her hair has been washed and plaited. You never got it that even.
{ has_keepsake("swim"): She is looking at the snow children. She isn't looking at them because they are funny. | It is a girl. She could be anybody's. }
{ flag("mitten_seen"): Somebody has put a red mitten on the hand that hadn't got one. The other one is orange. }
+ [Sit with her] You sit down. You stay for a while. You tell her what you have been doing, and hear how it sounds.
    A boy comes and puts a wooden horse in her lap, and waits, and takes it back again.
    -> END
+ [Leave] -> END

// --- Tove, twenty, Ylva's daughter. She laughs at nothing in particular.
=== kron_tove ===
{ flag("tove_told") == "laugh":
    { flag("kron_day") >= 3: It is dark in the street, and they are sitting along the walls. She is going from one to the next with a lamp, and holds it up to their faces. }
    Tove: {~I tried it in the night, in the dark. I got hiccups.|Say it again. With the spoon.|It's sore here, in the side. Is it supposed to be?}
    { in_kronvall("ylva"): Tove: I went down and sat with her. She doesn't know who I am. I don't know who she is either, really. But we both know that there was a fire. }
    -> END
}
{ flag("tove_told"):
    Tove: {~I think about it, when I carry. What was it, then, that wasn't a story?|It's funny to have a question. It won't lie still.}
    -> END
}
-> maren_passes("Tove") ->
{ flag("met_tove"):
    Tove: {~Ha ha! Yes!|Mind your back, hot loaves!|There's always somebody who wants one. Ha!}
- else:
    ~ set_flag("met_tove", true)
    A young woman is carrying a tray of loaves on her head, and laughing. Nothing has happened. She laughs with her mouth empty, in the same place in every sentence, like somebody who has learned a song in another language.
    Tove: Good evening, ha ha! Do you want one? Everybody gets one!
}
Signe: What's your name?
Tove: Tove!
-> talk

= talk
* {has_offered("ylva") and promise_made("tell_tove")} [Tell her that it was only a story] Signe: I've got a message for you. From Ylva in Runhem. It was only a story.
    ~ keep_promise("tell_tove")
    She puts the tray down. She didn't drop it, but it was close.
    Tove: What was?
    Signe: The one about the saint. That you heard by the fire, and then you walked here.
    Tove: Did I?
    Signe: She wanted you to know that you didn't have to.
    Tove: But I'm here.
    -> the_evening
* {has_offered("ylva") and not promise_made("tell_tove")} [Tell her what you have from Ylva] Signe: I've got something that's yours.
    Tove: Is it a loaf? Ha ha!
    -> the_evening
* {not has_offered("ylva") and (has_flag("heard_tove") or remembers("eskil", "tove"))} [Say that somebody in Runhem is waiting for her] Signe: There's somebody in Runhem who keeps a place for you. She's your mother.
    Tove: That's nice of her!
    She laughs, in the right place. You have nothing else to give her. You can't say what it was like; you only know that it was.
    ~ set_flag("tove_told", "story")
    -> END
* [Ask what she is laughing at] Signe: What's so funny?
    Tove: I don't know! It just goes off by itself! Ha!
    She laughs again, to show you. Her eyes look at you in the meantime, quite calmly.
    -> talk
+ [Leave] -> END

= the_evening
{ is_hollowed("ylva"):
    You have that evening. You have all of Ylva's evenings. You could say what she had on, what she said, and what Ylva thought and never told her.
- else:
    You have that evening. Ylva gave it to you, and nobody else in the world has it now.
}
+ [Tell her how she laughed] Signe: It was your last evening. You had your mouth full of porridge, and your mother said something about the billy goat, and you laughed so hard that you had to put down the spoon. It came out of your nose.
    Tove: That's disgusting.
    Signe: You couldn't stop. You had to lie down on the bench. And your mother sat there and looked at you, and thought: I'll keep this.
    Tove has her hand over her mouth. Something is happening behind it. It isn't pretty. It sounds like a goat in a gate.
    She laughs until she has to hold on to the bread rack.
    Tove: Oh. Oh, it hurts.
    ~ set_flag("tove_told", "laugh")
    -> END
+ [Leave it at that] You don't say any more. It was given to you, and you don't know what it would do in somebody who hasn't got room for it.
    Tove: So what was it, then, if it wasn't a story?
    Somebody comes for bread. She lifts the tray again. She has forgotten to laugh.
    ~ set_flag("tove_told", "story")
    -> END
