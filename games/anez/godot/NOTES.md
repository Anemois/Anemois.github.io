# AneZ (Godot remake): notes

## Anemois's wishes

- AneZ is a multiplayer game about fighting zombies. Everything else, style and gameplay, may change.

## For the director

Run 8 (2026-12-24, 14:06) worked on order 3, a second run worth starting. A run is a row of stops now. A stop is what a run was (three nights and the bus); after the bus two signs show two roads, and the next stop is the same crossing with another start and other nights, a little harder each time, until it gets you.

Nights held of 9 on the final rules: three lucks nobody tuned on (11500 up), three nights each at stop 2, alone. BEST is the bot with the plan that suits each night, LAZY does petrol first and then shoots beside the generator. A lost night is counted, and the next day begins from what was kept. Stop 1 is from other lucks (11000 up), 12 nights.

| start | BEST | LAZY | what BEST lost |
| --- | --- | --- | --- |
| stop 1 | 11 of 12 | 8 of 12 | 1 STORM |
| BOARDED UP | 7 | 0 | STORM, 1 RUNNERS |
| FULL OF PETROL | 5 | 3 | STORM, ONE ROAD, 2 RUNNERS |
| LIVE CARS | 7 | 1 | 1 RUNNERS, 1 HERD |
| NEARLY DARK | 7 | 2 | STORM, 1 RUNNERS |

- **A reload goes on from the last dawn: yes**, done in a real page: a dawn, the page opened again, GO ON, day 3 with the same barricades and tank.
- **Two roads on the same block, with another start and other nights: yes.** 300 lucks tried: never two equal starts, never the one just had, and no night of the same kind on both signs. The starts look different at once (seen at 800x450).
- **How far you got is the record: yes**; a best of version 1 still counts (whoever got out stands at STOP 2, NIGHT 1).
- **The same luck as a link: yes**, copied with L in a real page and opened again; hostile addresses are tested.
- **A STORM at stop 2 may be too hard:** BEST held 0 of 3 of them here (lost at 58 to 75 s). Look at that before anything else is added. Three lucks are few: the starts can't be told apart by 5 or 7.
- **Only the second stop was measured.** From the third on more come (15% of the usual number at each stop); nobody knows where it ends for a good player. Pairs were not measured at stop 2: with friends the tank, the cans and the cars of a start follow rules of their own.
- **Seen in browsers:** a bot runs for the bus, 2 is pressed at the fork, stop 2 begins; a friend who joins at the fork reads THE HOST CHOOSES THE ROAD and arrives with the host. A real person's whole stop 1 into the fork was not played, nor GO ON for a run kept with friends. The guest's news of a new stop is covered by YOU: NOISE.
- **Not built:** friends don't vote on the road, and nothing says how many tries a friend's luck took, only how often somebody went back.

Still open from order 2: two people side by side do as well as split on THE HERD (5 of 6 each) and hardly worse in a STORM (2 against 3); three and four players were never simulated; nobody has pressed the keys for either job. The rules nobody asked for stand: with friends the block falls after 15 s without light, nobody can pour while more than 3 bodies stand at the generator, dead cars must be wired.

- **Never tried for real:** a person playing it, hearing it, 60 fps on a real graphics card, a real line, the Render relay (blocked here).

## The game now

**A run** is a row of stops (`World.way`: 1, then one more bit for each road taken; everything follows from it and `luck_`). At each stop three days and nights, then the bus. **From the second stop on** the place has a start (`sim/roads.gd`), each with its own light (`view/sky.gd`): BOARDED UP (8 barricades stand, 4 cans, all far), FULL OF PETROL (8 cans, no planks or shells), LIVE CARS (6 can howl, with friends too, 2 small cans, never a STORM), NEARLY DARK (60 s in the tank each morning, days of 25 s). All three nights have a kind, more come, more of them run. Health and shells come along (at least 60 and 40), planks don't. **Kept** at every dawn, before the bus and at the fork (`sim/keep.gd`, file: `net/book.gd`, version 2): the title says GO ON, the end BACK TO DAY n. Going on after the night had begun counts as going back. **The record** is the stop, the nights, fewer times back, kills. L at the end copies a link (`?luck=..&beat=stop.nights.back`), and every new run in a page opened with it has that luck.

