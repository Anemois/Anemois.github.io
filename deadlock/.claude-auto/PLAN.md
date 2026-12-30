# Plan: the detective's office in Godot, fast first

Written Dec 28, 2026. It replaces the three.js office's plan (`git show 01086d9:deadlock/.claude-auto/PLAN.md`).
The coordinator picks one goal for each hourly run and changes this plan; a run only updates the Status of
its own goal.

## What the owner asked for (their words)

Dec 28: "redesign it in godot and go for efficiency as a TOP PRIORITY escpecially database design, i want data
pulling to be very efficient its really slow now."

Dec 27, still standing: "we are in a black and white 3d space in an detectve office, and from the main board we
can access every big part of the website by moving to the mataerial asccotiated in the office. One example is for
player search, there is a blacked out person on the board, i click and and the camera pans in 3d space to a
folder cabinet, where when you enter the name on the cabinet, it pulls out and there are folders of the names
yyou query, then if you click one it takes it out and lays it on the table, which is the player info part"

Dec 29, on the office as goals 9 to 13 had built it: "to be honest your desgins look kinda bad. can you redesign completely now with
resources from godot? esccpecially the heroes part, the herpoes over their face is bad, it should just be the heroes at that point", and
"so redesign and for every job, make it consider visual design principles, clarity for information and smoothness and efficiency".

When speed and looks pull apart, speed wins.

## Why it is slow today (measured Dec 28)

`node dev/deadlock/speed.mjs`: real answers, recorded in a US data centre and played back with the time each took.
"In a row" is how many had to wait for an earlier one. The 3D room is left out. From Taiwan each request in a row
adds the distance once more, so real visits are probably slower than this.

| screen, first visit | requests | in a row | KB | useful after | last answer | useful on a phone line |
| --- | --- | --- | --- | --- | --- | --- |
| board | 1 | 1 | 166 | 0.7 s | 1.2 s | 1.5 s |
| line-up | 1 | 1 | 166 | 0.9 s | 0.9 s | 2.1 s |
| hero | 12 | 4 | 649 | 0.8 s | 4.0 s | 2.3 s (last 6.2 s) |
| player | 13 | 5 | 929 | 3.5 s | 3.5 s | 4.8 s |
| player, Analysis sheet | 47 | 12 | 982 | 3.5 s | 7.0 s | |
| match | 4 | 3 | 425 | 3.3 s | 3.3 s | 4.9 s |
| the pros | 10 | 4 | 190 | 0.8 s | 2.9 s | 2.0 s |
| the ladder | 2 | 2 | 408 | 1.2 s | 1.3 s | 2.7 s |
| **player, hourly file over 2 h old** | **45** | **36** | **4277** | **15.5 s** | 15.5 s | **20.5 s** |
| any other screen, file over 2 h old | 35 to 45 | 32 to 34 | 3519 to 3996 | about as above | 13 s | |

Second visits still ask again: a player 3 requests and 392 KB (2.4 s), a hero 632 KB, the Analysis sheet 37 requests.

The causes, biggest first:

1. **The hourly file is old two visits out of three.** GitHub started the job every 5.9 h on average in the last
   36 runs (2.9 to 9.9 h), and the page calls the file old after 2 h. It was older than that 66% of the time.
2. **Then the page rebuilds it itself**: 33 requests one after another, 3.3 MB, 13 s here.
3. **And a player's file waits for that rebuild.** `caseFile.ready` ends only with the live pull, and
   `playerdesk.js` awaits it before its first request. That alone is 12 of the 15.5 seconds.
4. **Large answers for small facts.** 466 KB of skill orders to show two; 243 KB of ladder to show 100 names;
   214 KB of mates and rivals to show 16; 191 KB of match history, of which most sheets read 50 games; 56 KB (and 2 s)
   of typical players of which 9 of 29 measures are read.
5. **Nothing stays.** Addresses hold the time to the second (`min_unix_timestamp`), so neither the browser nor the
   API's own cache ever knows them again; the 166 KB file is fetched again every hour whatever changed.
6. **128 script and style files** before a page (151 with the room), 431 KB.

