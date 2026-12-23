# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## The game now

Play launches the Godot game. Classic keeps the old game and active save.
The new ledger credits the highest Classic win count seen, plus its own
completed runs. Godot saves the entire current turn including the draw pile.
Three wings, four heroines, three wardens. Each of the first two wardens
returns an hour of light. The player decides who should receive it.

## Working on it

- The shared web runtime and kit live on main. In a disposable checkout
  where both are missing, stage them locally from the same repository
  with `git archive origin/main dev/godot lib/godot | tar xf -`.
  Keep both directories out of the commit. Serve from the repository root.
- From the root, run `python3 dev/godot/kit.py build anetower`. This includes
  test/run.gd. Commit the resulting web pair with the source. The kit uses
  4.7.2, even when the system editor is newer.
- The web game streams the original WebP sheets from ../art/ relative to
  its page. Native Godot reads them from the same location on disk.
- book.gd holds content. climb.gd and duel.gd own the rules. Use luck.gd
  for gameplay randomness. Keep input and playback in main.gd. Drawing
  belongs to the canvas, library, stage and overlay scripts.
- Keep stable content IDs and migrate the ledger if changing saved shapes.
  Test a return to a fight when changing storage or the card's iframe.

## For the next design pass

Play from the first fork through Tamamo. Does taking the dangerous road
change how you build a deck? The three wardens share too much of their
attack vocabulary. Explore how each one's story can change the rules.

[Justin Ma on communicating intent](https://www.gamedeveloper.com/design/-i-into-the-breach-i-dev-on-ui-design-sacrifice-cool-ideas-for-the-sake-of-clarity-every-time-)
informed the seal sequence. Put the incoming move and the answer together.
