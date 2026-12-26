# Plan

## The game at its best

You look at tomorrow's wind, move one tower, and the armada sails straight into your trap. It keeps fighting by itself
while you are away, but thinking for a minute is always worth more than waiting.

## What holds it back most

It reads beautifully now, and it still thinks for you. The arrow says which tower, the pale river says where, and any near
bit will do: the thoughtless drag won 30 of 55 lost winds on our seeds, and thinking saved 3 minutes in 43. Waves 1 to 6
ask nothing at all: one Needler with one upgrade held four of them.

**What goes:** the up-arrow over a tower, bare seconds as the measure of a place, and the pennants that change nothing.

## Orders, most important first

Orders 1 and 2 come from Anemois (2026-12-25) and go before everything else. The way to the goal
in order 2 is yours: with a better idea for the same design goal, build that and say why in `NOTES.md`.

1. **A volume slider, short and first.** Anemois finds the game far too loud. Put a slider from 0 to 100 where one finds it
   on the title and during play (it may take the place of the mute button), remembered between visits. Whoever has no
   saved value starts at 25. Done when:
   - *By hand:* dragging it changes the sound at once, 0 is silent, and a reload keeps it;
   - every sound goes through it, and at 25 the loudest moment of normal play, measured on the master bus, peaks under
     about -18 dB, with nothing that jumps out of the rest.
   This is a quarter of an hour: go on with order 2 in the same run.
2. **Depth: towers make something new together.** Design goal: every harbour is a machine that its player invented. What one
   tower throws, another can light, bend, catch or carry on, and the wind decides which of these work today. Start with few
   rules that combine, and carry the first three pairs all the way through. Done when:
   - *By hand:* a newcomer finds one by wave 6 without being told and wants to try another, and it is a joy to watch;
   - at wave 20 three clearly different harbours win, and none of them is best in every wind.
3. **Where on the river decides, not how near** (sent back: "lazy under half" was 55%). Lull and rapids are there and drawn,
   but hardly matter. A tower on the wrong stretch for what flies does clearly little, and the drag says so in words, such
   as "4.8 s, armour shut". Done when:
   - *By hand:* in each of waves 3 to 8 of a new game there are two places close to one tower with different words on the
     label; dropped at the wrong one, balloons visibly get through, at the right one they don't;
   - lazy line: dropping at the nearest bit wins under 40% of the lost winds, one chosen move over 75% (now 55 and 65).
4. **The first six waves are a game.** Done when:
   - *By hand:* a newcomer makes a real decision in each wave from the third on, and somebody who only buys loses one by
     wave 5 and knows why (now the first loss is wave 8);
   - the gust is named at the moment it would save something, by wave 4 (the tester found the key in wave 7).
   First, broken: with `wave=21&gold=1300&demo=1&speed=1` the gust hint covers "The harbour can rise", and G held at 850,160
   did nothing and said nothing; the loss text there doesn't say which of eight towers failed (that of wave 8 is excellent).
5. **What happened while you were away.** At wave 20 the tester was curious about nothing overnight. Your trap sails on
   without you, so let it have a story: the wave it broke on, shown as it broke, with one thing to fix. Done when:
   - *By hand:* after `away=480` the first thing you see is that moment on the river, not a sum; you move something, and
     see at once whether it would have held;
   - who fixes it gets further by the next evening than who only collects; ignoring it costs nothing.
6. **A rise you feel at once** (sent back in part: C holds for 4 of 8 pennants). Don't tune the other four again: throw out
   every pennant that asks for no other layout. Done when: *by hand*, with each one that stays, the layout you had loses
   within five waves, and the picture of the one that wins is another; before choosing one sees what it will ask.

## How to work

- Top down (Anemois): first the design goal and its few rules, then build them through, then feel and looks, then balance,
  and bug fixes last, unless one keeps people from playing.
- One order a run, finished: what goes is gone too. New: before you commit, a second agent that has not seen the code plays
  the *By hand* lines in the web build for six minutes; quote it in `NOTES.md`. Short of time? Drop a bot table, not this.
- Bots answer only the lazy line, on seeds you did not tune with. Their other numbers stay out of the notes.
- Losing costs nothing here, and that is fine. So a decision has to be felt in the wave itself, not in the gold.

## Not now

More of the same. Since 2026-12-25 something new is welcome when it makes a new decision or combines with what is there; this
older list only holds for things that just add more: more towers, balloons, paths or maps, new pennants, statistics pages, difficulty settings.

## Reviews

From 1 (bad) to 5 (as good as a game people pay for). Depth comes before more of the same.

| when | core loop | first minutes | reasons to return | own identity | looks and sound | solid | verdict |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 12-24 18:50 | 3 | 3 | 3 | 4 | 4 | 3 | 20 of 30, stricter tester, before the new ships. Clear and lovely, but the arrow does the thinking and the first six waves are empty |
| 12-24 00:30 | 3 | 4 | 3 | 4 | 4 | 3 | 21 of 30. The wind decides at last, both lines met on fresh seeds. Now the same drag answers it every wave |
| 12-23 09:45 | 3 | 3 | 1 | 3 | 4 | 3 | 17 of 30, before ships and the rise. Lovely to look at, but one good layout beats every wind |
