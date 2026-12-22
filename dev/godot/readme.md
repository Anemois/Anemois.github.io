# Godot games

AneFK, AneTD, AneCrawler and AneZ are being remade in Godot, each on its own
branch (`anefk-godot`, `anetd-godot`, `anecrawler-godot`, `anez-godot`), by
hourly Claude runs. Anemois reads the result and does every merge to main.
This folder is the same on all four branches, so that they merge cleanly:
change it only to fix something broken, and say so in the game's notes.


## Where things are

| path | what |
| --- | --- |
| `games/<game>/godot/` | the Godot project (source). `NOTES.md` in it is the memory between runs |
| `games/<game>/godot/test/run.gd` | the game's own tests: a `SceneTree` script, `push_error` + `quit(1)` on a failure |
| `games/<game>/web/` | the web build: `index.html` and `index.pck`, made by `kit.py build`, never edited by hand |
| `lib/godot/` | the engine all four games share (stock Godot 4.7.2 web build, no threads) |
| `games/<game>/<game>.html/.css/.js` | the game's card on the homepage. It opens the web build in an iframe |


## Commands

    python3 dev/godot/kit.py setup            get Godot 4.7.2 and the web template (seconds)
    python3 dev/godot/kit.py new <game>       start an empty project
    python3 dev/godot/kit.py check <game>     script errors, 10 s of the real game, then its tests
    python3 dev/godot/kit.py build <game>     check, then export
    node dev/godot/play.mjs <game> "wait 2; click 640 360; shot play"
                                              play the web build in a headless browser (steps: see the file)
    node dev/godot/play.mjs <game> "..." --card       the same, through its card on the homepage
    node dev/godot/play.mjs <game> "..." --tabs 2 --query "server=ws://localhost:8787/ws"
                                              two players and a local relay
    node dev/check.mjs                        every script on the site still parses


## Rules for a game

- **Stay inside `games/<game>/`** (plus this shared kit and `lib/godot/`, once).
  Never touch `index.js`, `server/`, other games or main: that is what keeps
  the four branches free of conflicts.
- **Leave the old game's other files where they are.** AneZ imports
  `games/anecrawler/net/`, and tests import some of the rest. Only the card's
  three files get replaced. Anemois decides about deleting.
- **Old saves stay untouched.** Never clear or overwrite the site's
  localStorage. Godot's own saves (`user://`) live in the browser's IndexedDB.
  Give the save a version number and keep loading older ones.
- **The card** follows `games/brainstorm-card/`: the engine loads only when
  Play is pressed, in an iframe, with a Close button that frees it. Give it the
  game's own look. The class ending in `-content` and the header as first child
  are needed by index.js (see the top `CLAUDE.md`).
- **Small builds.** Every build stays in the git history, so keep `index.pck`
  under 3 MB. Draw with code, shaders and particles, and make sounds in code
  (`AudioStreamWAV`/generator). No downloaded art, fonts or music, and nothing
  that copies another game's characters or assets.
- **English text only.** The web build has no system fonts, and Godot's built-in
  one has no Chinese.
- **Renderer** is Compatibility (WebGL 2): no compute shaders, no threads. It
  has to run at 60 fps on a normal laptop and be playable at 1280x720 as well
  as in the smaller card. Sound starts only after a click.
- **Code**: typed GDScript in small files by subject, game rules apart from
  drawing so that `test/run.gd` can test them, a short plain-English comment on
  anything not obvious, lowercase file names.


## Multiplayer (AneCrawler, AneZ)

The relay in `server/` already works for any game, so it needs no change (read
the comment at the top of `server/server.js`, and `games/anecrawler/net/` for
the old game's use of it). One player hosts and their browser runs the game; up
to three guests join with a room code, send inputs and draw what the host sends.

- Address: `wss://anemois-game-server.onrender.com/ws`, or
  `ws://localhost:8787/ws` when the page is on localhost or `?server=` says so
  (read the page's address with `JavaScriptBridge`). It sleeps when unused:
  waking it takes up to a minute, so show that.
- Connect with `WebSocketPeer`. `{"t":"host","game":"<name>","v":2}` opens a
  room and `{"t":"join","code":...,"v":2}` joins one. After that the host sends
  `>ID text` and gets `.ID text`; a guest sends `^text` and gets `<text`.
- Both browsers must run the same version: send it in the first message and
  refuse politely when it differs.
- A guest's own character moves at once on their screen (prediction), and the
  others are drawn between two snapshots. Keep snapshots small (20 a second).
- Everything also works alone, without the relay.
- Test each change to it with `--tabs 2`.


## A run

1. Read `games/<game>/godot/NOTES.md`, then play the current build and look at it.
2. Pick **one** goal for the hour: whatever makes the game most fun or most
   finished now. Fix anything broken first.
3. Build it, test it, play it. A half-done idea waits in the notes, not in the build.
4. Update the notes, commit, push.

The first runs matter most: get a small, complete, playable loop on the page
in the first one, then deepen it. After that, take turns between new things,
feel and looks (animation, sound, impact), balance, and cleaning up, so that no
run just piles on more. Every few runs, play from a fresh save as a newcomer:
is the first minute clear and fun?

**`NOTES.md`** stays under about 150 lines: the vision in a few sentences, what
exists, known problems, ideas for next, and a log with one line per run
(oldest lines get merged). Anything Anemois asked for goes under "Anemois's
wishes" and stays there.
