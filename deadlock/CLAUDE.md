# Deadlock stats pages

The Deadlock tab is a detective's office in Godot. `index.html` is the page, its code
is in `next/`: the board on the wall is the menu, what you read is real HTML, and behind it a
Godot room (`godot/`) moves the camera to an object. Read `lessons.md` in this folder before
changing anything here, and the section "Look" of `.claude-auto/PLAN.md` before any drawing.

Two older versions are gone: a flat stats site and a three.js office (both are whole at commit 6b9b292). What they said is recorded in
`dev/deadlock/was/`, and checks hold this page's numbers against it.

## Where things are

| file | what |
| --- | --- |
| `index.html`, `next/app.js` | The page and its start: the first paper, then the room. |
| `next/plain.js` | Every address without the room: which paper or object shows it, Back and Escape. All of it works before the room is there, or without it (`?nogl`, no WebGL, Save-Data). |
| `next/address.js` | Addresses (`#/hero/lash?rank=high`): the place, the file and the search they name, and where one step up leads. |
| `next/kinds.js`, `next/parts.js` | The four kinds of file (player, hero, match, item), each a script that comes when it is needed. |
| `pack/` | What the page really loads: `next/` in a few files each, made by `dev/deadlock/pack.mjs`. |
| `next/first.js`, `next/casefile.js` | The numbers, for every room: `first.js` asks for the address's files before the other scripts are in, `casefile.js` gives each screen a view of its own files and holds the API client. |
| `next/data/cases.js` | The files a visitor opened lately, under the board (`dl-recent-cases` in localStorage, the flat site's own list). |
| `next/cabinet.js`, `next/desk.js`, `next/pages.js`, `next/lay.js` | The Godot room's filing cabinet (the player search) and its desk (every open file), a file's two pages and its tabs, and how paper is laid on the room. |
| `next/papers/case.js`, `next/css/case.css`, `next/css/casefiles.css` | An open file: what every file is written with, and its style. The four kinds: `next/papers/file/case.js` (player), `hero/case.js`, `match/case.js`, `itemcase.js`; `buildcase.js`: builds that win, for the hero's (`copies`) and the player's (`builds`). |
| `next/papers/sheets/`, `next/css/casesheets.css` | The player's six other sheets in the new look, a script of their own (`all.js`, "sheets" in `pack/`). |
| `next/matchcase.js`, `next/matchdesk.js` | A match's file: `matchcase.js` gives `matchdesk.js` its paper. |
| `next/papers/match/sheets/`, `next/css/matchsheets.css` | A match's six other sheets in the new look: script ("matchsheets" in `pack/`) and style (`matchStyle`) of their own, brought once one is opened or the first sheet is whole. `next/papers/match/words.js`: what both looks say alike. |
| `next/clues.js` | The leads on the Godot room's board: what is true this hour, and where the board is on a walk. |
| `next/lineup.js`, `next/papers/heroes/line.js`, `next/css/lineup.css` | The line-up of `index.html` (the heroes), a script of its own ("lineup" in `pack/`). |
| `next/reels.js`, `next/papers/matches/film.js`, `next/css/reels.css` | The match projector of `index.html`, a script of its own ("reels" in `pack/`). |
| `next/table.js`, `next/mapsheet.js`, `next/papers/plan.js`, `next/papers/mapsheet.js`, `next/css/plan.css` | The map table of `index.html`, a script of its own ("table" in `pack/`). `mapsheet.js` is the map with heroes, lines and structures and knows nothing of plans: a match that plays there uses it too. |
| `next/matchplay.js`, `next/papers/matchplay.js`, `next/match/play.js`, `next/crowd.js`, `next/css/matchplay.css` | A match on that table (its file's Board), in the table's script ("table" in `pack/`). `ontable.js`: what both pages of the table share. |
| `next/shelf.js`, `next/data/shelf.js`, `next/papers/shelf.js`, `next/css/rack.css` | The item shelf of `index.html`, a script of its own ("shelf" in `pack/`). |
| `next/ladder.js`, `next/data/ladder.js`, `next/papers/ladder.js`, `next/css/ladder.css` | The wanted wall of `index.html` (the leaderboard), a script of its own ("ladder" in `pack/`). |
| `next/report.js`, `next/papers/report.js`, `next/css/report.css` | The pros' report of `index.html`, a script of its own ("report" in `pack/`). |
| `next/notes.js`, `next/data/patchnotes.js`, `next/papers/notes.js`, `next/css/notes.css` | The patch notes of `index.html`, a script of their own ("notes" in `pack/`). |
| `next/title.js` | The page's title. |
| `next/data/` | Everything worked out from the API and the snapshot. No DOM, runs in Node. |
| `next/match/` | The match analysis, split by question; `analyse.js` joins it. No DOM. |
| `next/papers/` | Data in, HTML out. No 3D. |
| `next/air.js`, `next/sounds.js` | Dust, a passing car and the sounds' switch at the board of `index.html`, and the sounds: two scripts that come last ("air", "sound" in `pack/`). |
| `next/css/papers.css`, `next/css/touch.css` | What no object of the room shows, in the new look (the way back, the search without its cabinet, the full lists), and what a finger needs. Both in `index.html` itself (`godot.css`). |
| `next/css/` | One file per part; `phone.css` and `plain.css` last. `stations.css`: what several objects of the Godot room share, in the page's own style. Each object's own style travels in its script (`with` in `pack.mjs`), its small pictures in the style; `room.css` is all of them together, for `?src`. `godot.css`: the board and the desk. |
| `godot/`, `web/`, `engine/` | The Godot project, what is exported from it, and our own small engine: see "The Godot room". |
| `core.js`, `compile.mjs`, `store.js`, `samples.js`, `files.js`, `answers.js`, `hourly.mjs` | The hourly data job. `core.js` is also what the office shares with it. |
| `dlns-players.json` | The Deadlock Night Shift Steam accounts. |
| `player.html`, `godot.html`, `next/index.html` | Only forward old links. |

In `next/data/`: `oldlinks.js` turns addresses only the flat site knew into
today's; `dossier.js` asks for one player and keeps them (`playerask.js` words the
questions, `playerfile.js` says which sheet reads what, `filestate.js` words the address); `matches.js` the same for one match, kept for good; `scores.js`, `playerform.js` and `playerbuild.js` hold a player's
numbers; `orders.js` the same-order buy times and `BALANCE_PATCH` (move it with
each balance patch); `itemtags.js` the marks on items; `mapdata.js` is generated
by `dev/deadlock/mapbuild.mjs`; `v2.js` cuts the snapshot, and the answers
`answers.js` asked in advance, into one small file per screen and reads them back; `names.js` says which screen
reads which; `db.js` fetches and stores them, and has the stores of IndexedDB `deadlock`
(a new store or index needs a higher `BASE`).
The picks and shapes stay in `next/data/`, one function for page and job: change them there.

- Filters and sorting are links in the address (`?tab=`, `?p=`, `?hero=`),
  so papers stay plain functions. A new form of address must keep the old ones
  working: add it to `dev/deadlock/addresses.mjs`, which lists every
  link that ever worked (`ONLY=addresses` of `godot.mjs` opens them all).
- `modeOf` in `next/data/playerfile.js` sorts games into Ranked, Standard and Street
  Brawl. Street Brawl is scored against brawl players of all ranks, because
  those games have no badge.

## The packed files

A visitor gets `pack/`, not `next/`: at most six files and 130 KB before the first paper.
**After any change in `next/` run `node dev/deadlock/pack.mjs`**; `dev/check.mjs`
fails until then, and after a merge that touched `next/` on both sides. `?src`
opens the sources unpacked.

- Every file is named by its content and `index.html` names them, so a stored
  page never runs scripts of two versions. When a script it names is gone,
  `renew` in `index.html` opens the page again, once (`dev/deadlock/update.mjs`).
- The start holds what several parts share. Before you import something large
  into `plain.js`, `casefile.js` or `kinds.js`, look at the sizes `pack.mjs`
  prints (`MODULES=1` says what is in each file): one import can pull the
  match analysis into the start. That is why `data/matchaddress.js` stands
  apart from `matchfile.js`.
- A new page part needs a line in `PARTS` of `pack.mjs`.
- `index.html` holds its own style (`page-style`), without the rules that nothing on it uses (`dev/deadlock/unused.mjs` goes by the words in its scripts;
  `UNUSED=1` lists what went). It understands a class put together from its beginning (`tone-${x}`); put together any other way, its rules are lost.

## The Godot room

`index.html` is the board on the wall as the menu, and the plain page's papers, with the room of `godot/` behind them. `next/engine.js` fetches and starts our own small engine
(`engine/`, made by `dev/deadlock/engine/build.sh`), `next/bridge.js` and `godot/bridge.gd` are the two ends of the line between page and room.

- **How the room starts, and what it may not do.** The first picture has to be the right one: the page tells the room where to stand and what is there before anything is drawn (`open()` in
  `bridge.gd`, `begin` in `bridge.js`), as every other place first costs a second set of shaders. The first WebGL of a page takes the browser 0.05 to 0.35 s, so nothing may ask for it before the
  first paper is typed (`hasWebGL` in `app.js`). A repeat visit takes the engine from the browser's own store at once (`dl-engine`) and the read pictures from `dl-room-2` (Cache API, `engine.js`).
  `Cabinet`, `Lineup`, `Projector` and `Desk` have no script in `room.tscn`: `_late` in `main.gd` reads it when it is needed, or right after the first picture (scripts are read slowly there). The page's worker makes
  the room's pictures ready, with their smaller copies (`points` in `engine.js`, `squares` in `look.gd`).
  `ONLY=where node dev/deadlock/godot.mjs` shows where the time goes (`HASH=`, `LINES=`, `PROFILE=`).
- **The engine lacks what the room never used** (`dev/deadlock/engine/trim.py`, `office.classes.json`): no text in the room, no animation players, particles or sky, and no methods for scripts on
  many classes. The browser's console names what is missing ("nonexistent function"); `room.py check` runs the whole Godot and doesn't. Then take the class off the list and run `build.sh`.
- **What stands still has its light painted on.** `dev/deadlock/office3d/` puts it together (`things.py`), lights it (`lights.py`)
  and works the light out once (`bake.py`, Blender as a Python package): `python3 dev/deadlock/room.py light draft`
  takes a minute and is grainy, `room.py light` is the real one (13 minutes on 4 cores: look at a draft first). It writes `godot/room/still.scn`, `web/light.webp` and
  `web/skins.webp`; never edit those. All of it shares `look/still.gdshader`; a new thing is a function in `things.py`, about one
  draw call a piece. The page unpacks the two pictures (`engine.js`), as our engine can't read .webp.
- **Its surfaces and furniture are scans** (`scans.py`, fetched by `assets.py`, listed in `ASSETS.md`), never drawn. A surface repeats and holds only how
  much lighter or darker than its middle a point is; a model has its own picture in a layer and is cut down by `Room.model` (a thousand triangles
  are about 24 KB of the room). Bumps and creases are painted into both. What is looked at from near (a desk's top) gets a surface instead of the model's coarse picture (`other=`).
  A lamp's light starts under its glass, which would hold it back. The order of the layers (`skins.NAMES`) is also in `still.gdshader` (`MODELS`, `CARDS`).
- **The board is a page first.** The room only has the empty linen board; its eight leads are the page's own (`papers/clues.js`,
  `css/board.css`), written into the page before any script. `next/boardplan.js` says how large the board is and how it is looked at: the
  page, the model (`things.py`) and the room's place `board` (held to it by `test/run.gd`) all go by it. `--u` in `board.css` is a hundredth of a metre there. `web/still-wide.webp` and
  `still-tall.webp` are the room's own picture of it, shown until the room is there, or for good without 3D. It works because the
  eye looks straight on from one spot: another window size is only another scale. Keep it so.
- Two boards hang there in turn, `Still/Wide` and `Still/Tall` (a window higher than wide). On a walk `room/board.gd` tells where the board is with every picture, and
  `next/clues.js` lays the whole of it there, so the leads stay pinned; at rest it is flat again. Pointing at a lead is the page's alone and wakes no engine.
- **What the leads say is true this hour**: `data/boardnews.js` (who wins, the newest pro match, the ladder's first, the newest patch) travels in
  `v2/index.json`, 0.1 KB, so the board asks for nothing extra. Heroes and faces come from the game's art, the small leads from one sheet, `web/leads.webp`
  (`dev/deadlock/boardart.py`), all after what can be read, each into a place that was free from the start.
- `css/godot.css` (look, board, desk) is written into `index.html` itself; only the typeface is a file.
- After a change to the board, in this order: `room.py light` (only if something still moved), `room.py build`, `pack.mjs`,
  `ONLY=still node dev/deadlock/godot.mjs`, `pack.mjs`. `check.mjs` says what was forgotten.
- **An object that shows a page itself** (`next/cabinet.js` with `godot/stations/cabinet/`, the first one): `plain.js` lends it
  the page's address (`lend`), so its paper isn't typed while the room is there, and comes back if the room goes. The room moves
  things and says with every picture where they lie (`papers`: four corners each, as shares of the window); `next/lay.js` bends
  the HTML onto them. Text has a size of its own, 1600 px a metre, never one worked out from the window. What is covered
  is told as `[]`, as HTML would lie over whatever covers it.
- **The cabinet** is looked at straight on, so the name typed on its card stands level and large. With the drawer out the card is a plain field at the window's
  upper edge (`.cab-card.up`; it flies there, `layCard` in `cabinet.js`), over one row of folders, a name to each: a list is read down, never in a zigzag. A tab is seen from above
  and looks a quarter lower than it is, so its measures in `css/cabinet.css` are that much lower too: give the letters their shape back when the eye (`drawer` in `room.tscn`) or `LEAN` changes.
  A name is told as laid only once no folder before it covers its lines (`_seen`). The badges are one row, `web/ranks.webp` (`boardart.py`); the games of 30 days tell namesakes without a rank apart.
- **The cabinet's drawer** is modelled twice over: its front shut, with the room, and the box behind it pulled out (group `open` in
  `bake.py`), each lit as it is seen. The folders have no painted light (`stations/cabinet/folder.gdshader`). New parts
  go last in `things.py`: `shapes.chance` gives every part its place on its skin in turn, and one more in the middle changes all after it.
  `beam` in `still.gdshader` is a lamp that is on only for whoever stands there, so the home view stays as it is.
- **An open file lies on the desk** (`next/desk.js`, `godot/stations/desk/`), and there the page leads: `css/desk.css` says where the
  two pages lie, the page tells the room (`open`, `spots`), and the room opens its folder right under them. So the paper is flat and
  sharp, is there before the room is, and doesn't move when the room comes. Only on the way is it bent onto the folder (`carried`), from
  the moment the cover is off it; if the room stalls it is there after 1.7 s. The eye looks straight down there: keep it so.
  In hand it is drawn over everything (`nearer` in `case.gdshader`), so it never cuts through a bottle or the drawer.
  One folder node does it all: taken from its place in the drawer (`cabinet.gd` `lend`), from where a hero, an item or a player stands on a wall
  (`shelf.gd` `lend`) or from under the arm, and put back (`shut`, then `picked` of `file`, or `stood`). A later station that keeps files
  gives it a node to come from in the same way. `wait` in `go` holds the camera back until the station has shown what begins. A tab or filter replaces the address, so Back puts the file away.
- **An open file is two pages with its tabs on top** (`next/pages.js`). A kind types one text: `whole(kind, left, right, own)` in `papers/case.js`. The left page (`.case.left`) says who the file is about and the answer, and stays there while the
  tabs turn the right one; `pages.js` moves it to the inside of the cover and the tabs over the right page's edge. Where the window has space for one page alone (`ALONE` there, the same widths in `css/desk.css`, `plain.css` and `case.css`) it stays on
  the sheet: its head (`top`), the filters, then the rest, and on a sheet that isn't its own (`own`) the head alone. So never ask `.folder-sheet` for the heading or the large number: ask `.pl-file`. What a sheet says that the left page has already is in `.alone`.
  The other pieces every kind uses: `head`, `tabs`, `filters`, `lead`, `scale`, `figures`, `ups`, `bars`, `columns`, `more`. In here red is only the typical player and what is chosen; below typical or lost is the weaker ink. The older look
  (`papers/file/file.js` and the sheets it names, `hero/file.js`, `hero/card.js`, `item.js`, `overview.js`) is read by the checks alone, which hold its numbers against the recording.
  The first screen of a player is in the player's script; the other sheets come once it is whole, or at once where the address names a tab (`bring` in `playerdesk.js`). A match does the same (`bring` in `matchdesk.js`).
- **The Builds sheet** needs nothing but the games: opened directly it has a question of its own beside the first ones (`bought`: the newest 50 games with their buys, 100 where the filters look further back, `readsAll`), and `buysToCome` (`playerfile.js`) says when it may show. Others'
  times for the same build are a dozen slow lookups a hero, so only a press asks for them (`timing=<hero>` in the address, `sameBuild` in `playerextra.js`); they stay with the player for the day. Never let a first answer wait for `item-stats`. A sheet whose newer game is still on its way stays as it is (`state.sheet` in `playerdesk.js`).
- **A match's left page** has the lead in souls and what fell over one clock (`graph` in `match/case.js`), both teams on one scale and the lanes at 9:00; the right one every player, by souls, as the score comes later and nobody is to move then.
- **A hero's left page** says whether they win (rate, by rank, four weeks, good and bad against), its rank is chosen in the line under the name. The right one shows how they are played: the pros' items on a clock
  (`clock` in `hero/case.js`: a row for each kind, each item as near to its minute as it can stand without touching the next, on two lines where one would push them too far), the skill order, and builds to copy. One page alone shows how they are played first, by `order` in `casefiles.css`.
- **A match's sheets** each open on one large answer; the winner is dark ink, the loser pale, red only for even, usual and who is picked. "Then took" names only what fell after the
  fight began (`turned`, `turnWords`).
- **Bars** (`scale` in `papers/case.js`): a score from 0 to 100 starts at the left; a win rate, or anything else around an even middle, grows from the red line (`even`, `evenly`, `onRates`), with the scale's ends named; an amount with nothing to hold it
  against has no line (`mark` empty). `more` folds a row's story under it, `cls: "long"`, `"broad"` or `"wide"` puts the bar under its words on a phone. The other pieces: `pairs` (wins beside losses), `columns` (time, places), `words` (an answer that is no number).
- A class of a room's object (`css/cabinet.css`) must name its object: a bare `.up` there once put a magnifying glass on every good number.
- **Items** are shown as the shop draws them, from `web/items/<slug>.webp` (`goods`, `shelf`; `inShop` for an older sheet). After a patch with new items: `python3 dev/deadlock/boardart.py items`;
  until then a new one shows the game's small white mark.
- A match's first screen says "then took" only of what fell after the fight it names (`turned` in `match/case.js`), and "Decided" only where the analysis is sure, else "Largest swing".
- **The left page** is laid on the board as large as the board is by then (`_lay` in `desk.gd`), so it never sticks out on the way.
- **The line-up** (`next/lineup.js`, `next/papers/heroes/line.js`, `next/css/lineup.css`) is a page first too (`lineup` in `plain.js`): all heroes on five stone steps, a tier on each (`stepsOf`; S+ stands with S), the best
  the largest and the best lit. In the room it stands before the item shelf's wall (`ROOMS` in `bridge.js`: two pages, one place, no walk between them), so the room needs nothing of its own for it. All five are in one window where that leaves the heroes
  large enough: the style says how high a hero and the stone are beside the others (`--b`, `--h`), `measure` how large that is drawn. A tier too long for one line has two; on a phone a line is always full and the page slides. The red line stands before the first who loses more
  than they win. Every hero's picture stays with them, and another rank lets them walk to their new place (one file has all ranks). The stone is a strip of `web/lineup.webp` (`boardart.py steps`). `takes` says which addresses stay a paper (the full list).
- **Where each of a crowd stands goes to a shader as a list of uniforms**: our web engine garbles a MultiMesh whose places or visible count change after its first picture. (The room's old line-up, `godot/stations/lineup/`, did it so; no page goes there any more.)
- **The match projector** (`next/reels.js`, `godot/stations/projector/`) is a page first: `plain.js` lends it `#/matches` from the start (`film`), with a room or without, and its light is
  then a gradient. The page leads: `css/reels.css` says where the picture is, `screen` tells the room, and the room throws its light right under it, while its own lamps go down
  (`picture`, `shown` in `still.gdshader`: the wall itself is lit, no screen hangs there). At rest the film is flat and slides like any list; only on a walk it is bent (`.bent`). A match picked is told
  as `thread`: the light closes in on its row in 0.28 s, the reels turn, and the folder comes up before it (`reel` in `open` and `shut`).
  The machine stands at the window's right edge, only where a window has space beside the film (`BESIDE` in `reels.js`, the same words in `reels.css`); its light is painted on (`office3d/projector.py`, `room.py projector`).
- **The map table** (`next/table.js`, `godot/stations/table/`) is a page first as well (`early` in `plain.js` makes both): map, heroes and lines are HTML and SVG, so a hero is under the hand with
  the very next picture and no engine wakes. The page says where the map lies (`map`), the room narrows its lamp to it (`narrowed` in `still.gdshader`) and tells on a walk where it is. The eye looks straight down; `watched` on its
  place keeps the eyes on the map on the way there. What moves is moved by `transform` alone: no transition, no shadow or style worked out anew while it is in the hand.
- **The map itself** is `web/map.svg`, traced from the game's own small map with its lanes (`python3 dev/deadlock/boardart.py map`), in the measures of `data/mapdata.js`, so anything placed by that data lies right on it at any size.
- **A match on the map table** (`next/matchplay.js`) is worked out from the second alone (`draw(t)`): any second costs the same (2 ms), and what is written changes only with the second. `plain.js` leads there
  (`played`), as its address belongs to a file and not to a station; `matchdesk.js` hands over the match (`boards.open`) and the file's own words on what decided it (`story`). `motionOf` (`match/play.js`) says where everyone is
  between two samples: a straight line over gaps of 3 s at most, none over a jump of 60 m in a second, faint for 10 s after someone was last seen, then "Not seen". `boardAt` stays the one that counts.
- **A crowd comes apart** in `crowd.js`: each team draws back to its own base's side, then all make room, with a line to where they stand (`aside` in `mapsheet.js`). While it plays it starts from the last picture's places, so nobody
  jumps; a second gone to starts from anew, so it always looks the same. The plan doesn't use it: a hero in the hand has to stay there.
- The timeline has the winner over the line, as the file's first screen, and light and dark for the teams, as the map. Red there is only the stretch that decided it. The second goes into the address once the hand rests (`keep`): browsers count how often it is written.
- A plan is kept as ever (`data/plan.js`, `dl-board-v1`). New is only `off: 1` for a hero beside the map; the older boards don't know it and show them in their row.
- For a finger: `phone.css` makes every button 40 px high with `!important` (a piece on the map has to undo that, or it isn't where it stands), and the browser drops a click that comes right after a pull, so a tool is taken on `pointerdown`.
- **Many heroes at once** come from `web/heroes/<slug>.avif` (2.6 KB each, the game's own are 54; the page falls back to those, as for a browser without AVIF); a large one from `web/heroes/large/` (12 KB, as wide as the game's). After a new hero: `python3 dev/deadlock/boardart.py heroes`; until then the page takes the game's picture.
- **The item shelf** (`next/shelf.js`, `godot/stations/shelf/`) is a page first too (`rack` in `plain.js`). Shelves, stones and items are HTML, so a shelf slides under a finger by the browser's own scrolling and wakes no engine; the steel and
  the stone are two photographs of scanned surfaces (`office3d/shelf.py`, `python3 dev/deadlock/room.py shelf`, half a minute: `web/shelf-*.webp`, then `pack.mjs`, as they travel in the style), the wall is the room's. It tells the room where the shelves are (`rack`) and is told on a walk where they are to be seen; the folder comes from
  where the picked item stands (`item`, `stood` in `open` and `shut`).
- **What stands there** is `rackOf` (`data/shelf.js`): one price with a shelf for each type (no price in the address: 6,400), or one type with a shelf for each price; a shelf's name leads from one to the other. Never sort or measure items of two prices against each other: the team that is
  ahead can afford more, so dearer items always look better. The red line is as high on all shelves of one price, and a point of win rate is as high everywhere (`spanOf`). Everything hangs on a shelf's height, set in one place (`measure`).
- **The wanted wall** (`next/ladder.js`) is a page first too (`ladder` in `plain.js`): three stones, a list, all of it HTML. The room has the wall with the window's light behind it and tells on a walk where it is to be seen (`wall`); `shelf.gd` does that
  for both, as the nodes `Shelf` and `Wanted`. A player's folder comes from where they stand (`wanted`, `stood` in `open` and `shut`). `ontable.js` has the page's side of it.
- Two players may share a rank, so a row is known by its place (`data-n`), never by its rank. Rows are 54 px high everywhere (`ROW`, `--row`): that is how another region keeps the place, and which pictures are in view. Those in view are
  written first, the others 120 at a time (`more`); the space they will take is `--left` in an `::after`, as padding would stretch the list itself.
- **Whose name it is**: a name is all the ladder gives, and nearly every second one belongs to several accounts. `wantedRow` takes the only account, or the only one that is a pro's; else the row says how many have the name and leads to the search for it. Where the ladder names
  no heroes, a pro's most played are shown, and the hourly job asks for the three most played of 30 days for the first 30 of a region (`nameHeroes` in `answers.js`).
- Names come in every script and some draw nothing at all (`blank`): write one with `<bdi>`, never by its length alone (`length` in `data/ladder.js` knows wide letters). `wanted` in `godot.mjs` has the worst of them.
- **The pros' report** (`next/report.js`) and **the patch notes** (`next/notes.js`) are pages first too (`report`, `notes` in `plain.js`), and the room's nodes `Report` and `Notes` are `shelf.gd` again. The stones are measured from the pros' own average, never from 50%: pros win more than
  half of their games. A group is one file with its three times and the builds over all heroes; a hero's builds are in the hero's file. Whoever is chosen is always scrolled into view.
- **Patch notes come from `/v2/patches`**: Steam's news whole (the 10 newest) and the forum's cards, which end after about 500 letters (`cut`). `/v1/patches` has only the cards, so never go back to it. `answers.js` keeps Steam's older posts, as the feed forgets them. A patch of more than 60 lines has
  them in `patch/<time>` (`LONG` in `data/patches.js`), and the list only their number. The newest patch is the newest that changes something (`firstOf`): news is in the list and never opened by itself. `sortPatch` (`data/patchnotes.js`) says whom a line is about; what it can't place stands under "the rest", never left out.
- Only a patch's name is typed, in space it has from the start, with every line there already: nobody waits for a text.
- With `?src`, `css/room.css` is asked for through `objectStyles` (`styles.js`); packed, there is nothing to ask for.
- **Part of a scan in a surface of ours**: `Room.piece_of` takes some of a model's shape and puts every point where it is told, so its middle can be drawn out (`fitting` in `things.py`: one
  brass pull for a wide card and for small ones). It is sharp from near, where a model's own small picture isn't.
- **What moves** is a node of its own under `room.tscn` with an ordinary material, on layer 2: the lamps under `Lamps` shine only there, as
  strong as the painted light. Take its still twin out of `things.py` (a drawer that opens) and make the light again.
- A place is a `Place` marker under `Places`: where the thing stands, and what has to
  fit on a wide and a tall screen. `test/run.gd` walks from every place to every other and fails on a jump or a walk through furniture
  (`SOLID`).
- `ONLY=pictures node dev/deadlock/godot.mjs` photographs the bare room from every place (`AT=`, `SIZES=`, `WALKS=desk-shelf`).
- This renderer takes a shader's colours as a screen has them, not linear, and `Air` in `room.tscn` brightens them (1.7): a photograph has to be darkened again.
- After any change in `godot/`: `python3 dev/deadlock/room.py check`. Once a goal: `room.py build`, then `pack.mjs`;
  `dev/check.mjs` fails until then. Then the stills (above) and `node dev/deadlock/godot.mjs`.
- Look at anything that moves in the browser too: what `check` runs is another engine, and it draws nothing.
- The engine has no physics, navigation or large interface nodes: a script that names one passes `check` and
  fails in the browser.
- **The room at rest** (`next/air.js`): only at the board, for 20 s after the last sign of a visitor, never with reduced motion. The dust is the page's (a few dots moved by the browser alone, beside the board, so the engine sleeps); a car
  wakes the engine for 3.4 s (`car`; `pass_by` in `room.gd`, worked out in `still.gdshader` from where its lights are and the blinds' gaps) and never lights the linen, as one reads there. Nothing of it is asked for before the room, or the
  paper, is there. The browser tests leave it out unless they ask (`air: true` in `visit`), as it would count as pictures.
- **Sounds** are made in code (`next/sounds.js` with `lib/sound.js`), so there is no file and no licence. Nothing is fetched or started before the switch is pressed; the choice is `dl-office-sound`. Loudness was set by
  measuring (rain -33 dB at the window, the rest -28 to -35): nobody has listened to them here.
- **A small phone** (`smallPhone` in `app.js`: 4 GB or less, or a small old screen where the browser doesn't say) gets the room only by a tap. Until then it sees the papers, so those have to look right without the room.
- **Marks that lie close together**: `data-near="x"` (or `"xy"`) on what holds them, and a press beside them opens the nearest (`plain.js`).
- The engine draws at most two points a pixel (one word in `engine/index.js`, put there by `build.sh` too).
- **The loop stands still unless something moves.** Godot draws only what changed; ten loops without a picture or a
  running tween, and the room says `still` and the page stops it. Move things with tweens, not in `_process` with pauses. A
  shader that reads `TIME` or a running particle node keeps it awake for good.
- Whatever starts a move from the page is a message, as only that (or another window size) wakes the loop.
- The papers never wait: the engine is fetched after the first paper and started once the file is all in.

## Where the data comes from

- **Live in the browser**, from api.deadlock-api.com (any site may call it):
  matches and players. A player comes in two waves and stays in the browser: a sheet that reads
  something new names it in `READS` (`playerfile.js`) and `ASK` (`playerask.js`), with only the
  fields it reads. A match is kept for good, cut to what is read: a new field needs its name in
  `matches.js` and a higher `VERSION` there.
- **Everything else** comes from the small files (`v2/`) on the `deadlock-data`
  branch, read through raw.githubusercontent.com. The page uses them whatever their
  age, says how old they are (`next/asof.js`), and never compiles anything itself.
- A room asks `caseFile.see(NEEDS.<screen>)` for `{S, L, t, status}`, or `load` to
  wait for it. `S` has the snapshot's shape but holds only that screen's files: a
  number another screen needs must be added to its `NEEDS`. `undefined` for an answer
  of the hourly job means "not asked yet": ask the API (`caseFile.soon`; typical players:
  `caseFile.typical`). Without `v2/` the view holds
  the whole `snapshot.json`, so both must work.
- `.github/workflows/deadlock-data.yml` runs `compile.mjs` and force-pushes
  `snapshot.json`, `pro/` (90 days, one file per week), `samples/` (a few
  whole real matches) and `v2/` (the small files; `v2/index.json` names them) to
  that branch. A new folder has to be in both its restore and its publish step.
- GitHub's own schedule skips hours, so each run starts the next one after the
  wait timer of the repository's environment `hourly` (55 minutes). The rules
  that keep it from running in circles are in `hourly.mjs`: don't loosen one
  without `node dev/deadlock/hourly.mjs`. Without the timer only the schedule
  is left. `dev/deadlock/dispatch.mjs` still starts a run by hand.

## Testing

```
node dev/deadlock/smoke.mjs             after every change: the data job, and the analysis on matches whose story is known
node dev/deadlock/data.mjs              after any change in next/data or next/papers
node dev/deadlock/files.mjs [snapshot]  after any change to the snapshot, v2.js or a paper that reads a new number
node dev/deadlock/db.mjs                after any change to next/data/db.js or names.js
node dev/deadlock/dossier.mjs           after any change to dossier.js or playerask.js
node dev/deadlock/matches.mjs           after any change to matches.js
FILES=<folder> node dev/deadlock/pages.mjs   after any change in how a screen gets its numbers: every screen from the small files and from snapshot.json (record.mjs fills the folder)
node dev/deadlock/answers.mjs           after any change to answers.js, or to what a page asks the API that the job asks too
node dev/deadlock/hourly.mjs            after any change to the data job's timing or its workflow file
node dev/deadlock/analysis.mjs          after any change in next/match, matches.js or matchfile.js; a rule changed on purpose: RECORD=1
node dev/deadlock/real.mjs [folder]     after any analysis change: real sample matches
node dev/deadlock/study.mjs <folder>    before keeping an analysis rule: winners against losers
node dev/deadlock/speed.mjs             after any change in what is fetched: requests, bytes, files and seconds a screen
ONLY=<part> node dev/deadlock/godot.mjs   after any change to index.html, godot/, bridge.js or engine.js, one part at a time; ONLY=addresses: every old link
node dev/deadlock/update.mjs            after any change to index.html, parts.js, kinds.js or pack.mjs: a stored page meets a new version
```

`dev/readme.md` has the setup and the other tools.

## Notes

- `lessons.md`: what the owner needs, and the rules learned so far.
- `.claude-auto/knowledge/`: where each analysis rule comes from, and the
  match data's field list (`match-data.md`).
- `.claude-auto/NOTES.md`: the run environment and Claude's running log.
