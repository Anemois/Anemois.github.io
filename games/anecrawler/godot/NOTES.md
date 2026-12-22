# AneCrawler (Godot remake)

## Anemois's wishes

- Every hour, keep writing and improving it, remade from scratch in Godot, with full creative freedom (2026-12-22).
- It stays a multiplayer dungeon crawler: up to four together over the site's relay, and playable alone.

## For the director

- **Order 1, one great fight in the dark: built, half proven.** It grew into a whole short run, because the flame rules
  needed rooms and a boss to matter.
  - *Using the flame well beats ignoring it*: yes, measured with `test/styles.gd` (a bot that never dodges, 8 seeds,
    death off for the hits). Hits taken per run outside the boss / by the boss: never throws 35 / 36, throws only at
    the boss 21 / 4, throws in every fight 10 / 9. Wins with death on: 3, 5 and 5 of 8.
  - *A hit feels like one*: not proven. Hit-stop, knockback, stagger, shake, sparks and sound are all in, but it was
    only seen at about 8 fps in software and never heard. It needs a person at 60 fps.
- Part of order 3 is already here (three floors, relics, boss). A run takes about 4 to 5 minutes, not 15.
- Order 2 (a friend over the relay) is next. The rules already run with 1 to 4 heroes; only the network is missing.

## The game now

- Title, three generated floors (start, 3 or 4 fights, a relic side room, boss, stairs), win or death screen, again.
- **The flame**: held = light and quick weak swings; thrown = both hands free, heavy swings (a shade falls in one, a
  husk in two) but you may stand in the dark. It shrinks, kills feed it, and 1.6 s at a cold brazier lights the room,
  opens its doors and heals 1. Fall inside its light with 35 fuel and it stands you up; otherwise the run ends.
- **Enemies**: husk (runs in the dark, shuffles in light), shade (only hurt in light), warden (stone in light, only
  hurt in the dark), snuffer (drinks the flame). **Boss**: the Drinker, whose ribs open when it drinks a flame on the floor.
- **Relics** (6, `sim/relics.gd`): the flame comes back when called, bursts when taken, sets the blade alight, circles
  you, is spat as coals, or you strike double from the dark.
- `sim/` rules without nodes (`world.step(pads)`), `view/` draws from the world's fields and `world.events` only,
  `ui/`, `audio/` (sounds made in code), `main.gd` ties them together. `sim/bot.gd` plays by itself.
- Address, on localhost: `play=1`, `seed=`, `floor=1..3`, `players=2` (bot partner), `at=boss|gift|stairs|<room>|husk|
  shade|warden|snuffer`, `relics=return,catch,edge,orbit,spit,shroud`, `fuel=`, `hp=`, `god=1`, `bot=1`.

## Known problems

- You can run past a fight and light the brazier with enemies behind you. Maybe too strong.
- The throw marker ignores walls and shut doors, though the flame stops at them.
- One-handed swings "singe" only in looks. The snuffer's drinking has a sound but no warning on the floor.
- The boss is the same on all floors, only tougher, faster and with snuffers. Rooms are boxes with pillars.
- `dev/anecrawler/browser.mjs` tested the old card and can't work any more; `games/anecrawler/CLAUDE.md` still
  describes the old game. Both are left for Anemois.

## Ideas for next

1. A friend over the relay: host and join with a code, prediction, one leaving doesn't break the other.
2. Two-player verbs: throw the flame *to* a friend (caught without landing), and carry it to a fallen one.
3. Rooms that differ: water that puts the flame out, wind, narrow bridges, a chain of small braziers.
4. A different boss, or new attacks, per floor. Longer floors once rooms differ.

## Traps

- Headless Chromium draws this at 7 to 9 fps at 1280x720 (14 in the card), so a thrown flame or a swing is easily
  missed between two pictures. Use `at=` with `bot=1` and take several pictures.
- Balance is easy to misjudge: the first numbers let a bot that never dodges win 13 of 14. Measure with `styles.gd`.

## Learned from the web

Nothing yet.

## Log

- 2026-12-22 23:07: first version: three floors, the flame, four enemies, the Drinker, six relics, sound, the card.
