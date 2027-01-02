# Deadlock tab: what the owner needs, and the rules learned

Read this before changing anything under `deadlock/`, and check the work
against it before handing it over. When something is asked for, fixed or turns
out wrong, add one short rule here.

## What the owner needs

- Everything deadlocklabs.gg can do, presented cleaner. It's inspiration, not
  something to copy: the tab has its own look, and Claude has full creative
  freedom on it.
- Speed first (Dec 28): pulling data must be very efficient. When speed and looks pull apart, speed wins.
- The look is noir: black, smoke greys and silver, one stamp red, film grain. The section
  "Look" of PLAN.md has the rules.
- Premium, correct and helpful. Every claim must follow from the match data.
- History reaches far back (90 days of pro matches), stored efficiently, and
  the data refreshes on its own.
- Real builds, never written summaries: in-game build ids from Eternus
  players and pros with more wins than losses, in buy order. No
  early/mid/late percentages.
- One mode dropdown: All, Ranked, Standard, Street Brawl.
- Item pictures are the icons on the wiki's Items page.
- Claude commits only to `claude-auto`. Nothing goes to main or
  `deadlock-data`.

## Pages and layout

- Design each view from the question a player asks, then fetch for it.
- Always show a number against a baseline: a typical player of the same hero
  and rank, as a percentile or a marker on a bar.
- The layout explains itself. No "click", "hover" or "tap" lines and no
  paragraphs explaining a chart.
- Nothing may overflow the screen at 390, 768, 1024 or 1440 px. Grid columns
  use `minmax(0, 1fr)`.
- A row of tabs stays on one row.
- A wide table on a phone keeps its name column pinned (sticky first
  column); a table whose key number would sit past the edge becomes cards
  under 560 px, each stat with its own label.
- A new match card goes into the tab it belongs to, not onto Overview by
  default. Look at the whole page before handing over.
- A time in the match review links to the map table at that moment, with the
  heroes involved marked (`boardLink` in `papers/match/words.js`). A new timed
  finding links the same way.
- Stretched charts keep their text and markers in HTML over the SVG. SVG text
  shrinks to nothing on a phone.
- A list longer than a screen shows its strongest part and a way to the rest.
- When the lasting half of a page (who, and the answer) stands beside the changing half, the changing half repeats none of it.
- Try a drawing on the fullest case the real data has, not on the example it was designed with: 13 items of one kind lay over each other on a clock that looked right with 7.
- A few games prove little: a build that won 3 of 3 stands after one that won 20 of 29, and the count stands beside the rate.
- A group that is compared is seen whole: all 44 heroes in one window beat seven large ones and a line to pull.
- A row of tabs that is typed anew puts the keyboard back on the tab that is chosen: an address in the place of another is told a moment after the press.

## CSS

- Search the styles for a class name before using it. Shared names have broken
  pages three times.
- Don't use short global names such as `.s0`, or `!important` colours.

## Data

- The snapshot is the first download: put in it only what a page reads, and
  keep numbers to 5 decimals (compile.mjs). Measure its size before adding to it.
- A page never waits for data it doesn't need: one `await` on the snapshot's live refresh kept every player's file
  back 12 s. Check with `speed.mjs`, also with an old hourly file.
- Cut the times in API addresses to the hour or the day. Cut to the second, no cache ever knows the address again.
- A workflow that starts itself needs two brakes that don't trust each other: it checks that the wait exists, and
  measures it afterwards (`hourly.mjs`).
- A file named by its content must hold no clock: "30 days ago" as a time renames it every hour. The reader works
  such a time out from the index.
- An answer that is empty, or under half of the last one, is a fault more often than news: keep the last one for a
  day. A part that fails never stops the others, and all of them share one time limit (`answers.js`).
- The API's heavy questions take 1 s or 20, by the hour of the day. Slow ones take turns, and none may hold up the rest.
- Files that name things by their place in another file belong to one index. A stored one remembers which other
  file it was read with, or two visits (or two tabs) mix into numbers of the wrong item.
- What a browser may refuse (IndexedDB, a cache) gets a time limit and a way without it, tested by breaking it.
- One question for one screen: name only the fields it reads, and ask for the rest when a sheet needs it. A
  game's lobbies weigh ten times its own row.
