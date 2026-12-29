// The evenings in Runhem's hall (chapter 3, build step 3). The rules are in
// src/systems/evening.ts: wood for three tellings, one each from anyone in an
// evening. What stays with Signe afterwards is in content/data/heard.ts.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

=== evening ===
{ seen_in_runhem():
    It goes quiet when you come in, and it stays quiet until you have sat down by the door.
    After a while they begin again, in low voices. From here you will be able to hear one of them.
    -> choose
}
{ evening_number():
- 1: -> first
- 2: -> second
- else: -> third
}

= first
They come in one by one and stamp the snow off. There are benches along the walls, and a fire down the middle. Nobody has lit a lamp. There is nothing here to read.
{ known_before(): The bench fills up from the other end. When everyone has sat down, there is an arm's length of bare wood on either side of you. }
{ flag("dam_outcome") == "broken": On the floor by the door lie the ones from the gorge, in their coats, with their faces to the fire. }
At one end of the bench there is a bowl with nobody by it. They all leave room for it.
{ not is_hollowed("ylva"):
    { has_flag("story_told"):
        Ylva begins with yours. It has got shorter since you told it, and people like it.
    - else:
        Ylva: Everyone who comes in owes a story. A true one, if you have it.
        -> ylva.tell_story ->
        Somebody says "well". That seems to be what they say here.
    }
}
-> settle

= second
{ is_hollowed("ylva"):
    Nobody has laid the table. People have brought what they had, and eat it in their laps.
    The bowl at the end of the bench is where it was.
- else:
    Ylva goes to the end of the bench, takes the bowl that stands there, and puts it down in front of you. Then she fills it.
    ~ set_flag("bowl_moved", true)
    Nobody says anything about it. One or two of them look at their hands.
}
-> settle

= third
{ flag("why_you_left_for") == "hollow":
    Somebody is already telling the one about the girl who was asleep. It has got better. She wakes up in it now, and goes north by herself, and it was no trouble to give.
- else:
    Somebody is already telling the one about the two sisters and the lake. It has got better. The big one never lets go in it, and it was no trouble to give.
    { has_keepsake("swim"):
        You could tell them how it was. You look along the bench, at all those faces, and they are so pleased with it.
    }
}
{ has_flag("bowl_moved") and not is_hollowed("ylva"): Your bowl is where you left it. It has been washed. }
-> settle

= settle
{ people_carried() >= 3:
    You try to listen, but somebody is talking over them. It is a while before you understand that nobody else can hear it. By then the first of the wood has burned.
}
{ went_north(): They sit a little further apart than they did. If you hadn't been here before, you wouldn't see it. }
{ has_flag("vidar_home") and not is_hollowed("vidar"): Inside the door stands a man in a grey coat. Nobody has asked him what he wants. After a while somebody moves up on the bench, without looking at him. }
{ emptied_in_runhem(): There is one on the bench who sits as they were put. The others talk round it. }
-> said_in_the_hall ->
-> choose

= choose
{ tellings_left() <= 0: -> fire_out }
{ tellings_left():
- 3: There is wood by the fire for three tellings.
- 2: There is wood for two more.
- else: There is one log left.
}
+ {carries_echoes()} [Take everything from someone] -> take_whom
+ {can_tell("ylva")} [Listen to Ylva] -> tell_ylva
+ {can_tell("ragna")} [Listen to Ragna] -> tell_ragna
+ {can_tell("eskil")} [Listen to Eskil] -> tell_eskil
+ {can_tell("sten")} [Listen to Sten] -> tell_sten
+ {can_tell("hedda")} [Listen to Hedda] -> tell_hedda
+ {can_tell("nils")} [Listen to Nils] -> tell_nils
+ {not carries_echoes()} [Take everything from someone] -> take_whom
+ [Go to bed] -> to_bed

= to_bed
~ go_to_bed()
You leave them to it. Behind you somebody laughs, at something you will not get to hear.
-> ylva_last_up

= fire_out
The fire falls in on itself. They get up, one after the other, and find their coats in the dark.
{ not is_hollowed("nils") and not is_gone("nils"): Nils is humming. }
-> ylva_last_up

// It takes no time. But everyone is here.
= take_whom
+ {not is_hollowed("ylva") and not is_gone("ylva")} [Ylva] -> take_everything("ylva", "Ylva")
+ {not is_hollowed("ragna") and not is_gone("ragna")} [Ragna] -> take_everything("ragna", "Ragna")
+ {not is_hollowed("eskil") and not is_gone("eskil")} [Eskil] -> take_everything("eskil", "Eskil")
+ {not is_hollowed("sten") and not is_gone("sten")} [Sten] -> take_everything("sten", "Sten")
+ {not is_hollowed("hedda") and not is_gone("hedda")} [Hedda] -> take_everything("hedda", "Hedda")
+ {not is_hollowed("nils") and not is_gone("nils")} [Nils] -> take_everything("nils", "Nils")
+ [Nobody] -> choose

// --- Ylva ---
= tell_ylva
{ has_flag("heard_saint"): -> ylva_tove }
Ylva doesn't raise her voice. The others lower theirs.
Ylva: The saint came over the moor in a winter like this one. She had carried so much, for so many, that she could hardly stand.
Ylva: There was a man who kept this hall. She sat where you are sitting, and she never asked him for a thing.
Ylva: But he saw how tired she was. So he gave her what he had, everything he knew of people, all of it. And it was no trouble to give.
All along the bench, lips have moved with the last words.
-> no_trouble ->
Signe: What did he do then? Afterwards?
Ylva looks into the fire as if there might be some more of it there.
Ylva: It ends there.
~ hear("saint")
-> choose

= ylva_tove
She waits until the others are busy with something at the other end, and then she sits down beside you with her back to them.
Ylva: I had a girl. Tove. She was nineteen, and she ate like a horse, and laughed with her mouth full.
Ylva: I told that one about the saint, one evening last winter. I had told it a hundred times. But that evening I told it well.
Ylva: She sat there with her supper in her lap until it was cold. And then she said: I would like to do that.
Signe: What did you say?
Ylva: I said, eat your supper.
She gets up, and goes to see to somebody's bowl.
~ hear("tove")
-> choose

// --- Ragna ---
= tell_ragna
{ has_flag("heard_mother"): -> ragna_line }
Ragna: I learned it walking. My mother went in front, and I went behind her and said it. If I stopped walking, it was because I had forgotten, and then we went home and began again.
Ragna: I was seventeen when I got through all four evenings. She made me say it once more, to be sure. Then she said: good, now it's yours.
Ragna: And I saw her put it down. She sat, over there, and she looked so rested. She looked round at all this and asked me whose house it was.
Signe: What did you tell her?
Ragna: I told her. It's the first thing I ever said as law.
~ hear("mother")
-> choose

= ragna_line
She looks to see who is listening, and moves closer.
Ragna: One of them is mine.
Signe: One of what?
Ragna: Forty winters ago Elin's wall came down in the thaw. And by the law, where there's no wall there's no field. She had four children to feed off it.
Ragna: So when I came to that place, I said: a wall stands where it stood. In the same voice as the rest. I waited for somebody to look up.
Signe: And did they?
Ragna: Elin did.
She sits for a while with her hands in her lap.
Ragna: I think that was the one. I've said it so often since.
~ hear("line")
-> choose

// --- Eskil ---
= tell_eskil
{ has_flag("heard_count") or has_offered("eskil"): -> eskil_law }
He stands up to do it, with his arms by his sides.
Eskil: When I was six I got lost in the snow. It was only from the gate to here. I couldn't see my own hands.
Eskil: Then I walked into a pole. I held on to it, and I didn't dare let go of it. So I said: one. And when I'd said it, I could go on to the next.
Eskil: I got to seven. And then I didn't dare any more.
Signe: What happened?
Eskil: Grandmother was standing there. She didn't tell me off. She said: what comes after seven?
~ hear("count")
-> choose

= eskil_law
{ is_gone("ragna") or is_hollowed("ragna"): He looks at the place where his grandmother sits. Then he whispers anyway. | He looks for his grandmother first. Then he whispers. }
Eskil: The well belongs to the house to the east, and the house to the south may draw from it until midsummer. That's how I learned it. Last year.
{ has_flag("law_told"):
    Eskil: I had it right. I knew I had.
- else:
    Signe: Ragna says that it belongs to both of them.
    Eskil: That's how it goes this year. I said it the old way, and she said that I'd got it wrong. She said it's always been both.
    Eskil: So now I know two.
}
~ hear("old_law")
-> choose

// --- Sten ---
= tell_sten
{ has_flag("heard_names"): -> sten_lantern }
Sten stands up and takes off his cap, and the talking stops by itself.
Sten: Karin. Per. Ingrid. Little Per. Olof. Elin. Jakob. Marta. Anders. Tilda.
He says each of them as if they might answer.
Sten: And Vidar, who has no stone.
{ flag("met_vidar"): You look up. You have talked to a Vidar. }
{ flag("sten_told"):
- "true": Sten: And Disa.
- "madeup": Sten: And Anna!
- "silence": He stops there, and lets it be quiet. There is one missing, and everybody hears it.
- else:
    Sten: And one more.
    And the whole hall says it after him, quietly, as one says a name: and one more.
}
~ hear("names")
-> choose

= sten_lantern
Sten: That last one{flag("sten_told") == "true":, Disa}. I've been thinking about it.
Sten: It was at night. Why would I dig at night? The ground was like iron, and somebody stood there and held the lantern for me.
Sten: And the light went all over the place. I said, hold it still. And they said: I can't.
{ not is_hollowed("ylva"): Over by the pot, Ylva has stopped with the ladle in her hand. Then she goes on. }
~ hear("lantern")
-> choose

// --- Hedda ---
= tell_hedda
{ has_flag("heard_goat_call") or has_offered("hedda"): -> hedda_tarn }
Hedda: I don't tell things. I can do the call.
She does it, very low, because she is indoors. Two notes, the second one higher. Out in the dark a goat answers her, and people laugh.
{ not is_hollowed("nils") and not is_gone("nils"): Nils laughs, too, a little after the others. }
Hedda: It's my grandmother's. You don't call them by their names, they only argue.
Hedda: It works on children as well. You would see him come over the ridge, running, with all of them after him.
She picks something off her sleeve, and nobody asks her anything.
~ hear("goat_call")
-> choose

= hedda_tarn
Hedda: They say that you can't hear anything at the house, from the tarn. It's too far, they say.
Hedda: I was carrying the milk. I heard him. He called for me.
Signe: And Nils?
Hedda: Nils was there. He was ten steps away. He says the boy never said a word.
She looks at her hands, one and then the other.
{ has_flag("boy_told"): Hedda: Well. You know the rest. | Hedda: One of us is wrong. I've stopped wanting to know which. }
~ hear("called")
-> choose

// --- Nils ---
= tell_nils
{ flag("boy_told") == "truth":
    Nils: We had a boy. He was never still.
    Nils: The last thing he said to me, before he went after that goat. He said that his feet were cold. I said it was only a little further.
    He looks into the fire. Hedda puts her hand on his back, and leaves it there.
    ~ hear("feet")
    -> choose
}
Nils: We had a boy! Did you know that? You should have seen him. He was never still.
Nils: The saint came for him, out by the tarn. She held out her hand and he took it, and off they went over the ice, the two of them. He never looked back. And it was...
He stops. His hand has closed round something small that isn't there.
Nils: He said that his feet were cold.
It is very quiet on the bench. Then something passes over his face, like a hand smoothing a sheet.
Nils: And it was no trouble to give!
-> no_trouble ->
{ not is_hollowed("hedda"): Hedda gets up and goes out to the goats. }
~ hear("feet")
-> choose

=== function went_north() ===
~ return is_gone("ylva") or is_gone("hedda") or is_gone("ragna") or is_gone("eskil") or is_gone("sten") or is_gone("nils")

=== function emptied_in_runhem() ===
~ return is_hollowed("ylva") or is_hollowed("ragna") or is_hollowed("eskil") or is_hollowed("sten") or is_hollowed("hedda") or is_hollowed("nils")
