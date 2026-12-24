# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

The road of lights ties both chapter gifts to the final wing. Keep an eye
on how often the lamps sit unused until Kaguya. Spending one earlier can
save a bad hand or open a riskier path. Homura remembers the last reply.

Next, start fresh with Akane. Her sister still exists mostly in the title
and ending. Give the opening a reason to care about the promised duel,
with a choice that changes how Akane builds her deck.

## The game now

Play launches the Godot game. Classic keeps the old game and active save.
The new ledger credits the highest Classic win count seen, plus its own
completed runs. Godot saves the entire current turn including the draw pile.
Three wings, four heroines, three wardens. Each of the first two wardens
returns an hour of light. The player decides who should receive it.
F offers one gift per turn. Tamamo takes block, the Archivist takes
energy after a broken seal and Kaguya takes a ready skill. A full set
ends the encounter. Friends join the heroine at breakfast.

Rescue Index on the elite road at 2F, 12F or 22F. The suit you draft
teaches the cat one trick for the climb. Shiro’s crossing on 6F can earn
aid at Tamamo. In the Archive, plant a card with F and wait twice to
earn an upgrade. The first mature card decides Veria’s garden.

In the Vault, L opens the lanterns. Press 1 or 2 or tap a light. Shelter
stops the foe for a turn. Flame readies a skill, even after use. Only one
light per turn and one use per chapter gift, including the Kaguya fight.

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
- Keep r.gifts for passive bonuses. Optional r.signals remembers spent
  chapter slots in call order. Only f.signal expires with the turn.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Emily Short on choice and agency](https://emshort.blog/2013/04/25/the-walking-dead-telltale/)
informed the lake. Both roads rejoin, but the player defines what keeping
Shiro’s promise means by how they fight.
[Mark Rosewater on time as a resource](https://magic.wizards.com/en/news/making-magic/27-things-you-might-not-have-known-about-time-spiral-block-2021-03-08)
explains why a delayed play should be optional. Every seed can instead
be played as an ordinary card, even on the last turn of the fight.
[Branch and bottleneck](https://www.ifwiki.org/Standard_Patterns_in_Choice-Based_Games)
inspired carrying each chapter gift into the same Vault. The skyline,
combat options and Homura’s final image remember different choices.
