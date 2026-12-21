# Economy and farm efficiency

In my own words, with source, date and patch. OLD PATCH marks advice from before late 2026.

## Where souls come from

- Lane troopers are the steadiest income. Denying takes half a trooper's value from them;
  after 8:00 troopers drop their whole value. Poor last-hitting can cost about two thirds of
  early trooper income. Source: Prohibit, "Deadlock Souls Guide", Mobalytics, 2024-11-27.
  OLD PATCH.
- Duo lanes split the wave, so roaming, camps and breakables are worth relatively more for
  them. Same source. OLD PATCH.
- Jungle camps respawn every 4 to 8 minutes; small camps fit between waves, the big ones cost
  a wave early. Camp souls start unsecured. Same source. OLD PATCH.
- Soul lead compounds: level and stat milestones follow souls collected, not spent. Track the
  lead, not your own total. Same source.

## Farming pattern

- Push the wave before taking camps: a wave you leave is free souls for the enemy. Rob enemy
  camps right after clearing a wave on their side. Use area abilities on camps. Source:
  AlexStryker with Misclicked (top-5 Warden), "How to Improve Your Farming in Deadlock",
  Dignitas, 2024-12-17. OLD PATCH.
- Keep side lanes past the middle and take camps on the way between lanes; teleporters let you
  push one lane and appear in another. Same source. OLD PATCH.
- Don't take losing fights (2v4) unless you swing them, but come to the big ones: Mid Boss,
  objective defence, Urn. Same source.

Used by: the "farm" rule's better options (jungle, troopers), and the farm check comparing
each player with typical players of the same hero and with their own team.

## Deaths

- Respawn grows with game time: 8 s at 5:00, 38 s at 20:00, 70 s at 30:00, 85 s at 40:00,
  never above 90 s; +10 s when no enemy hero gets the kill. Source: deadlock.wiki "Respawn
  time", ramp changed 2026-06-30 and 2026-09-16 (current as of 2026-12-20).
