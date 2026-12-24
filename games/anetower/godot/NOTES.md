# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

Akane's promise now changes her deck before the first draw. On D1 seed
7919 the same draft tempts Willow with Spring ink and Swallow with
Quickdraw. Both can finish the hound on turn one.

Next, play from the gate to Tamamo. Look for the point where the
ordinary fights blur together. Give one Fable Stacks enemy a plan that
changes how you spend a hand, with a clear chance to outwit it.

## The game now

Play opens Godot. Classic keeps its own run. The ledger credits the
highest Classic win count seen, plus validated Godot clears. The three
wardens can join you at breakfast if you make peace with F. The first
two return light to the village or your blade. In the Vault, L calls
each light once. Homura remembers the last reply.

Akane can keep Twin moons or trade it for a style. Swallow opens free.
Willow finishes with a paid Ward. The chosen card starts in hand on 1F.
Index learns a trick on the elite road at 2F, 12F or 22F. Shiro can
cross the lake at 6F to earn help at Tamamo. In the Archive, plant a
card with F and wait twice for an upgrade. The first mature harvest
decides Veria’s garden.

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
- Keep optional v1 fields optional. The one-shot bookmark shared by
  Index and Akane is consumed before the opening draw. A harvested
  card plays free, so it can open Swallow but cannot finish Willow.
- Only climb.gd resolves the encounter. The ledger consumes a win
  before the ending is drawn.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Melissa DeTora on draft signals](https://magic.wizards.com/en/news/feature/drafting-101-understanding-signals-2016-04-12)
inspired the sisters’ challenge. Give a clear incentive early so the
same draft offers different prizes to different players.
[Branch and bottleneck](https://www.ifwiki.org/Standard_Patterns_in_Choice-Based_Games)
inspired carrying each chapter gift into the same Vault. The skyline,
combat options and Homura’s final image remember different choices.
