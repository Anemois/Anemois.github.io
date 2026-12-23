# AneCrawler (Godot remake)

## Anemois's wishes

- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22). It stays a multiplayer dungeon
  crawler: up to four together over the site's relay, and playable alone.

## For the director

- **Order 1, a flame is only safe in somebody's hands: built, but only its feel is there, not its numbers. Please keep it open.**
- *Lazy line, set it down in every room, should light a third fewer rooms*: **not met.** Seeds 5000 to 5008, never used for tuning: set down 20.9 rooms (4 of 9 won),
  choosing 21.7 (3 of 9), the old build choosing 22.1 (2 of 9). So the game is hardly harder, but the lazy way is only 4% behind.
- *Each way the worst by a hit somewhere, none nearly best everywhere*: **half met** (seeds 1040 up, also used for tuning). Costs of hold, throw, set: huddle 0.9, -0.1, 4.0. Guard 11.6, 3.3, 14.4.
  Ring 1.1, 1.8, 5.4. Thieves 0.6, 1.0, 1.6. Swarm -0.6, -0.3, 1.0. Eclipse 10.9, 3.1, 14.5. Bargain 12.1, 2.0, 11.8. None is near the best
  everywhere. Setting down is the worst by a hit in five (before: in none), holding only in bargain by 0.3, throwing nowhere.
- *Pairs who pass get deeper*: **likely, not proven.** Seeds 5000 to 5006: 25.9 rooms (3 of 7 won) against 22.3 (2 of 7) for pairs who never pass on
  purpose. But that is 24 passes a run and not 5 to 10, 7 pairs are few, and the others still make 7 a run by accident.
- **Why the first line fails, I think:** a lazy fight costs up to 4 hits more, but the next bowl (45 fuel) forgives it, and most runs end at bosses, which floor
  rules don't touch. So look at what is carried from room to room, not at more danger on the floor.
- Done: "too far" or "a pillar is in the way" is said, with a thread that breaks; a daw flies round rock or gives up; the labels are gone.
- **Judge by playing**: with the flame out, the cold takes a life every 4 s in the dark, and a bowl relights it to 38, not 60 (`World.BITE_EVERY`, `Tasks.EMBERS`): hard on
  newcomers, see order 3. And a flame thrown away from stone gutters too: guard, eclipse and bargain cost a choosing player 1 to 2 hits more.
- Not checked: two real people, a ready pass by hand between two tabs (`test/friends.gd` does it over a fake line), sound, 60 fps, the real relay.

## The game now

- Title (alone, host, join), three floors of 7, 8 and 8 rooms, 1 or 2 more behind sealed doors that show their prize and drink 20 fuel, end screen with the road.
- **The flame**: held = light and quick weak swings; thrown (right click) = a burst that wounds and stuns, both hands free; set down (E) = no burst, a
  taller light, shades fall short in it. It shrinks, kills feed it (more in a hand, little when it gutters), braziers fill it.
- **On the floor it is prey** (`sim/loose.gd`): after 0.7 s husks run to stamp on it (11 fuel, and it skids away), after 2 s it gutters faster and faster
  and two-handed blows grow cold, except on stone. Taken from under a foot, a moth or a diving daw it flares and throws them back. Safe: bowls, lit rooms, bosses' rooms.
- **Groups** (`sim/packs.gd`): huddle (husks), guard (stones and husks), ring (shades), thieves (daws), swarm (moths), eclipse (stone and shades),
  bargain (stone and daws). `Packs.deal` gives them to rooms, never the same twice in a row, `Packs.stand` places them, more friends make them bigger.
  A bowl stays cold while a warden of its room stands, and catches slowly while husks or shades are awake.
- **For each other** (`sim/bond.gd`, only with two or more here): a throw aimed near a friend locks on, burns what stands between, and is caught. After 7 s of
  fighting in the same hands the flame wants others (gold ring, chime): then a catch bursts, gives 14 fuel and a life. Foes hunt the bearer. The fallen crawl,
  18 s in the dark cost them a life for good; 35 of the flame lifts them, by hand (1.4 s) or thrown. Right click without it calls for it. Mercy: once a run.
- **Places** (`sim/place.gd`): Old Halls (no law, first runs start here), Cistern (water drowns the flame), Bellows (gusts roll it), Tinder Halls (brush
  burns). **Rooms** (`sim/tasks.gd`): fight, vigil (flame in the bowl 12 s, waves come), candles (all alight at once), ambush.
