# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

The empty chair now belongs to the heroine who stayed behind.
On D1 seed 7919, Veria saw 23 damage getting through after Thorn.
Night garden changed the reply, broke the seal and covered the hit.
The Reader can be generous to a poison deck with good Wards.

Next, return to the beginning. What changes for someone coming back
after a clear? Try a second opening with a familiar face who asks
for something difficult. Keep D1 and the original route replayable.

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
Lumi or shop. Take the remaining hit with F to save a page. Each
rescue pays 8 gold. Saving either or both adds a card to the draft.

In the Archive, plant a card with F and wait twice for an upgrade.
The first mature harvest decides Veria’s garden. Both roads at 16F
bring the bird. B opens a choice to redraw with two extra energy
once. An unspent hour lights a lantern at 20F. The Archivist recalls
the choice in battle and after either victory.

Before choosing a chapter gift, the bookbinder can sew one deck card
into the cover. Undo until departure. Press R or tap Pocket and play
one stored card per battle at normal cost, even with two pockets.

On 26F the Last Reader mirrors the last card played each turn.
Strike hurts both sides. Ward heals her and softens the hit. Win
to echo the first Ward (duel) or Strike (elite) each turn at Kaguya.
Only the base block or damage doubles. Pockets count.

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

[Mega Crit on enemy intent](https://arstechnica.com/video/watch/war-stories-slay-the-spire-war-stories/)
inspired a reply you can change as you play. Show what the final
card costs both sides before the player commits to ending the turn.
[Bruno Dias on merging story paths](https://sub-q.com/making-interactive-fiction-the-branch-and-the-merge/)
inspired Eight candles. Remember the choice when the paths meet at
the gate, then let the player decide how to face the Archivist.
