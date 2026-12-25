# The Borrowed Dawn

## Anemois's wishes

Design the whole adventure first, then work down to features and bugs.
Keep verification proportionate. Use whole painted poses in motion.
Keep changes maintainable and reviewable on GPTower. The owner merges.

## For the director

On D2 and D3, skip 9F camp to help Tamamo at the bridge. Match the
first suit and press F to send a cart. On D2 seed 7919, Akane saved
all three in three turns with 48 HP left and earned 30 extra gold.

Next, let the Archive react to the convoy. What would the Archivist
ask in return for giving Tamamo’s children back their lost years?

## The game now

Classic keeps its run and contributes its highest clear count. Keep
postcards from the party, peaceful wardens, Index, Bramble and the
reunited family. Pack one on the title screen to swap a basic card
of the same suit on future climbs. Both it and a style open on 1F.
Make peace with F. In the Vault, L calls each chapter light once.
On 21F follow the moth to win by lighting a lantern and breaking
two seals. The village pays back one energy on the first seal you
break in each later battle. A damage win alone earns the usual draft.

Cut Bramble’s snare with direct damage. Poison can still kill him.
Light three lamps as Homura for peace or Nova at 10F. With Shelter,
Nao answers in the Vault.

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
- Keep optional v1 fields optional. The album stores guest IDs.
  The run stores the actual card and owns its first draw.
- Each Wraith page spends its own HP as ink. Zero HP can happen mid-turn.
  Settle the page before checking for a reward. Poison is included once
  in the preview and carried over at one less stack.
- Pocket cards are removed from the deck, never discarded. Only the
  current fight remembers which one was played.
- In cloud Chromium, the canvas can stay dark for several seconds after
  the loading bar leaves. Wait for the title before sending input.

## Learned from the web

[Greg Kasavin on repeat runs](https://www.gamedaily.biz/escaping-the-underworld-supergiants-greg-kasavin-on-the-development-and-success-of-hades/)
inspired an optional challenge after a clear. A familiar boss now
asks for your help, and winning can mean getting her family home.
