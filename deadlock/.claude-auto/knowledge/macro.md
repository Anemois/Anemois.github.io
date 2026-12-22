# Macro: timing, objectives, fights

In my own words. Each point: source, its date, the patch it was written for, and where the
site uses it (`analysis.js` rule). Points marked OLD PATCH were written before changes that may
have moved the timings; treat them as direction, not numbers.

## Phases (Deathy's macro guide, text version)

Source: Deathy, "Deathy macro guide (text version)", r/DeadlockTheGame post 1k9f49w,
about late April 2025. OLD PATCH: a comment in the thread says a later patch changed the early
game, and Deathy said he would update once the impact was clear.

- 0 to 8 min: play the lane. Ahead: damage their Guardian. Behind: keep your Guardian from
  taking damage.
- 8 to 10 min: Sinner's Sacrifice spawns; shove waves, farm your own, steal theirs if ahead.
- Urn every 5 minutes from 10:00: take it when the side lanes are pushed, you have more heroes
  up, or you're ahead; contest it if they take it.
- 11 to 15 min: shove waves and take Guardians. Walkers are tanky and deal little damage, so
  don't stand at them without a reason.
- 16 to 20 min: pressure Walkers with waves; take one after a won fight. Don't fight at a
  Walker without your troopers.
- Mid Boss: 16 to 20 min only after a decisive won fight; after 20 min, consider it after any
  won fight; late, one or two kills can be enough.
- After a won fight on their side: do the riskiest thing first, while you still have the
  numbers.
- Push one more wave each time you are strong; pushed waves cut their zipline movement and
  deny their comeback Urn.
- Ask why you are taking a fight. Take fights with an item, map, objective or numbers edge, or
  around the Urn, Guardians and Walkers. Don't commit too many heroes to one objective.
- Ahead: play on their side of the map and farm it. Behind: defend objectives and punish
  overextension; comeback souls are bigger then.

Used by: the "lead not used" note (a 4k+ lead held 5 minutes with no objective), the "lost
fights" better option, the "dead when the objective fell" better option.

## Comeback mechanics that make an unused lead shrink

- Kill bounty grows with how far behind the killing team is. Source: Prohibit, "Deadlock
  Souls Guide", Mobalytics, 2024-11-27. OLD PATCH (numbers may have changed).
- Comeback respawn: after 10 min, killing a hero richer than the killing team's average adds
  6 to 22 s to their respawn; the wealth threshold now ramps 0% to 20% (was 15% to 30%), full
  at 25 min. Source: deadlock.wiki "Respawn time", patch of 2026-11-29 (current).
- Unsecured souls secure up to 75% faster for the team that is behind (was 50%). Source:
  deadlock.wiki "Unsecured Souls", patch of 2026-11-26 (current).

Used by: the wording of the "lead not used" note, and (hour 3) its size: a lead counts only at
4k+ and 5%+ of the trailing team's souls (deadlock.wiki Comeback: the trailing team's bonus scales
with the gap in percent, up to +28.5% at a 20% gap, first 3k ignored). The 5% is the site's own
line, a quarter of the way to the full bonus.

Real data (pro database on the data branch, 8,600 matches, checked 2026-12-20): the median
winner's end lead was 23.7k at 10-15 min, 44.8k at 20-25, 35.9k at 30-35, 25.6k at 40-45 min;
as a share of the loser's souls 45% early, 18% at 30-35, 9% at 40-45. Winners were behind at the
end in 3% of 30-35 min games, 7.5% of 35-40, 12% of 40-45, 18% of 45+ (late base fights swing
games). So a flat 4k is a real edge at 10 minutes and noise at 35.

## Fights (my own model, stated as a rule of the site)

- Deaths no more than 20 s apart are one fight. A fight is won by the side that lost two fewer
  heroes, or lost none against one or more. Not from a guide: a working definition, tuned on
  nothing yet. To check against real matches when the API is reachable.

## Structures, map objectives and waves (deadlock.wiki Strategy)