One rainy block as a toy diorama, text like a stencilled emergency notice. **By day** (60 s, warm light) the tank holds 8 of tonight's 92 seconds. Petrol cans lie about, two near (+12), three far (+26), elsewhere each day: you carry one at a time, slower, and it pours at the generator. Also planks, shells, health; barricades go up within 9 m, and chevrons show the ways the horde will take. There is more than one player can fetch. Four parked cars, others each day, still have a battery (a red mark blinks over them); holding E 2.5 s at a dead one wires it. **At night** 310 bodies come from 2 entrances, in three packs and one last wave of half of them. In the light they walk; when the petrol ends or the generator breaks they run, nearly as fast as you. Holding E hammers a barricade up again, and cans still lying about can be fetched in the dark. The bar on top shows how far the light reaches. **Nights 2 and 3** (`sim/kinds.gd`): ONE ROAD (1350, 1300: one entrance, a river without a pause), RUNNERS (520, 560: packs that sprint under the lamps too), STORM (400, 270: five lightnings stop the generator, seen 3 s before; hold E, and the returning light throws them over; thunder drowns noise), THE HERD (1300, 1400: boards don't stop them, but who comes near a howling car far from the generator leaves town, LED AWAY). By day a card says TONIGHT and what holds it, and the street shows it: sky, waiting crowd, dashing runners, chevrons. **After night 3** the lamps go off from the north, about 300 run after you, and the bus comes in the south after 14 s, straight through them. When you lose, the game says why.

With friends: up to four, the host is on the street at once and friends drop in by code or link. Who falls bleeds out in 28 s (then 19, then 14) unless a friend holds E for 2.6 s; the dead come back at dawn. With friends there are more cans, the tank ends at 62 s (40 s on nights 2 and 3, 62 s in a STORM), every car but the strays' and four of a HERD starts dead, and more come (`MORE`), none of them tougher. Whoever takes a can is PETROL, whoever wires a car or sets one off is NOISE (`Fighter.job`): it only decides which marks and notes are strong. While a car howls both read how long (`World.quiet`, `caller`).

