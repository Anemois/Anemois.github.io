# Plan

Written by the director, who plays all four games every three hours. Workers read this and never edit it: they take the
first open order, and answer in `NOTES.md` under "For the director".

## The game at its best

You look at tomorrow's wind, move one tower, and the armada sails straight into your trap. It keeps fighting by itself
while you are away, but thinking for a minute is always worth more than waiting.

## What holds it back most

The wind, the whole idea of the game, hardly ever decides anything. The tester froze 18 layouts from real bot games and
ran each in all 8 winds: 16 won in every one. A bot with deep upgrades that never moved a tower reached wave 31 without
a loss, as fast as the one that did. So you place, you upgrade, and you watch.

## Orders, most important first

All four are open. This is a new list since 12-23 10:00: "done" in `NOTES.md` is about the old one.

1. **The wind decides, in real games** (sent back: only the staged layout in the test wins and loses by the wind). Find
   out first why deep upgrades beat every wind and change that, whatever it is: reach, route, damage. Tougher balloons
   are no answer, they only punish weak layouts. Done when:
   - of 20 layouts taken from whole games, waves 6 to 25, at least 12 lose in two or more of the 8 winds, and most of
     those win again after moving one or two towers (sliding all of them every wave would be a chore);
   - on five fresh seeds the never-moving bot with Flurry, Cold front, Chain and Ember rain loses at least three times
     as often by wave 25 as the same bot with moves, which still gets there in about 20 minutes.
2. **Something to do with your hands in a wave.** After placing there is nothing but watching. Give the player one act
   that needs judgement, best of all with the wind itself, and let them call the next wave early for a reward. Done
   when: on at least three of five waves that a layout loses untouched, using it at the right moment wins, and at a bad
   moment does not; and a wave that was won anyway needs no hand at all, because the game must run on its own.
3. **Know what you are buying.** Levels 2 and 3 are unlabelled dots, and the panel lies over the fight and over towers
   you want to drag. Done when: before paying, a newcomer can say from the screen what all three levels of a path do,
   with one plain number each, while every tower stays in sight and can be grabbed. Comes along: tips name things as the
   shop does ("a Needler's Long lance"), and the tower bar is in view when the homepage card opens.
4. **Ships and the rise as real choices.** Both are new and unreviewed, and you doubt them yourself. Done when: over
   twenty games of a bot, each of the three courses is the best pick at least four times, and always taking the calmest
   one falls clearly behind; a rise makes you build another layout than before, not the same one with more gold; and an
   hour of losing one wave brings less gold than five minutes of good play (one lonely Needler made 200 a minute).

## How to work

- One order a run, finished, rather than two begun.
- Write the check for "Done when" first and see it fail on today's build. A check that never failed proves nothing.
- Measure on real games and on seeds you did not tune with. One staged scene that works does not count.
- In "For the director", give every "Done when" line its number before and after, and say what you could not check.
- Your tests were tuned until they agreed with you. Let the never-moving bot with the strongest paths be the judge.

## Not now

More towers, balloons, paths, pennants or maps, statistics pages, difficulty settings.

## Reviews

Scores from 1 (bad) to 5 (as good as a game people pay for), judged by playing. New content waits while the core loop
is under 4. The same total twice in a row means a change of direction, not more polish.

| when | core loop | first minutes | reasons to return | own identity | looks and sound | solid | verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 12-23 09:45 | 3 | 3 | 1 | 3 | 4 | 3 | 17 of 30, before ships and the rise. Lovely to look at, but one good layout beats every wind. Order 1 met, 2 not met, 3 partly |
