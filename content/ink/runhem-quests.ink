// Runhem's three quests (chapter 3, build step 6): And one more, What the boy
// said, The law-teller's line. How they start and end: content/data/quests.ts.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// --- 1. And one more ---------------------------------------------------------
=== moor_cairn ===
{ not thing_mended(6):
    A cairn has stood here, beside the old road, and come down. It wasn't the wind. The stones lie all on one side, as if somebody had pushed.
    It was a small one. A Mend would see to it.
    -> END
}
{ not has_flag("read_moor_cairn"):
    ~ set_flag("read_moor_cairn", true)
    The stones know where they were. The last of them settles on the top, and there is a hollow left in the middle, the size of a loaf.
    In it lies a child's mitten, red, for the left hand. A lead tag is tied to the thumb. That is how the Tithe marks what it has fetched: a number, and no name.
    She had come as far as this. She was walking south.
- else:
    The cairn stands, with the mitten in it. The tag has a number on it, and no name.
}
-> END

=== last_grave ===
{
- has_flag("grave_marked"):
    There is something cut into the stone, not very deep, and not quite straight: {flag("grave_marked") == "madeup": ANNA. | DISA.}
    It is the only word in Runhem that stays where it is when nobody is saying it.
- else:
    The last grave lies by itself, away from the others. It is a small one. There is nothing on the stone.
}
-> END

=== q_plot ===
Signe: The grave that lies by itself, up there. Who owns that?
~ remember("ragna", "plot")
Ragna shuts her eyes, and goes along the wall of the graves with one finger.
Ragna: Ylva does. She asked me for it one winter, and I put it in.
Signe: Who is in it?
Ragna: I said, for whom? And she said, just say that it's mine.
-> ragna.talk

=== q_ylva_grave ===
{ not has_flag("read_moor_cairn") and not (remembers("ragna", "plot") and has_flag("heard_lantern")):
    Signe: Who is in the last grave?
    Ylva: That's Sten's to say, love. He says them so nicely.
    She has turned round to see to something. There isn't anything there. If you knew a little more, she might not get away with it.
    -> ylva.talk
}
{ has_flag("read_moor_cairn"):
    Signe: There was a mitten in the cairn on the moor. A red one.
- else:
    Signe: You own a grave. And somebody held the lantern for Sten, and couldn't hold it still.
}
~ set_flag("heard_disa", true)
~ set_flag("knows_ylvas_bargain", true)
~ remember("ylva", "disa")
Ylva sits down, on the step, in the snow.
Ylva: Disa. She was eight. She was on the sled, and she got off it, up by the lanterns. She was going to walk home.
Ylva: They hadn't noticed she was gone, the men. If they had known that she came back, they would have wanted another. So we dug at night, Sten and I, and I held the lantern.
Signe: And Sten?
Ylva: He couldn't have kept that to himself, he's no good at it. So I told it to him. Every evening, a little differently, until there was nobody in it.
Ylva: And the next autumn, when their man came, I told him the one about the saint, the way he likes it. There's not been a child from here on that sled since.
She gets up, and brushes the snow off.
Ylva: Have you eaten?
-> ylva.talk

