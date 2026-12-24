# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

There is now a reason to save gold on the story routes. In Chromium
on D1 seed 7919, Akane paid 80 of 158 gold to set Parry aside. On 11F
she drew five Strikes. Parry from the cover broke the Watchman's seal
with Quickdraw, at the cost of Swallow's free opening.

Next, take a different heroine through the Archive. Planting a card is
a good reason to stay in a fight, but where is the inventor of all
these clocks? Make an encounter change what the Archivist means to her.

## The game now

Play opens Godot. Classic keeps its own run. The ledger credits the
highest Classic win count seen, plus validated Godot clears. The three
wardens can join you at breakfast if you make peace with F. The first
two return light to the village or your blade. In the Vault, L calls
each light once. Homura remembers the last reply.

Akane can keep Twin moons or trade it for a style. Swallow opens free.
Willow finishes with a paid Ward. The chosen card starts in hand on 1F.
Index learns a trick on the elite road at 2F, 12F or 22F. Shiro can
cross the lake at 6F to earn help at Tamamo. On 7F defend Nyx and
Lumi or shop. Damage removes ink. Wards feed it on Nyx’s page and
Strikes feed it on Lumi’s. E settles the page. F takes the remaining
hit to save it. Each rescue pays 8 gold. Saving either or both adds
one special card to the usual draft.

In the Archive, plant a card with F and wait twice for an upgrade.
The first mature harvest decides Veria’s garden.

Before choosing a chapter gift, the bookbinder can sew one deck card
into the cover. Undo until departure. Press R or tap Pocket and play
one stored card per battle at normal cost, even with two pockets.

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
- Each Wraith page spends its own HP as ink. Zero HP can happen mid-turn.
  Settle the page before checking for a reward. Poison is included once
  in the preview and carried over at one less stack.
- Pocket cards are removed from the deck, never discarded. Only the
  current fight remembers which one was played. Keep v1 fields optional.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Mark Rosewater on decisions](https://magic.wizards.com/en/news/making-magic/decisions-decisions-part-i-2009-07-27)
inspired the pocket. You can guarantee access to a card if you give
up drawing it again after the shuffle.
[Subset Games on protecting a second target](https://www.gamedeveloper.com/game-platforms/road-to-the-igf-subset-games-i-into-the-breach-i-)
inspired the two pages. The threat is visible before the player chooses
how much of the hit to take for someone else.
