// Kin's Sense: what someone holds closest, and whether they would ever give it.
// Played when Signe aims Sense at a person: knot sense_<id>.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

=== sense_hollow ===
A warm, breathing nothing. Like reaching into a coat and finding the pockets sewn shut.
-> END

=== sense_edda ===
Under the tiredness, one bright thing: a small girl looking up at an old man who looks back. She guards it like a coal.
She would give it to someone she trusted. Only to that.
-> END

=== sense_brita ===
A morning a hundred years ago: a man saying no, and then saying her name. She has carried it so long it has worn smooth.
She is tired of carrying it.
-> END

=== sense_gudmund ===
Stone. The feel of the first block he ever learned to read. The rest has gone dark around it.
He would give it, if he believed it would save the wall.
-> END

=== sense_clerk ===
A child's hand letting go of his sleeve, the first year. He keeps it like a debt.
He would pay it, to be rid of it.
-> END

=== sense_arn ===
Fear, and under it a girl's voice saying there is a sky under the ice.
He would give you anything. He is nine.
-> END

=== sense_knut ===
His children asleep in the lower quarter, and all that water above them.
He would give nothing. Everything he has is spoken for.
-> END

=== sense_ylva ===
{ has_offered("ylva"):
    A fire, and somebody beside it who has no face. She has gone round it and round it, and she has given it yours.
    She is so fond of you. There is no lie in that, either.
    -> END
}
An evening by a fire, and a girl laughing with her mouth full. It is warm all the way down. There is no lie in it.
{ is_hollowed("edda"): Edda stirs in you. Grandmother was warm, too, she says. It was so hard to get up. }
She would give it to someone who stayed.
-> END

=== sense_ragna ===
A long room with everything in its place. In one corner there is something she made herself, and has never told anyone.
She would give it, if she could be sure which one it was.
-> END

=== sense_eskil ===
Numbers, held on to like a rail. Beside them an old woman's voice, saying: again.
He would give you anything you told him was his to give.
-> END

=== sense_sten ===
{ flag("sten_told"):
- "true": Eleven faces. One of them has a red mitten.
- "madeup": Ten faces, and a girl with fair hair who has no weight at all.
- else:
    Ten faces, and beside them a place where the ground is still open.
    He would give any of them to have the last one back.
}
-> END

=== sense_hedda ===
{ has_flag("boy_told"):
    { flag("boy_told") == "truth": Two notes, the second one higher, and a boy who does it nearly right. It hurts, and it has the shape it had. | A boy's voice, a long way off. She is trying not to hear it. }
    -> END
}
{ has_flag("quest_boy_started"):
    ~ set_flag("knows_call", true)
    A boy's voice, calling. She holds it so tightly that it has begun to change shape. But her hands still know it: two notes, the second one higher.
    It isn't a word. He was calling a goat. Nils will have heard that, too, and gone on with what he was doing. Neither of them is wrong.
    -> END
}
A boy's voice, calling. She holds it so tightly that it has begun to change shape.
She would not give it. She would let you hear it, perhaps.
-> END

=== sense_nils ===
A smooth place, like ice that has closed over. Someone has been here, and been tidy.
There is something underneath. He would give it at once, if you asked. That is what frightens you.
-> END

=== sense_vidar ===
A long hall, a bench, a place on it near the door. He goes round it, the way one goes round a hole.
He gave the rest away. He can't remember to whom.
-> END

=== sense_ebbe ===
His wife, laughing on the jetty. It is the only warm thing left in him.
-> END

=== sense_hermit ===
The lake, every crack of it, laid out like a map.
-> END

=== sense_gerda ===
A grandmother's voice, telling it right.
-> END

=== sense_olle ===
Columns of names. Under them, a guilt he never looks at.
-> END

=== sense_lilja ===
You. Mostly you.
-> END

=== sense_torvald ===
Two girls on the ice, and a woman he does not let himself think about.
-> END

// Gråslätten.
=== sense_ansgar ===
A hundred and twenty years, and somewhere in the middle of it a hole, with clean edges. It leads somewhere. You take your hand away.
-> END

=== sense_marta ===
Tired hands, and a boy who breathes in. She goes there when somebody else has stopped.
-> END

=== sense_elof ===
A child on a bench, talking fast. And all round him a grown man, listening for the place where it goes wrong.
-> END

=== sense_gunnel ===
Her father's hand, over hers, warm and wet. She is afraid that it was the wrong face.
-> END

=== sense_birger ===
Wool, and a needle, and somebody who never grows. He is fond of him. It is as simple as that.
-> END

=== sense_alma ===
Everyone else here is warm and level. She is like a stone in a shoe. She is afraid, and she is holding on to something small and wet.
-> END

=== sense_tyra ===
She is happy. She is a little afraid of tomorrow, and not at all of him.
-> END