=== q_sten_true ===
Signe: Her name was Disa.
~ temp before = flag("sten_told")
~ set_flag("sten_told", "true")
~ remember("sten", "named")
Sten doesn't move.
Sten: Disa. She had red mittens. She had one.
Sten: I said, hold it still. And Ylva said, I can't.
{ before == "madeup": Sten: Then who have I been saying? }
{ before == "silence": Sten: And I've been keeping quiet about her. }
He takes off his cap, there among the stones, though it isn't evening.
Sten: Disa.
{ has_flag("grave_marked"):
    He rubs at the stone with his sleeve, for a long time. In the end he turns it round, and holds out the nail to you.
    ~ set_flag("grave_marked", "true")
    -> sten.talk
}
-> q_sten_write("true")

=== q_sten_madeup ===
Signe: Anna. Her name was Anna.
~ set_flag("sten_told", "madeup")
~ set_flag("heard_anna", true)
~ remember("sten", "madeup")
Sten: Anna.
He tries it, after Tilda, with his lips only. You can see it slide into the place, and the place close up.
Sten: Anna! That was it. Thank you. How could I forget that?
He is so happy that he has to sit down.
-> q_sten_write("madeup")

=== q_sten_silence ===
Signe: What if you didn't look for it? If you left it empty, and let them hear that it's empty?
~ set_flag("sten_told", "silence")
~ remember("sten", "silence")
Sten: Then they'd hear that there's one I've lost.
Signe: Yes.
He looks at the last stone.
Sten: And one more. It does sound like a name, after a while. I've thought that sometimes.
-> sten.talk

=== q_sten_write(which) ===
He says it once more. Then he says it again, as if it were on its way somewhere.
Sten: What if I lose her again?
* [Show him how it is written] Signe: Give me a nail. I'll show you what it looks like.
    ~ set_flag("grave_marked", which)
    You scratch it in the snow, first. He looks at it for a long time, with his head on one side. Then he gets down on his knees in front of the stone.
    Sten: And it says that? Even if I'm not here?
    Signe: To anyone who can read.
    Sten: There's nobody here who can read.
    Signe: There's you, now. You can read {which == "madeup": Anna. | Disa.}
    -> sten.talk
* [Leave it to him to say] Signe: Then say it to somebody else, too. So there are two of you.
    Sten: The boy, perhaps. He's good at that.
    -> sten.talk

=== q_sten_gives ===
Signe: Is there anything you would give me? To keep?
Sten: The first one I dug. I've been thinking that you should have it.
Sten: I was fourteen. The frost had gone, and I put the spade in, and my father said: now lean. And it gave. He said, there, that's all it is.
Sten: He's the second one.
* [Take his memory] Signe: I'll keep it.
    ~ offer("sten")
    ~ remember("sten", "given")
    He leans on the spade, and looks at it, and moves his hands a little, as if he were trying to work out how it's held.
    Sten: I'll manage. I've the others to go by.
    -> sten.talk
* [Leave it with him] Signe: Keep it. You'll need it.
    Sten: I hope not.
    -> sten.talk

// --- 2. What the boy said ----------------------------------------------------
=== tarn_pail ===
~ set_flag("read_tarn", true)
A milk pail lies on its side on the slope above the tarn, rusted through. Whoever carried it put it down in a hurry, and never came back for it.
{ has_flag("heard_called"): Hedda, with the milk. | Somebody was on their way home with the milk. }
Down there a stake has been driven into the shore. It is ten steps from it to the ice. {has_flag("heard_called"): That would be Nils. | Somebody was at work there, too.}
You say something, not very loud, down towards the stake. The wind takes it. A word wouldn't carry up here. {met_call(): Hedda's two notes would. | A call might.}
-> q_boy_adds_up ->
-> END

=== goat_bell ===
~ set_flag("found_goat_bell", true)
A goat-bell, on a strap that has been chewed through, frozen in among the reeds on the far side. It is a long way out for a goat.
The ice is dark between here and the other shore. Something heavier than a goat has been through it once, about halfway.
You put the bell in your pocket. It gives a small sound, and you hold your hand round it.
-> q_boy_adds_up ->
-> END

// In whichever order she comes by it: the last piece may be Hedda's own call.
=== q_boy_adds_up ===
{ has_flag("read_tarn") and has_flag("found_goat_bell") and met_call() and not has_flag("knows_call"):
    ~ set_flag("knows_call", true)
    A goat had gone out on the ice. He went after it. And he did what one does with goats, here: two notes, the second one higher.
    She heard him call. And Nils, ten steps away, heard a boy calling a goat, and didn't look up.
    Neither of them is wrong.
}
->->

// She has heard Hedda's call: everyone who has met her has.
=== function met_call() ===
~ return has_flag("met_hedda") or has_flag("heard_goat_call")

=== q_hedda_truth ===
Signe: He did call. But it wasn't for you, and it wasn't a word. It was this.
You do it as well as you can: two notes, the second one higher. Every goat on the slope lifts its head.
~ set_flag("boy_told", "truth")
~ remember("hedda", "truth")
Hedda has put her hand against the fence.
{ is_gone("nils") or is_hollowed("nils"):
    Hedda: Then he did hear him. He heard him, and thought it was the goats. And I've asked him for nine years why he didn't say.
    She looks at the place by the path where he used to stand.
    Hedda: I can't tell him, now.
- else:
    ~ set_flag("met_nils", true)
    ~ remember("nils", "met")
    Hedda: Nils.
    She doesn't say it loudly. He comes, smiling, with the mallet. She does the call, once, straight at him, and you see it go in through all that smoothness like a foot through ice.
    Nils: I thought it was the goats. I had my back to him. I thought, good, he's got her.
    Nils: I didn't look up.
    He isn't smiling any more. He is making a sound. Hedda takes hold of his coat with both hands and holds on to it, and they stand like that. It goes on for a long time.
    Nobody says that it was no trouble.
}
-> hedda.talk

=== q_hedda_lie ===
Signe: I've been out there. You couldn't have heard anything, not from the slope. He never said a word.
~ set_flag("boy_told", "lie")
~ remember("hedda", "lie")
Hedda: Not a word.
Signe: It was quick.
She nods, several times. Something goes out of her shoulders, and you aren't sure that it was only weight.
{ not is_gone("nils") and not is_hollowed("nils"):
    Nils: That's what I've always said!
}
Hedda: Then I've been hearing it by myself.
She turns to the goats, and opens her mouth to call them. Then she claps her hands instead.
-> hedda.talk

