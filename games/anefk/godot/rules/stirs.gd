class_name Stirs
## The Pool wakes as the light reaches deeper: five things between the Frill and the Kelp, each a new way to use the
## lantern. When they come is decided here; rules/stir/ plays them, scene/stir/ draws them.

enum {ANEMONES, RAIN, STAR, MOON, JELLY}

## depth: how far the light has to reach. long: the seconds it stays when nobody answers.
const ALL: Array[Dictionary] = [
	{"name": "The anemones wake", "depth": 1.2, "long": 24.0,
		"hint": "The anemone is full: hold the lantern over it until it opens"},
	{"name": "Rain on the pool", "depth": 3.4, "long": 24.0,
		"hint": "Each big drop wakes motes for a moment: tap them, quickly"},
	{"name": "A star fell in", "depth": 4.7, "long": 75.0,
		"hint": "Hold, draw along the line the star left, then let go"},
	{"name": "The moon comes loose", "depth": 6.0, "long": 60.0,
		"hint": "Hold and circle around the moon: its light comes off"},
	{"name": "Something from below", "depth": 7.1, "long": 27.0,
		"hint": "Hold, and stay with the Jelly: it strings up motes"},
]

## So many seconds without anything new, and that one can't wait for the light any longer: it comes up to meet it.
const QUIET: Array[float] = [160.0, 160.0, 160.0, 170.0, 170.0]
## the least time between two of them, and until a known one comes back
const BREATH := 22.0
const AGAIN_FIRST := 100.0
const AGAIN_MIN := 170.0
const AGAIN_MAX := 260.0
## An anemone needs this long to fill up, each a little longer than the last, and it stays full until a lantern opens it.
const FILL: Array[float] = [210.0, 270.0, 340.0]
## how full they are when they wake: the first one is ready almost at once
const FIRST_FILL: Array[float] = [0.93, 0.5, 0.15]

## the most motes each one can bring, and the rings of a shower that wake three each
const MOTES: Array[int] = [11, 48, 11, 12, 9]
const RINGS := 16
const CROWDED := 0.4


## The light at which the pool's light reaches this far down, between the Frill and the Kelp.
static func light_at(depth: float) -> float:
	var a := Balance.SPECIES[1]
	var b := Balance.SPECIES[2]
	var way := log(depth / a.depth) / log(b.depth / a.depth)
	return exp(lerpf(log(a.need + 10.0), log(b.need + 10.0), way)) - 10.0


## The next one nobody has met yet, or -1.
static func next(pool: Pool) -> int:
	return pool.woke.find(0)


## What there is to look forward to in the Pool: {depth, way (0 to 1)}, or nothing.
static func wish(pool: Pool) -> Dictionary:
	var which := next(pool)
	if which < 0 or pool.next_kind() != 2:
		return {}
	var from := log((light_at(ALL[which - 1].depth) if which else Balance.SPECIES[1].need) + 10.0)
	var to := log(light_at(ALL[which].depth) + 10.0)
	return {"depth": ALL[which].depth, "way": clampf((log(pool.tide + 10.0) - from) / (to - from), 0.0, 1.0), "reached": pool.tide >= light_at(ALL[which].depth)}


## Whom an answer to the clutch in the Pool calls: one that nobody has met yet, or the rain, or the Jelly from below.
static func called_by(pool: Pool, hatch: bool) -> int:
	var wanted := JELLY if hatch else RAIN
	return wanted if pool.woke[wanted] or next(pool) < 0 else next(pool)


## The clutch in the Pool was answered: a known one comes right away, a new one comes up earlier to meet the light.
static func answer(pool: Pool, hatch: bool) -> void:
	var which := called_by(pool, hatch)
	if pool.woke[which]:
		pool.stir_called = which
		pool.stir_in = minf(pool.stir_in, 6.0 if hatch else 45.0)
	else:
		pool.quiet += 90.0 if hatch else 60.0


## Nobody was here for so long: somebody comes up within the first minute.
static func away(pool: Pool, seconds: float) -> void:
	if seconds >= Visits.AWAY and pool.place == 0:
		pool.stir_in = minf(pool.stir_in, Visits.AFTER_AWAY)


## How many different things have been met so far: when this grows, something was new.
static func met(pool: Pool) -> int:
	var sum := 0
	for i in pool.levels.size():
		sum += int(pool.known(i))
	for list: Array in [pool.hand, pool.wonders, pool.golds, pool.woke]:
		for one: int in list:
			sum += int(one > 0)
	for kind in 2:
		if pool.lead(kind) >= 0.3:
			pool.led[kind] = 1
	return sum + pool.led[0] + pool.led[1]


## Time in which somebody is there.
static func wait(pool: Pool, seconds: float) -> void:
	var now := met(pool)
	pool.quiet = 0.0 if now != pool.news else pool.quiet + seconds
	pool.news = now
	pool.stir_in = maxf(0.0, pool.stir_in - seconds)
	pool.rested += seconds


## Which one wants to come up now, or -1. Unknown ones first, in their order.
static func due(pool: Pool) -> int:
	if pool.stir >= 0 or pool.place != 0 or pool.low or pool.tide < Balance.SPECIES[1].need or pool.rested < BREATH:
		return -1
	var which := next(pool)
	if which >= 0 and (pool.tide >= light_at(ALL[which].depth) or pool.quiet >= QUIET[which]):
		return which
	# a known one doesn't get in the way of a new one that is near
	if pool.stir_in > 0.0 or which >= 0 and pool.quiet > QUIET[which] - 60.0:
		return -1
	if pool.stir_called >= 0:
		return pool.stir_called
	# the one that came least often. The anemones are always there.
	var best := -1
	for i in range(RAIN, ALL.size()):
		if pool.woke[i] and i != pool.last_stir and (best < 0 or pool.woke[i] < pool.woke[best]):
			best = i
	return best


static func begin(pool: Pool, which: int) -> void:
	if which == ANEMONES and pool.woke[which] == 0:
		pool.fed.assign(FIRST_FILL)
	pool.stir = which
	pool.stir_called = -1
	pool.last_stir = which
	pool.woke[which] += 1


static func end(pool: Pool, rng: RandomNumberGenerator) -> void:
	if pool.stir < 0:
		return
	pool.stir = -1
	pool.rested = 0.0
	pool.stir_in = AGAIN_FIRST if next(pool) >= 0 else rng.randf_range(AGAIN_MIN, AGAIN_MAX)


## The hand did what this one asks for.
static func answered(pool: Pool, which: int) -> void:
	pool.tended[which] += 1


## The anemones fill up by the clock, whether anybody looks or not.
static func feed(pool: Pool, seconds: float) -> void:
	if pool.woke[ANEMONES] == 0:
		return
	for n in pool.fed.size():
		pool.fed[n] = minf(1.0, pool.fed[n] + seconds / FILL[n])


## A save from before all this: whoever has been to the Kelp has long seen the Pool awake.
static func remember(pool: Pool) -> void:
	if pool.tides > 0 or pool.is_open(1):
		pool.woke.fill(1)
		pool.fed = [1.0, 0.6, 0.3]


static func make(which: int) -> Stir:
	return [Anemones, Shower, FallenStar, LooseMoon, Stray][which].new()