Source: deadlock.wiki "Strategy", last edited 2026-12-17 (current; the page gives no patch
dates, so numbers may lag a patch).

- Souls for destroying a structure: Guardian 1,250, Walker 3,500 (plus an extra item slot),
  Base Guardian 1,000, Shrine 2,000. 30% to the heroes who did it, 70% split over the team.
  CORRECTED hour 2: the wiki's Walkers page gives 3,675 (the 2026-09-16 patch raised the Walker
  bounty 5%: 3,500 x 1.05), 25% to nearby heroes and the rest over all six. The site now uses
  3,675. The wiki's Soul page (stored copy 2026-12-19) gives Guardian 1,375 (40% to nearby
  heroes, 60% over the team), Base Guardian 1,000, Shrine 2,000, Mid Boss 1,500 (+25 a minute,
  team-wide); the site now uses 1,375 for the Guardian. The Mid Boss figure conflicts with
  GuidesFactory's 3,000 (+50) from 2026-10-19: unresolved, so the site shows no Mid Boss number.
  Used by: "Dead when the X fell" facts name what the structure gave the enemy.
- Base Guardians shield the Shrines from trooper damage until one set is down; a Shrine down
  sends stronger troopers down its lane.
- Patron falls in two phases; after the first, the attackers' dead respawn up to 20 s sooner.
- Mid Boss: killing it spawns the Rejuvenator (OUT OF DATE: team buffs and instant respawns; since late 2026 it gives revive credits, see "The Rejuvenator window").
  Avoid dying when the Mid Boss is up or about to be. Used by: "Dead when the Mid Boss fell".
- Urn from 10:00 every 5 min; Unstable Rift 10:00 to 12:00 then every 8 min; bridge buffs every
  5 min for 160 s. Not in the match metadata as far as known, so not used yet.
- Waves every 30 s, faster later. Leave the lane right after a wave and be back for the next.
  Pushed waves extend your ziplines and help push Guardians and Walkers. After the lane phase a
  deny gives the denier the whole trooper.
- Kills matter more later: longer respawns and more income missed. Used by: death costs grow
  with game time through respawn length and the lobby's income rate.


## Fights, Walkers, Urn, Mid Boss and the base (Metro, macro guide part 2)

Source: Metro, "Deadlock Macro Guide" part 2 (fights, objectives, base siege), YouTube
bjPveO-_Pgs, read through a LunaNotes summary dated 2026-06-04. The summary's transcript spells
the Urn "Earn". OLD PATCH: GuidesFactory's write-up of the same video (ItzMaze, 2026-10-29) dates
the upload 2026-02-24, before the Urn rework and the Rift (2026-06-30), the Mid Boss spawning at
game start (May 2026) and the City Never Sleeps map (2026-09-29). Its fight and push rules still
hold as direction; its Urn rules predate the rework.
Checked against the wiki by GuidesFactory: Walkers take 65% less player damage and regenerate
until your trooper wave reaches them, and less weapon damage the more attackers are near (20%
with 3, 50% with 6), so a lone split-pusher is efficient. Metro's claim that Walkers resist
spirit damage does not match the wiki (0% spirit resist).

- Fight with an edge: the 4,800-soul category spike, maxed key abilities, more ultimates up
  than the enemy, high ground. Fight under your own Walker when behind (it soaks damage and gives
  allies about 15% resist); teams that are ahead tend to over-chase into it.
- Push a Walker only with a reason: two or more heroes up after a won fight (6v4, 5v3); all three
  lanes pushing at once so the enemy must split; or a split push while a big fight happens
  elsewhere (worth it almost every time, even if the pusher dies). Push the trooper wave first.
- Urn: within about 10% souls, take it (forces a reaction or is free money); more than 10%
  behind, it is the main comeback tool; ahead, carry it to deny their comeback souls.
