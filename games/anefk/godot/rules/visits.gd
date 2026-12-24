class_name Visits
## Who comes by in the Kelp and the Dark. Five visitors in each place, and what the player does calls them: whichever species
## leads there, or neither, and how a clutch was answered. rules/visit/ plays them, scene/visit/ draws them.
##
## Each one comes nearer by itself, 0 to 1. The one that is called comes fastest; the ones nobody has met yet follow in turn, so that
## there is always somebody new. Whom the hand has answered leaves something standing in that place until the tide goes out.

## What calls them, in this order in every list of five.
enum Call {FIRST, SECOND, NOBODY, CAUGHT, HATCHED}
## What the hand does with them.
enum Way {STAY, DRAW, HOLD, TAP, CIRCLE}

const EACH := 5
const ALL: Array[Array] = [[
	{"name": "A great drifter", "way": Way.STAY, "hint": "Hold, and stay with it: motes string up behind it", "left": "It leaves you a grove"},
	{"name": "A fallen constellation", "way": Way.DRAW, "hint": "Hold, draw along its line, then let go", "left": "It stays in your kelp"},
	{"name": "Ripe pods on the kelp", "way": Way.HOLD, "hint": "Hold the lantern on a pod until it opens", "left": "The pods stay open"},
	{"name": "Bubbles of spilled light", "way": Way.TAP, "hint": "Tap where a bubble bursts, quickly", "left": "Some of them stay as lamps"},
	{"name": "The dance of the young", "way": Way.CIRCLE, "hint": "Hold, and circle with them", "left": "Their ring goes on shining"},
], [
	{"name": "A knot of light", "way": Way.CIRCLE, "hint": "Hold, and circle around it until it is undone", "left": "Its loop goes on shining"},
	{"name": "The gentle giant", "way": Way.STAY, "hint": "Hold, and stay with it: motes string up behind it", "left": "A small shoal stays with you"},
	{"name": "Sparks in the dark", "way": Way.TAP, "hint": "Tap where a spark bursts, quickly", "left": "Some of them stay as lamps"},
	{"name": "A trail of spilled light", "way": Way.DRAW, "hint": "Hold, draw along it, then let go", "left": "The trail stays"},
	{"name": "Nests of the young", "way": Way.HOLD, "hint": "Hold the lantern on a nest until it opens", "left": "The nests stay open"},
]]

## Seconds until they come from far away: whom the lead calls, the first time and again; the next new one, and the same when the
## light runs ahead of the visits; and the others once all have been met.
const CALLED := 270.0
const CALLED_AGAIN := 400.0
const NEW := 515.0
const NEW_HURRIED := 360.0
const OTHERS := 2000.0
## how near the first one is when somebody dives here for the first time, and the most a new one keeps when another new one came first
const FIRST_NEAR := 0.45
const STEP_BACK := 0.20
## a buy that turned the lead brings its visitor this near; an answered clutch adds so much
const TURNED := 0.80
const CAUGHT_NEAR := 0.45
const HATCHED_NEAR := 0.50
## the least time between two of them. After an absence of AWAY seconds one arrives this soon, or right after the clutch was answered.
const BREATH := 40.0
const AWAY := 600.0
const AFTER_AWAY := 40.0
const AFTER_ANSWER := 7.0
## how many more motes the young can bring
const MOST_MORE := 10


## In the lists of the pool: the Kelp's five, the Dark's five, then the strays. Those are the Dark's, called EACH more in the Kelp.
static func at(where: int, call: int) -> int:
	return EACH + call if call >= EACH else (where - 1) * EACH + call


static func info(where: int, call: int) -> Dictionary:
	return ALL[home(where, call) - 1][call % EACH]


## The place whose shapes it wears.
static func home(where: int, call: int) -> int:
	return 2 if call >= EACH else where


## Who can come here at all. Whoever has met all five of the Kelp and still has a way to go to the Dark gets to see who lives there:
## they stray up, one after another, and leave nothing behind.
static func some(pool: Pool, where: int) -> Array:
	return range(EACH * 2 if where == 1 and not pool.is_open(2) and met(pool, where) == EACH else EACH)


## Whom the lead calls. While only one species lives here, the water from above still decides: long catches go with the first, rich
## ones with the second.
static func favour(pool: Pool, where: int) -> int:
	var kinds := Pool.kinds_in(where)
	var lead := pool.leader(where)
	if lead < 0 and not pool.known(kinds[1]):
		var above := pool.leader(where - 1)
		if above >= 0:
			return Call.FIRST if above in [Lead.SOW, Lead.STRING] else Call.SECOND
	return Call.NOBODY if lead < 0 else lead - kinds[0]


## What they wear: 1 the first species' shape and colour, 2 the second's, 3 both.
static func dress(pool: Pool, where: int) -> int:
	var lead := pool.leader(where)
	return 3 if lead < 0 else 1 + lead - Pool.kinds_in(where)[0]


## The next new one that comes without being called: the nearest one nobody has met, or -1.
static func follower(pool: Pool, where: int) -> int:
	var called := favour(pool, where)
	var best := -1
	for call: int in some(pool, where):
		if pool.visits[at(where, call)] == 0 and call != called and (best < 0 or pool.nears[at(where, call)] > pool.nears[at(where, best)]):
			best = call
	return best


static func met(pool: Pool, where: int) -> int:
	return range(EACH).filter(func(call: int) -> bool: return pool.visits[at(where, call)] > 0).size()


