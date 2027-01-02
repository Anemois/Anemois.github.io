# Plan: the detective's office

The Deadlock page is the office in Godot since goal 25 (Dec 30, 2026). Goals 1 to 25 with all their numbers:
`git show 6b9b292:deadlock/.claude-auto/PLAN.md`; how each part works now: `deadlock/CLAUDE.md`. The coordinator picks
one goal for each run and changes this plan; a run only updates the Status of its own goal.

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

Jan 2: "delete the original deadlock stats stuff. Also relook at your code and see if it is efficient and optimal, and also relook back at the
designs and style and see if there are better looks or designs that will be more good looking and also better for information presentation for the user."

When speed and looks pull apart, speed wins.

## The database, as it is built

One idea: **the hourly job answers every question that isn't about one player or one match, and the page fetches only the
answer it is about to show**, as one small file per screen, in columns, named by its content. It needs no server, a file never
changes under its name, and few requests wait for each other.

Files on the `deadlock-data` branch, in `v2/`:

```
index.json            the only file asked for again: {v, t, files: {boot: "<hash>", hero: {"13": "<hash>"}, ...}, slugs, news}   about 2 KB
boot.<h>.json         heroes and items: id, name, slug, slot, tier, cost, picture name             4 KB
lineup.<h>.json       wins and games per hero and rank group, bans, 28 days                        9 KB
hero/<id>.<h>.json    averages, counters, partners, items, buy times, lengths, the pros' path,
                      the two skill orders, the five winning builds whole                          3 to 5 KB
items/<slot>.<h>.json every item of a shelf: record, description, resist, who buys it              12 KB
pro/<group>.<h>.json  7, 30 and 90 days, players, weeks, the winning builds                        10 KB
reels.<h>.json        the 60 newest pro matches, in columns                                        8 KB
ladder/<region>.<h>.json  1001 names with account and heroes, in columns                           13 KB
typical/<rank>.<h>.json   the 9 measures the scores read, 9 percentiles, per hero; the Night Shift's names   8 KB
patches.<h>.json      the 20 newest notes, whole; a long one's lines only as their number          8 KB
patch/<time>.<h>.json the lines of one long note (more than 60)                                    up to 9 KB
```

Beside them `pro/<monday>.json.gz`, `samples/` and `snapshot.json` (see "Waiting for the owner").

- **Columns**: `{id: [..], games: [..], wins: [..]}`, never one object a row. Items are places in `boot`'s list. Wins and games
  are whole numbers; the page divides. Every other number has at most 5 digits.
- **`<h>`** is the first 8 letters of the content's SHA-256. Keep `t` out of every file but the index.
- **An index can be 5 minutes old** (raw.githubusercontent.com caches that long), so the job keeps the files of its last three.
- One reader and one writer, `next/data/v2.js`, tested by packing and unpacking every file.
- In the browser `next/data/db.js` keeps the files by name and hash, the last 60 matches and the last 30 players (IndexedDB, memory
  where it is refused). What is stored shows at once with its age; then only what changed is fetched. Never a live pull of everything.
- A player is two waves (games in short and in detail, rank, name; then what the open sheet reads), a match one call.
- The job starts itself again through the environment `hourly`; the rules are in `hourly.mjs`.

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

## Look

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
  what is chosen, what is called. (The shop's three colours, only as the mark of an item's kind.) Text at least 4.5 to 1 against what is behind it, numbers 7 to 1. All of it is in `next/css/look.css`.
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

## Rules for every goal

- What you read is real HTML over the canvas; the room knows no statistics. It is there before the engine, or without it.
- A camera move takes 0.7 to 1.2 s, an object's own animation at most 0.8. A click, a key or Escape finishes it. Data
  is asked when the move starts, not when it ends.
- Every address works directly (`dev/deadlock/addresses.mjs`), Back goes back the way you came, reduced motion cuts.
- The facts don't change: every number and rule in `lessons.md` stays, and a rewritten calculation gives the same result
  on the same input, checked by a test (`dev/deadlock/was/` has what the older pages said).
- Easy on deadlock-api.com: tests play recordings, and no answer is asked for twice.
- One goal, one commit, only on `claude-auto`. `node dev/check.mjs`, `smoke.mjs`, `data.mjs` and the goal's own check pass.

## Waiting for the owner

- **The merge of `claude-auto` into main.** After it, and once `v2/` has come every hour for a while, `snapshot.json` (0.9 MB an hour) can go from
  the job with what reads it: `next/data/snapshot.js`, parts of `first.js` and `casefile.js`. Until then the live page needs it.
- **The environment `hourly`** on GitHub (Settings, Environments, New environment, name `hourly`, Wait timer 55). Without it the job
  only follows GitHub's schedule, every 4 to 9 hours.
- **A look on a real phone and in Safari, and an ear for the sounds.** Nobody has had either.

## Goals

26. **The old versions deleted.** Status: done Jan 2, on claude-auto, in three commits: the three.js office, the flat site, and these notes. The page's
    packed scripts are the same as before but for the switches that led to the old office. Left to do: `addresses`, `update` and the other browser parts,
    which that run couldn't start; run them first in goal 27.
27. **Code review.** Measure every page (`speed.mjs`), the data job and the room, rank what wastes time, bytes or code, fix the biggest, measure again.
    Known already: the files' older look no longer reaches a visitor (goal 28 took it out of the scripts), but its source is still there for the checks: most of `papers/file/`, `hero/file.js`, `hero/card.js`, `item.js`, `overview.js`.
    `data.mjs` holds their numbers against the recording, so point those checks at the new sheets first. `css/all.css` still has the styles of the three.js office;
    `unused.mjs` keeps them from visitors. `core.js` may hold functions that only the flat site called.
28. **Design review.** Done Jan 2. The owner picked look A, built one commit a page: all heroes on five stone steps, and the open folder with paper
    on both of its pages (`next/pages.js`) for the player, the item, the match and the hero. No browser ran: `godot.mjs`, `update.mjs`, `pages.mjs` and `speed.mjs` are still to run on it. The drawings and their code are in `/mnt/project-files/deadlock-auto/design/`.
    Seen and not done: 12 names in the drawer are 39 px high each on a phone; the full lists keep words of the old look
    ("Evidence register"); on the map's own timeline marks touch at its ends on a phone; Turning point's four rows over one clock take a second look.
    Left over: the room's old line-up (`godot/stations/lineup/`, its place in `room.tscn`, `line`, `slide`, `lean` and `dress lineup` in `bridge.gd`, `web/lineup.webp`) is no longer used. It goes with the next `room.py build`.