=== q_hedda_leave ===
You take the bell out of your pocket, and hold it out. You don't say where it was.
~ set_flag("boy_told", "leave")
~ remember("hedda", "leave")
Hedda looks at the strap, where it has been chewed through.
Hedda: She came home without it, that evening. She came home by herself.
She waits, to see if you are going to say something. You don't.
Hedda: Thank you.
She puts the bell on the goat that hasn't got one. Now you can hear where it goes.
-> hedda.talk

=== q_hedda_gives ===
Signe: Is there anything you would give me? To keep?
Hedda: The call. I can't use it, now. I do the first note, and then I hear who it is.
* [Take her memory] Signe: I'll keep it.
    ~ offer("hedda")
    ~ remember("hedda", "given")
    The goats go on eating. Hedda looks at them, and claps her hands, and one or two of them look up.
    Hedda: They'll learn. They've got all winter.
    -> hedda.talk
* [Leave it with her] Signe: Keep it. Somebody should be able to do it.
    Hedda: Yes. Perhaps.
    -> hedda.talk

=== q_nils_gives ===
Signe: Is there anything you would give me? To keep?
{ flag("boy_told") == "truth":
    Nils: That I never told her. I told her he said nothing. I heard him, and I said that I didn't, and then I had said it.
    Nils: She knows, now. I don't need to have been quiet. You can have the quiet.
- else:
    Nils: There's something down here that I trip over. It's by the tarn. I never go there. You can have that!
}
* [Take his memory] Signe: I'll keep it.
    ~ offer("nils")
    ~ remember("nils", "given")
    { flag("boy_told") == "truth":
        He lets out his breath. It takes a while. There seems to have been a good deal of it.
    - else:
        Nils: There! Now it's quite flat.
        He smiles at the snow. You are standing by a hole in the ice, ten steps away, and you know everything he knew.
    }
    -> nils.talk
* [Leave it with him] Signe: I think you need that one.
    { flag("boy_told") == "truth":
        Nils: Yes. I think I do.
    - else:
        Nils: Do I?
    }
    -> nils.talk

// --- 3. The law-teller's line --------------------------------------------------
=== q_eskil_recites ===
Signe: The one about the well. How did you learn it?
~ remember("eskil", "recited")
{ not is_gone("ragna") and not is_hollowed("ragna"): He looks over at the well, to see which way she is facing. }
Eskil: The well belongs to the house to the east, and the house to the south may draw from it until midsummer. That was last year. This year it's both, and the saint is in it.
Eskil: I said it the old way, and she said I'd got it wrong. I don't get things wrong. I count them.
~ set_flag("eskil_recited", true)
-> eskil.talk

