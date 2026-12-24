class_name Balance
## Every number that decides the pacing. test/run.gd plays a simulated game with them and prints the times.

## Three places, each with two species and one wonder. depth: in metres. A place opens with its first species.
const PLACES: Array[Dictionary] = [
	{"name": "The Pool", "about": "Moonlit and shallow."},
	{"name": "The Kelp", "about": "A green forest in a slow current."},
	{"name": "The Dark", "about": "No floor, no moon, only glow."},
]
const PER_PLACE := 2

## need: light earned in total before the species shows up. depth: how deep the light reaches at that moment.
const SPECIES: Array[Dictionary] = [
	{"name": "Glim", "price": 10.0, "growth": 1.10, "rate": 0.359, "molt": 2.76, "grand": 3.62, "need": 0.0, "depth": 0.2,
		"about": "A speck of glow that hums around."},
	{"name": "Frill", "price": 120.0, "growth": 1.11, "rate": 1.755, "molt": 3.00, "grand": 4.09, "need": 60.0, "depth": 0.5,
		"about": "A sea slug in a wavy coat."},
	{"name": "Jelly", "price": 2.5e5, "growth": 1.12, "rate": 604.0, "molt": 3.16, "grand": 4.43, "need": 5.8e6, "depth": 8.0,
		"about": "Drifts by pulsing its bell."},
	{"name": "Star", "price": 5.5e6, "growth": 1.13, "rate": 5.91e3, "molt": 3.42, "grand": 4.97, "need": 1.5e7, "depth": 14.0,
		"about": "Crawls over the fronds, slow and sure."},
	{"name": "Ribbon", "price": 3.2e8, "growth": 1.14, "rate": 1.68e5, "molt": 3.50, "grand": 5.14, "need": 4.3e9, "depth": 120.0,
		"about": "An eel that never stops turning."},
	{"name": "Ray", "price": 1.6e9, "growth": 1.15, "rate": 9.42e5, "molt": 3.77, "grand": 5.74, "need": 9.0e9, "depth": 300.0,
		"about": "Wide wings from further down."},
]

## One wonder for each place: it shows in the water and changes how catching light works there.
## Its second level shows and does more.
const WONDERS: Array[Dictionary] = [
	{"name": "Eddy", "prices": [1.2e5, 1.8e6], "about": "A slow whirl that brings the motes together."},
	{"name": "Shoal", "prices": [1.1e7, 2.7e8], "about": "Silver fish that gather motes for you."},
	{"name": "Spark", "prices": [3.1e8, 5.0e9], "about": "Sweeping the lantern wakes glowing plankton."},
]
## how far the whirl pulls, per level
const EDDY_REACH: Array[float] = [0.0, 155.0, 215.0]
## what the fish bring in, as a share of what the creatures give. Paid by the clock, seen or not.
const SHOAL_SHARE: Array[float] = [0.0, 0.15, 0.30]
## how many plankton one sweep can wake, and the seconds until another one is ready
const SPARK_MOST: Array[int] = [0, 8, 14]
const SPARK_EVERY := 2.0

## Light earned since the last tide at which the moon is full and the tide can go out. Every tide asks for more
## than the one before, or the late ones would shrink to minutes.
const TIDE_NEED := 4.5e11
const TIDE_GROWTH := 70.0
const TIDE_BEND := 0.70
## The second one asks for this many times more: the first buds help it more than any later ones help theirs.
const TIDE_SECOND := 3.7
## A tide leaves this many pearls, more when it went on past the full moon: (light / need) ^ power.
const PEARLS := 3.0
const PEARL_POWER := 0.25
## what every pearl that isn't planted adds to all light
const PEARL_SHARE := 0.10
## the Glims that ride in on the first wave of a new tide
const RETURNING := 3