- Mid Boss: the strongest objective (souls and up to three Rejuvenator lives). Take it after about
  20:00 with at least two enemies dead, while they chase the Urn, or when far ahead. Contest the
  enemy's Mid Boss almost always: heroes in the pit take damage, and a free Rejuvenator is worse
  than losing heroes in the contest. If you can't reach it, trade for a Walker or the Urn.
- Base: go in when about 35-40k souls ahead or holding three Rejuvenator lives; otherwise clear
  Walkers and their jungle while the lives last. After the Patron's first phase, check health,
  lives and enemy respawns; back out if they are all up and you have no lives left.

Used by: the objective list's heroes up (two or more up is the guide's line for pushing), and the
"let the enemy take the Mid Boss" note (contest unless outnumbered; trade a Walker if not).
Not used yet: the 35-40k base line and Urn rules (Urn and Rejuvenator use aren't in the match data
as far as known).

## Wave priority before timers (Ghoul)

Source: Ghoul, "ABUSE This Mechanic in DEADLOCK to Win More Games", read through a
youtubesummary.com summary (video id IDxXf-URcXU, date not shown; patch unknown, check timers).

- The wave 30 s before a timer (1:30 before the 2:00 camps, 4:30 before the 5:00 bridge buff) is
  the high-stakes one: arrive with health and cooldowns, win priority, then take the timer or
  steal theirs. Don't spend them on low-stakes waves; if one is lost, clear it under your tower.
- About 120 souls before 3:00 is a real share of early net worth (earlier ability points).

Not used yet: the API has no per-wave data. Lane souls at 9:00 stand in for it.

## Timers and the Rift (Deathy, beginner guide updated late 2026)

Source: Deathy, "Deadlock for Beginners in 20 Minutes (Updated Late 2026)", read through a
youtubesummary.com summary (video id 7L-j1mjASk0). CURRENT for late 2026.

- 2:00 small camps; 3:00 boxes; 5:00 bridge buffs and medium camps; 8:00 strong camps and
  Sinner's Sacrifice; Urn every 5 min from 10:00.
- Unstable Rift: usually 11-13 min, back about 6-8 min after capture; souls plus stronger Rift
  troopers, with a comeback edge for the trailing team: the leader shouldn't overcommit, the
  trailing team should usually contest.
- Walkers: focus them from about 13-14 min; a death that secures one can still pay off for the
  team. Mid Boss drops a Rejuvenator (up to three uses, one extra life per player).
- Base: both Base Guardians, then both Shrines, then the Patron; take the Mid Boss first when
  possible. Patron's second phase: stand in the circle; two defenders in it make it invulnerable.

## Mid Boss, Urn and Rift numbers (GuidesFactory macro guide, wiki-checked)

Source: ItzMaze, "Deadlock Macro Guide: When to Fight, Push and Take Midboss", GuidesFactory,
2026-10-29, wiki facts checked 2026-10-19 (after the 2026-06-30 Urn and Rift changes; before
patches after 2026-10-19).

- Mid Boss: 3,000 souls (+50 a minute), two permanent buffs a player, a Rejuvenator with up to 3
  credits (each revives a dead ally in place after 3 s, buff lasts 3 min). Respawns after 7 min,
  then 6, then every 5.
- Urn (reworked 2026-06-30): from 10:00 every 5 min, alternating side-lane bridges, delivered on
  the other side of the map; 250 souls + 70 a minute plus 4 random permanent buffs. The trailing
  team gets bonuses up to a 15% net-worth gap. Held 45 s it starts draining.
- Rift: first at 10-12 min, then every 6-8 min; 12 s capture with one team inside (6 s for the
  trailing team, up to 18 s for the leader); 1,482 souls + 222 a minute from 13:00, team-wide.
- Base: Shrines take no damage until a pair of Base Guardians falls; their bullet resist drops
  20% per nearby attacker (0 at three). Patron phase two takes 50% less damage with one defender
  in the pit, none with two. Killing phase one cuts defenders' respawns by up to 20 s.

Used by: the "Mid Boss let go" note's wording (Rejuvenator lives). Not used yet: Urn and Rift are
not in the match data as far as known.

