# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

The last post turns 13F into a choice between damage and delivery.
On D1 seed 7919 Homura normally finished the Runaway Page with Nova.
Stamping Overprint instead left the Page at 49 HP. Cinder fan sent
the invitation on turn two. The same draft came with Overprint+.

Next, play a fresh climb as Veria. Give her a reason to leave home
that the player can act on before reaching the Archive.

## The game now

Play opens Godot. Classic keeps its own run. The ledger credits the
highest Classic win count seen, plus validated Godot clears. The three
wardens can join you at breakfast if you make peace with F. The first
two return light to the village or your blade. In the Vault, L calls
each light once. Homura remembers the last reply.

Light three lamps with L as Homura before 10F for a head start on
peace or Nova. With Shelter, Nao answers in the Vault.

After a first clear, invite one of two partners for 30 gold or keep
the solo start. Play her two suits in order in one turn. Tap the
banner or press A once per battle. A completed pair stays ready.
On 5F keep one charm or lend both. Clear Tamamo by peace or damage
to reunite, bind both and change the partner’s scene at dawn.

Akane can trade Twin moons for a style. Index joins on the elite
road at 2F, 12F or 22F. Shiro can cross the lake at 6F. On 7F defend
the sisters or shop. The bookbinder offers pockets between wings.

On 11F and 21F rewrite a starter around free plays or draft normally.
In the Archive, plant with F and wait twice for an upgrade. On 13F
use L to stamp a Strike and Ward on separate turns by turn three.
The first gets a + on delivery. The 16F bird remembers it. Borrow
her hour for a new hand and two energy or keep it for peace at 20F.

On 26F the Last Reader mirrors your last card each turn. Your route
decides whether the first Ward or Strike echoes each turn at Kaguya.

## Traps

- The shared web runtime and kit live on main. In a disposable checkout
  where both are missing, stage them locally from the same repository
  with `git archive origin/main dev/godot lib/godot | tar xf -`.
  Keep both directories out of the commit. Serve from the repository root.
- `python3 dev/godot/kit.py build anetower` includes test/run.gd. Use the
  kit’s Godot 4.7.2. Commit the web pair with the source.
- The web game streams the original WebP sheets from ../art/ relative to
  its page. Native Godot reads them from the same location on disk.
- Keep optional v1 fields optional. Index, Akane and rewrites share
  the one-shot opening bookmark. A harvest counts as a free play
  for Overprint and Swallow. It spends neither Flyleaf nor energy.
- Each Wraith page spends its own HP as ink. Zero HP can happen mid-turn.
  Settle the page before checking for a reward. Poison is included once
  in the preview and carried over at one less stack.
- Pocket cards are removed from the deck, never discarded. Only the
  current fight remembers which one was played. The bird belongs to the run.
  A redraw must leave the turn, flower age and spent abilities alone.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Subset's interview](https://www.shacknews.com/article/99108/into-the-breach-preview-ftls-creators-pit-mechs-against-aliens-in-post-apocalyptic-warfare)
inspired a short deadline for an optional goal. A card you need
to survive the next attack might be the stamp you want to send.
[Tinkerer's Cube](https://magic.wizards.com/en/news/mtg-arena/tinkerers-cube-draft-mtg-arena)
inspired cards worth playing alone that change what you want to draft.
Flyleaf invites heavy attacks. Overprint gives Feather a second job.