## What the buds of the reef do (rules/reef.gd says it in words).
const MOONPULL := 3.0
## how far the ring runs, in reaches of the lantern, and how fast
const UNDERTOW := 1.9
const UNDERTOW_SPEED := 560.0
## and what the motes do for the Frills: their price falls towards this part of it, half of the way after so many motes
const FED_KIND := 1
const FED_GAIN := 9.0
const FED_HALF := 500.0
## what is left of the light of the Glims, who go hungry for it.
const HUNGRY_KIND := 0
const HUNGRY := 0.05
const SHINE_GAIN := 1.8
const SHINE_EACH := 7.0
const SHINE_MOST := 170.0
const BUOY_EVERY := 15.0
const BUOY_MOST := 40
const BUOY_WORTH := 4.0
## of the kind there is most of, one more hatches with each for every so many there are. The Glims have the largest litters.
const LITTER: Array[int] = [45, 90, 90, 90, 90, 90]
## the seconds until the next creature splits: every split of this tide makes the next one a little later
const BUD_FIRST := 25.0
const BUD_EVERY := 150.0
const BUD_SLOWER := 0.05
## Open floor: the Jellies that wait in the Kelp besides the first, what the current has carried up when the tide begins, and
## how many more with every Jelly that hatches. And how much more light the Jellies give
const OPEN_JELLIES := 2
const JELLY_GAIN := 8.0
const CARRIED_FIRST: Array[int] = [80, 50, 0, 0, 0, 0]
const CARRIED_EACH: Array[float] = [1.0, 0.9, 0.0, 0.0, 0.0, 0.0]
const SEASON_FIRST := 45.0
const SEASON_WAIT := 165.0
const SEASON_LONG := 60.0
const SEASON_GAIN := 3.0
const SEASON_PRICE := 0.5
## The Guest: seconds until it comes, how long it takes to pass, its lamps, and the seconds of light in each
const GUEST_FIRST := 50.0
const GUEST_EVERY := 210.0
const GUEST_LONG := 24.0
const GUEST_LAMPS := 12
const GUEST_WORTH := 60.0
const SHELL_GAIN := 2.0
## a loose shoal hunts at three depths instead of one
const LOOSE_SHOAL := 4.0

## A species can molt at these levels, and every 25 after them, and grows no further before it has. A molt multiplies what the
## species gives: the first two by "molt", all later ones by "grand".
## These numbers decide each place's share of the income: test/run.gd checks that none fades away.
const MOLT_LEVELS: Array[int] = [10, 25]
const MOLT_EVERY := 25
## A molt gives as much as so and so many more creatures would, and costs this share of their price: for each place its 1st
## molt, the 2nd ... and the last number for all others. In the Pool they are quick until the Kelp opens, because they teach
## what a molt is; then they are what one saves up for. The smaller the share, the more a molt is a shortcut for those who
## know, and a hump for those who don't: the first ones further down count for that as well.
const MOLT_SHARES: Array[Array] = [[0.085, 0.04, 0.05, 0.08, 0.30], [0.5], [0.5]]
## From this share of its price on, a held button no longer spends the light somebody is saving for a molt.
const MOLT_SAVED := 0.25
## What a molt counts for in who leads, in normal prices. Always one, whatever it costs: hatching decides who leads.
const MOLT_WEIGHT := 1.0

## Who leads a place (rules/lead.gd): from which share of its light on, and from which it leads fully.
const LEAD_FROM := 0.60
const LEAD_FULL := 0.69
## What a full lead adds to the light of its place and of every place below it, and what later molts add to that.
const LEAD_GAIN := 0.50
const LEAD_MORE := 0.06
const LEAD_MOLTS := 5
## What the motes of a typical catch are worth with each verb, in plain motes. A catch is measured with it, so every
## water pays about the same for the same skill; test/run.gd plays catches to check.
const LEAD_CATCH: Array[float] = [2.1, 2.55, 1.6, 2.1, 1.4, 1.55]
const AMBER := 3.0
const STAR_AGAIN := 1.5
const GIANT := 8.0
## how far light leaps from one mote to the next, and how often after one catch
const LEAP := 290.0
const LEAPS := 9

