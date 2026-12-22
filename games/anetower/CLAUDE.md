# AneTower

A deckbuilding climb up the Endless Library, a dark library whose stories
have come alive (fables, gothic tales, myths). The heroines are
gacha-style, each built around one Skill: Bloom, Iaido, Crash or Supernova.

**Look:** only the heroines are cute. Everything else is dark gold and ink.

## Rules (no DOM, no drawing)

- `battle.js`: one battle. Actions push events to `b.events`, which the view
  plays back.
- `run.js`: the map, rooms and rewards. The run is plain JSON, and it is the
  save.
- Tables: `cards.js`, `foes.js`, `items.js`, `events.js`, `heroines.js`,
  `difficulty.js`.
- `rng.js`: seeded luck. The rules never use Math.random; drawing may.

## View

- `anetower.js`: the glue, keys and frame loop.
- `screens.js`: every screen but the battle. `places.js` holds the clickable
  spots in the painted rooms.
- `fight.js`: the battle screen; plays the battle's events back one by one.
- `scene.js`: the canvas (backdrop, heroines, foes). It fetches a wing's foe
  pictures while its map is open.
- `fighter-motion.js` and `foe-motion.js`: how heroines and foes move.
- `card-fx.js`: each card's effect, by the style it is listed under in
  `STYLES`. A new card not listed there gets a plain look.
- `art.js`: loads the pictures. A picture's spot stays empty until it
  arrives.

## Pictures (`art/`)

Transparent WebP, named in heroines.js and foes.js. The smoke test checks
the shapes.

| picture | shape |
| --- | --- |
| heroine `image` | 4:5 portrait |
| heroine `face` | square |
| heroine `poses` | square 2×2 sheet: ready, attack, cast, in a room |
| foe `image` | square, feet at 306/320 of the height |
| `art/backdrops/` | 1600×900 |

- A foe also needs a `colour`: the ink it shatters into.
- `art/prompts.txt` holds the prompts that made the pictures. It is about
  150 KB, so grep it.

## Testing

```
node dev/anetower/smoke.mjs             rules, pictures and bot climbs (seconds)
node dev/anetower/smoke.mjs climbs      only the climbs, with a balance table per heroine
node --test games/anetower/tests/*.mjs  focused tests per mechanic
node dev/anetower/smoke.mjs hand        card hover, in a browser (Playwright)
```