- Post GraphQL as plain text (`client.js`): JSON makes the browser ask the other site for permission first.
- GraphQL's match history isn't the REST one: a rank stands on games that moved none (their `ranked_delta` is
  null), and within Eternus it is off (`badgeAfter`). A game's details come minutes to days after its line.
- A fake API agrees with whatever the code expects. Hold a rewritten question against the page before the change on two or
  three real players, line by line (`BEFORE=` in `pages.mjs`): that found the wrong ranks.
- A search starts to move before its answer is there, and is asked in the first pause of the typing. Eight seconds without an
  answer is told as a failed one: the client's own retries go on for half a minute.
- What a late answer types is read again at that moment. Names or items read when the question went out may be from
  before the items came ("Hero 79", buy times against the wrong builds).
- A page typed anew when numbers come keeps what someone is typing in its field, and the keyboard in it (`put` in `plain.js`).
- "Not asked yet" and "there is none" are two answers. A file that mixes them makes a page say something false.
- Round an average once, to the digits the papers print. Rounded to one digit more and then printed, some turn out
  different.
- Check each field against `.claude-auto/knowledge/match-data.md` before
  trusting it. Guessed shapes have been wrong.
- The fake API must copy the real format, not what we expect it to send.
- Paths can start late or drift, and dead samples sit at 0, 0. Use `tracksOf`,
  and show no position rather than a guessed one.
- Handle leavers (`goneAt`): leave them out of medians and farm checks.
- The Mid Boss has `team_killed` and `team_claimed`. A steal is not "let go".
- Round times to the second before splitting them (`mmss`).
- A name used twice in one object switches the first off without a word: two parts called `board()` in
  `godot.mjs`, and only one test ran.
- Stats samples are 3 to 5 minutes apart: no souls swing can be pinned on one fight. Describe a
  fight by its deaths, heroes there and the objectives around it.
- Compare buy times only with players who bought in the same order
  (`orderTimes`), never with the API's mixed average. Show a dash where the
  data is thin.

## Match analysis: judging a mistake rule

Most rules that looked good only measured which team lost. Before a rule
ships:

1. Build it inside `next/match/` and judge it with `study.mjs`. A side script
   can find candidates but never decide.
2. It must beat the death count ("odds vs deaths") on every held-out set, not
   just the set it was tuned on.
3. A rule about team events must also hold at the same number of those events
   ("+fights").
4. Test a sub-case against its control (`--split`): the same condition
   without the part the advice is about.
5. Ask whether its condition is close to the result itself, like being behind
   or objective damage. If so, it says nothing about the player.
6. It must hold where the player had a choice, not only where the game was
   already being lost.

Never cost the same thing twice. Judge farm against both the hero's typical
player and the player's own team. Tag each mistake Sure, Likely or Possible.

**Tried and retired. Don't bring these back without new evidence:**

- late big items
- missing resist or crowd-control answers
- "picked off", lone deaths, and picks on the enemy's half while behind
- dying in a lost fight
- being away from a lost fight
- dying as a Guardian or Walker fell (the Mid Boss and the base still count)
- little damage on objectives
- farm time late in the game (never shipped)
- being away from a falling structure, or not trading for it (only measures being behind)
- being late to a fight the own team opened (winners open more fights, so it marks them more)
- being late to or absent from the team's opened fights as a share of chances (winners still do it as much or more)

A check that finds nothing may only lack its data: count what it finds from
the page's own rows against the whole matches (`analysis.mjs` does it for
"dead as an objective fell") before calling a player clean.

Lane counts only lanes lost with no lane death, and unspent souls only deaths
from 20:00 (tagged Possible: it fails "+fights" on set C).

## Checklist before handing over

- [ ] The work matches "What the owner needs", and anything left out has a
      reason in the report.
- [ ] No instruction text on any page.
- [ ] Looked at with the real art at 1440 and 390 px; if the art can't be reached, say so and stop, never draw a stand-in.
- [ ] Every number has a baseline next to it.
- [ ] No sideways page scroll at any width.
- [ ] `node dev/check.mjs` and `node dev/deadlock/smoke.mjs` pass.
- [ ] The part of `node dev/deadlock/godot.mjs` that shows it passes after any layout change.
- [ ] `node dev/deadlock/real.mjs` was run after any analysis change.
- [ ] Committed only to `claude-auto`, after the tests passed.