Not a cause: computing (under 50 ms of script a screen, 1.7 s with the room drawn in software) and the job itself
(26 s from start to end: 8 s of API calls and sums, 2 s to publish, the rest is GitHub's machine starting).

## The database

One idea: **the hourly job answers every question that isn't about one player or one match, and the page fetches
only the answer it is about to show.** Three designs, sized with today's real data (gzipped):

| design | first visit to a hero | to the line-up | after an hour | why (not) |
| --- | --- | --- | --- | --- |
| Today: one snapshot plus live calls | 649 KB, 12 requests | 166 KB | everything again | what we leave |
| A. SQLite file read in pieces | 358 KB of reader, then an estimated 5 to 10 pieces of 4 KB in a row | the same | the pieces that changed | one file, any question; but each piece waits for the last, and the reader outweighs all the data |
| **B. One small file per screen, in columns, named by its content** | **about 11 KB, 3 requests, 2 in a row** | 15 KB | 2 KB if nothing changed | chosen |
| C. As B, but today's row shapes | 14 KB | 32 KB | as B | the same work for up to twice the bytes |

B wins because the questions are known: there are eight screens. It needs no server and no reader, a file never
changes under its name (so it can be kept for good), and the fewest requests wait for each other.

### Files on the `deadlock-data` branch, in `v2/`

```
index.json            the only file asked for again: {v, t, files: {boot: "<hash>", hero: {"13": "<hash>"}, ...}, slugs, news}   about 2 KB
boot.<h>.json         heroes and items: id, name, slug, slot, tier, cost, picture name             4 KB
lineup.<h>.json       wins and games per hero and rank group, bans, 28 days                        9 KB
hero/<id>.<h>.json    averages, counters, partners, items, buy times, lengths, the pros' path,
                      the two skill orders, the five winning builds whole                          3 to 5 KB
items/<slot>.<h>.json every item of a shelf: record, description, resist, who buys it              12 KB
pro/<group>.<h>.json  7, 30 and 90 days, players, weeks, the winning builds                        10 KB
reels.<h>.json        the 60 newest pro matches, in columns                                        8 KB
ladder/<region>.<h>.json  1001 names with account and heroes, in columns                           13 KB (243 today)
typical/<rank>.<h>.json   the 9 measures the scores read, 9 percentiles, per hero; the Night Shift's names   8 KB (56 today)
patches.<h>.json      the 20 newest notes, whole; a long one's lines only as their number               8 KB
patch/<time>.<h>.json the lines of one long note (more than 60)                                    up to 9 KB
pro/<monday>.json.gz, samples/, snapshot.json      as before (snapshot.json: goal 25's list)
```

- **Columns**: `{id: [..], games: [..], wins: [..]}`, never one object a row. Items are places in `boot`'s list, not
  10-digit ids. Wins and games are whole numbers; the page divides. Every other number has at most 5 digits.
- **`<h>`** is the first 8 letters of the content's SHA-256. A file whose content is the same keeps its name, so
  nobody downloads it again. Keep `t` out of every file but the index.
- **An index can be 5 minutes old** (raw.githubusercontent.com caches that long), so the job keeps the files of its
  last three indexes.
- One reader and one writer, `deadlock/next/data/v2.js`, no DOM, tested by packing and unpacking every file.

### What the job asks for extra, and what it costs

The ladders (5 calls), typical players (5), winning builds (one call covers all heroes: 6 KB, 1.4 s), new builds'
contents (many in one GraphQL call), authors' names and ranks (2), and skill orders for a sixth of the heroes each
hour (7 calls of 3 s). About 25 calls more, so the job's work should go from 8 to about 30 s. Every part that fails keeps last
hour's file.

### Keeping the job hourly without the owner's token or machine

GitHub's schedule may be delayed or dropped, and says so. But a workflow may start itself with its own built-in
token (`workflow_dispatch` is the documented exception), and an *environment* can hold a job back for a set time
without a machine running or minutes counted, free for public repositories. Built in goal 1: job `decide` looks,
`compile` does the work, `next` (`environment: hourly`, wait timer 55 minutes, `actions: write`) starts the workflow
again. The schedule stays, to restart a broken chain. The rules are in `deadlock/hourly.mjs`:

- `decide` reads the environment's rules through the API. No wait timer of 45 minutes or more: no `next` at all.
- `next` also measures its own wait and starts nothing after a shorter one, or when a newer run is still going, so two
  chains become one even if `concurrency` doesn't cancel a waiting job (the documentation doesn't say).
- Data under 40 minutes old isn't compiled again. A failed compile is tried again the next hour.
- **The owner does one thing once**: on GitHub, Settings, Environments, New environment, name `hourly`, tick Wait
  timer, 55, Save. No token. Cost: nothing (about 24 machine minutes a day, free for a public repository).
- Left out: a job that sleeps an hour on GitHub's machine (works without the environment, but holds a machine all
  day for nothing).
- Sources: docs.github.com, "Triggering a workflow", "Deployments and environments", "Deploying with GitHub Actions" (wait
  timers also hold with `deployment: false`), "Managing environments", "Events that trigger workflows", "Actions limits".

### In the browser

`deadlock/next/data/db.js`, IndexedDB `deadlock`, memory only where the browser refuses it:

| store | key | kept |
| --- | --- | --- |
| files | name | content and hash, for good; replaced when the index names another hash |
| matches | match id | the trimmed answer: matches never change. The 60 opened last |
| players | account id | history, games and lobbies already seen, and when. The 30 opened last |

- **Stored first.** What is stored is shown at once with its age ("as of 14:20"), then the index is asked (at most every
  5 minutes), then only the files whose hash changed and that the open screen reads.
- **Never a live pull of everything**, whatever the age. The line-up's numbers cover 7 days: 6 hours more change little.
- **A player** is two waves, not five. First, side by side: the newest 200 games in short (6 KB, 0.4 s; was
  191 KB), the 100 detailed ones (36 KB, 0.9 s), the rank, the name. The short list shows the file at once. One combined call
  was tried (games and lobbies: 248 KB, 1.1 s): it shows nothing until its slowest part is done, so it is only for
  parts that are needed together. Typical players come from the job's file. Then, only for the
  sheet that reads them: the lobbies (190 KB), mates and rivals (10 games together or more, 52 KB, was 117; asked again
  from 2 when fewer than eight come back), and the whole history in four fields for the Heroes sheet. A player seen
  before asks only for matches newer than the last one stored.
- **A match** is one call, with the names asked beside it by the match's id. Its typical players come from the job's
  file (that call took 2.0 of the 3.3 s).
- **Same-order buy times** (12 to 34 calls on Souls, Analysis and Builds) stay live, asked only when the sheet opens.
  Times are cut to the day, so browser and API can both answer from their caches.
- The first requests start in the page's `<head>`, before any script has loaded.

## Godot

### What Godot draws, and what stays a page

Godot draws the room, everything in it and every move. **What you read stays real HTML paper over the canvas**, as
today, for three reasons: it shows before the engine has arrived, names in any script need no font download (the web
engine has none for Chinese), and text can be selected, searched, zoomed and read out. The rewritten data, analysis and
papers of the three.js office are kept: half of its code, and none of it 3D.

The page and the room talk through one small file on each side (`bridge.js`, `bridge.gd`, JSON lines):

(as planned; `godot/bridge.gd` lists what there is now)

- to the room: `go {place, cut}`, `show {what, data}`, `skip`, `rest`
- from the room: `ready`, `arrived {place}`, `picked {kind, id}`, `paper {x, y, w, h}` (where a sheet lies, so the HTML
  lands on it)

The page owns addresses, data and text. The room knows no statistics.

### The first seconds

1. The page: a still picture of the board, taken by the room's own camera (under 60 KB), with the eight leads as real
   links over it. It works from here on, papers included.
2. The data of the address, asked at the same moment.
3. The engine, at low priority, after the first paper is typed; nothing before that may start WebGL either. When the room is drawn the still fades into it.
   Its first picture is already the place the address names.
4. Kept by the browser: the second visit loads no engine, and has the room's pictures as they were read.

### The engine

