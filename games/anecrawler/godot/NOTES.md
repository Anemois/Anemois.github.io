# AneCrawler (Godot remake)

## Anemois's wishes

- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22).
- It stays a multiplayer dungeon crawler: up to four together over the site's relay, and playable alone.

## For the director

- **Order 4, needing each other: done, by bots.** Throwing the flame to a friend is now the answer to most trouble: they
  catch it with a burst and a hot blade, and a fallen friend who catches it is up at once. `test/pace.gd` with two bots, seeds from 500:
  - `help=1` (rescue, pass, strike with both hands): 6 of 8 won, median 28 rooms lit.
  - `help=0` (side by side, the flame never thrown to each other): 2 of 10 won, median 18.5 rooms (15.5 on the same 8 seeds).
  - Alone nothing changed: the same seeds end the same way.
- **Doubts**: helpers may win too often (the third number of `HUNTERS` in `sim/bond.gd` makes floor 3 harder), but bots pass
  30 to 40 times a run and people won't. Whether two beginners survive floor 2 needs a real try.
- Still true from before: nobody has timed a run by hand (a bot: 9:40 alone), felt a hit at 60 fps, or heard any sound, and
  friends are only tried on localhost (the workers' network blocks onrender.com).
- Left out: the Grasp, an enemy that holds you in the dark until a friend frees you. See the ideas.

## The game now

- Title (alone, host, join), three floors, end screen with the road taken. Floor 1 has 7 rooms on the main way, 2 and 3
  have 8, and there are 1 or 2 optional ones behind sealed doors that show their prize and drink 20 fuel.
- **The flame**: held = light and quick weak swings; thrown = both hands free, heavy swings, but maybe in the dark.
  It shrinks, kills feed it, braziers fill it.
- **For each other** (`sim/bond.gd`, only with two or more here): a throw aimed near a friend locks on, burns what stands
  between, and is caught with a burst. Foes hunt the bearer. The fallen crawl, and every 18 s in the dark costs them a
  life for good; 35 of the flame lifts them, by hand (1.4 s) or thrown to them. Right click without it calls for it. Mercy when all lie down: once a run.
- **Places** (`sim/place.gd`), each with one law: Old Halls (none, a player's first runs start here), Cistern (water
  drowns the flame), Bellows (gusts roll a lying flame along), Tinder Halls (brush burns everyone).
- **Rooms** (`sim/tasks.gd`): fight, vigil (flame in the bowl 12 s, waves come), candles (all alight at once), ambush.
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame). **Bosses**: Dusk
  and Glare, the Cold Bell (four candles crack it open), and always last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only, `ui/`, `audio/`, `main.gd`.
- **`net/`**: the host's World is the real one, a guest runs a *mirror* about 100 ms behind. Each player's own screen
  decides what their hero does, hits and is hit by; the host decides the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`,
  `at=fallen|pass|vigil|candles|ambush|side|gift|pair|bell|drinker|boss|stairs|won|end|<room>|<enemy>`, `time=`, `players=2`,
  `relics=` (ids in `sim/relics.gd`), `fuel=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems

- Never tried: a host who leaves in the middle of a vigil or candle room, the sleeping relay, a real hidden tab, two people.
- More friends bring bigger waves, but not more candles. Messages reach 4 KB with two players and 5.3 KB with three, 20 times a second,
  because parties meet many more foes now. Never tried on the real relay.
- A full party room costs about three times as much per step as before (a guess; frame rate in a real browser unknown).
- A pillar between you and a friend stops the throw from locking on, and nothing says why: three rescue throws in two real
  tabs hit one that way. A thrown rescue across two tabs is so far only proven by `test/friends.gd`, not seen in a browser.
- Friends have colours but no names. When the host of several guests leaves, each goes on alone.

## Ideas for next

1. The Grasp, only in parties: hands that creep through the dark and hold whoever strays from the light, until a friend
   strikes them or throws the flame. Or a moth that flies off with a lying flame (the fifth enemy).
2. Candle rooms and seals that take two people at once when there are two.
3. A direct line between browsers (WebRTC; the relay only introduces them): half the delay.

## Traps

- `world.boss` is the one still standing, `world.bosses` are all. Loop over `world.here`: `world.heroes` keeps those who left.
- A foe's damage belongs in `blow()`, or guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in
  `wound()`. Set `world.by_fire` around damage done by fire.
- A new foe, state or relic goes into the lists in `net/wire.gd`, an event that every screen works out alone into
  `Wire.LOCAL`; raise `Wire.VERSION` when messages change. Wind and brush fire follow from `world.time` and the seed.
- After a new `class_name`, run `kit.py check` (it imports first).
- `test/run.gd` takes `-- rules`, `-- friends` or `-- show` for one part; all of it takes five minutes.
- A throw aimed within 90 px of a friend is a pass, in tests too: move the other hero away first.
- What a guest's screen and the host's think can cross: a guest may fall while the host sees them catch the flame.
- `test/pace.gd` clears events every second step, before the bots think. Any other order changes every result.
- Headless Chromium draws 6 to 9 fps, so many steps fall in one frame: use `at=` with `bot=1`, and test net code with a `stride`.
  `click` in `play.mjs` is a left click: a throw needs `page.mouse` with the right button.
- 12 runs are few to judge balance: measure with `test/pace.gd`. With `god=1` it finds dead ends.

## Learned from the web

- Flat boosts bore, upgrades that change a move don't ([on Absolum](https://urflow.bearblog.dev/roguelites-absolum/)): so no relic is a number.
- Two around one light need its edge to be easy to see ([Morkredd](https://80.lv/articles/morkredd-building-gameplay-with-shadows)).
- Helping has to be easy and pay back soon, without leashes ([Valve on Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)).
- A rescue where you must stand still fails among fast enemies ([Son of a Witch](https://bigosaur.com/blog/165-soaw-death)), and a
  free one kills the fear ([Helldivers 2](https://www.videogamer.com/news/og-helldivers-2-allowed-players-revive-downed-teammates-ruined-stress-of-the-game)): so it costs fuel, and the thrower stands in the dark.
- Players hate a dodge that the host overrules ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.

## Log

- 2026-12-23 09:06: order 4: passes that lock on, falling and rescues, foes that hunt the bearer, the call, harder waves for parties.
- 2026-12-23 05:06: order 3, a run with an end. 04:06: order 2, friends over the relay. 2026-12-22 23:07: first version.
