// The people of Kronvall (chapter 5, build steps 2 and 3). They have given
// everything, gladly, and want nothing. They are kind, and it should feel kind.
// Maren speaks through whoever is closest: the feet stop first, and then the rest.
// Where they stand is in content/data/townsfolk.ts.
// ALL TEXT IS A FIRST DRAFT by Claude, for Daniel to rewrite.

// --- Maren, through somebody. Once a day, from the second day on.
=== maren_passes(name) ===
{ flag("kron_day") < 2 or flag("maren_day") >= flag("kron_day"): ->-> }
~ set_flag("maren_day", flag("kron_day"))
{name} stops. First the feet, and then the rest.
{ flag("kron_day") == 2:
    {name}: You've slept. That's good. Did they give you the bed by the wall? It's warmer.
    { flag("kron_woken") > 0: {name}: I felt you, last night. You got one of them on their feet. It's hard, isn't it? One gets one up, and then one sees the next. }
    -> passes_by_day(name) ->
- else:
    {name}: I had the lower town until the night before last. I thought that I could have it one more winter.
    {name}: It's only my arms. They go to sleep.
    -> passes_by_day(name) ->
}
Then the shoulders come down. {name} looks at you, and is so glad to see you, and has no idea how long you have both been standing there.
->->

=== passes_by_day(name) ===
* [Ask who she is] Signe: Who are you?
    The mouth opens. Nothing comes. It closes again, and looks a little surprised.
    {name}: I used to have somebody who knew that.
* {not is_hollowed("lilja")} [Ask about Lilja] Signe: What do you want with my sister?
    { has_keepsake("swim"):
        {name}: Nothing. She came on a sled, and she was cold. I've never wanted anything with any of them.
    - else:
        {name}: Is she your sister? You said it as if you'd read it somewhere.
    }
* {not has_offered("gerda")} [Say nothing] You say nothing. She waits, the way one waits by a bed.
    {name}: Have you had something to eat?
* {has_offered("gerda")} [Look at the hands] They aren't her hands. But you have been given hers, by Old Gerda: chapped, and red over the knuckles, and quick.
    {name}: You're looking for something.
    {name}: I do that too.
- ->->