- `sim/` is all the rules, with no nodes (`kinds.gd`: the nights, `strays.gd`: day 1, `leaving.gd`: who is led away, `noises.gd`: what is loud; `partner.gd`: the bots CALL, CARRY and SIDE; bodies who heard something follow the flow field `World.echo`). `view/` only reads the world and its `events` (`petrol.gd`: the bar and the signs over cans, `loud.gd`: rings and howling cars, `words.gd`: every text that explains, `places.gd`: free room on the screen, `eye.gd`: what the camera sees, `tonight.gd`: the card, `jobs.gd`: who does what, and the one line at night, `omens.gd`: the signs by day, `stage.gd`: the `?dev` scenes, `fork.gd`: the two signs, `front.gd`: title and end, `hints.gd`: the notes in the street, `sky.gd`: light and weather). `net/`: `host.gd` and `mirror.gd` (a guest's copy of the World, so `view/` draws it like any other) know no sockets, `wire.gd` packs, `relay.gd` is the line. `main.gd` ties them together (about 810 lines, still long).
- For pictures and tests: `?dev=day1` to `day3`, `night1` to `night3`, `bus` or `shell` (one shell into a packed street, `&hold=0.5` stops half a second later), plus `&at=36` (seconds into it), `&fuel=5` (tank at night), `&bot` (`&bot=call`, `carry`, `side`: a job), `&calm` (can't die), `&alarm=3` (a car howls 3 s later), `&car=0` (only this car has a battery), `&gun=1` (nail gun), `&crowd=300`, `&numbers` (or F3), `&host`, `room=CODE`, `&down=1`, `&kind=road` (`runners`, `storm`, `herd`, `plain`), `&stop=2&start=boarded` (`depot`, `cars`, `dusk`), `&luck=5`. The screens: `dev=roads` (`&road=1` takes the right one after 5 s), `dev=lost&stop=3&back=1`, `dev=title&kept=2.3`, `luck=77&beat=2.2.1`. Good ones: noise `dev=night2&bot&calm&at=25&crowd=150&alarm=3&car=0` (wait 25), dusk `dev=day2&bot&at=36`, the light failing `dev=night2&bot&fuel=5&crowd=90`, the chase `dev=bus&bot`.
- Two players in browsers: `node games/anez/godot/test/friends.mjs "wait 12; both f" --host "dev=night2&bot&calm&fuel=12" --guest "bot" --size 640x360` (`--tabs 2` can't pass on the room code). By day it always says the crowds differ, because there is none. 

## Traps

- **After any change to `bot.gd` or the numbers in `world.gd`, print the proof again** on new lucks (last number): `<godot> --headless --path . --script res://test/kinds_table.gd -- 2,3 1,2,3,4 0,1,2,3,4,9 10 9300` (9 is a wasted day), `days_table.gd` (`0 1 6 900`, `whole 1 8 900`, `bus 1 8 900`) and `seen_table.gd` (`night 3 5 900`, `shell 5 900`, `new 12 900`). A bot that plays the night better also rescues wasted days.
- For pairs: `pairs_table.gd -- 2,3 1,2,3,4 0,1,2,3 6 9900` (nights, kinds, plans, lucks, first), 2 to 4 s a night. Run long tables from a copy of the project, so that edits don't disturb them. At 440 alive a higher `MORE` presses hardly more: petrol, the dark and who can pour decide a pair's night.
- Whole stops: `roads_table.gd -- 1,2,3,4 0,1 4 11300` (starts, plans, lucks, first), 5 to 8 s a night when 440 are alive all the time.
- Pictures without a build: run the project under `xvfb-run` with a script that loads `main.tscn` and saves `root.get_texture().get_image()`; the address goes after `--` with spaces instead of `&`. 13 s each.
- GO ON after a reload, a road and the link in a real page (pictures): `node games/anez/godot/test/again.mjs <folder>`. `?dev` scenes write no save unless `&save` stands there too.
- All dice of a stop come from `World.fortune()`, which is `luck_` at the first stop: use it, never `luck_`, or every stop is the same.
- `Bot` ignores its own width and sticks on car corners (`Partner._caught` frees itself, `Bot` doesn't). A bot may only hold E when it means it, or it wires the car beside it.
- Every test that starts on night 1 has 8 strays in the horde. `World.wish`, set before `_begin_day()`, forces a kind.
- A body that lies (`Horde.down`) is in nobody's way: not in `crowd`, not in the cell lists. `kit.py build` takes three minutes: run it in the background.
- `Noise` is a class of Godot's own, so ours is `Noises`. In tests with many bodies set `generator = 1e6`, or they break it and the silence spoils the test.
- `World.fate` decides what lies where and who comes, seeded per day and night. Never use it for something a player causes (that is `random`), or it is no longer the same night. New draws go last in `_begin_day`, or cans and crates move.
- The bot loses night 3 when the light goes out, hardly ever while it is on: look at the petrol before the gun. It fetches cans from the first second of the night.
- In the headless browser a click in the first 8 s is lost, because the title still says "getting ready": start with `wait 9`.
- A hosted first day stands still until a friend joins or the host picks something up, or the host could fetch every can for free.
- Raise `Wire.VERSION` whenever the wire format or the rules change.
- A guest's body on the host moves only when an order arrives (up to three a step). That is why the guest's own reckoning comes out the same: don't make it "repeat the last order".
- The relay closes on binary frames, so snapshots are base64 text. A `WebSocketPeer` on the web opens between two polls.
- A hidden tab stops the engine; `page.gd` keeps it going with a worker asked for one tick at a time (an interval killed the page).
- `Marshalls` and `JSON.parse_string` print errors on bad input, and `kit.py` counts them: use `Wire.to_bytes`, `Wire.to_json`.
- MultiMesh in Compatibility: with custom data but no colours, the instance colour is garbage. Turn both on.
- Our own light needs values well above 1 by day, because colours are made linear. Houses are cut off where their walls stand on the ground (`street.gdshader`, by the lamp map's alpha). A new solid thing needs the same.

## Learned from the web

- Reward and danger on the door before one commits, as signs that read at a glance, right after a fight is won (Hades): https://saschb2b.github.io/game-mechanics/games/hades/chamber-and-paths
- No choice where you simply do nothing and pass through: both must cost (Slay the Spire 2): https://www.pcgamesn.com/slay-the-spire-2/events-redesign
- Same map, new rules: moving the supplies changed Left 4 Dead 2 most: https://gamedeveloper.com/design/left-4-dead-2-s-marvelous-mutations
- The same luck for everyone makes a result worth comparing, if it says how many tries it took: https://gamedeveloper.com/design/the-24-hour-ticket-examining-daily-runs-
- What two people need at the same time must lie too far apart for one of them, and jobs must change hands (Overcooked): https://amara.org/videos/1kyGmzeQjsv6/en/2301030
- Players like conditions where the enemy or the place changes, and hate those that weaken their tools: https://www.videogamer.com/news/the-negative-mission-modifiers-need-to-be-replaced-helldivers-2-players-want-this-mechanic-removed
- Teach by having them do it once in safety, eight words at most (Plants vs. Zombies): https://gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan
- A shot is a budget that each body costs a part of, and those it can't kill it staggers (Darktide): https://gamerblurb.com/articles/darktide-cleave-explained-hit-mass-impact-rending
- The crowd turning away even from those it was biting is what makes a lure loved (Left 4 Dead's pipe bomb): https://left4dead.fandom.com/wiki/Pipe_Bomb