- **Enemies**: husk, shade (only hurt in light), warden (only in the dark), snuffer (drinks the flame), daw (hurts nobody, warns,
  then flies off with a flame that lies loose; any blow frees it). **Bosses**: Dusk and Glare, the Cold Bell (four candles crack it open), last the Drinker.
- `sim/` rules without nodes, `view/` draws from the world and `world.events` only. **`net/`**: the host's World is the real one, a guest's a *mirror* 100 ms behind. Each screen decides what its hero does and is hit by, the host the rest.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `place=halls|cistern|bellows|tinder`, `boss=pair|bell|drinker`,
  `at=fallen|pass|longing|stamp|vigil|candles|ambush|side|gift|pair|bell|drinker|boss|stairs|won|end|<room>|<enemy>|<group>`, `time=`, `players=2`,
  `relics=` (ids in `sim/relics.gd`), `fuel=`, `hp=`, `god=1`, `bot=1`, `host=1`, `join=CODE`, `lag=`, `server=`.

## Known problems

- Never tried: a host who leaves in the middle of a vigil or candle room, the sleeping relay, a real hidden tab.
- Friends have no names. More of them bring bigger waves, but not more candles.
- The tip "Right click near the flame  take it back" also shows while the flame has to lie in a vigil's bowl: wrong advice (`ui/tips.gd`, ask for `flame.nest`).
- Bots sometimes get stuck at stone guards (4 runs today, counted as lost). Whether a person can, and whether it is new, nobody has looked at.

## Ideas for next

1. Finish order 1: let a lazy fight be felt later. A bowl that gives back less the weaker the flame that lights it, or a full flame that is worth keeping.
   Let the flame gutter slower where only stone is near. Make holding clearly wrong somewhere: a blow to the bearer still costs only 4 fuel.
2. Measure pairs with 5 to 10 passes: `RIPE` longer (10 to 12 s), the gift bigger, 12 pairs a side.

## Traps

- `world.boss` is the one still standing, `world.bosses` are all. Loop over `world.here`: `world.heroes` keeps those who left.
- A foe's damage belongs in `blow()`, or guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in `wound()`. Fire sets `world.by_fire`.
- A new foe, state or relic goes into the lists in `net/wire.gd`, an event that every screen works out alone into
  `Wire.LOCAL`; raise `Wire.VERSION` when messages change. Wind and brush fire follow from `world.time` and the seed.
- After a new `class_name`, run `kit.py check` (it imports first). `test/run.gd` takes `-- rules`, `-- friends` or `-- show` for one part.
- A throw aimed within 90 px of a friend is a pass, in tests too: move the other hero away first.
- Headless Chromium draws 6 to 12 fps: use `at=` with `bot=1`, test net code with a `stride`. A throw needs `page.mouse` with the right button.
- One bot run takes 10 to 25 s: `test/packs.gd -- runs=16 from=700 style=hold` does one way, `players=2 help=1 pass=1` pairs. Measure on a copy of the
  project (it needs `--import` once), or an edit breaks a running measurement.
- A flame that a daw carries still counts as `LYING`, with `flame.thief` set: ask for both.

## Learned from the web

- Flat boosts bore, upgrades that change a move don't ([on Absolum](https://urflow.bearblog.dev/roguelites-absolum/)): so no relic is a number.
- A rescue where you stand still fails among fast enemies ([Son of a Witch](https://bigosaur.com/blog/165-soaw-death)): so it can be thrown, costs fuel, and leaves the thrower in the dark.
- Players hate a dodge that the host overrules ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)): so whoever is hit decides.
- Make enemies that punish the one safe habit, and pair those that ask for opposite things ([Death of a Wish](https://www.gamedeveloper.com/design/enemy-design-in-death-of-a-wish)): so shade with warden, daw with warden.
- Players themselves ask that a dropped torch dies soon, or it is free light ([Klei forum](https://forums.kleientertainment.com/forums/topic/1255-suggestion-dropping-torches-leaves-light-there/)): so it gutters.
- A thief is fun when it warns, can be caught and gives all back, and hated when the loss is final ([list of thieves](https://tvtropes.org/pmwiki/pmwiki.php/Main/BanditMook)).
