# Plan: the detective's office

The Deadlock tab, rewritten as one black and white 3D detective's office.
Written Dec 27, 2026. The coordinator picks one goal for each hourly run and
changes this plan; a run only updates the Status line of its own goal.

## What the owner asked for (Dec 27, their words)

"use the existing made structure as a basis, and rewrite the entire code [...]
we are in a black and white 3d space in an detectve office, and from the main
board we can access every big part of the website by moving to the mataerial
asccotiated in the office. One example is for player search, there is a blacked
out person on the board, i click and and the camera pans in 3d space to a folder
cabinet, where when you enter the name on the cabinet, it pulls out and there
are folders of the names yyou query, then if you click one it takes it out and
lays it on the table, which is the player info part"

## The idea

You stand in one room. The board on the wall is the menu. Each thing pinned on
it is a lead, and following a lead moves the camera to the object in the room
that holds that part of the site. You use the object the way a detective would,
and what you find ends up as a document in front of you, which you read.

| lead on the board | object in the room | what happens there | today's page |
| --- | --- | --- | --- |
| Blacked-out person | Filing cabinet | Type a name on the drawer's label, the drawer slides out with a folder per match, the folder you pick is laid open on the desk | players, player |
| Row of mugshots | Line-up wall with height lines | Heroes stand in win-rate order; the one you pick steps forward and their file goes to the desk | heroes, hero |
| Crime-scene photo | Film projector and screen | Recent matches are film reels; the reel you pick is threaded, and the match file goes to the desk | matches, match |
| Corner of a map | Map table under a hanging lamp | The strategy board, with pieces you move; a match plays on it along its timeline | board, a match's Board tab |
| Evidence tag | Evidence shelf | Items as tagged evidence bags, on shelves by type; the one you pick comes down with its record | items, item |
| Newspaper clipping | Telephone and wire machine | The pros' reports come in on the wire | pro |
| Wanted poster | Wall of wanted posters | The ladder by region, the top players on the biggest posters | leaderboard |
| Typed memo | Typewriter | Patch notes typed on the sheet in the machine | patches |

## Rules for every goal

- **The room is black and white.** Greys, hard light, deep shadow: blind slats
  across the wall, one desk lamp, a hanging lamp. The only colour is the stamp
  red of string, stamps and the marks that point at something in the data.
- **The room moves you, paper informs you.** Everything to read is real HTML
  on a sheet of paper, sharp, selectable and scrollable, never text baked into
  a 3D texture. A paper in the room and its HTML sheet line up when the camera
  arrives.
- **Moves are quick.** A camera move takes 0.7 to 1.2 seconds and an object's
  own animation at most 0.8. A click, a key or Escape finishes it at once, and
  a load runs during the move, not after it.
- **Every place has an address.** The current `#/...` addresses keep working.
  Opening one directly starts there with the document already out. Back returns
  the way you came: the folder closes, goes into its drawer, then the board.
- **It works without the room.** No WebGL: the same documents on a plain dark
  page with a list of the leads. Reduced motion: cuts instead of camera moves.
  Everything clickable is a real button or link with a label, reached by Tab.
- **It stays fast.** Draw only when something changes. The one exception is the air (goal 25):
  at most 30 frames a second, only while the tab is visible and nothing is open but the board, settling
  to nothing drawn after 20 s without input; its frames are counted apart (`airFrames`), so a check that
  the room is at rest still means nothing else moves. A machine drawing it under 10 a second stops it. Three.js is one pinned,
  tree-shaken file in `lib/` (about 140 KB gzipped, MIT licence kept). Objects
  and textures are made in code, with no downloaded models. At most 150 draw
  calls from any viewpoint, one shadow-casting light, pixel ratio capped at 2.
- **The facts don't change.** Every number, baseline and rule in `lessons.md`
  stays. A rewritten calculation gives the same result as the old one on the
  same input, checked by a test, unless the old one was wrong.

## How the code is laid out

The office is the Deadlock tab since goal 27a: its page is `deadlock/index.html`,
its code `deadlock/next/`. The old site stays whole at `deadlock/old.html`, linked
from nowhere, until 27b deletes it.

```
deadlock/index.html      the page
deadlock/next/
  app.js                 loading, addresses
  plain.js               the same documents without 3D
  data/                  API client, snapshot, search, stats (no DOM; runs in Node)
  match/                 match analysis, split by question (no DOM); analyse.js joins the answers
  papers/                one file per document: data in, HTML out (no 3D)
  office/room.js         renderer, places, draw-when-needed (shell.js the room, lights.js its light)
  office/camera.js       viewpoints and moves (room.js holds where each place is)
  office/stations/       one file per object: build, enter, leave, its animation
  office/paper.js        lines an HTML sheet up with a paper in the room
  css/                   one file per part
lib/three.js             the vendored build
dev/deadlock/office.mjs  the browser test: walks each path, takes pictures
```

A station knows nothing about statistics and a paper knows nothing about 3D;
`app.js` joins them. Rewrite each part from what the old file does, don't
copy it over. Files stay under about 400 lines. The hourly data job
(`compile.mjs`, `core.js`, `store.js`, `samples.js`) keeps its paths and output
until goal 27.

## Goals

One goal an hour, in this order. A goal is done only when everything after
"Done when" is true in the browser. `Status` is open, done (with the commit) or
half (with what is missing).

### The room

1. **An empty office you can look at.** The page, the vendored three.js, the
   room with board, desk and cabinet as well-shaped objects in real noir light,
   the no-WebGL page, and `office.mjs`. Done when: the first picture at 1440
   and 390 px reads at a glance as a detective's office, and nothing is drawn
   while nothing moves. Status: done (this commit)