// --- The sweeper, at the gate. Maren says welcome.
=== kron_sweeper ===
{ flag("met_sweeper"):
    -> maren_passes("The sweeper") ->
    The sweeper: {~It comes down, and one sweeps it up.|Mind the edge. I've just done it.|Good evening. Good evening.}
- else:
    ~ set_flag("met_sweeper", true)
    ~ set_flag("maren_day", 1)
    A man is sweeping the road between two gateposts. There is no wall on either side of them. He has swept a long way out into the snow.
    The sweeper: Good evening! You've walked. You'll be wanting something hot. There's soup straight up, one can't miss it, and there's a bed for
    His feet stop. Then the broom does, and then he does.
    The sweeper: There you are.
    The sweeper: I've had a light in the window. It isn't much, I know, when it's so many windows.
    { flag("field_told") == "name" or flag("maren_told") == "name":
        { name_known(): The sweeper: Signe. I've tried to take care of it. | The sweeper: You told me what you were called. It was a good one. Shall I say it? No. You look as if it would hurt. }
    - else:
        The sweeper: You never said what you were called. It doesn't matter. I'd know you.
    }
    The sweeper: Have you eaten? You haven't. I can tell, on people. Go up and eat first. Nothing here is in a hurry.
    + [Ask where Lilja is] Signe: Where's Lilja?
        { is_hollowed("lilja"):
            The sweeper: By the stove. She's had the best place ever since she came. You needn't worry. Nobody asks her anything.
        - else:
            The sweeper: In the children's house, all the way up and to the left. She's had her hair washed. She's been asking for you, and I've said that you were coming.
        }
        -> sweeps_on
    + [Ask what she wants] Signe: What do you want?
        The sweeper: That you should sit down for a while.
        It is said the way one would say it to anybody who had walked for two days.
        -> sweeps_on
    + [Say nothing] You say nothing. He nods, as if that were an answer too.
        -> sweeps_on
}
-> talk

= sweeps_on
The sweeper: No, I won't keep you.
He sweeps. He has never stopped.
The sweeper: the night. Somebody's always just made it.
-> talk

= talk
* [Ask where he comes from] Signe: Where are you from?
    The sweeper: From down there.
    He points with the broom at the road, and the plain, and everything that is behind it.
    { flag("heard_names"): You have stood in a graveyard in Runhem and heard a list of those who have no stone. One of them was somebody's father, and good with a broom. You can't be sure. There are a lot of brooms. }
    -> talk
* [Ask if anybody ever leaves] Signe: Does anybody ever leave?
    The sweeper: It's open.
    He looks at the gate, in a friendly way. One can see that it is the first time he has thought of it as something that has two sides.
    -> talk
+ [Leave] -> END

// --- The soup.
=== kron_soup ===
-> maren_passes("The soup-woman") ->
{ flag("met_soup"):
    The soup-woman: {~There's more.|Hold the bowl with both hands, and you'll get warm twice.|Sit down, sit down.}
- else:
    ~ set_flag("met_soup", true)
    You have a bowl in your hands before you have said anything. It is hot, and there is barley in it, and carrots. It is really very good.
    The soup-woman: There. Eat while it's hot. There's always more.
}
-> talk

= talk
* {not flag("kron_ate")} [Eat] You eat. Nobody watches you do it. Somebody takes the bowl when it is empty, and somebody gives you bread to wipe it with first.
    ~ set_flag("kron_ate", true)
    It has been a long time since anybody cooked for you without wanting to know something.
    -> talk
* [Ask what is in it] Signe: What's in it?
    The soup-woman: What there is.
    Signe: Is that how you like it?
    She thinks about that. She tastes it, to be polite.
    The soup-woman: It's hot.
    -> talk
* {flag("kron_day") >= 2 and not awake_here("soup")} [Ask about last night] Signe: The lamps went out.
    The soup-woman: Did they?
    She looks up at the nearest one. It's out. She looks at it for a while with her head on one side.
    The soup-woman: So they did.
    -> talk
+ [Leave] -> END

// --- The baker.
=== kron_baker ===
-> maren_passes("The baker") ->
{ flag("met_baker"):
    The baker: {~Take one, they're all the same.|Careful, it's just out.|One gets up at two. I couldn't say why two.}
- else:
    ~ set_flag("met_baker", true)
    The baker has flour up to the elbows, and puts a loaf in your arms. It is the same as the one beside it, and the same as the one beside that.
    The baker: They come out like that. People used to ask me how.
}
-> talk

= talk
* [Ask what he likes best himself] Signe: Which do you like best yourself?
    The baker: Best.
    He takes it seriously. He goes along the whole rack with his eyes, from one end to the other, and then back. You can see him get to the end and not find anything there.
    Then somebody comes for bread, and he is so relieved.
    The baker: Was there something else, love?
    -> talk
* [Say that the bread is good] Signe: It's good.
    The baker: It is, isn't it?
    He says it as one says it of weather, in some other place.
    -> talk
+ [Leave] -> END

// --- The bookkeeper, and the ledgers.
=== kron_books ===
-> maren_passes("The bookkeeper") ->
{ flag("met_books"):
    The bookkeeper: {~Mind the steps.|They mustn't get damp. I don't know why they mustn't.|Was there one that you wanted to see?}
- else:
    ~ set_flag("met_books", true)
    A tall person is standing with a book open, and runs one finger down the page. The finger goes on to the next page. It doesn't stop at anything.
    The bookkeeper: Good evening. They're all here, if it's one of them that you wanted. Every village. It goes back to before the roof.
    Signe: What are they for?
    The bookkeeper: They mustn't get damp.
}
-> shelf

= shelf
+ [Kallsjö] -> read("kallsjo")
+ [Järnfors] -> read("jarnfors")
+ [Runhem] -> read("runhem")
+ [Gråslätten] -> read("graslatten")
+ [The thinnest one, at the top] -> read("kronvall")
+ [Leave] -> END

= read(where)
{ where:
- "kallsjo":
    ~ set_flag("ledger_kallsjo", true)
    It is Olle's hand, and then other hands, thinner and thinner back through the years. Recipes. The way to gut a pike. A lullaby, in the winter of the big snow, "paid in full". A woman's whole face.
    { is_hollowed("lilja"): Last of all: "One child. Whole." | Last of all: "One child, in lieu. Not yet entered." }
- "jarnfors":
    ~ set_flag("ledger_jarnfors", true)
    "The keeping of stone." It has been paid in by nine masons, one after the other, over sixty years. Nobody in Järnfors ever owed that much. Somebody only went on asking.
    { dam_lost(): Beside the last of them somebody has written "dam?" and then, in another ink, "no longer". | Beside the last of them somebody has written "dam?". Nobody has answered. }
- "runhem":
    ~ set_flag("ledger_runhem", true)
    There are no sums. Runhem never had a Reeve. There are only names, a date, and "walked in by himself", "walked in by herself", page after page after page.
    { gone_from_runhem() > 0: The last ones are in ink that hasn't quite dried. You know {gone_from_runhem() == 1: the name|the names}. | The last page has a date from this winter, and then a line, and under the line there isn't anybody. }
- "graslatten":
    ~ set_flag("ledger_graslatten", true)
    One single page. "Both sides." There is a number, and it is large. Under "what for" it says: "so that they would stop."
    It is another hand than in all the others. It presses hard. It belongs to somebody who has learned to write as an adult, and is ashamed of it.
- "kronvall":
    ~ set_flag("ledger_kronvall", true)
    It isn't a ledger. It is a child's copy-book. It says, in the same hand that presses hard: "So as to remember." And then a list.
    "Father. The lake. What we sang. My"
    The rest has been torn out, and the edge is black. She didn't tear it. She burned it. It must have been worth a great deal, whatever it was.
    { has_flag("knows_jon"): You know what it said. It is three letters. | It can't have been a long word. There isn't room. }
}
-> shelf

// --- The housemother.
=== kron_matron ===
-> maren_passes("The housemother") ->
{ flag("met_matron"):
    The housemother: {~Shh. Somebody's asleep.|They've all had their milk.|They're no trouble. They never are.}
- else:
    ~ set_flag("met_matron", true)
    A broad woman is hanging up mittens on a line. They are red, and all of them one size.
    The housemother: Have you come to see the little ones? That's nice. They like it when somebody comes. They like it when nobody comes, too.
}
-> talk

= talk
* [Ask if they are ever sad] Signe: Don't they get homesick?
    The housemother: The first week.
    She says it quite kindly, and hangs up another mitten.
    The housemother: Then they give that, and it's better.
    -> talk
* {has_keepsake("coat")} [Ask whose the mittens are] Signe: Whose are they?
    The housemother: Everybody's.
    You have a coat that was somebody's. You know how the sleeves were too long. You stand there and look at the mittens, and there isn't anything to know about any of them.
    -> talk
+ [Leave] -> END

// --- Arn, if nobody struck him from the list.
=== kron_arn ===
{ flag("met_kron_arn"):
    Arn: {~I don't cough any more.|It's nice here.|Do you want to hold the ball?}
- else:
    ~ set_flag("met_kron_arn", true)
    There is a boy by the wall with a ball in his hands. He isn't throwing it. You know him. He sat on a step in Järnfors, and was sick, and was on a list.
    Arn: Hello.
    Arn: I don't cough any more. They took that as well.
}
+ [Ask if he remembers you] Signe: Do you remember me?
    He looks at you carefully. He would like to be able to say yes, one can see that.
    Arn: Were you nice?
    + + [Yes] Signe: I was going to come back.
        Arn: That's nice.
        -> END
    + + [No] Signe: Not enough.
        Arn: That doesn't matter.
        -> END
+ [Leave] -> END

// --- She who washes the hands. She stands by the doors of the hall.
=== kron_basin ===
-> maren_passes("The washerwoman") ->
{ flag("met_basin"):
    The washerwoman: {~She's asleep, I think. It's hard to tell.|The water has to be warm. Not hot.|They get so dry, this time of year.}
- else:
    ~ set_flag("met_basin", true)
    By the doors stands a woman with a basin of warm water, and a cloth over her arm. Her own hands are red, and cracked over the knuckles.
    The washerwoman: I'm only going in to do her hands. They get so dry.
    Signe: What's she like?
    The washerwoman: Light. One has to hold them up for her.
}
+ [Ask to be let in] Signe: Can I go in?
    { flag("kron_day") < 3:
        The washerwoman: Not tonight, love. She's having one of her bad ones. She's said that it's you, when it's you. On the third evening, she said.
    - else:
        The washerwoman: She's tired. But she's been asking all day if you'd come.
    }
    -> END
+ [Leave] -> END

// --- The doors of the hall (the map's `place_winter_hall`).
=== place_winter_hall ===
{ flag("kron_day") < 3:
    The doors are twice as high as a person, and they aren't locked. There is no handle on the inside. You can hear somebody putting down a basin.
    It is dark between the boards, and cold comes out of there, colder than out here. Not tonight. You can't tell if it is you who think so.
    -> END
}
The doors stand ajar. There is no light in there.
+ [Go in] -> go_in
+ [Not yet] -> END

= go_in
~ set_flag("kron_in", true)
You put your hand flat against the wood, and it gives, as if somebody had been holding it from the other side and now let go.
-> END

// --- All the others. They have a few words each.
=== kron_passer(name, n) ===
-> maren_passes(name) ->
{ n:
- 0: {name}: {~This bench is for everybody. There's always room on it.|I come here when I've finished. I'm always finished.|Good evening. Isn't it mild?}
- 1: {name}: {~I do the lamps on this side. There are forty-one of them. It's nice when it's a number.|The glass wants wiping. It's the only thing that they want.}
- 2: {name}: {~We had some new ones in this morning. They were so cold. Now they aren't.|One carries the wood in, and then it's in.}
- 3: {name}: {~I had a trade. I've got the thumbs of it still.|Look.}
- 4: {name}: {~Were you looking for somebody? They're sure to be here.|Everybody's here. Ask for anybody you like.}
- 5: {name}: {~It's for the fourth house. Or the third. They're pleased, whichever it is.|Smell that. No, closer. Isn't it just like bread?}
- 6: {name}: {~I carry these from that house to that one. And then tomorrow back again.|They're heavy, for paper.}
- 7: {name}: {~I've a dance in my feet. I don't know which. They go like that by themselves.|There was music here once, or somewhere.}
- 8: {name}: {~I can read. I can read all of it. It's only that it doesn't say anything.|Evening. Mind the stack.}
- 9: {name}: {~Nobody's hungry. I walk round and ask, in the evenings. Nobody is.|Have you eaten?}
- 10: {name}: {~I'm seven. I think I've been seven for a while.|That snowman's got my hat.}
- 11: {name}: {~One sees all the way down from here. People used to say that there was something to look at.|There's nobody up there but her.}
}
{ n == 3: There is a callus on the inside of the thumb, the kind that one gets from a netting-needle. }
+ [Ask if they miss anything] Signe: Is there anything you miss?
    {name} thinks about it, and wants to help.
    { shuffle:
    - {name}: No. Should there be?
    - {name}: I had something in my hand, when I came. I wonder where I put it.
    - {name}: Ask me tomorrow. I've a feeling that it's on the way.
    }
    -> END
+ [Leave] -> END

// --- Those who have sat down. Anybody, where the lamps are out.
=== kron_sits(name, id) ===
{ awake_here(id):
    {name} is on their feet, and is smoothing down their clothes.
    {name}: {~Was I asleep? I had my eyes open.|That was kind of you. It was cold, down there, I think.|I'll just go and see to it. Whatever it was.}
    {name} stays where they are. They won't last the night.
    -> END
}
{ shuffle once:
- {name} is sitting on the ground, straight down, like somebody who has put down something heavy. The eyes are open.
- {name} has sat down where they stood. There is snow on their knees, and they haven't brushed it off.
}
You say good evening. It takes a while, and then there is a small smile, not really at you.
{ flag("kron_woken") == 2: You look up the street. You haven't counted them before. }
+ {can_wake_here()} [Wake them (1 Power)] You put a hand against their neck. It is like blowing on an ember. It has to be fed the whole time, and there's a great deal of ember.
    ~ wake_here(id)
    {name} gets up, first one foot and then the other.
    {name}: Oh. Hello. Have you been waiting long?
    { flag("kron_woken") >= 3: There are so many of them, all the way up the street. She has done this with every one of them, every morning, for a hundred years. }
    -> END
+ {not has_flag("blanket_{id}")} [Put a blanket round them] There are blankets on a bench outside the guest house, folded, one for each. You fetch one and put it round them. It does nothing for the lamps.
    ~ set_flag("blanket_{id}", true)
    The hands take hold of the edges of it, and pull it together at the throat. That was something they did by themselves.
    -> END
+ [Leave] -> END

// --- Those who walked from Runhem. They know her, and are so glad that she came too.
=== kron_walked(who, name) ===
{ who:
- "ylva":
    Ylva: There you are! Sit down, sit down. I'm sure I've got some soup for you somewhere.
    She looks round for it. She has a pail in her hand, and there is nothing in it.
    { flag("tove_told"): Ylva: There was a girl here just now. She sat with me, and held my hand. She was a stranger, but she did it ever so well. | Ylva: They're so kind here. There's a girl up where they bake who gives me the crusts. Tove, she's called. That's a pretty name. I don't think I've heard it before. }
- "ragna": Ragna: Nobody owes anybody anything here. I have looked. There isn't a single case.
    She says it as if it were good news, and goes on rolling up a cord that isn't in her hands.
- "eskil": Eskil: Listen! I can do the whole of it.
    He stands up straight, and takes a breath. Nothing happens. He goes on standing straight.
    Eskil: That was it.
- "sten": Sten: They don't bury anybody. I asked. They said that it hadn't come up.
- "hedda": Hedda: There aren't any goats. But one doesn't have to go out and look for them either.
    Her lips go round, as if to whistle. It's only breath.
- "nils": Nils: I sleep so well. You can't imagine.
- "vidar": Vidar: I told you. It stops, when you get here.
}
+ {name_known()} [Ask if they know who you are] Signe: Do you know who I am?
    {name}: Of course! You're her who came to Runhem. And now you've come here too. That makes us all.
    -> END
+ [Ask them to come home] Signe: Come home. It isn't far.
    {name}: But we are.
    There is nothing wrong with the answer. It is only that there is nobody to say it to.
    -> END
+ [Leave] -> END

// --- The one who hasn't given yet. The only ordinary conversation in the city.
=== alma ===
{ is_hollowed("alma"): -> hollowed("Alma") }
{ flag("met_alma"):
    Alma: {~Talk as if it were about the weather.|Keep walking, if anybody comes.|Is it still open, down there?}
- else:
    ~ set_flag("met_alma", true)
    ~ remember("alma", "met")
    A woman with a pile of ledgers in her arms comes straight at you, smiling like everyone else. She stops a little too close. She smells of sweat, and it's the first time in this city that anyone has smelled of anything.
    Alma: Good evening, good evening. Are you one of them? No. You looked at the steps before you put your foot down. Talk to me, as if it were about the books.
}
-> talk

= talk
+ {carries_echoes()} [Take everything] -> take_everything("alma", "Alma")
* {not remembers("alma", "why")} [Ask what she is doing here] Signe: What are you doing?
    ~ remember("alma", "why")
    Alma: Carrying. I take them from there to there, and then I take them back. Nobody asks somebody who's carrying something.
    Alma: I've been here six days. I came to give it. I'd walked for two weeks to do it, I'd got a place in the queue. And then it was my turn, and I said that I had to go outside first.
    -> talk
* {remembers("alma", "why") and not remembers("alma", "boy")} [Ask what she was going to give] Signe: What was it you were going to give?
    ~ remember("alma", "boy")
    Alma: I had a boy. He was four. He got a fever at the potato harvest, it took three days.
    Alma: So I thought that it was that I'd be rid of. The three days. But they don't take a bit of something. They were so nice about it. They said: just hold him out to us.
    She shifts the books to her other arm.
    Alma: And what I had hold of was a morning when he was furious, because his mitten was wet. He threw it at me. It's got nothing to do with anything. And I stood there and thought: no. No, you're not having that one.
    -> talk
* {can_lean("alma") and not flag("alma_home")} [Ask, and lean on it a little]
    ~ set_flag("alma_home", "gave")
    -> leaned_on("alma", "Alma")
* {remembers("alma", "boy") and not has_offered("alma") and not flag("alma_home")} [Say that the gate is open] Signe: The gate's open. There isn't even a wall.
    Alma: I know. I've been down and looked at it. It's only that then I've got him with me all the way home. All of him.
    ** [Say that you would like to hear about the mitten] Signe: What colour was it? The mitten.
        Alma: Blue. His grandmother'd run out of blue, so the thumb was brown.
        She laughs. It's a proper one, with a snort in it. Two people further off turn round and look, and smile, and don't know what it was.
        Alma: Goodness.
        She puts down the ledgers in the middle of the street. She stands and looks at her empty hands, and then she puts them in her pockets.
        ~ set_flag("alma_home", "kept")
        ~ remember("alma", "home")
        Alma: Well. Two weeks. I'd better get started.
        -> END
    ** [Offer to carry it for her] Signe: I could take it. I'd keep it as it is. I'd know what colour it was.
        She looks at you for a long time. She's tired right through.
        Alma: Would you say his name sometimes? Just out loud. It's Olle.
        ~ offer("alma")
        ~ set_flag("alma_home", "gave")
        ~ remember("alma", "gave")
        You take it: a grey morning, and a boy in a doorway, scarlet in the face, and something wet that hits you on the chin.
        Alma: There. Oh, that's easier.
        She picks up her bundle. She looks up the street, and down it.
        Alma: I've got a long way to go, I know that. What was I here for?
        -> END
    ** [Say nothing] You say nothing. She nods.
        Alma: No. It's not the kind of thing one can say anything about.
        -> talk
+ {not carries_echoes()} [Take everything] -> take_everything("alma", "Alma")
+ [Leave] -> END

=== kron_gunnel ===
{ is_hollowed("gunnel"): -> hollowed("Gunnel") }
{ flag("met_late"):
    Gunnel: {~Don't stand there and look at me.|I'm only holding this.|They wash the steps here. They've never heard of a corner.}
- else:
    ~ set_flag("met_late", true)
    ~ remember("gunnel", "kronvall")
    There is somebody you know outside one of the ledger houses. She has a pile of books in her arms, and a face that is the only one in the street with anything in it.
    Gunnel: So. You as well.
    Gunnel: I came to give what there was left. We lost them. One might as well be rid of it. And then they asked me so nicely that I got cross.
}
-> late_talk("gunnel", "Gunnel")

=== kron_birger ===
{ is_hollowed("birger"): -> hollowed("Birger") }
{ flag("met_late"):
    Birger: {~I've got a coat here. I don't know who to give it to.|Nobody here needs anything sewn.|I've said that I'm thinking. They said that they'd wait.}
- else:
    ~ set_flag("met_late", true)
    ~ remember("birger", "kronvall")
    Somebody is standing by the ledgers with a coat over his arm. It is the only coat in the street that has been mended, and you know whose stitches they are.
    Birger: It's you.
    Birger: I was going to give it up. All of it, him and the coat and the brass buckle. And then they wanted to know if they could have the coat too, and I said no. I don't know where it came from. I've never said no to anybody.
}
-> late_talk("birger", "Birger")

=== late_talk(who, name) ===
+ {carries_echoes()} [Take everything] -> take_everything(who, name)
* {not remembers(who, "late_why")} [Ask why they haven't done it] Signe: But you haven't given it.
    ~ remember(who, "late_why")
    { who == "gunnel":
        Gunnel: My father put his hand over mine, and a sponge in it, and said: behind the ears too. I'd thought that that was about Erik. But it isn't, is it? It's only about my father.
    - else:
        Birger: It was too big for him, that first one I sewed. He looked so silly in it. I've never told that to a soul, I've only gone about being happy over it.
    }
    -> late_talk(who, name)
* {remembers(who, "late_why") and not has_offered(who) and not flag("alma_home")} [Offer to take care of it] Signe: I could take care of it.
    {name}: You'd keep it?
    ** [Take their memory] Signe: I'd keep it.
        ~ offer(who)
        ~ set_flag("alma_home", "gave")
        { who == "gunnel": Gunnel: There. Now I don't have to stand here and be cross. | Birger: There. Then I've only got the coat. }
        {name} looks down the street toward the gate, and it is easier to look at now.
        -> END
    ** [Let them keep it] Signe: No. You keep it. It's a good one.
        -> go_home(who, name)
* {remembers(who, "late_why") and not flag("alma_home")} [Say that somebody has to go home and quarrel] Signe: Who's going to shout at them about the soap, if you're here?
    -> go_home(who, name)
+ {not carries_echoes()} [Take everything] -> take_everything(who, name)
+ [Leave] -> END

= go_home(who, name)
~ set_flag("alma_home", "kept")
{ who == "gunnel": Gunnel: They've never once got behind the ears, over there. | Birger: She'll have let his feet get wet. I know that she has. }
{name} puts down what they are carrying, and starts walking toward the gate. It's the fastest that anybody has walked in Kronvall for a long time.
-> END