## How much nearer it comes in a second.
static func speed(pool: Pool, where: int, call: int) -> float:
	var known := pool.visits[at(where, call)] > 0
	if call == favour(pool, where):
		return 1.0 / (CALLED_AGAIN if known else CALLED)
	if call == follower(pool, where):
		var way := pool.opening(2) if where == 1 else pool.moon()
		return 1.0 / (NEW_HURRIED if way > (met(pool, where) + 1) / 5.5 else NEW)
	return 1.0 / OTHERS if known and call < EACH and met(pool, where) == EACH else 0.0


## Who comes next here, or -1 where nobody ever does.
static func next(pool: Pool, where: int) -> int:
	if where < 1 or not pool.is_open(where):
		return -1
	var best := -1
	var least := INF
	for call: int in some(pool, where):
		var near := pool.nears[at(where, call)]
		var pace := speed(pool, where, call)
		# of those that are there already a new one goes first
		var left := (0.0 if pool.visits[at(where, call)] else -1.0) if near >= 1.0 else ((1.0 - near) / pace if pace > 0.0 else INF)
		if left < least or left == least and best >= 0 and near > pool.nears[at(where, best)]:
			least = left
			best = call
	return best


## Time in which somebody is here.
static func wait(pool: Pool, seconds: float) -> void:
	pool.visit_rest += seconds
	pool.visit_soon -= seconds
	var where := pool.place
	if where < 1:
		return
	var paces: Array[float] = []
	var all := some(pool, where)
	for call: int in all:
		paces.append(speed(pool, where, call))
	for call: int in all:
		var i := at(where, call)
		if call != pool.visit:
			pool.nears[i] = minf(1.0, pool.nears[i] + seconds * paces[call])


## Somebody dives here for the first time.
static func welcome(pool: Pool, where: int) -> void:
	if where > 0 and met(pool, where) == 0:
		var i := at(where, favour(pool, where))
		pool.nears[i] = maxf(pool.nears[i], FIRST_NEAR)


## Nobody was here for so long. A short absence brings them on at half the pace.
static func away(pool: Pool, seconds: float) -> void:
	if seconds >= AWAY:
		pool.visit_soon = AFTER_AWAY
		pool.visit_rest = BREATH
	else:
		wait(pool, seconds * 0.5)


## A buy has turned the lead. Whom it calls is nearly there.
static func turned(pool: Pool, where: int) -> void:
	if where > 0:
		var i := at(where, favour(pool, where))
		pool.nears[i] = maxf(pool.nears[i], TURNED)


## Where an answer to the clutch would bring its visitor, 0 to 1. Letting it hatch after ten minutes or more: right here.
static func would(pool: Pool, where: int, hatch: bool) -> float:
	var near := pool.nears[at(where, Call.HATCHED if hatch else Call.CAUGHT)]
	return minf(1.0, near + (HATCHED_NEAR + (1.0 - HATCHED_NEAR) * minf(pool.clutches[where].seconds / AWAY, 1.0) if hatch else CAUGHT_NEAR))


## The clutch was answered.
static func answer(pool: Pool, where: int, hatch: bool, young: int, near: float) -> void:
	if where < 1:
		return
	pool.nears[at(where, Call.HATCHED if hatch else Call.CAUGHT)] = near
	if hatch:
		pool.bounty[where] = mini(pool.bounty[where] + young, 99)
	if pool.visit_soon > 0.0:
		pool.visit_soon = minf(pool.visit_soon, AFTER_ANSWER)
		pool.visit_rest = maxf(pool.visit_rest, BREATH - AFTER_ANSWER)


## Who wants to come in now, or -1.
static func due(pool: Pool) -> int:
	if pool.visit >= 0 or pool.place < 1 or pool.low or pool.visit_rest < BREATH:
		return -1
	var call := next(pool, pool.place)
	if call < 0:
		return -1
	# back from an absence: the nearest one needn't wait
	var soon := pool.visit_soon <= 0.0 and pool.visit_soon > -30.0
	return call if soon or pool.nears[at(pool.place, call)] >= 1.0 else -1


static func begin(pool: Pool, call: int) -> void:
	var where := pool.place
	var i := at(where, call)
	pool.visit = call
	pool.visit_soon = -INF
	if pool.visits[i] == 0:
		for other in EACH:
			if pool.visits[at(where, other)] == 0 and not (other >= Call.CAUGHT and pool.nears[at(where, other)] >= CAUGHT_NEAR):
				pool.nears[at(where, other)] = minf(pool.nears[at(where, other)], STEP_BACK)
	pool.visits[i] += 1
	pool.nears[i] = 0.0


## The hand did what it asks for: what it wore stays here.
static func answered(pool: Pool, call: int) -> void:
	var i := at(pool.place, call)
	pool.greets[i] += 1
	if call < EACH:
		pool.traces[i] = dress(pool, pool.place)


static func end(pool: Pool) -> void:
	if pool.visit < 0:
		return
	if pool.visit == Call.HATCHED:
		pool.bounty[pool.place] = 0
	pool.visit = -1
	pool.visit_rest = 0.0


## How many more motes it brings: the young come with everybody they have.
static func more(pool: Pool, call: int) -> int:
	return mini(pool.bounty[pool.place], MOST_MORE) if call == Call.HATCHED else 0


static func make(where: int, call: int) -> Stir:
	return [GreatOne, Trail, Pods, Bubbles, Dance][info(where, call).way].new()
