// Who comes for Signe's sake, those who were emptied and those who were reached
// into, and Maren asking on the second and third evening (chapter 5, build steps
// 3 and 5). Who has come is worked out in src/systems/kronvall.ts.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// --- The second evening: she asks Signe to take over. It is at the bedside.
=== maren_asks ===
~ set_flag("maren_asked", true)
{ is_hollowed("ylva") or not in_kronvall("ylva"): -> at_the_bed("The housemother") | -> at_the_bed("Ylva") }

= at_the_bed(name)
{ name == "Ylva": Ylva comes in with a blanket. She has been sitting against the wall outside all day, and now she is on her feet. She tucks it in round your legs, as she has always done, for everybody. Then her hands stop. | Somebody comes in with a blanket. It is the housemother, who has walked all the way down from the children's house with it. She tucks it in round your feet. Then her hands stop. }
{name}: Don't get up.
{name}: I've been sitting here thinking about how I'd say it. I've had time, you'd think.
{name}: I can't manage any more. It's not that it hurts. It's as when one has carried a child for a long way, and one's arms simply open.
{ has_flag("dam_outcome") and not dam_lost(): {name}: There's a dam, in Järnfors. I've got my back against it. There's a stove here, and a lake, and somebody old who has to have a reason to get up. I've got my back against all of it. | {name}: There's a stove, and a lake, and somebody old who has to have a reason to get up. I've got my back against all of it. }
{name}: I want you to have it after me. I've asked around, and there isn't anybody else who can. And you're kind. They all say that.
~ temp n = people_carried()
{ n > 0: {name}: And you know how already. I can hear {n == 1: one|some} of them in you. I'm not saying it to be unkind. It's only that it's good not to have to explain. }
-> her_question(name)

= her_question(name)
* [Ask what would happen to you] Signe: What happens to me?
    {name}: You get tired. But not for a long time.
    -> her_question(name)
* [Ask what happens if you say no] Signe: And if I say no?
    She doesn't understand. She tries, you can see it. She turns it round and looks at the back of it.
    {name}: But who's to do it, then?
    -> her_question(name)
* {not has_domain("kin") or not has_domain("thought")} [Say that you don't know how] Signe: I don't know everything that you know.
    {name}: No, no. I'd give you that first. That's the least of it.
    She holds out the hand, the one that isn't hers. It is open.
    -> the_gift(name)
+ [Say yes] Signe: Yes.
    ~ set_flag("kron_yes", true)
    She shuts her eyes. All the breath goes out of somebody who has been holding it for a hundred years.
    {name}: Oh, that's good of you. Come up tomorrow. I'll tell them to let you through.
    You don't know if you meant it. She never asked about that.
    -> she_goes(name)
+ [Say no] Signe: No.
    {name}: You're tired. I shouldn't have asked tonight.
    She pats the blanket where your foot is.
    {name}: I'll ask tomorrow, when you've slept.
    -> she_goes(name)
+ [Say nothing] You say nothing.
    {name}: No. Sleep on it.
    -> she_goes(name)

= the_gift(name)
+ [Take it]
    { not has_domain("kin"):
        ~ maren_gives("kin")
        It is warm, and it is everywhere, and all at once you know that the woman with the soup has a bad hip, and that there are four people asleep in the next room. It is Kin.
    }
    { not has_domain("thought"):
        ~ maren_gives("thought")
        It is like somebody opening a door to a room full of people, all talking quietly so as not to wake you. It is Thought.
    }
    It cost nothing. She never even asked for thanks.
    {name}: There. Now you've got something to carry it in.
    -> her_question(name)
+ [Leave it] Signe: Not tonight.
    {name}: It'll be here.
    -> her_question(name)

= she_goes(name)
Then the hands go on, and tuck in the blanket. {name}: There. Sleep tight.
-> END

// --- The third evening, if she lies down instead of going up.
=== last_asking ===
You have hardly lain down before somebody sits on the edge of the bed. It is the baker. He has been sitting on the ground since this morning, and has been got up for this. There is flour on his eyelashes.
The baker: I won't keep you awake. I only wanted to ask one more time.
The baker: There are only the top streets left now. I'm holding them with my teeth.
+ [Get up, and go with him] Signe: Wait. I'm coming.
    ~ set_flag("kron_door", "asked")
    ~ set_flag("kron_in", true)
    He goes in front of you through the dark streets, in his apron. Nobody stands in the way. He holds your sleeve at the steps, as one does for somebody who can't see very well.
    -> END
+ [Turn to the wall] You turn to the wall. You hear him sitting there.
    The baker: No. No, one can't, can one. It was a lot to ask.
    He tucks in the blanket at the back, where there's always a draught.
    ~ set_flag("kron_unanswered", true)
    ~ kron_ends("ended")
    It gets quiet, a little at a time. It takes you a while to understand that it was a sound, and that you have heard it all your life.
    -> END

// --- Those who have come. Day two by the gate; day three where they can be of use.
=== kron_came(who) ===
{ who:
- "hermit": -> c_hermit
- "ebbe": -> c_ebbe
- "gudmund": -> c_mason("Gudmund")
- "knut": -> c_mason("Knut")
- "vidar": -> c_vidar
- "ragna": -> c_ragna
- "gunnel": -> c_two("Gunnel")
- "birger": -> c_two("Birger")
- "tyra": -> c_tyra
- else: -> c_ansgar
}

= c_hermit
{ flag("kron_day") < 3:
    The hermit: I got it into my head that you'd need somebody who goes round. You gave me no peace.
    { has_offered("hermit"): The hermit: I've forgotten the way over the ice. But I've still got my feet. They go where nobody's been. }
    The hermit: They sweep everything here. Have you noticed? So I'm looking for somewhere they haven't.
    -> END
}
He is standing at the end of the street, where there is snow lying. It's the only snow in the city with a footprint in it.
The hermit: Round the back. They've never swept there, because nobody has ever come from that side. It goes right up to her wall, and there's a hatch for the ashes.
+ [Go the way he has found] -> the_ways("hermit")
+ [Not yet] The hermit: I'll stand here. I'm good at that.
    -> END

= c_ebbe
{ flag("kron_day") < 3:
    Ebbe: It was a long way. I mended things as I went, I can't help it. There isn't a harness whole between here and Runhem.
- else:
    Ebbe: I'm no use at doors. But I can sit here with the little one.
}
{ not is_hollowed("lilja") and not flag("ebbe_told_lilja"):
    Ebbe: I thought that I'd have a word with Lilja. I'll not say much.
    ~ set_flag("ebbe_told_lilja", true)
    He goes over to the snow children. You can't hear what he says. He holds up his thumbs, and she looks at them closely, one after the other.
    Ebbe: I only told her that her father has got nets now. And that he's sitting there by himself with them.
}
-> END

= c_mason(name)
{ flag("kron_day") < 3:
    { name == "Gudmund":
        Gudmund: I've looked at their walls. There's no mortar in them. There isn't anything in them. They ought to have come down before my grandfather was born.
        Gudmund: It's the same thing that holds up my dam. I didn't know that till now. I thought that it was us.
    - else:
        Knut: The little ones got out, when the water came, or would have come. That was you. So I've come.
        Knut: I've got the bar with me. I know what it looks like.
    }
    -> END
}
{ name == "Gudmund": Gudmund: There's a door at the back of the hall. They walled it up, and they did it badly. I've got three of the stones out already, and I've put them in a heap so that they can be put back. | Knut: There's a door at the back. I've had the cramps out of it. It's the only thing that I'm really good at. }
+ [Go in at the back] -> the_ways("mason")
+ [Not yet] {name}: It won't run away.
    -> END

= c_vidar
{ flag("kron_day") < 3:
    Vidar: I've handed over a few hundred of them, at the mark. I've never been further than that. I always thought that somebody in here would know me.
    Vidar: I've gone up one street and down another. They say good evening.
    He sounds as if he'd been hit.
    -> END
}
He is standing by the steps with his staff. It's a long time since he held it.
Vidar: They move for a warden. They don't know why they do it. I can go first.
+ [Let him go first] -> the_ways("warden")
+ [Not yet] Vidar: I'm used to standing.
    -> END

= c_ragna
{ flag("kron_day") < 3:
    Ragna: I've come to find out what it says. There must be a law. There are eleven thousand people here, and nobody has so much as said "after you".
    Ragna: I have found one. It's carved over the big doors, and it's older than she is. It's a good one.
    -> END
}
Ragna: "Who is asked in may not be held." It's over the door, for anybody to read. She has asked you in. I have witnesses.
+ [Let her read it to them] -> the_ways("law")
+ [Not yet] Ragna: It has been there for two hundred years. It can wait until after supper.
    -> END

= c_two(name)
{ flag("kron_day") < 3:
    Gunnel: We came together. It was the same road.
    Birger: She walks too fast.
    Gunnel: He stops to look at people's coats.
    -> END
}
Gunnel: I'll take the left-hand door.
Birger: I was going to have the left.
Gunnel: You always want the left.
They are actually standing in front of the hall, each with a shoulder to a door. People have stopped to listen. Nobody in this city has heard anybody disagree about anything.
+ [Go in between them] -> the_ways("held")
+ [Not yet] {name}: Take your time. {name == "Gunnel": We're not finished.|She isn't finished.}
    -> END

= c_tyra
{ flag("kron_day") < 3:
    Tyra: I've walked the whole way. Drum's got somebody looking after him. I've written down everything that he wants.
    Tyra: They keep giving me soup.
    -> END
}
Tyra: They don't hold on to children. I've tried. I ran straight through, four times.
+ [Take her hand] -> the_ways("child")
+ [Not yet] Tyra: I can do it again if you want to see.
    -> END

= c_ansgar
{ flag("kron_day") < 3:
    Ansgar: I got a lift with some who were coming up. It's a long time since I had anywhere to be.
    Ansgar: I don't want anything. I'd just like to see her. She had such a laugh.
    -> END
}
Ansgar: I'll come in when you do, if I may. I won't say anything.
Ansgar: I've brought soup. It's silly, I know.
-> END

// How each of them gets her past the doors.
=== the_ways(how) ===
~ set_flag("kron_door", how)
~ set_flag("kron_in", true)
{ how:
- "hermit": You follow in his footprints, round behind the last houses. It's a steep bank, and nobody has ever walked on it. There is a hatch, as high as a child. He holds it up with his back.
    The hermit: I'll be here. So you'll know where out is.
- "mason": It is a low door with fresh stone dust on the sill, and cold comes out of it. Further down you can hear them, by the big doors: somebody says good evening, and somebody answers.
    You have to go in on your knees.
- "warden": He goes first, with the staff straight up, and they step aside: first one, and then all of them. They look at him in a friendly way. Nobody says his name.
    { flag("heard_names"): You say it instead, behind his back, as you go in. He straightens up. | He stops on the threshold, and turns his back to them, and stays there. }
- "law": She reads it out, slowly, with one finger in the air. They hear it. You can see it going down through them, down to something that is still there, under everything that they have given away: one doesn't do that to a guest.
    They let go of you before they have taken hold.
- "held": You go in between them. Gunnel has got the left-hand one.
    Birger: We'll hold them. Take as long as you need.
    Gunnel: Not the whole night.
- "child": She has a small hand, and it's warm, and she walks straight ahead as if it were a field. They lift their arms to let her through, and you are on the same arm.
    Tyra: See? You just have to be seven.
}
-> END

// --- Those she has emptied. They stand there, on no side.
=== kron_emptied(name) ===
{name}, in a clean coat. Nobody has said how they got here.
{ shuffle:
- There's snow on their shoulders. They have been standing there for a good while.
- They aren't looking at you. They aren't looking at the hall either. They have only been put with their faces this way.
- Somebody has combed their hair.
}
-> END

// --- Those she has reached into. They want what she wants.
=== kron_wanting(name) ===
{name}: {~There you are!|We came as soon as we felt it.|What shall we do?}
{name}: We'd like to help. What is it that you want?
+ [Say that you don't know] Signe: I don't know.
    {name}: No. Then we don't, either.
    They all stand there, and wait, and smile.
    -> END
+ [Ask them to go home] Signe: I want you to go home.
    {name}: Yes! That's what we want!
    They turn round, all of them, at the same time. They take two steps. Then they stop, and look back at you, because you didn't mean it enough.
    -> END
+ [Leave] -> END