| build | file | gzipped | at 50 Mbit/s | on a phone line (12 Mbit/s) |
| --- | --- | --- | --- | --- |
| three.js office (all scripts, for comparison) | 1.6 MB | 0.5 MB | 0.1 s | 0.3 s |
| stock 4.7.2 (`lib/godot/`, shared with the games) | 39.5 MB | 10.1 MB | 1.6 s | 6.8 s |
| our own, Dec 28 | 21.7 MB | 5.1 MB | 0.8 s | 3.4 s |
| our own, goal 24a, only what the room really uses | 11.8 MB | 2.8 MB | 0.5 s | 1.9 s |
| **our own since goal 25, without tables and words nobody reads** | **10.9 MB** | **2.4 MB** | **0.4 s** | **1.6 s** |

The first two were built and started in a browser here with the same small test scene: same picture, messages both ways, first
frame 0.9 to 1.1 s after the page (stock) and 0.7 to 0.9 s (ours), drawn in software. Ours has no physics, navigation,
XR, network or large interface nodes. The office never needs them.

- **It is sent as `index.wasm.gz`** and unpacked by the page (`DecompressionStream`), because we can't be sure that the
  NTU web space compresses `.wasm`; without it the download is 39.5 MB. Tried: works, and starts no slower.
- Recipe: `dev/deadlock/engine/build.sh`, 20 minutes (`trim.py` takes out what no build option turns off). `kit.py` says every game must use the stock engine, so
  this one stays apart in `deadlock/engine/`, and the games keep theirs.

### Layout

```
deadlock/index.html        the page: still, leads, first requests
deadlock/next/             data/ match/ papers/ css/ stay; app.js, casefile.js, bridge.js change; office/ is the old office's (goal 25's list)
deadlock/godot/            the project
  main.tscn, bridge.gd     starts, listens, reports, says when it is still
  room/                    still.scn (made by office3d/), the haze in the light, camera and its places
  stations/<name>/         one folder an object: scene, script, its animation
  look/                    materials and shaders: still things, haze; later stamp red and paper
  test/run.gd              as in dev/godot/readme.md
deadlock/web/              the export: index.pck.gz, light.webp, skins.webp (together under 1.5 MB)
deadlock/engine/           the small engine; next/engine.js fetches, starts and stops it
dev/deadlock/room.py       checks and builds the project, makes the light
dev/deadlock/office3d/     models what stands still, lights it and paints it
dev/deadlock/speed.mjs     the numbers in this plan
dev/deadlock/godot.mjs     the browser test of the room
```

## Budget

Checked with `speed.mjs` on the same recording. A goal that breaks its line isn't done.

| screen | first visit: requests, KB, useful, all in | again: requests, useful |
| --- | --- | --- |
| board | 2, 7 KB, 0.4 s, 0.6 s | 1, 0.3 s |
| line-up, ladder, pros, shelf, patches | 3, 20 KB, 0.8 s, 0.8 s | 1, 0.3 s |
| hero | 3, 12 KB, 0.8 s, 0.8 s | 1, 0.3 s |
| player | 8, 60 KB, 1.0 s, 1.5 s | 2, 0.3 s (newest games by 1.0 s) |
| match | 5, 215 KB, 1.3 s, 1.5 s | 1, 0.3 s |
| any, with data 5 hours old | exactly the same as fresh | the same |