## Timers and priorities, late 2026 (hour 3, 2026-12-20)

Sources: Wouks laning guide (above, in economy.md); Guides Factory "Deadlock Farming Guide 2026"
(ItzMaze, from AndrewChicken's video of 2026-10-02; page updated 2026-11-24, City Never Sleeps
patch); Deathy "Fundamentals: Efficiency" via tftbook (author per point unconfirmed); deadlock.wiki
Soul, Comeback and Mid Boss pages (read 2026-12-20). Check numbers on the wiki before a rule
uses them: the 2026-11-26 to 11-29 patches changed many.

- Lane: waves every 30 s; small camps and crates from 2:00, bridge buffs at 5:00, Sinner's
  Sacrifice and large camps at 8:00, Mid Boss, Urn and end of laning near 10:00 (Wouks). Medium
  camps: Wouks says 6:00, Guides Factory 5:00. CONFLICT, unresolved.
- Roam in lane only to help another lane, missing one or two waves at most, about a minute round
  trip (Wouks). Behind: clear waves and don't die. Ahead: push and take enemy camps.
- A camp's respawn starts only when its last enemy dies: a camp left with one alive never comes
  back (Guides Factory). The API has no camp data, so the site can't check this.
- Priorities by phase (Deathy via tftbook): before 8:00 waves first; 8-15 waves, then Urn if
  favourable, Sinner's and vaults; 15-25 waves first, then turn won fights into Urn, Walker or Mid
  Boss; after 25 one good fight turned into Mid Boss or base.
- Comeback (wiki): the trailing team gets up to +28.5% on troopers, camps and objectives at a 20%
  net-worth gap (first 3k ignored). A raw soul lead overstates how far ahead a team really is;
  keep that in mind before calling a lead "thrown".
- Mid Boss (wiki, 2026-11-26): respawns 7 min after the first kill, 6 after the second, 5 after
  later ones. Don't die when it is up or about to be (wiki Strategy). The Soul and Mid Boss pages
  disagree on the Rejuvenator crystal's souls (500 vs 1,500, +9/min); the site shows neither.
- Dignitas (OLD PATCH): push waves before camps, because trooper souls are secured and camp souls
  are not; steal an enemy camp right after clearing your own camp and the wave.

## Fights and positioning (tftbook knowledge base, hour 4)

Source: the tftbook.pages.dev knowledge base, built from F2NKe (BrcJ9h4mulc, 2026-01-05), HERESY
(X9yhG5vKca4, 2026-01-26) and Deathy "Fundamentals: Efficiency" (n3EdDdPKed4, 2026-01-10). The
base does not say which line came from which video, so these are second-hand and unattributed.
Patch: January 2026, before the Sep 2026 map and soul changes; direction only, no numbers taken.

