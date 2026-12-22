# AneCrawler (Godot remake)

## Anemois's wishes

- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22).
- It stays a multiplayer dungeon crawler: up to four together over the site's relay, and playable alone.

## For the director

- **Order 2, a friend in it: done on localhost, not yet over the real relay** (the workers' network blocks onrender.com).
  Please look at it with `node games/anecrawler/godot/test/friends.mjs` (`play.mjs --tabs 2` can't pass the code on).
  - Host, join by code or link, one fight on both screens, floor 2 together, up to four, joining in the middle of a run.
  - Guest leaves: the host plays on, and they can come back. Host leaves: the guest's copy of the world becomes the real
    one and the run goes on. Tried by hand and with bots, at 40 to 130 ms each way.
- **Friends make it too easy.** Bots that never dodge, death on, 12 runs each: alone 7 won, two 12, three 11. Floors get
  one more enemy per friend, the boss 60% more life. It needs harder rooms for two, not more life: that is order 4.
- **Order 1 is still open in one point**: nobody has felt a hit at 60 fps or heard the sound. It needs a person.
- Part of order 3 is here (three floors, relics, boss), but a run takes 4 minutes, not 15. I would do order 3 next.

## The game now

- Title (alone, host, join), three generated floors (start, 3 or 4 fights, a relic side room, boss, stairs), end, again.
- **The flame**: held = light and quick weak swings; thrown = both hands free, heavy swings (a shade falls in one, a
  husk in two) but you may stand in the dark. Thrown right at a friend, they catch it. It shrinks, kills feed it, and
  1.6 s at a cold brazier lights the room, opens its doors and heals 1. Its light stands the fallen up for 35 fuel.
- **Enemies**: husk (runs in the dark, shuffles in light), shade (only hurt in light), warden (stone in light, only
  hurt in the dark), snuffer (drinks the flame). **Boss**: the Drinker, whose ribs open when it drinks a flame on the floor.
- **Relics** (6, `sim/relics.gd`): each hero takes one from each relic room.
- `sim/` rules without nodes, `view/` draws from the world's fields and `world.events` only, `ui/`, `audio/` (sounds made
  in code), `main.gd` ties them together. `sim/bot.gd` plays by itself.
- **`net/`**: the host's World is the real one, a guest runs a *mirror* of it, about 100 ms behind. Each player's own
  screen decides what their hero does, hits and is hit by; the host decides the rest. `guest.gd` hides the delay.
  About 20 messages a second to each guest, 300 to 650 bytes; 30 a second back.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `players=2` (bot partner), `at=boss|gift|stairs|<room>|husk|
  shade|warden|snuffer`, `relics=return,catch,edge,orbit,spit,shroud`, `fuel=`, `hp=`, `god=1`, `bot=1`, `host=1`,
  `join=CODE` (also on the real site), `lag=<ms each way>`, `server=`.

## Known problems

- Never tried: the sleeping relay, a real hidden tab (the worker that keeps a hidden host running was only tested with a
  faked one), four browsers at once.
- What a guest kills bursts only when the host has answered, about 0.3 s later on a far line.
- Friends have colours but no names. When the host of several guests leaves, each goes on alone.
- You can run past a fight and light the brazier with enemies behind you. Maybe too strong.
- The throw marker ignores walls and shut doors. The snuffer's drinking has a sound but no warning on the floor.
- The boss is the same on all floors, only tougher and faster. Rooms are boxes with pillars.
- `dev/anecrawler/browser.mjs` and `games/anecrawler/CLAUDE.md` are about the old game. Left for Anemois.

## Ideas for next

1. Rooms that differ, and that two people solve differently from one: water that puts the flame out, wind, a narrow
   bridge, small braziers to keep alight at both ends of a room. Longer floors once they do.
2. A different boss, or new attacks, per floor.
3. A direct line between browsers (WebRTC works in Godot's web build; the relay only introduces them): half the delay.

## Traps

- `world.heroes` keeps the places of those who left: loop over `world.here`. A foe's damage belongs in `blow()`, or
  guests can't be hurt by it; whether a blow lands in `hurt()`, what it does in `wound()`.
- A new foe kind, state or relic goes into the lists in `net/wire.gd`; raise `Wire.VERSION` when messages change.
- A test that crashes can leave its relay on port 8787, and the next test then talks to that one.
- Headless Chromium draws 7 to 12 fps, so a thrown flame is easily missed between two pictures. Use `at=` with `bot=1`.
- Balance is easy to misjudge: measure it with `test/styles.gd`.
- Many steps can fall in one frame (always in these tests, and at any hiccup for a player): test net code with a `stride`.

## Learned from the web

- Players of co-op games hate a dodge that the host overrules
  ([Darktide forum](https://forums.fatsharkgames.com/t/server-authoritative-gameplay-is-terrible-and-needs-to-go/105184)),
  and [Ship of Fools](https://unity.com/blog/games/couch-co-op-multiplayer-ship-of-fools) lets each player's screen react
  first: so whoever is hit decides, and whoever strikes decides.
- Others are drawn between two past snapshots ([Gambetta](https://gabrielgambetta.com/entity-interpolation.html)).
- A hidden tab draws nothing and its timers run once a second
  ([Chrome](https://developer.chrome.com/blog/background_tabs?hl=en)): so a hidden host is driven by a worker.

## Log

- 2026-12-23 04:06: order 2: friends over the relay, taking over from a host who leaves, a relic each, catching the flame.
- 2026-12-22 23:07: first version: three floors, the flame, four enemies, the Drinker, six relics, sound, the card.
