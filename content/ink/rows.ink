// The rows on Gråslätten: those who can be told apart, if one looks (chapter 4;
// whose they are is in content/data/rows.ts), and what the days leave lying.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

=== rank_erik ===
~ set_flag("saw_erik", true)
A man of forty, third from the field. He has a brass buckle with an E on it, and it has been polished from two directions.
{ not has_flag("named_erik"): He is cleaner than the others. He has two coats on. }
-> END

=== rank_anders ===
~ set_flag("saw_anders", true)
A small man with carpenter's hands. There is a fish on his belt, no longer than a finger, cut with a knife.
-> END

=== rank_olof ===
~ set_flag("saw_olof", true)
There is a cord round his wrist, thin and hard, tied with a knot that one can undo with one hand.
{ people_carried() >= 2 and not has_flag("told_olof"):
    ~ set_flag("told_olof", true)
    An Echo in you hums something, and has the words for it as well. Olof's, it says. One sings it to ewes.
}
-> END

=== rank_jons ===
~ set_flag("saw_jons", true)
Young, with a neck too thin for the collar. Inside the hem of his coat, where nobody would look, runs a line of red thread.
-> END

=== rank_tore ===
~ set_flag("saw_tore", true)
All the others in his row have helmets. His hair is wet. It has been wet for a hundred years.
-> END

=== rank_germund ===
~ set_flag("saw_germund", true)
He has raised his left hand, a little, as if to ask something. There are two fingers missing from it, and it healed long before he came here.
-> END

=== rank_hemming ===
~ set_flag("saw_hemming", true)
{ helped_how("dream") == "slow": Somebody has washed him, lately, behind the ears and everywhere. | Nobody has washed this one for a long time. }
He has boots on. It takes you a while to see what is wrong with them. They are both for the left foot.
-> END

=== rank_sigrid ===
~ set_flag("saw_sigrid", true)
Under the helmet there is a plait, flat as a ribbon, with a blue one in it.
{ people_carried() >= 3 and not has_flag("told_sigrid"):
    ~ set_flag("told_sigrid", true)
    Several of those in you know the song. They don't agree about how it ends. They agree that she was called Sigrid.
}
-> END

=== rank_halvard ===
~ set_flag("saw_halvard", true)
His coat is better cut than anybody's. The collar has a corner to it that has been turned over twice.
-> END

=== rank_truls ===
~ set_flag("saw_truls", true)
A white scarf, folded so many times that it stands up by itself.
-> END

=== rank_rasmus ===
~ set_flag("saw_rasmus", true)
He is holding a slate against his chest. The writing has gone, but one can feel it with a finger: two long rows of strokes, side by side.
-> END

=== rank_bjorn ===
~ set_flag("saw_bjorn", true)
In his belt, where the others have a knife, there is half a wooden spoon. It has been split down the middle, on purpose.
-> END

=== tyras_hollow ===
{ flag("why_you_left_for") == "hollow":
    A boy of seven or so, with drumsticks in his belt. His hands are bare.
- else:
    A boy of seven or so, with drumsticks in his belt. He has one orange mitten on.
    { has_keepsake("swim"): You know that mitten. | It looks warm. }
}
Somebody has done up his top button.
{ has_keepsake("shame"): Somebody gave a child a drum, and told him to walk in front. }
-> END

=== runhem_rows ===
These have newer coats than the others, and wet shoes. You know them. They sat on a bench, by a fire, and moved up.
They came past on the sleds. Some of them got off here. One supposes that it looked like somewhere to stand.
-> END

=== weapons_east ===
{ flag("gras_day") >= 4: The blades have been set straight on their shafts, and sharpened. Somebody has tied a red rag to one of them, and somebody has taken it off again. | Scythes and forks, stood against a trestle. They are only standing there. }
-> END

=== weapons_west ===
{ flag("gras_day") >= 4: They have found real ones. They come from the rows. Out there, some of the hands are empty now, and still closed. | Flails, and an axe, and a boar spear that has been somebody's curtain rod. }
-> END

=== burnt_coat ===
A black patch in the snow, and one sleeve. It was a good coat. One can't see from the buttons whose it was.
-> END