## The hand. A mote is worth a little by itself plus some seconds of the pool's light, and more in a chain.
const MOTE_BASE := 1.0
const MOTE_SECONDS := 0.24
const MOTE_EVERY := 1.35
const MOTE_START := 16
const MOTE_MAX := 22
const CHAIN_BONUS := 0.1
const REACH := 130.0

## The three hand upgrades: what one level adds, and what each level costs.
const HAND: Array[Dictionary] = [
	{"name": "Reach", "step": 26.0, "prices": [600.0, 1.0e7, 1.0e8, 8.4e10],
		"about": "The lantern gathers from further away."},
	{"name": "Shine", "step": 0.10, "prices": [1.5e5, 8.7e6, 2.4e9, 1.4e10],
		"about": "Every mote you catch is worth more."},
	{"name": "Echo", "step": 0.15, "prices": [7.7e4, 1.7e6, 1.5e8],
		"about": "A second ring follows and pays again."},
]

## Golden light: only the hand takes it. It waits as long as it has to.
const DROP_FIRST := 60.0
const DROP_MIN := 150.0
const DROP_MAX := 210.0
const DROP_WAITING := 3
const DROP_SECONDS := 91.0
const DROP_BASE := 25.0
## Touching it pays this share at once. The rest is in the pieces it breaks into: a missed one still pays a
## little, and all of them together bring some more.
const GOLD_TOUCH := 0.4
const GOLD_SUNK := 0.4
const GOLD_ALL := 0.25
## what a level of Shine adds to golden light
const GOLD_SHINE := 0.10
## It leaves the lantern golden for one catch: how far that one reaches, how many times it pays, the motes and
## the seconds of holding it takes (or a stray tap would spend it), and how many of them the lantern can keep.
## While it is held it lures this many extra motes out of nowhere, once for each golden catch.
const GOLDEN_MOTES := 10
const GOLDEN_REACH := 2.2
const GOLDEN_WORTH := 4.0
const GOLDEN_CHAIN := 8
const GOLDEN_HOLD := 0.6
const GOLDEN_MOST := 6

## Being away. From AWAY_LONG seconds on it is worth telling about, and the leader lays a clutch (rules/clutch.gd).
const AWAY_LONG := 120.0
const AWAY_DROP_EVERY := 1800.0
const AWAY_DROPS := 5
const AWAY_HATCH_EVERY := 5400.0
const AWAY_HATCHES := 8
## The light in a clutch, as a share of what came in meanwhile. It doubles after CLUTCH_THICKER seconds and goes on
## growing with the time, up to CLUTCH_THICK.
const CLUTCH_LIGHT := 0.02
const CLUTCH_THICKER := 4200.0
const CLUTCH_THICK := 28800.0
## What its young add to all light when they are ripe after an hour, and how that grows with the time.
const CLUTCH_YOUNG := 0.010
const CLUTCH_BEND := 0.6
## What one young one adds to all light while this tide lasts.
const YOUNG_WORTH: Array[float] = [0.0007, 0.001, 0.0014, 0.0014, 0.0014, 0.0035]
## The seconds until the eggs of each species are half ripe; the last one is for when nobody leads.
const CLUTCH_RIPE: Array[float] = [3900.0, 1800.0, 3200.0, 2900.0, 2900.0, 4100.0, 2200.0]


## How much molt number n (from 0) multiplies.
static func molt_gain(kind: int, n: int) -> float:
	return SPECIES[kind].molt if n < MOLT_LEVELS.size() else SPECIES[kind].grand


## What molt number n (from 0) costs, in normal prices.
static func molt_cost(kind: int, n: int) -> float:
	var shares := MOLT_SHARES[Pool.place_of(kind)]
	var share: float = shares[mini(n, shares.size() - 1)]
	return share * molt_level(n) * (molt_gain(kind, n) - 1.0)


static func molt_level(done: int) -> int:
	if done < MOLT_LEVELS.size():
		return MOLT_LEVELS[done]
	return MOLT_LEVELS[-1] + MOLT_EVERY * (done - MOLT_LEVELS.size() + 1)
