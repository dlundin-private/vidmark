// Those who wait for Signe on Gråslätten (chapter 4, build steps 3 and 4). Who
// they are and what helps is in content/data/troubles.ts, and the rules are in
// src/systems/days.ts. For each of them: trouble_<id>, where they wait by the
// hut; slow_<id>, at home, when she has come with them; and after_<id>.
//
// The quick way must never sound like a warning, and nothing is ever said about it.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// What people are like whom she has helped in a breath: well, and more and more alike.
=== so_well(name) ===
{ flag("gras_day") >= 4:
    {name}: {~There you are. We hoped that you'd come.|We feel so well. It was no trouble.|Is there anything that you'd like us to do?}
    {~You had thought that they had different voices.|Behind them somebody smiles, just as much.|They wait for you to say something. They don't mind waiting.}
- else:
    {name}: {~I feel so well.|I was telling the neighbours. They'll come tomorrow.|I can't think why I didn't come before. It was no trouble.}
}
+ [Ask how it is at home] Signe: How is it at home?
    { flag("gras_day") >= 4: {name}: It's just as you'd like it. | {name}: Good. It's all good. What was it that was wrong? }
    -> END
+ [Leave] -> END

=== not_now(name) ===
{name}: {~No. There are so many of us.|I'll manage. One does.|Another day, then.}
-> END

// --- Håkan.
=== trouble_roof ===
A big man stands first, with snow on one shoulder only.
Håkan: The beam has gone over the sheep. It cracked in the night. I've got a post under it, but the post is a broom.
{ not can_go_with("roof"): There isn't light enough left today to go home with anyone. }
+ {can_touch("roof")} [Close the beam from here (1 Power)]
    You find the crack from where you stand, all the way across the plain, and it draws together like a mouth.
    Håkan looks towards Östanrad, as if somebody had called to him from there.
    Håkan: Well. Then I needn't go home and worry.
    ~ touch("roof")
    -> END
+ {can_go_with("roof")} [Go with him and look (half the day)]
    ~ go_with("roof")
    Håkan: It isn't far. Mind your head when you come in.
    -> END
+ [Not now] -> not_now("Håkan")

=== slow_roof ===
The barn is low, and warm with sheep. The beam is as thick as you are, and split along the grain.
Håkan: My father would have known what to do. He'd have stood here and said it, and I'd have done it.
+ [Ask what he would have said]
    Signe: What would he have said?
    Håkan: That it wants a new one let in beside it. Not on top.
    He has said it before he has heard it. He goes out for the saw.
+ [Hold the beam while he works]
    You put your back under it. He looks at you, and then he looks for the saw.
- It takes until the light is going. There is a fish cut into the old beam, no longer than a finger, and Håkan puts his thumb on it every time he goes past.
Håkan: That was Anders's mark, who built this. My sister's people over in Västanrad have the same fish on their door. I don't know why.
~ helped("roof")
-> END

=== after_roof ===
{ helped_how("roof"):
- "quick": -> so_well("Håkan")
- "slow": Håkan: I was up there again this morning. I've started looking at the other beams.
- else:
    The barn is lower than it was. Four of the sheep were under it.
    Håkan: I got the rest out. It was the broom that held longest.
}
-> END

// --- Siv.
=== trouble_ewe ===
A woman with straw on her sleeves holds something wrapped in her own shawl. It has hooves.
Siv: She's stopped eating. She's the only one that lets the lambs from the others come in under her. If she goes I'll lose five.
{ not can_go_with("ewe"): There isn't light enough left today to go home with anyone. }
+ {can_touch("ewe")} [Lay a hand on the ewe (1 Power)]
    It is a small thing, low in the belly, like a knot in a thread. You undo it. The ewe gets up out of the shawl, and shakes herself.
    Siv: Oh. Oh, look at her.
    ~ touch("ewe")
    -> END
+ {can_go_with("ewe")} [Go with her and sit up with the ewe (half the day)]
    ~ go_with("ewe")
    Siv: You'll want to sit in the straw. It's warmer.
    -> END
+ [Not now] -> not_now("Siv")

=== slow_ewe ===
There is nothing to do but to hold her head up, and give her water out of a hand, and then do it again.
Siv: You needn't stay. People don't.
+ [Take the next turn]
    You take the next one, and the one after that. Towards the end, the ewe drinks as if it had been her own idea.
+ [Ask what she is humming]
    Signe: What's that you're humming?
    Siv: Was I? It's what one hums. She likes it.
- Siv: It's Olof's. He sang it to the ewes, and never went anywhere without a lambing cord round his wrist. That's all anyone knows. They say the sheep over in Östanrad came from his, but they won't hear of it.
By evening the ewe is on her feet, and has bitten you.
~ helped("ewe")
-> END

=== after_ewe ===
{ helped_how("ewe"):
- "quick": -> so_well("Siv")
- "slow": Siv: She's bitten me too, now. She's quite herself.
- else:
    Siv has straw on her sleeves, and nothing in the shawl.
    Siv: I've put the lambs in with the goats. Two of them have understood what it's for.
}
-> END

// --- Kerstin.
=== trouble_sisters ===
Two women stand in the queue with somebody else's elbow between them.
Kerstin: Tell her that I'm not speaking to her.
Maj: She can hear that.
Kerstin: It's about our mother's table. It's been about the table for six years.
{ not can_go_with("sisters"): There isn't light enough left today to go home with anyone. }
+ {can_touch("sisters")} [Smooth it out between them (1 Power)]
    It is easy to find: a hard little lump of a thing, worn round with handling. You press it flat.
    Kerstin: What table?
    Maj: I can't think. Are you cold? You're cold. Come here.
    ~ touch("sisters")
    -> END
+ {can_go_with("sisters")} [Go home with them and see the table (half the day)]
    ~ go_with("sisters")
    Kerstin: You'll see for yourself. It's an ordinary table.
    -> END
+ [Not now] -> not_now("Kerstin")

=== slow_sisters ===
It is an ordinary table. It stands in Kerstin's house, with a cloth on it, and nobody has eaten there for six years.
Maj: She'd promised it to me. She'd promised it to both of us, I expect. She did that.
+ [Ask them to carry it out into the light]
    They take an end each. They have carried it before. In the doorway they both say mind the leg, at the same time.
+ [Sit down at it, and wait]
    You sit down, and say nothing. After a while Maj sits down as well. After a much longer while, Kerstin gets out three spoons.
- Maj has found the hem of the cloth, where there is a line of red thread.
Maj: That's great-grandmother's. She sewed red into the hem for him she was going to have. Jöns. He was from the other side, and she never got him.
Kerstin: You've never told me that.
Maj: You weren't speaking to me.
~ helped("sisters")
-> END

=== after_sisters ===
{ helped_how("sisters"):
- "quick": -> so_well("Kerstin")
- "slow": Kerstin: She has it on Sundays. I have it the rest. We've started arguing about the spoons.
- else:
    The two of them are splitting wood, one at each end of the same yard.
    Kerstin: We were so cold, waiting for you, that she lent me a mitten. So now I'll have to give it back.
}
-> END

// --- Ivar.
=== trouble_well ===
A man with ice in his beard has a rope over his shoulder, with nothing on the end of it.
Ivar: The lining's come in on the well. There's water down there, and there's stone on top of it.
{ not can_go_with("well"): There isn't light enough left today to go home with anyone. }
+ {can_touch("well")} [Set the stones back from here (1 Power)]
    You feel them down there in the dark, one by one, each with a side that wants to be up. They go home like cattle.
    Ivar: I heard that. I heard that from here!
    ~ touch("well")
    -> END
+ {can_go_with("well")} [Go down in it with him (half the day)]
    ~ go_with("well")
    Ivar: Down in it? You? Well. I've got the rope.
    -> END
+ [Not now] -> not_now("Ivar")

=== slow_well ===
It is narrow, and very cold, and one can see a round piece of day a long way up. You lift, and Ivar hauls.
Ivar: They say that it was both villages that dug this. It's wide enough for two to dig. One wouldn't need that.
+ [Take the bottom layer out as well]
    It means an hour more. Underneath, there is gravel, and something that isn't a stone.
+ [Show him how to set them, and go up]
    You haul, and he sets. He is better at it than you are. Then he goes quiet down there.
- It is a helmet, full of silt. Inside, on the leather, somebody has burned four letters: TORE.
Ivar: Somebody took it off to drink. And then I suppose they called him.
~ helped("well")
-> END

=== after_well ===
{ helped_how("well"):
- "quick": -> so_well("Ivar")
- "slow": Ivar: I've hung the helmet by the door. I say good morning to it.
- else:
    Ivar is melting snow in a pan.
    Ivar: It takes all day. One gets a cupful, and then somebody's thirsty.
}
-> END

// --- Gry.
=== trouble_cough ===
A young woman has a child on her hip who is too big to be carried. It coughs, and looks at you, and coughs.
Gry: It's been since the first snow. Märta says that it will turn, one way or the other.
{ not can_go_with("cough"): There isn't light enough left today to go home with anyone. }
+ {can_touch("cough")} [Take the cough away (1 Power)]
    You put two fingers on the small chest, and there is nothing there any more but breath.
    The child looks surprised, and then falls asleep on the spot, like a lamp put out.
    Gry: She's warm. She's only warm.
    ~ touch("cough")
    -> END
+ {can_go_with("cough")} [Go with her and stay the night out (half the day)]
    ~ go_with("cough")
    Gry: It's worst before morning. I'd be glad not to be alone with it.
    -> END
+ [Not now] -> not_now("Gry")

=== slow_cough ===
You keep the kettle going, and the child upright. Between the coughing there is a great deal of talk, mostly about a cat.
Gry: I count. Between them. If I get to twenty I think that it's over.
+ [Count with her]
    You get to eleven. You get to fourteen. A little before dawn, the two of you get to a hundred, and neither dares to stop.
+ [Let her sleep, and count yourself]
    She is asleep before she has said no. You count. When you have got to a hundred you go on for a while, to be sure.
- In the morning there is sweat on the child's lip, and she wants the cat.
Gry: There's a coat missing off one in the back row. Somebody ought to see to it. I haven't thought about anybody but her for a month.
~ helped("cough")
-> END

=== after_cough ===
{ helped_how("cough"):
- "quick": -> so_well("Gry")
- "slow": Gry: She coughs, still. But she does it crossly.
- else:
    Gry has nobody on her hip.
    Gry: Märta sat with us. She said that it turned.
    She doesn't say which way. She has a small pair of boots in her hand, and doesn't seem to know where to put them.
}
-> END

// --- Per.
=== trouble_letter ===
A thin man has a paper, folded so many times that it has gone soft.
Per: It's from my brother. He lives over there. I can't read, and there's nobody I want to ask who can.
{ not can_go_with("letter"): There isn't light enough left today to go home with anyone. }
+ {can_touch("letter")} [Give him what it says (1 Power)]
    You read it, and then you lay it in him as if he had always known it. It isn't long. There is something in it about their father, and you leave that out.
    Per: Then he isn't angry. No. I can't think why I thought so.
    ~ touch("letter")
    -> END
+ {can_go_with("letter")} [Teach him to read it himself (half the day)]
    ~ go_with("letter")
    Per: It'll take a while, that. I'm slow.
    -> END
+ [Not now] -> not_now("Per")

=== slow_letter ===
He knows P already, and it turns out that he knows E. You sit with the paper between you, and he goes along it with a finger like somebody crossing ice.
Per: He says... he says that father asked for me. At the end.
+ [Say nothing, and let him go on]
    He goes on. It takes him an hour to get to the last line, and he reads that one three times, because he can.
+ [Ask if he wants to stop there]
    Per: No. I've been stopped there for four years.
- Per: There's a thing he always says about us. That we've got Germund's hands. He was short of two fingers, on the left, and he was still the best fiddler on the plain. Which side of it he never says.

~ helped("letter")
-> END

=== after_letter ===
{ helped_how("letter"):
- "quick": -> so_well("Per")
- "slow": Per: I've written back. It says PER. I couldn't think of anything else.
- else:
    Per still has the paper. It has come apart along the folds.
    Per: I burned the middle bit. By mistake. I expect that was where it said it.
}
-> END

// --- Unn.
=== trouble_gate ===
A woman is standing very straight, holding a hinge.
Unn: They walk in over the barley, his sheep. I put up a gate, and it falls down. I put it up, and it falls down.
{ not can_go_with("gate"): There isn't light enough left today to go home with anyone. }
+ {can_touch("gate")} [Hang the gate from here (1 Power)]
    It takes no time at all. The gate comes up out of the snow, and swings to, and will not open for anybody but her.
    Unn: There. Now I needn't talk to him.
    ~ touch("gate")
    -> END
+ {can_go_with("gate")} [Go with her and dig the post (half the day)]
    ~ go_with("gate")
    Unn: I've dug it twice.
    -> END
+ [Not now] -> not_now("Unn")

=== slow_gate ===
It is the post. It has been dug into the place where the neighbour's path goes, and he leans on it when he goes past.
A man on the other side of the wall is watching you both, with a spade in his hand.
+ [Ask him what he would do]
    He would move it a yard to the left. He has thought so for years. He comes over the wall to show how much a yard is.
+ [Dig in silence, and see]
    After a while there are three spades. Nobody has said anything.
- Unn: He says that he'd have told me, if I'd asked. I said that he could have told me anyway. He said yes.

~ helped("gate")
-> END

=== after_gate ===
{ helped_how("gate"):
- "quick": -> so_well("Unn")
- "slow": Unn: It's hanging. It squeaks. He says that he likes to hear when I go out.
- else:
    There is no gate. There are boards laid across the ditch, and sheep prints both ways.
    Unn: He came and got them himself, when the barley was gone. We've said that he owes me a ewe. We were quite pleased with that.
}
-> END

// --- Lars.
=== trouble_dream ===
The next man lets somebody go before him, and then somebody else.
Lars: I dream that I'm standing there with them. In the row. And I'm not cold. That's what frightens me.
{ not can_go_with("dream"): There isn't light enough left today to go home with anyone. }
+ {can_touch("dream")} [Take the dream away (1 Power)]
    There it is, grey and quite still. You lift it out. It weighs nothing.
    Lars: I slept so well. I haven't slept yet, have I? But I shall.
    ~ touch("dream")
    -> END
+ {can_go_with("dream")} [Go with him, and hear what it is (half the day)]
    ~ go_with("dream")
    Lars: Not in there. Can we walk? I can say it if we walk.
    -> END
+ [Not now] -> not_now("Lars")

=== slow_dream ===
You walk. He goes round the rows the long way, and doesn't look at them.
Lars: I had one, once. I was seven. One gets them at seven. I washed him for nine years, and then I had a girl, and I went to her instead one evening. And then I didn't go back.
+ [Ask him which one it was]
    Signe: Which one is he?
    Lars: Boots. Two left ones. I always meant to find him a right.
+ [Walk on until he says it]
    You have gone nearly all the way round before he says anything.
    Lars: He's got two left boots. I always meant to find him a right.
- Lars: Hemming. I've said it. His name's Hemming.
That evening there is a man on his knees in the snow, far down the row, with a pail.
~ helped("dream")
-> END

=== after_dream ===
{ helped_how("dream"):
- "quick": -> so_well("Lars")
- "slow": Lars: He was dirty. He'd let himself get so dirty. I mean, I had.
- else:
    Lars sits outside his own door with his eyes open.
    Lars: I've stopped sleeping. That works.
}
-> END

// --- Tora.
=== trouble_hand ===
A woman holds one hand in the other, as if it were something that she had found.
Tora: It was the axe. Eight days ago. I can't plait, and I can't milk, and it's begun to smell.
{ not can_go_with("hand"): There isn't light enough left today to go home with anyone. }
+ {can_touch("hand")} [Close the wound (1 Power)]
    The skin runs together under your thumb. She opens the hand, and shuts it, and opens it.
    Tora: It's like new. It hasn't even got my scar any more, from the scythe.
    ~ touch("hand")
    -> END
+ {can_go_with("hand")} [Go with her, and see to it every hour (half the day)]
    ~ go_with("hand")
    Tora: You'll have to milk, then. I can talk you through it.
    -> END
+ [Not now] -> not_now("Tora")

=== slow_hand ===
Hot water, and salt, and clean linen, and once an hour you do it again. In between, you milk. The cow doesn't think much of you.
Tora: Lower. Not as if you were asking her for something.
+ [Let her plait your hair with the good hand]
    She does it with one hand and her teeth. It comes out flat, like a ribbon.
+ [Ask about the ribbon the cow wears]
    Tora: It's how we plait here. Flat. My mother did it.
- She sings to the cow, half aloud. It is about a girl called Sigrid with a blue ribbon, who went with the soldiers and was home by supper.
Tora: She wasn't, though. Was she? They sing it over there as well. I've heard them when the wind's right. When there was wind.
~ helped("hand")
-> END

=== after_hand ===
{ helped_how("hand"):
- "quick": -> so_well("Tora")
- "slow": Tora: It's ugly. It works, though. I can feel when it's going to snow.
- else:
    Tora has a sleeve pinned up.
    Tora: Märta did it. It was that or the rest of me. She was very quick.
}
-> END

// --- Joar.
=== trouble_beaten ===
A boy of twelve or so stands with his face turned the wrong way.
Joar: I fell.
He has not fallen. There are marks from somebody's knuckles, and the somebody was grown up.
{ not can_go_with("beaten"): There isn't light enough left today to go home with anyone. }
+ {can_touch("beaten")} [Take the marks away (1 Power)]
    You put your hand on his face, and when you take it away it is only a face.
    Joar: Now nobody can see.
    He says it as though it were good news, and runs.
    ~ touch("beaten")
    -> END
+ {can_go_with("beaten")} [Go with him, all the way to the field (half the day)]
    ~ go_with("beaten")
    Joar: I'm not going back there. I can show you from a way off.
    -> END
+ [Not now] -> not_now("Joar")

=== slow_beaten ===
He shows you from a way off. He had gone over to the middle rows, to put a coat on one of them. There were three men from Östanrad there. They had thought that he was taking it off.
Joar: He'd been standing there without. All night. I was just going to put it on him.
+ [Go over there with him now]
    You walk beside him, right through. There is nobody there. He does up the coat, every button, and his hands shake, and he does it right.
+ [Give him cold snow for his eye]
    He holds it there, and it runs down inside his sleeve. After a while he gets up by himself, and goes and does up the coat.
- Joar: You can tell my father that I fell. If he hears, they'll go over there tonight.
You sit with him until he has decided what to say. It takes a long time, and in the end it is the truth.
~ helped("beaten")
-> END

=== after_beaten ===
{ helped_how("beaten"):
- "quick": -> so_well("Joar")
- "slow": Joar: He went over there. Father. He only talked. I heard him, he only talked.
- else:
    Joar's eye has closed altogether.
    Joar: Father's been over there. He's got blood on his sleeve, and he won't say whose it is.
}
-> END

// --- Arvid.
=== trouble_scythe ===
A man puts a scythe down on the snow in front of you, carefully, with the edge away.
Arvid: It wants straightening. The blade. So that it stands out from the shaft.
You have seen one that has been done like that. It was leaning against a trestle.
{ not can_go_with("scythe"): There isn't light enough left today to go home with anyone. }
+ {can_touch("scythe")} [Straighten it (1 Power)]
    The iron remembers the fire, and does as you say. It stands straight out, like a finger.
    Arvid: That's it. That's just how I thought of it.
    ~ touch("scythe")
    -> END
+ {can_go_with("scythe")} [Ask him to show you what it is for (half the day)]
    ~ go_with("scythe")
    Arvid: Show you? It's winter.
    -> END
+ [Not now] -> not_now("Arvid")

=== slow_scythe ===
He takes you home. Behind the house there is a field, under the snow, and he shows you where it goes. He mows it for you, in the air. Every stroke is the same as the last.
Arvid: One doesn't use one's arms. People think so.
+ [Ask him to teach you]
    You use your arms. He laughs, and is surprised to hear it.
+ [Ask what he meant to do with it straight]
    He goes on mowing for a while.
    Arvid: Stand there with it. I thought that I'd just stand there with it.
- When it gets dark he hangs the scythe in its place under the eaves, as crooked as it was.
Arvid: They'll ask me where it is, in the morning. I'll say that it's hanging up.
~ helped("scythe")
-> END

=== after_scythe ===
{ helped_how("scythe"):
- "quick": -> so_well("Arvid")
- "slow": Arvid: It's hanging up.
- else:
    Arvid has done it himself, with a hammer. The blade has a crack in it, and stands out from the shaft nearly straight.
    Arvid: It only has to hold once.
}
-> END

// --- Ingrid.
=== trouble_fear ===
A woman starts to speak three times.
Ingrid: They say it'll be the day after tomorrow. I've got three boys. The youngest has found himself a stick.
{ not can_go_with("fear"): There isn't light enough left today to go home with anyone. }
+ {can_touch("fear")} [Take the fear out of her (1 Power)]
    It comes away whole, like the skin off warm milk.
    Ingrid: It'll be a fine day for it, I dare say. I must see to it that they've got clean shirts.
    ~ touch("fear")
    -> END
+ {can_go_with("fear")} [Go with her, and talk to the boys (half the day)]
    ~ go_with("fear")
    Ingrid: They won't listen to me. They might listen to somebody with a scar.
    -> END
+ [Not now] -> not_now("Ingrid")

=== slow_fear ===
They are nine, eleven and fourteen. They have a stick, a hay-fork, and a lid. They stand in a row to show you, and it is a very good row.
Ingrid makes a sound, and turns it into a cough.
+ [Tell them about the wolves]
    You tell them what teeth are like. You don't make it better or worse than it was. The middle one puts down the lid.
+ [Ask them to stand like that until supper]
    They stand. The snow settles on their hair. The youngest is the first to understand what it looks like, and he begins to cry.
- In the evening there is a stick by the stove, broken in three.
Ingrid: The big one's kept the fork. But he's put it in the barn.
~ helped("fear")
-> END

=== after_fear ===
{ helped_how("fear"):
- "quick": -> so_well("Ingrid")
- "slow": Ingrid: I'm still frightened. All three of them are, now. It's a great relief.
- else:
    Ingrid stands in her doorway and counts to three, over and over.
    Ingrid: The eldest went out. He said that he was going to look at something.
}
-> END

// --- Mats.
=== trouble_coatless ===
A man has his arms full of coat.
Mats: They slash them, at night. Over there they say that we do it, and we say that it's them. I've eleven to mend, and I can't get the collar right.
{ not can_go_with("coatless"): There isn't light enough left today to go home with anyone. }
+ {can_touch("coatless")} [Mend all eleven (1 Power)]
    Eleven coats lie down on the snow, and get up whole. The seams are so fine that one can't find them.
    Mats: I couldn't have done that. No. I couldn't have done that if I'd had all my life.
    ~ touch("coatless")
    -> END
+ {can_go_with("coatless")} [Sit and sew with him (half the day)]
    ~ go_with("coatless")
    Mats: Can you sew? It doesn't matter. You can hold the light.
    -> END
+ [Not now] -> not_now("Mats")

=== slow_coatless ===
You can sew a little. He cuts, and you follow the chalk. The collar has a corner to it that you have not seen before, turned over twice.
Mats: Grandfather had that from the man who cut the first ones. It's all in the corner.
+ [Do one collar by yourself]
    It comes out like a pig's ear. He looks at it for some time, and then puts it with the others.
+ [Unpick the ones you got wrong]
    You unpick, and he sews, and you unpick. He hums. Towards the end you have nothing to unpick.
- Mats: He stands out there himself, Halvard. In a collar like this one. He cut for both sides, they say. I've thought sometimes that he can't have known what to shout.

~ helped("coatless")
-> END

=== after_coatless ===
{ helped_how("coatless"):
- "quick": -> so_well("Mats")
- "slow": Mats: There were four more this morning. I've asked a woman in Västanrad if she'll take two.
- else:
    Mats is sewing outside, for the light, with somebody that you haven't seen before.
    Mats: She's from over there. She'd come with a coat to throw it at me, and then she saw how I did the collar.
}
-> END

// --- Sanna.
=== trouble_old ===
A very old woman has got somebody to push her here on a kick-sled.
Sanna: I'm eighty-seven. There's nothing wrong with me. I'd only like to walk out to him one more time, and my legs won't.
{ not can_go_with("old"): There isn't light enough left today to go home with anyone. }
+ {can_touch("old")} [Give her back her legs (1 Power)]
    You find what there is left in them, and light it. She gets up off the sled, and stands there.
    Sanna: Look. Look, I'm tall!
    She sets off at once. She doesn't go towards the rows. She goes to look at a hill that she used to run down.
    ~ touch("old")
    -> END
+ {can_go_with("old")} [Take her there on the sled (half the day)]
    ~ go_with("old")
    Sanna: You'll have to push. And I talk.
    -> END
+ [Not now] -> not_now("Sanna")

=== slow_old ===
You push, and she talks. He is far down on the left, and she has you stop at every one on the way, to say good day.
Sanna: He had a white scarf from the start, and I wash it at midsummer. One folds it in seven. It's not right in six.
+ [Hold her up, so that she can do it]
    She weighs nothing. Her hands do it by themselves, while she looks at his face.
+ [Ask her to show you how]
    She shows you. You get it right in five, and in eight, and then in seven. She makes you do it once more.
- Sanna: Truls. There. Eighty years, and he's never once said thank you. I've quite enjoyed it.
Sanna: My mother was from the other village. She had him before me. One didn't talk about that, when one married.
~ helped("old")
-> END

=== after_old ===
{ helped_how("old"):
- "quick": -> so_well("Sanna")
- "slow": Sanna: You'll have to do the scarf at midsummer. In seven.
- else:
    Sanna is in bed, with her face to the window. One can see the rows from there, if one knows where to look.
    Sanna: I've been out to him. In my head. I got as far as the scarf.
}
-> END

