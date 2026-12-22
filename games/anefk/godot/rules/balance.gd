class_name Balance
## Every number that decides the pacing. test/run.gd plays a simulated game with them and prints the times.

## need: light earned in total before the species shows up. depth: the pool's depth in metres at that moment.
const SPECIES: Array[Dictionary] = [
	{"name": "Glim", "price": 10.0, "growth": 1.10, "rate": 0.3, "molt": 7.5, "need": 0.0, "depth": 0.2,
		"about": "A speck of glow that hums around."},
	{"name": "Frill", "price": 120.0, "growth": 1.11, "rate": 1.5, "molt": 7.0, "need": 60.0, "depth": 0.5,
		"about": "A sea slug in a wavy coat."},
	{"name": "Jelly", "price": 2.2e4, "growth": 1.12, "rate": 24.0, "molt": 6.0, "need": 1.1e4, "depth": 1.2,
		"about": "Drifts by pulsing its bell."},
	{"name": "Star", "price": 9.0e6, "growth": 1.13, "rate": 1500.0, "molt": 5.5, "need": 4.5e6, "depth": 3.0,
		"about": "Crawls the floor, slow and sure."},
	{"name": "Ribbon", "price": 1.6e8, "growth": 1.14, "rate": 1.2e4, "molt": 5.0, "need": 8.0e7, "depth": 8.0,
		"about": "An eel that never stops turning."},
	{"name": "Ray", "price": 1.9e9, "growth": 1.15, "rate": 9.0e4, "molt": 4.0, "need": 9.0e8, "depth": 20.0,
		"about": "Wide wings from the dark below."},
]

const STAGES: Array[String] = ["Rock puddle", "Tide pool", "Reef pool", "Kelp basin", "The drop-off", "Open dark"]

## A species molts at these levels, and every 50 after them. The buy that molts costs this many normal
## prices, and multiplies what the species gives by its own "molt" number: more for the early ones, so that
## they keep up.
const MOLT_LEVELS: Array[int] = [25, 50]
const MOLT_EVERY := 50
const MOLT_COST := 3.0

## The hand. A mote is worth a little by itself plus some seconds of the pool's light, and more in a chain.
const MOTE_BASE := 1.0
const MOTE_SECONDS := 0.5
const MOTE_EVERY := 1.35
const MOTE_START := 16
const MOTE_MAX := 22
const CHAIN_BONUS := 0.1
const REACH := 130.0

## The three hand upgrades: what one level adds, and what each level costs.
const HAND: Array[Dictionary] = [
	{"name": "Reach", "step": 26.0, "prices": [400.0, 1.5e5, 8.0e7, 5.0e10],
		"about": "The lantern gathers from further away."},
	{"name": "Shine", "step": 0.10, "prices": [1.5e3, 6.0e5, 4.0e8, 4.0e11],
		"about": "Every mote you catch is worth more."},
	{"name": "Echo", "step": 0.15, "prices": [1.0e4, 5.0e6, 5.0e9],
		"about": "A second ring follows and pays again."},
]

## Moondrops: only the hand takes them.
const DROP_FIRST := 75.0
const DROP_MIN := 150.0
const DROP_MAX := 210.0
const DROP_WAITING := 3
const DROP_SECONDS := 60.0
const DROP_BASE := 25.0

## Being away.
const AWAY_PANEL := 120.0
const AWAY_DROP_EVERY := 1800.0
const AWAY_DROPS := 5
const AWAY_HATCH_EVERY := 5400.0
const AWAY_HATCHES := 8


static func molt_level(done: int) -> int:
	if done < MOLT_LEVELS.size():
		return MOLT_LEVELS[done]
	return MOLT_LEVELS[-1] + MOLT_EVERY * (done - MOLT_LEVELS.size() + 1)
