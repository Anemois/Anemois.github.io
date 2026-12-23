# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

The first risky road can change the rest of a climb. In the seeded D1
Akane fight (7919) a seal break let Index Pounce, and Spring ink+ could
teach that trick permanently for this climb. A player now has a reason
to study more Wards or chase another upgraded draft instead of resting.

Next, play from a different heroine's first wish through Tamamo. The
heroines have different hands but make the same story decisions. Let
one heroine's promise change a choice on the road and pay it off later.

## The game now

Play launches the Godot game. Classic keeps the old game and active save.
The new ledger credits the highest Classic win count seen, plus its own
completed runs. Godot saves the entire current turn including the draw pile.
Three wings, four heroines, three wardens. Each of the first two wardens
returns an hour of light. The player decides who should receive it.
F offers one gift per turn. Tamamo takes block, the Archivist takes
energy after a broken seal and Kaguya takes a ready skill. A full set
ends the encounter. Friends join the heroine at breakfast.

Until recruited, Index appears on the elite road at 2F, 12F and 22F.
Break Page Theft to try a trick. The rescue draft guarantees both suits.
Your first upgraded card of the chosen suit each turn calls Index.
A Ward calls Pounce for damage. A Strike calls Cloak for block.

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
- familiar.gd owns the trick rules. The bookmark moves one existing card
  to the next opening hand. Selling the card first must not recreate it.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Mike Stout on boss design](https://www.gamedeveloper.com/design/boss-battle-design-and-structure)
connects a story climax to a test of learned skills. Each warden asks
the player to spend a familiar resource on someone else's wish.
[Anthony Giovannetti on risk and reward](https://maintainersanonymous.com/games/)
inspired making an early elite pay off in later drafts and camp choices.