2. **The camera walks between places.** Viewpoints for board, cabinet and desk,
   smooth moves, addresses, Back, Escape, skipping and reduced motion. Done
   when: every pair of viewpoints can be travelled, interrupted halfway and
   undone with Back. Status: done (this commit)
3. **The board is the menu.** All eight leads pinned as objects with string,
   hover light and labels. A lead whose station isn't built yet opens the
   current page. Done when: a newcomer can tell what each lead opens, with
   mouse, touch and keyboard. Status: done (this commit)
4. **Data underneath.** `data/` rewritten: client, snapshot loading, lookups,
   player search. Done when: a Node test shows the same results as the old code
   on the same input. Status: done (this commit)

### The cabinet (their example, the model for the rest)

5. **The drawer answers a name.** The blacked-out person leads to the cabinet;
   you type on the drawer's label and it slides out with a folder per match,
   name and rank on each tab. Covers no results, a failed call, a Steam id.
   Done when: board to a real result list works with the keyboard alone.
   Status: done (this commit)
6. **The folder goes to the desk.** The picked folder lifts out, travels and
   opens on the desk with the player's overview as a readable paper; Back puts
   it away. Done when: the whole path from board to player page and back
   matches the owner's description. Status: done (this commit)
7. **The player file, first half.** Overview, heroes and performance as sheets
   in the folder. Done when: every number of today's tabs is there. Status: done (this commit)
8. **The player file, second half.** Laning, analysis, economy and builds.
   Done when: as goal 7. Status: done (this commit)

### The line-up

9. **Heroes stand in line.** The wall with height lines, all heroes in
   win-rate order, rank filter, hero picked by name or click. Status: done
   (this commit)
10. **A hero's file: how to play it.** Steps forward, file to the desk: win
    rate, real builds with ids, skill order. Status: done (this commit)
11. **A hero's file: who and what against.** Items, matchups, partners, by
    rank. Status: done (this commit)

### The projector

12. **Reels of recent matches.** Pro and top matches as reels, hero filter,
    match id. Status: done
13. **The match file opens.** Reel threads, screen lights up, file to the desk:
    result, scoreboard, builds. Status: done
14. **Match analysis rewritten.** `match/` from `analysis.js`, split by
    question. Done when: identical findings on the 360 study matches.
    Status: done
15. **The review.** What decided it, mistakes, fights. Status: done
16. **Souls, lanes and deaths.** Economy, lanes at 9:00, time use, what killed
    them, the death map. Status: done (this commit)

### The map table

17. **A table with pieces.** The strategy board on the table: move heroes, pen,
    arrow, pin, erase, undo. Status: done
18. **A match plays on the table.** The timeline moves every piece, the dead
    and the fallen structures shown; times in the review lead here. Status: done (this commit)

### The rest of the room

19. **Evidence shelf.** Items as tagged bags by type and tier. Status: done (e086b20)
20. **An item's record.** The item's page. Status: done (this commit)
21. **The wire.** The pro page: groups, players, builds. Status: done (e2cf720, e95846c)
22. **Wanted.** The leaderboard by region. Status: done (this commit)
23. **The typewriter.** Patch notes. Status: done (Dec 28): the memo walks to a typing stand on the
    front wall; the newest patch is typed onto the sheet, the other 14 lean on a copy holder and feed in

### Finish

24. **Phones.** The whole room at 390 px by touch: framing, reading, typing,
    speed. Status: done (Dec 28): controls 40 px on touch (css/phone.css), the projector
    and the telephone in view, the ladder's foot clear of its switches, typing under a keyboard; `ONLY=phone`
25. **Air.** Film grain, dust in the lamp light, smoke, moving blind shadows,
    quiet sounds that start switched off. Status: done (Dec 28): `office/air.js` (dust, smoke, a passing car's
    light, grain and vignette over the canvas only), `office/sounds.js` (rain, drawer, reel, keys, wire, paper;
    the switch top right, remembered); the window's sky dimmed, the shelf's lamp narrower, the wanted posters
    above the rail; `ONLY=air`
26. **A cold look.** Someone who hasn't seen the code uses every path; the
    worst three findings get fixed. Status: done (Dec 28): findings in NOTES.md; fixed the line-up's head
    under the sound switch, projector names cut to a letter, red "accounts share this name" notes; also
    the two 390 px failures (wanted regions out of reach, wire strip too narrow)
27. **The swap.** Split in two:
    - **27a. The office is the tab.** `deadlock/` opens the office, every old
      address lands on the same content, the office needs none of the old
      site's code (only `core.js`, shared with the data job), and a browser
      without 3D gets the same documents on a plain page. Status: done (Dec 28)
    - **27a+. Open cases.** The files a visitor opened lately stand in a rack on the desk, seen and opened
      from the board; the drawer says how many files stand below; the page's title names what is open.
      Status: done (Dec 28), `ONLY=cases`
    - **27a++. The last small findings.** Findings 7 to 13 of the cold look: a phone gets a standing board
      that fills it, every lead and every bag's name reads without pointing, the rank line, DLNS and E6 say
      what they mean, the ladder's pager is one row, no 404 on a load. Status: done (Dec 28)
    - **27b. The old site goes.** Delete `old.html`, `next/index.html`, the old
      browser files, `deadlock/mapdata.js` and `ground.js`, and the tests that
      compare with them; move the data job (`core.js`, `store.js`, `samples.js`)
      to the new modules with the same files written; tidy the folder names.
      Status: open
