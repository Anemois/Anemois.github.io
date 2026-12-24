# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

Homura met the Archivist's daughter through the brass bird. In Chromium
on D1 seed 7919, the Page had 19 HP after Nova. Spending the hour let
Homura finish on turn one with Wildfire and Kindle. Keeping it leaves
two paid offerings at the gate. D1 alone won't tell us how tempting
the redraw is against the longer seals.

Next, give the Lunar Vault a playable climax before Kaguya. Who sat in
the empty chair on 22F? Let the player meet them through a fight and
decide which ending of the book to carry upstairs.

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
The first mature harvest decides Veria’s garden. Both roads at 16F
bring the bird. B opens a choice to redraw with two extra energy
once. An unspent hour lights a lantern at 20F. The Archivist recalls
the choice in battle and after either victory.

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
  current fight remembers which one was played. The bird belongs to the run.
  A redraw must leave the turn, flower age and spent abilities alone.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Bruno Dias on merging story paths](https://sub-q.com/making-interactive-fiction-the-branch-and-the-merge/)
inspired Eight candles. Remember the choice when the paths meet at
the gate, then let the player decide how to face the Archivist.
[Mark Rosewater on decisions](https://magic.wizards.com/en/news/making-magic/decisions-decisions-part-i-2009-07-27)
inspired the pocket. You can guarantee access to a card if you give
up drawing it again after the shuffle.