- A won fight is worth what it is turned into: wave or pick, then camps/vaults/Urn, then a
  structure, then Mid Boss or base. Kills alone are temporary. (Matches the site's "fights won,
  converted" count and the lead-not-used note.)
- By phase: 8-15 min take Urn and Sinner's/vault windows if the contest is good; 15-25 min clear
  waves first, then turn a good fight into Urn, Walker or Mid Boss quickly; 25+ min find one good
  fight and turn it into Mid Boss or base.
- Push Walkers and base only after a won fight that can be turned into it quickly. (Same as
  Deathy 2025 and Metro; still no structure-damage timeline in the data, so the site can't tell a
  failed push from a lost fight yet.)
- From behind: steady wave and camp cycles and picked contests; no desperation fights that give
  away more map than the objective is worth.
- Before a fight: count the enemies you can see and the ones missing; commit when your
  cooldowns, items or ults are up and theirs are not; back off when the count changes.
- Avoid split plans: several players clearing one safe lane, or each player on their own plan.
  The closest player owns an unmanaged lane until someone takes it over.
- Rough benchmarks (coaching, not pass/fail): by 15:00 a farming hero is often in the high teens
  of thousands of souls. Not used by the site: the per-hero typical player at the match's rank is
  a better baseline than one number.

Used from hour 7: "Little damage on objectives" (analysis.js objdmg) puts the first two points to a
player: the team pushed (teammates' median objective damage 4,000+) and this player hit far less
than them and than typical players of the hero. Possible / Likely only, no soul cost.
Retired Dec 22 (knowledge/match-data.md, "Little objective damage"): a team's objective damage is
close to the result (winners' median higher in 353 of 360 real matches), so the rule mostly read
which team won. The advice is still sound; the data can't tell one player's choice from it.

What the site could use in hour 4: nothing new as a rule (each point is already behind the fight
conversion count, lead not used, Mid Boss let go and deaths before objectives). What it needs to
use more: positions (death_details.death_pos, match_paths) for "split plans" and "died ahead of
the team", which the sample matches from hour 4 on will let me check.

## Laning and leaving lane (deadlock.wiki Laning, hour 5)

Source: deadlock.wiki "Laning" (the page footer says last edited 2026-12-17; current). No patch
dates on the page.

- The lane phase ends when half or more of the map's towers (Guardians) are down, not at a set
  time. The site judges lanes at 9:00 as deadlock-api's own tracker does; a lane can end earlier or
  later than that, so the lane check stays "Likely" at best.
- Lane Guardians lose their resists at 6:00 and take 50% more damage from 12:00: pushing a
  Guardian is cheaper from those times on.
- Leave the lane right after the wave dies and be back before the next one (waves every 30 s);
  a trooper wave pays more and faster than a camp, so camps fit between waves.
- A camp respawns only after its last neutral dies: leaving one alive in the enemy's jungle stops
  their camp from coming back. Not visible in the match data.
- After the lane phase a deny gives the denier the trooper's whole value.

Used by: nothing new on the site; it backs the lane check's 9:00 caveat and the farm rule's
better options (waves before camps).

## Where heroes die: alone or near the team (site rule, hour 5; no longer a mistake since Dec 22)

- A pick (no other death within 20 s, no objective taken) is "alone" when no living teammate
  was within 40 m. 40 m covers gun range and most ability ranges, so a teammate that close could
  have joined or traded. This is my own threshold, not from a guide; the guides behind the idea:
  Shotty and Metro (don't farm enemy jungle when the enemy is missing, play the side your team
  holds) and the tftbook team-fighting lines (fight next to your team, never alone).
- A pick with a teammate inside 40 m who didn't trade back gets the other advice: fight next to
  them or back off together.
- To check on real matches (dev/deadlock/real.mjs): game units read as inches (39.37 a metre),
  path position vs death_pos, walking speed 6 to 10 m/s. Retune 40 m once real picks are seen.

## The Rejuvenator window (deadlock.wiki Rejuvenator and Strategy, hour 9)

Sources: deadlock.wiki "Rejuvenator" (stored copy 2026-12-19; its latest change is the 2026-11-30
patch: crystals fall 6.5 s, was 7.5 s), "Strategy" (edited 2026-12-17). CURRENT.

- The Rejuvenator lasts 3 minutes or until its revives are used. Up to 3 credits, one per
  crystal claimed (heavy melee once the crystal lands). A hero who dies with the buff revives in
  place after 3 s at full health and uses one credit. Each claim also heals the claimer and gives
  the team 500 souls (+9 a minute), split equally.
- Together with Metro (take Walkers and the base while the lives last; base at 35-40k ahead or
  three lives) and Deathy (Mid Boss first, then the base): the Rejuvenator is a push window. A
  team that takes it and then takes no structure has spent the strongest objective on souls only.

Used by (site rule): "What decided it" notes a Rejuvenator after which no structure fell to the
team that claimed it within 7 + 180 + 30 s (drop, buff, walk to a structure). Games that ended in
that window are skipped. Likely when that team was not behind at the last sample before the kill,
Possible when behind (it may have been defending). Never Sure: the Urn and the Rift are not in the
match data, so a team that used the window on them reads as unused. Shows deaths on each side in
the window (a revive may itself be recorded as a death: check on real samples).

## Structure souls: the wiki disagrees with itself (hour 9)

- Lane Guardian page (edited 2026-12-20): "its soul bounty is granted to every alive hero on the
  team that destroyed it", infobox "Total Souls: 1375"; history: 1,500 -> 1,250 (2026-06-30),
  +10% (2026-09-16) = 1,375.
- Souls page (edited 2026-12-16): Lane Guardian 1,375, "40% to nearby heroes and 60% among the
  team". Strategy page (2026-12-17): Guardian 1,250, 30%/70% (out of date).
- Walker page (edited 2026-12-11): 3,675 total, 25% to heroes nearby (or who hit it in the last
  20 s), the rest over all six.
- If the Lane Guardian page means each living hero gets 1,375, a Guardian is worth up to 8,250
  to a team. Unresolved. The site keeps "1,375 souls to them" (the infobox total) and builds no
  cost on it. Check on a real sample: a team's gold_sources bosses/objective jump when a Guardian
  falls (real.mjs prints stats).
- Camps: a camp's respawn timer starts only once every neutral in it is dead (Strategy and Laning
  pages), so leaving one alive stalls it. Added to the farm-pace advice.
- Hour 11: GuidesFactory's souls guide (ItzMaze, 2026-10-31, updated 11-28, Nov 26 patch, numbers
  checked against the wiki) gives one rule for objectives: heroes nearby get 25% (cut 2026-09-16)
  and the other 75% is split over all six; solo Walker about 1,380 for the taker and 459 a
  teammate. That reads 1,375 as a team total, like the infobox. Still unconfirmed on real data;
  the site's "1,375 souls to them" stays a team total.

## Grouping: who was missing when the team lost a fight (hour 10)

Sources:
- Deadlock Handbook, "Mid Game Guide: Roaming, Ganking and Pushing" (Handbook team, updated
  2026-11-28, checked on the 2026-11-27 patch; the page warns the Nov 29-30 patches may have moved
  its numbers). Not a pro.
- Metro, Deadlock Macro Guide part 2 (bjPveO-_Pgs, via LunaNotes again; mid 2026 or earlier).

What they say (own words):
- Split to farm, group when there is something to take: objectives, winnable fights, picks. Keep one
  hero per side lane on waves; the rest take camps, Sinner's Sacrifices, Urn and power-ups
  (Handbook). Shared wave or camp souls: 54% each for two, 36% for three, 25% for four (Handbook, so
  grouping all the time costs farm).
- Arrive about 30 s before an objective spawns (Handbook).
- A hero who farms all game and never joins fights hurts the team: souls only help where the fights
  are (Handbook).
- Metro: if you can't reach a Mid Boss fight in time, trade: take a Walker or the Urn elsewhere. A
  Walker split-pushed during a big fight elsewhere is "99% of the time" worth it. Push Walkers when
  up two heroes; don't push after an even fight without a Rejuvenator. Track enemy ultimates.
- Never let a big wave reach your Walker unanswered (Handbook): clearing such a wave while the team
  fights is not a mistake.

Site rule built on it (analysis.js `awayOf`, mistake key `away`, no soul cost):
- A fight after 9:00 the team lost by the fight rule (two or more of its heroes dead), with no
  objective taken by that team from 30 s before to 60 s after (else it was a trade, Metro).
- A hero of that team alive and not just respawned (back 20 s or more before it), who landed none of
  its kills, never within 60 m of any of its deaths at the moment of that death, and not fighting
  heroes elsewhere (combat_type "heroes" in a quarter or more of the samples from 15 s before).
- Count on each side: heroes who died in the fight, landed one of its kills, or stood within 60 m of
  one of its deaths. Likely when the team was outnumbered and the heroes away would have evened it,
  and this hero wasn't on troopers or a structure; otherwise Possible. Never Sure: the call to farm
  may have been the team's, or the fight a surprise.
- "Late": closest point under 60% of the distance at the fight's start (on the way).
- My thresholds, not from a guide: 60 m (wider than the 40 m "alone" line, since a hero at the edge
  of a fight still counts), 20 s respawn grace, the trade window. Retune on real samples
  (real.mjs prints every case with distance and activity).

## Fights taken a hero short (site rule, hour 11)

- Who was in a fight: died in it, landed one of its kills, or stood alive within 60 m of one of its
  deaths as it happened (same line as "away", FIGHT_NEAR). Each fight gets f.size [team 0, team 1].
- Shown: the turning point's fight ("won a 4-for-1 fight at 15:50, 6 heroes against 5") and every
  fight dot on the souls graph.
- Note on "What decided it" (Likely): a team lost 2+ fights after 9:00 with fewer heroes there than
  the enemy, and those are at least half the fights it lost then; fights it traded for an objective
  (30 s before to 60 s after) are left out, as for "away". Each fight lists how many of that team's
  heroes were counted away from it.
- Basis: Metro part 2 (push Walkers only 2 heroes up; contest the Mid Boss even a hero or two down,
  so being down isn't always wrong: the note needs a pattern, not one fight), Deadlock Handbook mid
  game (group when there's something to take), tftbook pre-fight check (count visible and missing
  enemies before a fight).
- Can't tell a fight a team chose from one it was jumped into. The advice covers both (move as a
  group, back off when heroes are missing).
- Check on real samples (real.mjs prints every fight's size): if most read 6 v 6, the 60 m line
  is too wide; if most read 1 v 1, too narrow.

## Where deaths happen on the map (hour 12)

- MetaBot.gg, "Team Fighting in Deadlock" (Dakota Chinnick, published 2026-07-25, updated
  2026-11-27; no patch named, not a pro): frontline heroes in front, damage behind them; a carry
  standing ahead of the tank loses fights; spread so one area ability can't catch everyone; engage
  with a pick, a landed key ability, a numbers or respawn edge, or an enemy caught on an objective;
  wait for a teammate who is about 30 s out; reset when split up or when a teammate is still walking
  back. Agrees with the grouping and fights-taken-short rules; adds no distances.
- Same guide, when ahead: take the free objective, farm safe camps and make the enemy fight into your
  cover. It says nothing about dying deep in enemy territory.
- Which half a death is on means different things by the lead (Deathy's macro text, hour 1: ahead,
  play and farm on their side; behind, defend and punish overextension; Shotty and Metro: don't farm
  the enemy's jungle while their heroes are missing). So the site's deaths map only counts deaths on
  the enemy's half and doesn't call them mistakes. A rule could come later, once real matches show
  how often trailing teams die alone past the middle: e.g. "died alone on the enemy's half while
  your team was behind" (would need the souls lead at the death, which the analysis has).

Used by: the match page's "Where heroes died" card (counts only) and its "?" popup.

Site rule since hour 13 (analysis.js `behindAt`, `e.deep` on a pick): a pick (no other death within
20 s, nothing traded) on the enemy's half of the map, past the line halfway between the bases, while the
team was clearly behind: at least 4,000 souls and 5% of its own souls (the "lead not used" line), the
gap read in a straight line between the souls samples around the death. It is not a new mistake and
adds no cost (the pick is already counted): the pick's facts say "on their half, your team N behind"
and its advice becomes "behind, farm your own half, waves first, go into their side only with your
team and a reason" (Deathy: behind, defend and punish; Handbook: from behind, steady wave and camp
cycles, no desperation fights; Shotty and Metro: out of their jungle while their heroes are missing).
Lane deaths (before 9:00) are left to the lane check as before. Not checked on real matches: how
often it fires (real.mjs prints each one). If it marks most picks of a trailing team, the line between
bases may be too close to the middle of a lane; consider requiring the death to be well past it.

Retired 2026-12-22 (04:46 UTC run): on 120 real ranked matches a lone death on the team's *own* half
while behind marked losers more than one on the enemy's half (odds vs deaths 3.26 against 1.81, both
halves of the set agree), so "farm your own half when behind" isn't what separates the result in this
data; being behind is. The whole "Picked off" mistake went with it (0.96 vs the death count). See
match-data.md "Picked off, split into its sub-cases". The guides' advice stays good practice; the site
just can't show from this data that it decided games.

## Late-November patches that change the rules (hour 13)

Sources: Valve's patch notes for 2026-11-26 and 2026-11-29 as reposted by patchbot.io, Mobalytics'
patch notes page (upd. 2026-11-27), esports.gg (2026-11-28) and gamingdeputy (FR); SteamDB mechanics
page (build of 2026-12-11) for the Rejuvenator. Read second-hand through a research helper; the wiki
itself was unreachable this hour. CURRENT.

- Rejuvenator: revive credits (one per ally), not the old team buff of faster respawns and stronger
  troopers. Matches the wiki copy behind the hour-9 rule (3 minutes or until the credits are used), so
  the "Rejuvenator not pushed with" window stands. macro.md line "team buffs, instant respawns" from the
  older Strategy page is out of date.
- Mid Boss (11-26): 12,500 HP + 250 a minute (was 15,600 + 234), 30% more damage. Its roar (the
  warning to everyone) and the crystal fall time now depend on the net-worth gap (11-29): 15% behind,
  roar at 10% HP and crystals in 6 s; even, 30% and 7.5 s; 15% ahead, 60% and 9 s. A team that is
  ahead is warned earlier when the enemy starts the Mid Boss, so a Mid Boss "let go" by a team that was
  ahead is less excusable. Not used yet: the site's REJUV_WINDOW uses 6.5-7 s for the drop, which is
  inside this range.
- Respawns (11-29): a player richer than the enemy average respawns 0-20% slower (was 15-30%),
  rising from 10:00 to full at 25:00. The richest player's late death costs the most time. The site
  reads each death's own duration from the match, so nothing changes there; the fallback table (used
  only without durations) is a little short for rich players, which errs towards fewer claims.
