# AneCrawler (Godot remake)

## Anemois's wishes

- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22).
- It stays a multiplayer dungeon crawler: up to four together over the site's relay, and playable alone.

## For the director

- **Order 1, fights that argue about the flame: the first half is done, the second is not. Please keep it open.**
- *At most one fight in three mainly husks, never the same best use twice in a row*: **met**. 680 fights on 40 seeds: mainly husks 43% -> 20% alone and
  31% -> 24% for two, neighbours with the same use 134 and 136 -> 0. `test/fights.gd` checks it; the old build fails. But the "use" is what I say a group
  asks for, so this alone proves little.
- *One way only gets clearly less far than choosing*: **not met, only throwing falls behind**. One player, seeds 700 to 715 (`test/packs.gd`), runs won of 16 and
  rooms lit (median, mean): chooses 7 (26, 22.6), always holds 6 (26, 22.9), always throws 1 (22, 18.4), always sets down 4 (27, 23.6).
  So throwing is no longer the answer to everything, but looking at the room does not pay yet. All these bots do put the flame away for stone guards.
- **Lost on the way: helping each other no longer pays.** Pairs, seeds 700 to 705: helping 2 of 6 won, median 27 rooms, 97 passes; side by side 4 of 6, median 28 (last hour 6 of 8 against 2 of 10). Few runs, but the gap is gone.
- The two small breaks are fixed: Enter after a room code, and WASD or Space on the last screen (there only arrows, Enter and the mouse choose now).
- Not checked: every group against every use on this version, two real people, sound, 60 fps, the real relay (the workers' network blocks it).

## The game now

- Title (alone, host, join), three floors, end screen with the road taken. Floor 1 has 7 rooms on the main way, 2 and 3
  have 8, and there are 1 or 2 optional ones behind sealed doors that show their prize and drink 20 fuel.
- **The flame**: held = light and quick weak swings; thrown (right click) = a burst that wounds and stuns, both hands free, but it lies on its side
  with a smaller light; set down (E) = no burst, a taller light, the wind leaves it alone, shades fall short in it. It shrinks, kills feed it, braziers fill it.
- **Groups** (`sim/packs.gd`): huddle (throw), guard (throw it away, break the stone in the dark), ring (set it down), thieves and swarm (hold), eclipse
  and bargain (first one, then another). `Packs.deal` gives them to a floor's rooms, `Packs.stand` places them, more friends make them bigger.
  A bowl stays cold while a warden of its room stands, and catches slowly while husks or shades are awake.
- **For each other** (`sim/bond.gd`, only with two or more here): a throw aimed near a friend locks on, burns what stands
  between, and is caught with a burst. Foes hunt the bearer. The fallen crawl, and every 18 s in the dark costs them a
  life for good; 35 of the flame lifts them, by hand (1.4 s) or thrown to them. Right click without it calls for it. Mercy when all lie down: once a run.
- **Places** (`sim/place.gd`): Old Halls (no law, first runs start here), Cistern (water drowns the flame), Bellows (gusts roll it), Tinder Halls (brush burns).
- **Rooms** (`sim/tasks.gd`): fight, vigil (flame in the bowl 12 s, waves come), candles (all alight at once), ambush.
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame), daw (hurts nobody, warns,
  then flies off with a flame that lies loose; any blow frees it). **Bosses**: Dusk and Glare, the Cold Bell (four candles crack it open), last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only, `ui/`, `audio/`, `main.gd`.
- **`net/`**: the host's World is the real one, a guest's a *mirror* 100 ms behind. Each screen decides what its hero does and is hit by, the host the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`,
  `at=fallen|pass|vigil|candles|ambush|side|gift|pair|bell|drinker|boss|stairs|won|end|<room>|<enemy>|<group>`, `time=`, `players=2`,
  `relics=` (ids in `sim/relics.gd`), `fuel=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems

- Never tried: a host who leaves in the middle of a vigil or candle room, the sleeping relay, a real hidden tab. Friends have no names.
- More friends bring bigger waves, but not more candles. Messages reach 3.3 KB with two players and 4.3 KB with three, 20 times a second.
- A pillar in between, or a friend too far away, stops a throw from locking on, and nothing says why. Of four rescue throws in two
  real tabs two fell short and two hit a pillar: a thrown rescue across tabs is only proven by `test/friends.gd` so far.

## Ideas for next

1. A daw seems to dive straight at the flame even with rock between (seen once in the browser, `seed=31&place=halls&at=daw`): look at `Daw._loose`.
   Then finish order 1 and win back the worth of helping: find where holding and setting down win too cheaply (run the matrix in `test/packs.gd` first). Suspects: a blow to the bearer costs only 4 fuel, quick
   swings fell a shade in time, and nothing hunts a bearer who is alone.
2. The Grasp, only in parties: hands in the dark that hold whoever strays, until a friend strikes them. 3. Candle rooms and seals for two at once.

## Traps

- `world.boss` is the one still standing, `world.bosses` are all. Loop over `world.here`: `world.heroes` keeps those who left.
- A foe's damage belongs in `blow()`, or guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in
  `wound()`. Set `world.by_fire` around damage done by fire.
- A new foe, state or relic goes into the lists in `net/wire.gd`, an event that every screen works out alone into
  `Wire.LOCAL`; raise `Wire.VERSION` when messages change. Wind and brush fire follow from `world.time` and the seed.
- After a new `class_name`, run `kit.py check` (it imports first). `test/run.gd` takes `-- rules`, `-- friends` or `-- show` for one part; all of it takes five minutes.
- A throw aimed within 90 px of a friend is a pass, in tests too: move the other hero away first.
- Headless Chromium draws 6 to 9 fps, so many steps fall in one frame: use `at=` with `bot=1`, and test net code with a `stride`.
  `click` in `play.mjs` is a left click: a throw needs `page.mouse` with the right button.
- One run of a bot takes about 15 s of real time, so 16 seeds for one way take four minutes; `test/packs.gd -- runs=16 from=700 style=hold` does one way.
- While a daw carries the flame it still counts as `LYING`, with `flame.thief` set: ask for both wherever a lying flame matters.
- Measure balance with `test/pace.gd` (12 runs are few; `god=1` finds dead ends). Moving its `events.clear()` changes every result.

## Learned from the web

- Flat boosts bore, upgrades that change a move don't ([on Absolum](https://urflow.bearblog.dev/roguelites-absolum/)): so no relic is a number.
- Helping has to be easy and pay back soon, without leashes ([Valve on Left 4 Dead](https://cdn.fastly.steamstatic.com/apps/valve/2009/GDC2009_ReplayableCooperativeGameDesign_Left4Dead.pdf)).
- A rescue where you must stand still fails among fast enemies ([Son of a Witch](https://bigosaur.com/blog/165-soaw-death)), and a
  free one kills the fear ([Helldivers 2](https://www.videogamer.com/news/og-helldivers-2-allowed-players-revive-downed-teammates-ruined-stress-of-the-game)): so it costs fuel, and the thrower stands in the dark.
- Players hate a dodge that the host overrules ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.
- Make enemies that punish the one safe habit, and pair those that ask for opposite things ([Death of a Wish](https://www.gamedeveloper.com/design/enemy-design-in-death-of-a-wish)): so shade with warden, daw with warden.
- A thief is fun when it warns, can be caught and gives all back, and hated when the loss is final ([list of thieves](https://tvtropes.org/pmwiki/pmwiki.php/Main/BanditMook)).