=== q_ragna_law ===
Signe: Eskil learned it another way. The well belongs to the house to the east, and the house to the south may draw from it until midsummer. There was no saint.
Ragna: He got it wrong.
Signe: Does he get things wrong?
She is quiet for so long that somebody comes for water, and draws it, and goes.
Ragna: No.
Ragna: I made one line myself, once. {has_flag("heard_line"): You know which. | A small one, for somebody's sake.} I've always known that there was one in there that was mine. And now there are two, and I never made the other.
{ has_flag("heard_line"):
    Ragna: Somebody has been in there, child. Somebody has been in there and helped.
}
Ragna: What do I tell them tonight?
* [Say so, in the hall] Signe: Tell them what you've told me.
    ~ set_flag("law_told", "said")
    ~ remember("ragna", "said")
    Ragna: That I don't know? The law-teller?
    Signe: That you know one way, and Eskil knows another. And that they have to be said together, from now on.
    Ragna: They won't like that. They like it to be one old woman.
    She nods, though, slowly, to somebody who isn't there. It may be her mother.
    -> ragna.talk
* [Choose the line for her] Signe: It belongs to the house to the east. Say that. Say it's always been that.
    ~ set_flag("law_told", "east")
    ~ remember("ragna", "east")
    She repeats it after you, in the voice she has for law. The second time you wouldn't know that it was yours.
    Ragna: Then it's said.
    Ragna: That's three, now, that aren't my mother's. I'm only telling you.
    -> ragna.talk
* [Say that it's Eskil's, now] Signe: He has it whole. Give it to him. All four evenings.
    ~ set_flag("law_told", "eskil")
    ~ remember("ragna", "handed")
    Ragna: He's ten.
    Signe: He's the only one who has it.
    { is_gone("eskil") or is_hollowed("eskil"):
        Ragna: Had it.
        ~ set_flag("law_told", "said")
        She looks at the gate, where he used to stand. Then she straightens her back.
        Ragna: I'll tell them that I don't know. Somebody has to have said it.
        -> ragna.talk
    }
    Ragna: I was seventeen. She was so rested, afterwards.
    She looks at her hands, and turns them over, and there is nothing in them.
    -> ragna.talk
* [Say nothing more]
    Ragna: No. It wasn't a fair thing to ask you.
    -> ragna.talk

=== q_ragna_gives ===
Signe: Is there anything you would give me? To keep?
{ flag("law_told") == "said":
    Ragna: The one I made. I know which it is now. A wall stands where it stood.
    Ragna: I'd like the rest of it to be only what I was given. And I'd like somebody to have seen Elin look up.
- else:
    Ragna: You've put one in. It would be fair if you took one out.
    Ragna: A wall stands where it stood. That one's mine. Take it, before I forget that it is.
}
* [Take her memory] Signe: I'll keep it.
    ~ offer("ragna")
    ~ remember("ragna", "given")
    Ragna moves her lips, and goes along a wall somewhere. She stops at a gap in it, looks through, and goes on.
    -> ragna.talk
* [Leave it with her] Signe: It's a good line. Leave it in.
    Ragna: It's not law.
    Signe: It's stood for forty winters.
    -> ragna.talk

// --- The evening after --------------------------------------------------------
// What has been settled by day is said in the hall. It takes no telling.
=== said_in_the_hall ===
{ has_flag("sten_told") and not has_flag("sten_said") and here("sten"):
    ~ set_flag("sten_said", true)
    { flag("sten_told"):
    - "true":
        Sten gets up before anyone has begun. He takes off his cap.
        Sten: Karin. Per. Ingrid. Little Per. Olof. Elin. Jakob. Marta. Anders. Tilda. Disa.
        The hall draws breath to answer him: and one more. Nobody says it.
        { here("ylva"): Ylva stands with the ladle in her hand. It is shaking. This time she lets it. }
        Somewhere along the wall somebody begins to cry, an old man. He had a girl called that, he says. He'd thought it was a dream.
    - "madeup":
        Sten gets up before anyone has begun, and he is smiling.
        Sten: Marta. Anders. Tilda. Anna!
        "Anna," says the whole hall. Somebody remembers her at once. She had fair hair, they say. She was so fond of singing. By the time the fire has burned down a little they know what she used to sing.
        { here("ylva"): Ylva looks at you, along the bench. She doesn't say anything. She looks like someone who has been given a present. }
    - else:
        Sten gets up before anyone has begun. He says ten names. Then he stands there, with his cap in his hand, and says nothing.
        They wait for it: and one more. He lets them wait. It goes on until everyone in there has heard that there is somebody missing.
        Then he sits down.
    }
}
{ has_flag("law_told") and not has_flag("law_said") and here("ragna"):
    ~ set_flag("law_said", true)
    { flag("law_told"):
    - "said":
        Ragna: I've something to say, and it isn't law. I've had the well wrong. I don't know for how long. There may be more.
        It is very quiet. An old woman has said that she doesn't know, and the roof is still up there.
        { here("eskil"):
            Ragna: The boy says it with me from now on. When we don't agree, you'll hear it.
            Eskil stands up beside her, with his arms by his sides.
        - else:
            Ragna: From now on, anyone who remembers it another way is to say so.
        }
    - "eskil":
        { here("eskil"):
            Ragna: It's his, now.
            Eskil stands up to say it, all the first evening of it, without a fault. The men nod. They don't look at him as one looks at a child.
            Afterwards he goes to sit with his grandmother. She makes room for him, kindly, and asks him whose boy he is.
        - else:
            Ragna: I gave it away. I can't find who I gave it to.
        }
    - else:
        Ragna: The well belongs to the house to the east. It always has.
        The ones from the house to the south look at each other. They had thought it was theirs, too. But she has said it in that voice.
        One of them gets up and goes out. You can hear a mallet, after a while.
    }
}
{ has_flag("boy_told") and not has_flag("boy_said") and here("hedda"):
    ~ set_flag("boy_said", true)
    { flag("boy_told"):
    - "truth":
        { here("nils"):
            Hedda and Nils come in last, and sit down side by side. His eyes are red. Somebody begins, kindly, to tell him how the saint came for the boy.
            Nils: No.
            That is all he says. They let it be.
        - else:
            Hedda sits down where Nils used to sit. Somebody begins, kindly, to tell her how gladly he went. She gets up again, and stands at the other end until they have finished.
        }
    - "lie":
        Somebody tells the one about the boy and the saint. He never said a word, they say, and it was no trouble to give.
        Hedda's lips have moved with it. You are nearly sure of that.
    - else:
        Out in the dark there is a bell, going to and fro. Hedda sits with her head a little to one side, all evening, and listens to where it is.
    }
}
->->

=== function here(who) ===
~ return not is_hollowed(who) and not is_gone(who)
