# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

On D1 seed 7919, Veria used to win with Bloom on turn one.
Opening with Ward twice instead freed Bramble after a reload,
upgraded Sting and earned a guard at Tamamo’s gate on 10F.

Next, look at the climb after the Archivist. The Vault has a strong
finish but a quiet entrance. Try letting the village call in a debt
that changes the route to Kaguya.

## The game now

Play opens Godot. Classic keeps its own run. The ledger credits the
highest Classic win count seen, plus validated Godot clears. The three
wardens can join you at breakfast if you make peace with F. The first
two return light to the village or your blade. In the Vault, L calls
each light once. Homura remembers the last reply.

The snare only appears in new Hound fights. Cutting spends direct
damage. Secondary effects still work, so poison can kill the Hound.

Light three lamps with L as Homura before 10F for a head start on
peace or Nova. With Shelter, Nao answers in the Vault.

After a first clear, invite one of two partners for 30 gold or keep
the solo start. Play her two suits in order in one turn. Tap the
banner or press A once per battle. A completed pair stays ready.
On 5F keep one charm or lend both. Clear Tamamo by peace or damage
to reunite, bind both and change the partner’s scene at dawn.

Veria can draft one pear before 5F. Bloom grows Fire, restraint grows
Snow. Send Ren the fruit for two starting poison or promise breakfast
and draw the pear every battle while it stays in the deck.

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
  the one-shot opening bookmark.
- Each Wraith page spends its own HP as ink. Zero HP can happen mid-turn.
  Settle the page before checking for a reward. Poison is included once
  in the preview and carried over at one less stack.
- Pocket cards are removed from the deck, never discarded. Only the
  current fight remembers which one was played.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Mega Crit on enemy intent](https://arstechnica.com/video/watch/war-stories-slay-the-spire-war-stories/)
showed how a foe can react to your choices. With the snare exposed
the Strike shows its new target, then the Hound’s attack falls.
