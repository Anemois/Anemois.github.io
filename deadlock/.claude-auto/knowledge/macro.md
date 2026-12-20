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

Used by: the wording of the "lead not used" note.

## Fights (my own model, stated as a rule of the site)

- Deaths no more than 20 s apart are one fight. A fight is won by the side that lost two fewer
  heroes, or lost none against one or more. Not from a guide: a working definition, tuned on
  nothing yet. To check against real matches when the API is reachable.
