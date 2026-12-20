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
