# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

Wardens can now travel home with you. On D1, Akane (seed 7919) made
peace with all three using her starter deck, both Shelter gifts and the
safer roads. She gave up the protection of Parry, spare energy, then
Iaido. This also exposed the next big choice. Why risk a harder road
or draft new cards when the starter deck already tells a complete story?
Try a wing where a detour changes who you meet and what your deck can do.

## The game now

Play launches the Godot game. Classic keeps the old game and active save.
The new ledger credits the highest Classic win count seen, plus its own
completed runs. Godot saves the entire current turn including the draw pile.
Three wings, four heroines, three wardens. Each of the first two wardens
returns an hour of light. The player decides who should receive it.
F offers one gift per turn. Tamamo takes block, the Archivist takes
energy after a broken seal and Kaguya takes a ready skill. A full set
ends the encounter. Friends join the heroine at breakfast.

## Traps

- The shared web runtime and kit live on main. In a disposable checkout
  where both are missing, stage them locally from the same repository
  with `git archive origin/main dev/godot lib/godot | tar xf -`.
  Keep both directories out of the commit. Serve from the repository root.
- From the root, run `python3 dev/godot/kit.py build anetower`. This includes
  test/run.gd. Commit the resulting web pair with the source. The kit uses
  4.7.2, even when the system editor is newer.
- The web game streams the original WebP sheets from ../art/ relative to
  its page. Native Godot reads them from the same location on disk.
- pact.gd spends resources in the current duel. Only climb.gd records
  the outcome. Older v1 saves omit friends, offerings and offered_turn.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Mike Stout on boss design](https://www.gamedeveloper.com/design/boss-battle-design-and-structure)
connects a story climax to a test of learned skills. Each warden asks
the player to spend a familiar resource on someone else's wish.
[Justin Ma on communicating intent](https://www.gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)
informed the seal sequence. Put the incoming move and the answer together.