- On a slow phone line (`SLOW=1`): useful within 2.5 s everywhere.
- Page files before something useful: at most 6 and 130 KB. The engine is not among them.
- Room: 60 frames a second on a mid-range PC (the owner's GTX 1650 has room to spare), 30 on a phone, at most 100 draw
  calls, one light with shadows, still shadows baked or drawn once. **Nothing is drawn while nothing moves.**
- Room ready after the page: 2 s on a PC the first time, 1 s after that; 6 s on a phone.

## Look (every goal from 13b on follows this)

**The idea:** a real, dark room in greys; Deadlock's own art has all the colour; one red marks. Tried on the line-up Dec 29: with the
pictures in grey the heads sink into the wall and nobody is known at a glance, in colour each is known at once and the room steps back.

- **One focal point a screen.** What the screen is for is the largest and the best lit; at most two more levels under it. Anything that
  helps with none of them goes. A screen answers its question in three seconds, and its title says the question ("Who wins in Ascendant").
- **Information:** the number first, then the name, then one line of detail. A number that is compared is also a length or a height, on one
  scale, with its zero or its 50% marked. Labels stand at the thing, not in a legend. Everything not in view is one step away and shown small.
- **Nothing lies over the art.** Heroes and items are shown whole, as large as they go, never in a drawn body, frame or card, and never a stand-in.
- **Type:** `--display` (Barlow Condensed 600) for all that is written in the room and on its controls; figures of one width (`tnum`). Sizes 15, 18,
  24, 32 px, and on things in the room 29, 48 and 104 thousandths of a metre: on a phone never under 12 px. Sentence case. The typewriter face is for paper only.
- **Greys:** night `13 13 14`, stone 30 to 60, wall 60 to 110, chalk `#f3f0e9` at 100, 74 and 50%. **Accent:** `#e5432f`, for three things only: the 50% line,
  what is chosen, what is called. Text at least 4.5 to 1 against what is behind it, numbers 7 to 1. All of it is in `next/css/look.css`.
- **Space** in steps of 4 px: 4, 8, 12, 16, 24, 36. Close together what belongs together, a wider gap instead of a line or a box. Things to press are 44 px.
- **Light** comes from lamps one can see, falls from above and pools where one should look. The page's art throws its shadow on the room.
- **Motion:** 0.12 to 0.2 s for what fades, 0.6 s to sort, 0.7 to 1.2 s for the camera, easing out. What moves says where it went; text is away while its
  thing moves. Nothing moves by itself, nothing jumps when a picture comes in.
- **Real things:** scanned surfaces and models, CC0, by `office3d/assets.py`, listed in `office3d/ASSETS.md`. What is only ever seen from the front is
  photographed straight on with all its light (`office3d/lineup.py`: wall, lamps and plinth in 86 KB). A station's own picture is fetched
  when someone goes there, under 120 KB, so the room's first picture doesn't wait for it.
- **Avoid:** furniture built from boxes, drawn noise as a surface, figures and faces of our own, tilted paper as decoration, a border round
  everything, wide-set capitals, a second accent, dark corners over what is to be read, a picture for a test that isn't the real one.
- **Before a goal is done** look at it at 1440 and 390 px, at rest and halfway through its move, with the real art, as someone who disliked the last version.

## What gets worse with Godot, and what we do about it

| worse | how much | the plan |
| --- | --- | --- |
| First download | 4 MB with the room (the stock engine alone is 10.1) against 0.5 MB for the whole three.js page | page and papers never wait for it; small build; kept after that; not loaded on Save-Data or by a browser without WebGL 2 |
| Text in the room | can't be selected or read out, no Chinese | all reading is HTML; names on folder tabs are HTML labels placed by the room |
| Screen readers, keyboard | a canvas is one blank to them | every object that opens something has a real link or button in the page, in the same order |
| Phones | memory (goal 8, empty room at 1440 px, drawn in software: about 160 MB more than the papers alone), heat, small screens | leads and papers first; the room starts by a tap on phones with 4 GB or less; half resolution while moving |
| iPhones | Godot is weakest in Safari, and we can't test it here | the page works without the room; if the room isn't ready in 15 s it is dropped for that visit. Ask the owner or a friend to try one |
| Building | the engine and the .pck are made, not written; diffs can't be read | recipes in the repo; `.pck` rebuilt at most once a goal |

## Rules for every goal

- How it looks: the section "Look" above.
- A camera move takes 0.7 to 1.2 s, an object's own animation at most 0.8. A click, a key or Escape finishes it. Data
  is asked when the move starts, not when it ends.
- Every address works directly (`dev/deadlock/addresses.mjs`), Back goes back the way you came, reduced motion cuts.
- The facts don't change: every number and rule in `lessons.md` stays, and a rewritten calculation gives the same result
  on the same input, checked by a test.
- Since the swap (goal 25) `deadlock/index.html` is the Godot office. The three.js one is at `deadlock/office.html`, linked from nowhere; to go
  back, put this first in the `<head>` of `index.html`: `<script>location.replace("./office.html" + location.search + location.hash)</script>`.
- Easy on deadlock-api.com: tests play recordings, and no answer is asked for twice.
- One goal, one commit. `node dev/check.mjs`, `smoke.mjs`, `data.mjs` and the goal's own check pass.

## Goals

### The data: today's page gets faster with every one

1. **Nobody waits for old data.** Remove the live pull from the page and the wait in `playerdesk.js` and `playerextra.js`
   (they need the snapshot, not `ready`); say how old the numbers are; cut the times in API addresses to the hour or day.
   Workflow: `compile` and `next` as above. Done when: with a 5 hour old file every screen has the numbers of a fresh one
   (player useful in 3.5 s, was 15.5), a hero's second visit asks for no skill orders, and the workflow stops cleanly
   without the environment. After the merge the coordinator checks five runs in a row, 55 to 75 minutes apart. Status: done Dec 29, on
   claude-auto; the five runs in a row can only be checked after the merge
2. **One small file per screen.** `data/v2.js` (write and read) and the job writing `v2/` from what it already has: boot,
   lineup, hero, items, pro, reels, index. `snapshot.json` stays. Done when: every file unpacks to the same numbers as
   the snapshot (test), the sizes in this plan hold within 20%, an unchanged file keeps its name on the next run, and the
   files of the last three indexes are there. Status: done Dec 29, on claude-auto; the branch gets its `v2/` with the
   first run after the merge. Two changes to the list above: `lineup` holds this week and the one before added up, not 28
   days (those are in each hero's file), and `items/all` holds the whole shelf's numbers, so the shelf needs one file, not three
3. **The job answers in advance.** Skill orders, winning builds, typical players, ladders and patches into their files.
   Done when: a second run against the recorded API asks for no build it already has, each file equals what the page
   works out today from the live answers (test), one failed call keeps the old file, and the job takes under 60 s.
   Status: done Dec 29, on claude-auto (GitHub's own machine not timed yet). Changes to the text above: skill orders,
   typical players and the builds' records take turns, a sixth of each an hour (they cover two weeks and a month), so
   the first fill takes about three hours; `typical` is six files, as players without a rank read "all"; a hero's file
   also has the patch lines that name them, so its page needs no `patches`
4. **The page reads the small files.** `data/db.js` (index, files, IndexedDB, stored first, age shown) behind the lookups
   the papers use now; board, line-up, hero, shelf, wire, ladder and patches on it; first requests from `<head>`; falls
   back to `snapshot.json` while the branch has no `v2/`. Done when: these screens meet the budget, cold and warm, and
   nothing of `snapshot.json` is fetched. Status: done Dec 29, on claude-auto. Changes to the text above: the index
   also holds the heroes' ids by address name, so a hero's page needs 2 requests in a row, not 3 (an item's record still
   needs 3); players and matches take names, items and heroes from the small files too, their own calls are as before
5. **A player in two waves.** As above, with players kept. Done when: the budget's player line holds; every sheet shows the
   same numbers as before on the recorded player; opening them again shows the file in 0.3 s and asks only for newer
   matches; Analysis asks at most 20 requests the first time and none the second time that day. Status: done Dec 29, on
   claude-auto. Changes to the text above: the everyone-in-the-game rows come in two halves (places 20 KB for the
   Overview, lanes and samples only for Laning and Analysis); mates and rivals are asked for when their block comes into
   view; a player with street brawl games needs 9 requests, not 8 (its own typical players). The Analysis sheet's item
   timing alone took 35 slow lookups, and no other question gives the same number, so it now waits for a press
   (`&timing=1`) and then stays for the day
6. **A match in one wave.** Kept for good, typical players from the job's file, names typed in when they come. Done when:
   the budget's match line holds, the second visit makes no API request, and all findings are the same (`analysis.mjs`).
   Status: done Dec 29, on claude-auto. Changes to the text above: the names don't wait for the match, as GraphQL gives
   them by its id; `typical` also holds the names the Night Shift goes by, so a match needs no `reels`; the Souls
   sheet's usual buy times (one lookup a hero, still slow) stay with the match for the day
7. **Few files.** `dev/deadlock/pack.mjs` bundles the page's scripts and styles (esbuild in the run's own machine, output
   committed like `lib/three.js`), one bundle to start and one per kind of paper. Done when: at most 6 files and 130 KB
   before something useful, and `check.mjs` fails if the bundle is older than its sources. Status: done Dec 29, on
   claude-auto: 4 to 6 files, 74 to 105 KB. Changes to the text above: rollup joins the files, as esbuild can't say which
   script a shared module goes into, and esbuild makes them small; the output is `deadlock/pack/`, named by content. The
   room (three.js, 188 KB) is one more file beside these where the browser draws 3D; goal 20 packs the Godot page the same way

### The room in Godot

8. **The small engine and an empty room.** The engine from `dev/deadlock/engine/`, `kit.py` able to build a project outside
   `games/`, `godot.html` with loader and bridge. Done when: a grey box appears behind working papers, the engine is under
   5.5 MB gzipped, a message goes both ways, the page works with the engine blocked, and nothing is drawn at rest (counted; in
   the test Godot's loop kept running 60 times a second even with low processor mode, so it has to be stopped). Status: done
   Dec 29, on claude-auto. Engine 5.16 MB, room 21 KB; first picture 1.7 to 2.3 s after a first visit at 50 Mbit/s, 0.8 s after
   that, 6.5 and 2.4 s on a phone's line (drawn in software here). Changes to the text above: the line also has `still` from
   the room, on which the page stops the loop, and no `rest`; `show`, `picked` and `paper` come with the goals that need them. The
   engine starts only once the open file is all in, as starting it holds the page up (a match was whole after 2.1 s, not 0.9). The 15 seconds of
   patience count from when its files are there, so a slow line only gets the room later. `kit.py` is untouched:
   `dev/deadlock/room.py` lends it the project
9. **The room.** Walls, window with blinds, desk, lamp, cabinet, hanging lamp; noir light; camera places and moves with
   skip, cut and reduced motion. Done when: the pictures at 1440 and 390 px read as a detective's office beside the
   three.js one, under 60 draw calls, and every pair of places can be travelled and interrupted. Status: done Dec 29, on
   claude-auto: 10 draw calls a picture on a walk (21 things in all), 29,000 triangles, 0.95 MB for the whole room; 180 walks between the ten
   places tested, half of them turned round. Changes to the text above: there is no lamp to work out while the
   page runs. The light of the whole room, bounces included, is worked out once in Blender and painted on
   (`dev/deadlock/office3d/`), as is every surface; moving things get plain lamps of their own (layer 2). So goals 10 to 18 put what
   stands still into `office3d/things.py` and only what moves into the project, and make the light again (`room.py light`). The home view
   is wider than the three.js one and shows the desk, the cabinet and the office door
10. **The board is the menu.** Eight leads pinned with red string, light under the pointer, a real link for each; the still
    that fades into the room. Done when: the board can be used before the engine is there, the still and the first frame
    differ by no visible jump, and mouse, touch and keyboard open every lead. Status: done Dec 29, on claude-auto. The board
    fills 57% of the width at 1440 px; a window higher than wide gets a standing board that fills it, two leads to a row. Still and room differ
    by about 0.5 of 255 on average. Changes to the text above: the links over the leads are in the page itself, before any script, and one file
    (`next/boardplan.js`) places them, the model and the camera; two stills (53 KB each), one for each board; the board needs 5 files, 127 KB; pointing at a lead also
    dims the rest of the room; the files opened lately lie as slips along the bottom edge until goal 12 has a rack for them
11. **The cabinet.** The owner's own example: the name typed on the drawer's label, the drawer slides out, a folder per
    hit with name and rank. Done when: board to result works by keyboard alone, the search is asked while the camera moves,
    and nobody found, a failed search and a Steam id each say so. Status: done Dec 29, on claude-auto. Changes to the text above: the name
    is asked for in the first pause of the typing, and the drawer starts out on Enter, before the answer is there; a search that fails shuts it again.
    The folders stand in two columns, their tabs left and right in turn, so twelve names read at 390 px. The camera has a second place there, `drawer`.
    A folder that is picked still opens the plain player's file: `pick` in `next/cabinet.js` is where goal 12 begins
12. **The folder on the desk.** The folder lifts out, travels and opens; the HTML paper lands exactly on the sheet; Back
    puts it away. The same desk takes hero, match and item files. Done when: the whole path matches the owner's words, and
    the paper is readable no later than the folder is open. Status: done Dec 29, on claude-auto. The cover is off
    the paper before the walk is half done, and from then on it can be read. Changes to the text above: the page says where the paper lies and the
    folder is opened under it, not the other way round, so the text is flat, sharp and there before the room; the eye looks straight down at the desk. A hero's,
    a match's and an item's folder comes from under the arm until their own places are built (13, 14, 17). Not built: a rack for the files opened lately (they
    stay slips at the board's lower edge), and `#/desk` alone is still a plain list
13. **The line-up.** Heroes in win-rate order against the height lines, rank filter, the picked one steps forward with their
    file. The line moves along the wall; the full list is a paper beside it. Hero pictures load only for who is in view, once
    the line rests. Done when: a change of rank asks for nothing and re-sorts in 0.6 s. Status: done (Dec 29)
    Its look was rejected by the owner the same day: 13b

### The redesign (goals 9 to 13 work, but what they look like was rejected)

Everything that goes into the room follows "Look". The moves, addresses, data and papers of goals 9 to 13 stay. One goal, one hour.

13b. **The look, proven on the line-up.** Heroes as they are painted, in colour, each on a stone plinth as high as they win. Status: done
    Dec 29, on claude-auto. **The owner approved this look on Dec 29 ("yes, redo everything")**: it holds for every goal below
14. **The room in real surfaces.** Scanned plaster, wood, floor, steel and leather in place of the drawn ones (`skins.py`, same 512 px sheets, so no
    more bytes), and the darkest thing first: fewer, larger pools of light. Then real models for what is seen most from the home view: lamp,
    chair, hat, telephone (or nothing in their place). Done when: no box or drawn noise is seen from any place, and the room is there no later than before.
    Status: done Dec 29, on claude-auto. Walls, floor, steel, wood, leather and the board's linen are scans, and the desk, its lamp, the chair, the camera, the cartons and the
    factory lamps are scanned models, in the same bytes as before. Gone: panelling, hat, telephone, coat, radiator, fan, clock, carpet, bookcase, and whatever was drawn on the
    drawers and folders. Light: the board under three lamps, then the desk, then the street through the blinds beside the board, no longer across it. Changes to
    the text above: the places without their thing yet have a bare wall in lamplight, but the shelf (`steel_frame_shelves_03`) and the map table (`painted_wooden_table`) stand there. The
    filing cabinet and the door are still our own shapes, in scanned steel and wood; the leads' drawings are goal 15's
15. **The board.** The eight leads as the menu: real art on them (a hero, an item, the map), names in the new type, larger; one of them, the
    player search, stands out. Done when: a stranger says what each lead opens after three seconds, at 1440 and 390 px, and the board's first visit stays under 130 KB.
    Status: done Dec 29, on claude-auto. Three levels: the search, the one light thing on a dark board, with the blacked-out person (one of the game's heroes as an
    outline); heroes and matches; the other five. Changes to the text above: the leads are the page's own, no longer modelled, so they are sharp, in colour and there before the
    room; on a walk they stay pinned to the room's board. The hint under a name is a fact where one is known: who wins most, the newest pro match with its score and all
    twelve faces, the ladder's first, the newest patch's date. They travel in the index (0.1 KB). String, pins and tilt are gone
16. **The cabinet.** A scanned or modelled steel cabinet; the name typed large; a folder's tab with name, rank and rank picture that read at 390 px
    (they are 13 to 15 px now). Done when: twelve names read at both sizes, as fast as today. Status: done Dec 29, on claude-auto: names 31 px high at 1440, 23 at 390,
    never one cut off, all twelve there about 0.35 s sooner. Changes to the text above: one row of folders read from the top down, not two columns; with the drawer out the card is a plain
    field over it, where another name can be typed; a second small line says how many games they played in 30 days, as most namesakes have no rank. No filing cabinet
    is among the free scans, so the body is still our own shape in scanned steel, but its brass (card holder and pull) is a scan's. The carton on top is gone
17. **The desk and the folder.** Real wood, leather and paper; the hero's own art on the cover; the papers' type and spacing brought to "Look"
    (figures and headings in the new type, the typewriter only for running text). Done when: the first screen of a player's, a hero's and a match's file answers one question each in three seconds.
    Two hours, so two goals:
17a. **The desk, the folder and the player's file.** The first screen answers "how good is this player, and with what?". Status: done Dec 29, on claude-auto. One large score with a word
    for it, under it the five heroes they play most on one scale with the typical player's 50 in red, then four figures; everything else further down or behind a tab. The most
    played hero stands whole on the cover's lower edge (on a phone beside the score). The other six sheets have the new type, spaces and colours by style alone. The folder's tab draws back
    behind the board as it opens, as the name stands on the page. Paper is a plain light ground: no free scan of paper was found
17b. **The hero's, the match's and the item's file**, with the rules of 17a (`papers/case.js`, first part of `css/case.css`): one question each on the first screen ("does this hero win now, and
    how is it built?", "who won, and what decided it?"). Then the old styles in `desk.css` for files in the old look go. Done when: a stranger answers each in three seconds at 1440 and 390 px. Status: done
    Dec 29, on claude-auto, all three. Hero: the win rate against even and the place among all heroes, then the best real build in the shop's own pictures by stage, with its id to copy. Match: the six winners, the act
    that decided it in one line, their lead in souls with that stretch dark, both teams on one scale; every player is a line under it that unfolds. Item: the win rate, then who wins with it. The hero's other two sheets are
    new too; the match's other six have the new type, colours and pictures by style alone. Every item's picture as the shop draws it is in `web/items/` now (156, 2.6 KB each), for goal 21 as well
17c. **The player's other six sheets** (Heroes, Performance, Laning, Analysis, Economy, Builds), which are still the old layouts in new type and look dense beside the first screen. One question a sheet, answered at its top,
    largest first; the rest one step down (folded, `.case-fold`), with the pieces of `papers/case.js`: faces on Heroes, items as the shop draws them on Builds and Economy. The bars that aren't percentiles ("Your nightmare" on Analysis,
    "Lost to deaths" on Economy) carry the typical mark though it means nothing there: give them their own typical value or no mark. Done when: a stranger says what each sheet answers after three seconds at 1440 and 390 px,
    every number of today's sheets is still there, and the file is readable as fast as today. Status: done Dec 29, on claude-auto.
    Heroes: the one they win most with, then every hero's win rate from the 50% line to either side. Performance: what they are best at, then all nine stats, strongest first. Laning: ahead or behind, then the three lanes and the opponents.
    Analysis: the one thing that sets their wins apart in words, then every stat in wins beside losses. Economy: the souls score, then where they come from. Builds: their own build by the minute in the shop's pictures, then the one that wins most, with its id.
    What only some read unfolds under its row. In and out of wins moved from Performance to Analysis. The sheets are a script of their own (`papers/sheets/`), so the first sheet doesn't wait for them. Win rates no longer look as if their scale began at 0, on the
    hero's and the item's file too: bars grow from the red line, with the scale's ends named. "Your nightmare" and "Lost to deaths" are amounts now, without a mark
17d. **The match's other sheets** (Turning point, Mistakes, Fights, Souls, Time, Deaths, Board), still the old layouts in new type: one question a sheet, answered at its top, as in 17c, with the pieces of `papers/case.js` and a script of their own if they weigh
    more than 5 KB. Also: "then took" (`turnWords` in `papers/match/review.js`) names objectives that fell before the fight; the first screen's `turned` in `papers/match/case.js` has it right. And check whether "Mistakes that repeat" (`match/recurring.js`)
    is right to find nothing in 50 games for two of three real players. It comes after the stations, 18 to 23. Done when: a stranger says what each
    sheet answers after three seconds at 1440 and 390 px, every number of today's sheets is still there, and the file is readable as fast as today. Status: done Dec 30, on claude-auto.
    Turning point: the stretch and the act, then the match in rows over one clock (lead, fights, what fell), the stretch grey through all of them. Mistakes: whose cost most, then everyone's on one scale, the story folded under each. Fights: how many each
    side won, then every fight with its fallen. Souls: who earned most a minute, then everyone from the middle player's line. Time: who farmed longest. Deaths: who died most, on the game's own map. Board leads to the map table (goal 20) and has no drawing of its own.
    "Mistakes that repeat" was wrong, not strict: the lobby rows never said what fell, so nobody could be dead as an objective fell, the commonest mistake of all. It is asked for now (`fell`, `dropped` in `data/playerask.js`); where nothing repeats the sheet says so

### The stations that are left

18. **The projector.** (A real one: `filmstrip_projector_8mm`.) Reels of pro and Eternus matches, one threads, the file goes to the desk. Done when: the
    pro shelf shows without a request beyond the budget, a match id typed in opens its file, and the match is asked for while
    the reel threads. Status: done Dec 29, on claude-auto. "Which match do I want to open?" is answered by one bright picture on the dark wall: the newest matches one under the other, the winners first and
    largest with the names of the pros under their heroes, then kills, who won, when, how long and at what rank, then the losers, smaller and paler. Five fit at 1440 px, more than three on a phone. Changes to the
    text above: there are no reels on a shelf to choose from, as a film can says nothing about a match; the light closes in on the match that is picked, and the projector's own reels turn. The film is a page of
    its own accord, there before the room. The id field stands at the top right, as light as the board's search, and takes a whole address too. The board's match now has its winners first as well. Every
    hero's picture is in `web/heroes/` now (44, 4 KB each), for goals 17d and 22 too
19. **The map table.** The pieces are the heroes' own small pictures. Pieces, pen, arrow, pin, erase, undo; the plan stored as today. Done when: a plan drawn in the
    three.js office opens here, and someone new places a hero, draws an arrow and undoes it by mouse and by touch at 1440 and 390 px. Status: done Dec 29, on claude-auto. The map is the game's own, streets,
    houses and the three lanes in their colours, as shapes (24 KB, 6 zipped), as high as the window; tools with their names at its left edge, both teams at its right, or over and under it on a phone. A hero is pulled
    from beside the map onto it, and back; pressed there, all 44 are to choose from. Hidden King stands on round light plates, Archmother on square dark ones. Changes to the text above: a first visit has an
    empty map, no longer twelve heroes in their bases (`off` in the kept plan); someone chosen who stands elsewhere changes places; the first ink is red; Ctrl+Z, Delete and Escape work. Goal 20 lays its match with `openSheet` (`next/mapsheet.js`: `set`,
    `move`, `ink`, `fallen`, and `dead`, `marked`, `label` of a piece); the match's Board tab still shows the old drawing in `godot.html`
20. **A match plays on the table.** Twelve pieces along the timeline, the dead and the fallen structures, links from the
    review. Done when: 60 frames a second while playing, and any second is reached in under 50 ms. Status: done Dec 29, on claude-auto. "What happened, and when did it turn?" is answered by one timeline under the map: the
    lead in souls with the winner over the line, every fight standing on it (as wide as it lasted, as high as the kills on each side), what fell in a row over and under it, and the stretch that decided it in red. Beside the map both teams,
    the dead in grey with their seconds; over the timeline the moment in words ("Fight: Hidden King 3, Archmother 0"). One press goes to any second, play goes at 4, 12 or 30 times. In a crowd each team draws back to its own base's side and all
    make room, with a line to where they stand. Changes to the text above: nobody is drawn where the samples say nothing for 10 s; drawing over a match is done on the plan ("Plan from here" takes the moment there, Undo brings the old plan
    back), lines drawn over a match before are still shown; the respawn seconds stand beside the map, no longer on the pieces
21. **The shelf.** Items by type and tier, their own pictures in colour, how much they win by as a height or a length, as in the line-up. Done when:
    every item's name reads at 1440 and 390 px and the picked one's record lands on the desk. Status: done Dec 29, on claude-auto. "Which items win, and at what price?" is answered one price at a time: three steel shelves, one for each
    type, every item in the shop's own picture on a stone as high as it wins, the best first and larger, the red 50% line across. The four prices stand above, each with the item that wins most there. Changes to the text above: prices are never measured
    against each other, as the team that is ahead can afford more; without a price in the address it is 6,400. A shelf's name shows that type at every price (four shelves), a price's name leads back. A name typed brings its price along and stands alone in the light; the item pointed at is told in
    one line at the foot (how many buy it, when, and why its number can mislead). The scanned rack with its cartons is gone from the room, as its boards never fitted the window's: steel and stone are photographed from scans, the wall is the room's. "All numbers" is still the old list in typewriter type
22. **The wanted wall.** The ladder by region: the first three large, the rest a list that reads. Done when: a new region is one request of
    under 15 KB. Status: done Dec 30, on claude-auto (Europe, the largest: 14.3 KB). "Who leads Europe, and with which heroes?" is answered by three stones as high as their players stand, each with the hero they are known for whole on it, name and other
    heroes on its front; beside them everyone else, one line each with up to three small heroes. Another region keeps the place in the list, a typed name finds a player in any script, and the file comes from where the player stands and goes back there. Changes to the text
    above: no posters, as the ladder has no faces to put on them; the pages of a hundred are one list (old addresses begin at their page); a name that several accounts have opens the search for it, unless one of them is a known pro's
23. **The wire and the typewriter.** Done when: another group or patch is one request at most and shows within 0.8 s, and a click ends the typing.
    Status: done Dec 30, on claude-auto. "What are the pros playing and winning with now?" is answered by the heroes in order of picks, each on a stone as high as pros win with them, the pros' own average in red; under them six real builds with their id, what they buy, pairs,
    players and the whole table; a hero pressed brings the builds on them. "What changed in the newest patch?" is answered by one figure and every change on one sheet, sorted by hero and item with their pictures, the new value in bold, all patches beside it. Changes to the text above: no
    report on paper and no machine that types, as heroes and numbers read better on the wall and no free scan of a typewriter was found; only the patch's name is typed, all else is there at once. The notes come from the API's second feed (`/v2/patches`), as the first one ends after about 500 letters

### Finish

24a. **Loading.** The room and the page files inside the budget. Done when: the room is ready within 2 s on a PC the first time and 1 s after that, and within 6 s on a phone's line; no address
    of `godot.html` loads more than 6 page files or 130 KB before it is useful; the projector's pictures stay under 120 KB; the checks of `godot.mjs` that come and go have a cause and a fix;
    no screen is slower or looks worse. Status: done Dec 30, on claude-auto. Room ready at the line-up, the heaviest place: 1.7 to 1.9 s on a PC the first time (3.8), 1.1 to 1.2 after that (2.0); at the board 1.5 and 0.9. On a phone's line with the
    processor slowed 4 times 5.8 s in the last runs, up to 6.4 in earlier ones (9.3); at the board 5.5. In each, 0.1 to 0.2 s is this machine linking shaders in software, which a graphics card does in a few ms: without
    it the line-up's repeat visit is at about 1.0 s, at the line and not clearly under it. Page files 80 to 126 KB in 3 to 6 at every address; only Builds loads more before it is "useful", as that waits 20 s for the API and
    the scripts of the other files come meanwhile. Projector 114 KB of pictures (172). First paper 0.2 s (0.5) on a PC.
24b. **Phones, air and sound.** Framing and touch at 390 px, the tap to start on small phones, dust and a passing car's
    light, the sounds behind their switch. Also: the row of buttons at the top of an open file (Home, The case files, Heroes, ...) still has the old typewriter look, and on a phone the marks at
    the end of Turning point's timeline lie over each other. Done when: every lead works at 390 px, 30 frames a second with the CPU slowed 4
    times, the air stops after 20 s, and both of those are put right. Status: done Dec 30, on claude-auto. Over a file or a list
    stands one button, the way back, as over every station: the row of nine pages is gone, the board is the menu. Turning point's fights are bars now, the winner's up, the other side's down, full where one led to an objective; the Mid Boss
    has a line of his own, and what would touch is moved apart (`aside`), 3 to 11 px at most in three real matches. Every screen was gone through by touch at 390 px (`ONLY=touch`): small links answer 44 px, among close marks the nearest is taken. The
    search and the full lists have the new type too, as a small phone (4 GB or less) sees them until it taps "3D room". Walks on a processor slowed 4 times: 32 to 60 pictures a second, the graphics chip left out, as this machine has none (to the
    pros it was 26: what is below comes after the walk now, and a page one leaves is no longer bent along). A phone draws the room at 2 points a pixel, not 3. Dust and one car at the board only, over after 20 s, light never on the linen; the sounds come with the first press. Loading as before.
    Left: 12 names in the drawer are 39 px high each, and heroes on the map are as large as the map lets them
24c. **The player's Builds tab without the wait.** Opened directly it said nothing for 17 to 18 s. Done when: on a first visit its large answer is there within the budget's player line
    (1.0 s, 2.5 on a phone's line), in 6 page files and 130 KB, what is slower comes later and moves nothing, a second visit that day asks for nothing slow, and every number is the
    same as before (test). Status: done Dec 30, on claude-auto. The 17 s were real: 33 lookups at the API, 1.5 to 4.5 s each and up to 11 in a row, for one thing, when others with the same build buy their items; the sheet waited for all of
    them. They now wait for a press ("Early or late? Compare with players of the same build"), a dozen for the hero it stands under, 9 s, kept for the day. The builds come from one question of their own, asked beside the
    first ones (`bought` in `data/dossier.js`), the pros' from the heroes' small files. Useful after 0.7 to 1.0 s with five real players (16.9), on a phone's line 1.9 to 2.0 (17.9), 120 KB in 6 files (166 in 10), 10 to 13 requests (49)
25. **The swap.** `deadlock/index.html` becomes the Godot page after every address in `ADDRESSES` lands on the same content.
    Done when: the budget holds on the live address's own files. Deleting the three.js office, `old.html` and its scripts,
    and `snapshot.json` waits for the owner's word, with the list. Status: done Dec 30, on claude-auto. Every link that ever led here lands on the
    same content (`addresses.mjs`), with the room and without, at 1440 and 390 px; the files last opened, the plan and the sounds' switch outlive the swap; a stored page from before opens once more, then the new one. On the live address's own files:
    papers useful after 0.1 to 0.8 s on a PC and 0.4 to 2.2 on a phone's line, in 3 to 6 page files and 83 to 129 KB. Over the budget: a player's Heroes and Analysis sheets (2.7 and 2.8 s, 3.7 and 4.1 on a phone's line: they are made of the player's
    detailed games, which took 1.9 s), Builds (1.3 s), a match on the map table on a phone's line (2.7). Room 1.6 to 1.7 s on a PC, on a phone's line mostly 5.7 to 6.0, once 6.4. With `snapshot.json` alone, as until the first data run after the merge, the first thing to read comes
    as soon (0.1 to 1.2 s), but Heroes and Analysis wait for the API's typical players, 21 s that day, as on the page before

    **What could be deleted** (nothing has been; each row by itself, on the owner's word):

    | what | size | who still uses it | when it goes |
    | --- | --- | --- | --- |
    | The three.js office: `office.html`, the 53 scripts in `next/` that only it has (all of `next/office/`; `casedesk`, `cases`, `drawer`, `flat`, `heroline`, `herolist`, `inroom`, `linehands`, `maptable`, `matchtable`, `matchtyped`, `reelroom`, `shelfroom`, `typeroom`, `wantedroom`, `wireroom`; `data/ground`; `papers/` `map`, `patches`, `pro`, `wanted`, `match/economy`, `file`, `onmap`, `review`), `lib/three.js`, its 10 files in `pack/` | 483 KB of source, 595 KB of three.js, 1.2 MB packed | `office.mjs`, `BOOKS` in `pack.mjs`, `PAGES` in `packed.mjs`, and one half of `update.mjs`. No game uses `lib/three.js` | any time; it is the way back if the new page fails somewhere, so after a week or two of use. The styles of `css/all.css` stay: the new page takes from them what it uses |
    | The flat site: `old.html`, `deadlock.css`, and `analysis board casewall caveats deadlock ground guides heroes home items leaderboard mapdata matches matchreport patches player playerstats playerviews pro ui` `.js` | 657 KB | only checks: `browser.mjs` goes with it; `smoke.mjs` draws its views; `data.mjs` and `analysis.mjs` hold the new page's numbers against it; `mapbuild.mjs` writes its `mapdata.js` too | last, as it is the measure of the new page's numbers: those checks need recorded numbers in its place first (an hour's work) |
    | `snapshot.json` on `deadlock-data`, and what reads it in `next/` (`data/snapshot.js`, parts of `first.js` and `casefile.js`) | 0.9 MB (166 KB zipped) every hour | every page while `v2/` is missing or broken; the flat site and the tests. The hourly job only writes it | after `v2/` has come every hour for some weeks, and after the flat site |

    Stays whatever is decided: `core compile store samples files answers hourly` `.js` and `.mjs`, `dlns-players.json` (the hourly job), and `player.html`, `godot.html`, `next/index.html` (they forward old links, 0.5 KB each).
