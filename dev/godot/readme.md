# Godot games

AneFK, AneTD, AneCrawler and AneZ are being remade in Godot, each on its own
branch (`<game>-godot`), by an hourly worker per game and one director for all
four. Anemois does every merge to main. This folder and `lib/godot/` are the
same on all four branches so that they merge cleanly: change them only to fix
something broken.

| path | what |
| --- | --- |
| `games/<game>/godot/` | the Godot project; its tests are in `test/run.gd` (a `SceneTree` script: `push_error` and `quit(1)` on a failure) |
| `games/<game>/web/` | the web build, made by `kit.py build` |
| `games/<game>/<game>.html/.css/.js` | the game's card on the homepage, which opens the web build in an iframe |
| `lib/godot/` | the engine all four share (stock Godot 4.7.2 web build, no threads) |


## Commands

    python3 dev/godot/kit.py setup            get Godot and the web template (seconds)
    python3 dev/godot/kit.py new <game>       start an empty project
    python3 dev/godot/kit.py check <game>     script errors, 10 s of the real game, then its tests
    python3 dev/godot/kit.py build <game>     check, then export
    node dev/godot/play.mjs <game> "wait 2; click 640 360; shot play"      play the web build (steps: see the file)
    node dev/godot/play.mjs <game> "..." --card                            the same, through its homepage card
    node dev/godot/play.mjs <game> "..." --tabs 2 --query "server=ws://localhost:8787/ws"     two players, local relay
    node dev/check.mjs                        every script on the site still parses


## Rules

- **Stay inside `games/<game>/`**, so the four branches never conflict.
- **Leave the old game's other files in place**: AneZ imports
  `games/anecrawler/net/`, and tests import more. Only the card's three files
  are replaced.
- **The card** follows `games/brainstorm-card/`: the engine loads when Play is
  pressed, and Close frees it. index.js needs the header as first child and a
  class ending in `-content`.
- **Saves**: Godot's go in `user://`, with a version number so that older ones
  keep loading. The site's localStorage holds players' old saves: leave it be.
- **`index.pck` under 3 MB**, because every build stays in the git history. Draw
  with code, shaders and particles, and make sounds in code. Everything is our
  own: no downloaded art, fonts or music.
- **English text**: the web build has no system fonts, and Godot's has no Chinese.
- **Compatibility renderer** (WebGL 2: no compute shaders or threads), 60 fps on
  a normal laptop, readable in the small card too. Sound needs a click first.
- **Code**: typed GDScript, small files by subject, rules apart from drawing so
  that tests can run them, comments only where something is not obvious.


## Multiplayer (AneCrawler, AneZ)

The relay in `server/` works for any game as it is (protocol: the comment at the
top of `server/server.js`). One player hosts and their browser runs the game; up
to three guests send inputs and draw what the host sends.

- `wss://anemois-game-server.onrender.com/ws`, or `ws://localhost:8787/ws` on
  localhost or when `?server=` says so. It sleeps when unused and takes up to a
  minute to wake, so show that.
- `WebSocketPeer`: `{"t":"host","game":"<name>","v":2}` opens a room,
  `{"t":"join","code":...,"v":2}` joins. Then the host sends `>ID text` and gets
  `.ID text`; a guest sends `^text` and gets `<text`.
- Send the game's version first and refuse politely when it differs.
- A guest's own character moves at once (prediction); others are drawn between
  two snapshots, about 20 a second.
- Everything also works alone.


## Starting and ending a run

A run that hits the usage limit stops in the middle, and Anemois wants to
continue that chat by hand instead of losing its work. So each run leaves a
marker with its start time (Taipei, from `date`) while it works:
`games/<game>/godot/RUNNING.md` for a worker, `games/anefk/godot/REVIEWING.md`
for the director.

**Start**: before anything else, a worker looks for its own marker, the director
for all five.

- *Older than 90 minutes*: that run was cut off. Pause all five schedules with
  `update_trigger` (`enabled: false`, found with tool search), leave the marker,
  and do nothing else. Tell Anemois which run was cut off and when it started,
  also as a push notification if the schedules were still on and there is a tool
  for it.
- *Younger*: that run may still be going, so end without doing any work. (For
  the director, a worker's young marker is normal.)
- *None*: push your marker, then begin.

**End**: the last push removes your marker, also when the order isn't finished.

**Continued by Anemois after a cut-off**: fetch, go on from where you stopped,
and end as always, whatever the time is.


## The two files that carry the work from run to run

Every chat starts fresh and reads both, so each line has to earn its place.
Rewrite them, don't add to them: drop what is finished, outdated, or already
clear from the code or `git log`.

**`PLAN.md`**, written only by the director, at most 60 lines: the game at its
best, what holds it back most, three or four orders with a "Done when" that
playing can check, how to work (advice to the worker, at most eight lines), what
is not for now, and the last five reviews.

**`NOTES.md`**, written only by the worker, at most 80 lines:

- *Anemois's wishes*: always kept.
- *For the director*: the order worked on, whether it is done and how you know,
  doubts, and what you disagree with.
- *The game now*: a few lines.
- *Traps*: what cost time and can't be seen in the code.
- *Learned from the web*: at most ten lines with links, only what changed the game.
