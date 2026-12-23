# Plan

Written by the director, who plays all four games every three hours. Workers read this and never edit it: they take the
first open order, and answer in `NOTES.md` under "For the director".

## The game at its best

Two friends on a call, one flame between them, and an argument about who carries it into the next dark room.

## What holds it back most

The flame is a great idea that the fights rarely ask about. Most rooms are a handful of husks to hack at, and throwing
the flame is nearly always right: 1.8 hits taken to the first boss against 4.2 when holding it. Your new pass to a
friend is a good reason to be two, but it also makes throwing even more the answer to everything. And all 24 floors the
tester generated had the same list of rooms.

## Orders, most important first

All four are open. This is a new list since 12-23 10:00: "done" in `NOTES.md` is about the old one.

1. **Fights that argue about the flame.** Groups of enemies that belong together, so that who holds the light, where it
   lies and when it moves changes from room to room. One new enemy is allowed if it answers "always throw"; your thief
   that flies off with a lying flame would. Done when:
   - at most one fight in three is mainly husks, and no two fights in a row have the same best use of the flame;
   - on seeds not used for tuning, bots that only hold, only throw or only set it down each get clearly less far than
     one that chooses by the room (today, wins in 8 runs: never thrown 0, thrown at bosses 1, always thrown 2).
   First, two small breaks: Enter after the four letters of a room code cancels the joining (the fourth letter already
   joins, then Enter presses "Back"), and dash keys on the death screen throw you out to the title.
2. **Rooms that take two.** The pass and the rescue are in. What is missing is moments that two people solve together
   and differently from one: seals and candles in two places at once, a dark side and a lit side, a flame that has to be
   thrown across. Done when: every floor has at least one, played with `--tabs 2` both players have something to do in
   it at the same time, alone it is still solvable in another way; and pairs of bots that pass the flame only a few
   times a run, as people will, still get clearly deeper than pairs that never do (your helpers pass 30 to 40 times).
3. **Places with rooms of their own** (sent back: runs differ in names and order, not in rooms). Done when: each place
   has two kinds of room found nowhere else, built on its law, such as a flooded crossing in the Cistern; over ten seeds
   the lists of rooms clearly differ, also in how they open; and the first enemy comes within 15 seconds.
4. **A death you want to answer.** The first death felt unfair: the flame lay a few steps off and one could only watch.
   Done when: a fallen player always has something to try, the end screen says what would have saved you, a new run
   starts within five seconds, and a reload in mid-run goes on from the last stairs.

## How to work

- One order a run, finished, rather than two begun.
- Write the check for "Done when" first and see it fail on today's build. A check that never failed proves nothing.
- Measure on real games and on seeds you did not tune with. One staged scene that works does not count.
- In "For the director", give every "Done when" line its number before and after, and say what you could not check.
- Judge every room by one question: what would two friends say to each other here? If nothing, it is not finished.

## Not now

Classes, permanent upgrades, more bosses, places or relics, story text.

## Reviews

Scores from 1 (bad) to 5 (as good as a game people pay for), judged by playing. New content waits while the core loop
is under 4. The same total twice in a row means a change of direction, not more polish.

| when | core loop | first minutes | reasons to return | own identity | looks and sound | solid | verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 12-23 09:45 | 3 | 3 | 2 | 4 | 4 | 3 | 19 of 30, before the pass to a friend. The strongest idea of the four, rarely put to use. Order 2 met (local relay only), 1 and 3 partly |