- Unsecured souls (camps, Sinner's Sacrifice, crates) secure over time: about 0.4% a second
  plus a base that grows ~8% a minute; the trailing team secures up to 75% faster. On death,
  unsecured souls above 50 + 5 a minute drop as a Soul Bag anyone can claim; below that they
  are lost. Source: deadlock.wiki "Unsecured Souls", patches of 2026-11-26 and 2026-11-29.
- So a death costs the souls dropped plus the farm missed while dead, and that second part
  grows with game time. The site estimates the missed farm with the lobby's median income in
  the same stretch (`analysis.js`, "How mistakes are costed" popup).

Used by: `respawnAt` (only when a death has no recorded duration), death costs.

## Open questions (check with real data)

- Is the API's `gold_death_loss` the dropped Soul Bag, or also souls given to the killers?
  The site reports it as "dropped".
- Snapshot spacing in `stats`: the mock and the lane code assume 3 minutes. The analysis does
  not depend on it, but the turning point is only as fine as the samples.


## The farm loop and what a death really costs (Shotty)

Source: Shotty, "Just Give Me 33 Minutes, You'll Out Farm Everyone | Deadlock Farming Guide",
read through a youtubesummary.com summary (video id Y_bztlUbfgc, date not shown). Timers match
Deathy's late-2026 guide, so likely current.

- Waves first: take every wave, push several when safe. Loop: clear two waves, grab boxes, take a
  camp or Sinner's Sacrifice, be back for the next wave. Never let a camp or box cost a wave.
- 2:00 camps: give them to one player so that one scales. Supports: leave lane for a box cycle or
  two so the carry takes the lane souls; skip more than two waves only for a near-certain gank.
- A death costs more than the death screen says: missed waves, lost camps and boxes, and the enemy
  can push a wave into your Walker meanwhile. Solo kills and solo Walkers swing the most souls;
  fight kills are split, so fights are for space and objectives, not for farm.
- Don't take optional fights with a big unsecured soul bag, or just before an objective spawns.
  Spend souls before committing.
- Objectives: don't die defending a Guardian; take solo Walkers when you can; Shrines are worth a
  death; a carry should run the Urn.

Used by: the death cost (dropped souls plus the farm missed while dead) and the farm rule's better
option. "Unspent souls" are not a death cost: only unsecured souls drop (deadlock.wiki), so the
site does not count souls in the bank as lost.

## Soul sharing and catch-up souls (GuidesFactory roles guide)

Source: ItzMaze, "Deadlock Positions 1-6", GuidesFactory, 2026-11-08; built on a video from
2026-08-25 and the wiki as of 2026-10-19, before the City Never Sleeps update (2026-09-29) for the
map. OLD PATCH for numbers that the wiki changed later.

- Trooper last hit: 100% to one hero, 54% each for two, 36% each for three. Camps split evenly
  among allies who hit them. Kills: solo 125%, two heroes 57% each, three 28% each plus a killer
  bonus. Mid Boss and Rift souls go to the whole team.
- Catch-up: after 8:00 the two poorest heroes on each team get passive souls (2.5% and 1.5% of
  the team's soul income a second). So the poorest players' souls are partly lifted by the game:
  when one still shows as farming less than the team, the real gap is if anything bigger.
- Mid Boss about 3,000 souls (+50 a minute); Rift about 1,482 (+222 a minute from 13:00).
- Its comeback-respawn numbers (15% to 30%) are older than the wiki's 2026-11-29 change (0% to
  20%); keep the wiki's.
- Positions: 1 hard carry (safest farm) to 6 sacrifice (cheap utility, leaves camps to cores).
  Not official; the API has no role field, so the site can't judge farm by role.

Not used yet: soul-share splits would let the site tell "shared a wave" from "missed it".

## Spending: souls in hand add no power (hour 3, 2026-12-20)

Sources, all read as written pages or AI summaries, not transcripts:
- Wouks (Deadlock Academy, French, Eternus), "Le GUIDE ULTIME du LANING sur DEADLOCK (Eternus 2026)",
  video FLzp9VJbCdM, date unknown (2026), via youtubesummary.com. Author per the summary only.
- Dignitas, "How to Improve Your Farming in Deadlock", with Misclicked (Eternus 5), 2024-12-17.
  OLD PATCH (4-lane map, old securing formula); principles only.
- Deathy, "Deadlock Fundamentals: Efficiency", video n3EdDdPKed4, 2026-01-10, only through the
  tftbook knowledge base, which credits points by section: author per point NOT confirmed.

What they say:
- Spend as you go: first buy after the first wave, again around 800 and 1,600 souls (Wouks).
  Reset and buy before a fight, not after it (Deathy via tftbook; Dignitas).
- A big step in power comes at 4,800 souls put into one shop category (Wouks). Not used yet:
  needs the per-category bonus rule checked on the wiki.
- Benchmark: a farming hero in the high teens of thousands of souls by 15:00 in an even game
  (Deathy via tftbook). The site uses the hero's typical player at the match's rank instead,
  which is better grounded.

What the data says (checked by Claude on the data branch, 2026-12-20): in 17,522 pro player-games
(Eternus 6 and DLNS, 2026-11-09 to 2026-12-19) net worth at the end minus the price of the items
still owned was never below 0 (1st percentile 429, median 4,093). So net worth counts owned items
at their shop price plus souls in hand, and "net worth minus owned items" measures souls not
spent. A pro ending with ~4k unspent is normal (saving for a 6,400 item, game ending away from a
shop), so a fixed "too many souls" line would flag good players.

Used by: "Died with an item's souls unspent" (analysis.js `unspentAt`): at a death that counted
(objective lost, picked off, lost fight), the souls held at the sample a minute or more before the
death, minus every item owned at the death and the souls that death dropped, already covered the
next item the player bought (1,600 and up). Comparing with the player's own next purchase avoids
flagging someone saving for a bigger item. Every step can only make the number smaller, so it
never overstates. No soul cost: the souls are not lost. Also used by the late-items rule, which
now says whether the souls were already in hand at the usual buy time or went to other items.

## Big item timings depend on rank (real data, hour 4)

Source: the snapshot on the deadlock-data branch, 2026-12-20: pro builds (median buy time per hero
and item, 1,714 pro matches that week) against the API's all-rank average buy time per hero
(`hero_items`). 255 hero-item pairs with 20+ pro games and a price of 3,000+ souls.

- Pros finish the same big item a median 204 s earlier than the all-rank average (middle 80%:
  16 s to 382 s earlier). The all-rank number is a mean, so a few very late buys also pull it
  later.
- So one all-rank baseline is wrong at both ends: it lets an Eternus player's 3-minute-late item
  pass, and it holds a low-rank player to a pace players of their rank don't reach.
- Site: `item_times` in the snapshot (core.js `bigItemTimes`: per rank group and hero, the
  ranked-match average buy time of items of 3,000+ souls) and `itemTimeAt`, which the match page
  and "Mistakes that repeat" use with the match's average badge. Street brawl and matches
  without a badge keep the all-rank time. Still a mean, not a median: the API gives no buy-time
  spread per hero, so the 150 s threshold stays.


## Spike times on real pro games, and what missing sell times do (real data, hour 6)

Source: the pro database on the deadlock-data branch, 12,765 matches (Eternus 6 / DLNS games to
2026-12-20, the patch of that time). A "4.8k spike" is the first time a player's items in one shop
category add up to 4,800 souls, counted the same way as the pro build path (core.js spikeTimes).

- Median spike times for all pro player-games: weapon 10:25 (21,025 games reach it), spirit
  11:52, vitality 13:58.
- The player page has buy times but no sell times. Counting without sells gives the same spike
  time in 83% (weapon) to 91% (spirit) of games; when it differs, it is a median 1 to 2 minutes
  sooner. Medians move about 15 s sooner over all heroes; per hero the weapon median moves between
  70 s sooner and 16 s later (39 heroes with 50+ games). So the Builds tab treats a minute either
  way as on time, and says the player's times may read slightly soon.


## Soul values, farm pace and shared souls (Deadlock Handbook, hour 8)

Source: Deadlock Handbook, "Deadlock Macro Guide: Farm Faster and Make Better Map Calls" (Darrell
Jagdeo, page updated 2026-11-17, checked on the 2026-11-04 patch; the page itself warns that the
Nov 26 to 30 patches changed kill souls and other systems). Not a pro player; numbers are the
page's own, read 2026-12-20. Its stats sample is unnamed.

- Value at 10:00 / 20:00 / 30:00: a trooper wave 480 / 560 / 640, Sinner's Sacrifice 344 / 377 /
  411, a large camp 221 / 242 / 264, a medium camp 83 / 91 / 99. So a wave is worth about two large
  camps at every stage: waves first, camps on the way (agrees with Shotty, Dignitas, Deathy).
- Waves every 30 s to 20:00, every 25 s to 35:00, then every 20 s.
- Sharing: two players on one wave get 54% each (the team earns 108%); three or more add nothing,
  six earn less (96%). Kill souls shrink as more players share them: 1 player 125% of the base, 2
  115%, 3 85%, 4 70%, 6 50%. So stacking the whole team on one kill or one wave costs the team
  souls; splitting to farm and grouping only to fight or push pays more.
- Souls a minute across its sample: median 794 at 15:00, 869 at 20:00, 1,017 at 30:00; top 1%
  1,201 / 1,327 / 1,535. Souls by source at 20:00: troopers 45%, enemy kills 17%, camps 11%,
  crates and pickups 8%, objectives 7%, assists 5%, catch-up 4%.
- Mid Boss from about 20:00, with the team two or three kills up; respawns 7, then 6, then 5
  minutes after each kill (agrees with the wiki, hour 3).

Used by: the farm rule's "pace" option (wave about twice a large camp at 10:00) and the reading of
the Time card (farm share vs the lobby). The souls-a-minute benchmarks are not used: the site
already compares with typical players of the same hero at the same rank, which is fairer than one
lobby-wide curve.


## Time spent farming vs time spent elsewhere (site rule, hour 8)

Valve's match paths record, per hero and per path sample, whether the hero is out of combat, in
combat with heroes, with enemy NPCs (troopers, structures) or with neutrals (camps, Sinners, Mid
Boss). See match-data.md. From 10:00 on, the share of time alive spent on enemy NPCs and neutrals
is the hero's farming time.

- A player flagged for "Farmed less than your team" gets a cause when the match has it: farming
  time under 80% of the teammates' median share means the souls went missing in time spent
  elsewhere (out of combat, fighting); at 95% or more of it the time was there and the pace was
  low (wave before camps, area abilities, a loop: Shotty, Dignitas, Handbook values). The source
  that fell short (jungle, troopers, lane, kills) still leads when the time was on par.
- Thresholds are guesses until real samples exist: check with real.mjs how wide the farm-time
  spread is within one team, and whether supports always sit low (then compare within role).

## Soul numbers after the Nov 26 patch (GuidesFactory souls guide, hour 11)

ItzMaze (GuidesFactory), "Deadlock Souls Explained", 2026-10-31, updated 2026-11-28 for the Nov 26
patch, adapted from Ansonex's "How to Get MORE SOULS" (Feb 2026, before City Never Sleeps); the
author replaced the video's numbers with wiki values. Not a pro.

- Troopers: 100 each at 0:00, +2 a minute; half drops on the ground (can't be denied), half floats
  and must be shot. Waves every 30 s to 20:00, 25 s to 35:00, 20 s after.
- Sharing a trooper (each hero / total): 1 hero 100%, 2 heroes 54% (108%), 3 heroes 36% (108%),
  4 heroes 25% (100%), 6 heroes 16% (96%). Sharing loses the team nothing up to four heroes;
  each hero just gets less.
- Kill bounty 200 +50 a minute, capped 2,200 at 40:00. Killer / each assister: alone 125%; with 1
  assist 79% / 36%; 2 assists 44% / 20% (85% total); 3 assists 30% / 13% (70%). So more heroes in on
  a kill pay out less in total: ganks with the whole team are for objectives, not for souls.
- Objectives: 25% to heroes nearby, 75% over all six (see macro.md, Structure souls).
- Camps (Haunts): small 43 +0.46/min (from 2:00, back 1:25), medium 71 +0.77/min (5:00, 4:50),
  large 189 +2.04/min (8:00, 5:35); Sinner's Sacrifice 310 +3.35/min from 8:00.
- Soul Bag on death: unsecured souls at or over 50 + 5 a minute drop as a bag (3 minutes, any hero
  can take it with a heavy melee); under that they are lost. Securing: 0.375% of unsecured souls a
  second plus a flat amount that grows (1,000 unsecured: about 6.3/s at 10:00, 9.3/s at 20:00),
  up to 75% faster when 20% behind.
- Comeback souls: up to about 28.5% extra from troopers, camps, Sinner's and objectives at a 20%
  net worth gap; a trickle to the two poorest of each team after 8:00.
- The video's "35-40k souls at 25 min, about 60k at 45" are one player's own games: not a benchmark.

Use on the site: the farm advice (waves before camps) and the away/short notes already agree. The
kill split explains why "Fights won" counts objectives taken after, not kills.

## Patch of 2026-11-29 changes to the numbers above (hour 13)

Valve's notes via patchbot.io (second-hand, see macro.md "Late-November patches"): the share of an
objective's bounty that goes to the heroes nearby rose from 25% to 40%, so the 25/75 split in the
section above is out of date for structures; camps grow 1.5% a minute (was 1.08%), so late camps pay
about 9.5% more at 30:00 than the Handbook's figures; Medium camp 85 souls (was 71). Comeback souls
(11-26) are about 5% smaller and up to 80% go to the two poorest players on the trailing team. The site
shows no soul numbers that depend on these splits, so nothing on the page changes.

## Camp timings, mid 2026 (hour 17)

- Small camps first appear at 2:00 and come back 1:25 after the last creep of the camp dies; medium
  camps first appear at 5:00 (moved from 6 to 7 min in a May 2026 balance pass). The timer starts
  only when the camp is empty, so a creep left alive delays it. Neutral health and damage grow about
  0.5% a minute. Source: ExpCarry "Deadlock Advanced Laning Guide" (editorial team, not a pro,
  updated 2026-06-27, no patch number). Conflicts with the older "4 to 8 minutes" line above (OLD
  PATCH); neither is checked against the game files, so no rule uses a camp respawn time.
- Before 10:00 a trooper pays the last hitter directly and drops an orb; after 10:00 the orb is the
  whole value, so a kill whose orb nobody takes is worth nothing. Same source. Agrees with the wiki
  laning page read in hour 5.