- Troopers deal more damage to objectives after 10:00: +0% at 10:00 to +25% at 30:00, not to the
  Patron (11-29). So the "never let a big wave reach your Walker unanswered" advice gets stronger late.
- Objective bounty to nearby heroes 25% -> 40% (11-29): a solo Walker or Guardian take pays its takers
  more than the GuidesFactory 25/75 numbers in economy.md. economy.md updated.
- Farm (11-29): camp bounty grows 1.5%/min (was 1.08%), Medium camp 85 (was 71); respawns Medium 280
  s, Hard 320 s, crates 165 s. (11-26): crates 18 + 2/min and 36 + 4/min; first-kill bonus 175;
  comeback souls about 5% lower and up to 80% of them go to the team's two poorest players.

## Snowballing a lead (hour 16, LunaNotes summary of video Ae-XuUx7rMc, speaker Danny)

Source: "Mastering Aeternus: How to Snowball and Dominate Deadlock", LunaNotes AI summary (page
2026-06-04; video date unknown, so read numbers as mid 2026 or earlier). Not a named pro.
- Bridge buffs from 5:00, every 5 minutes: shove the wave around 4:30, then take the nearest buff
  first; taking it also denies it.
- Ahead: take the enemy's camps, boxes and Guardians, and roam; all three Guardians first gives a flex
  slot sooner (then one Walker, all three Walkers, a set of Base Guardians).
- Never leave a wave behind; four troopers missed from a stacked wave can cost up to 300 souls.
- Sinner's Sacrifice from 8:00, worth two camps or more; deny it if you can't take it.
- Mid Boss: ranked teams rarely take it before about 20:00 (lower ranks 20-25). Shove waves into the
  enemy base before starting it, wait out the enemy's big ultimates, and fight on their respawn with
  the revives. Agrees with the site's Mid Boss and Rejuvenator notes; nothing new to build from it yet.
- Idea, not built: "bridge buff taken" is not in the match data the site reads.
