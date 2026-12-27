class_name Bells
## Glims under a bell gather light in it, and one sees it fill. In the Pool it opens by itself and rains its light. In the Kelp it stays
## shut until a catch touches it: then it bursts into motes of that catch.

const MOST := 6
## the seconds until one is full, and how much quicker each of them is than that: they don't open together
const LONG := 100.0
const TEMPO: Array[float] = [1.0, 0.78, 1.16, 0.88, 1.08, 0.70]
## what all bells in the Pool gather together, as a share of the light of all creatures, for each step of Company.strength
const GATHERS := 0.036
## the seconds until each is full in the Kelp. The small ones are soon full and hold little, the large ones late and hold much, so that
## after a chain somebody always has a next one to aim for
const WAITS: Array[float] = [13.0, 25.0, 38.0, 52.0, 68.0, 88.0]
## the seconds between two that open; how long they wait after an absence for the first touch, and for somebody who is in another place;
## and how soon they open after it
const GAP := 1.6
const RETURN := 22.0
const ELSEWHERE := 45.0
const SOON := 0.8
## the motes in one in the Kelp that filled for LONG seconds, and how many more for each step
const MOTES := 4.2
const MOTES_MORE := 0.82


## How many bells there are to fill.
static func many(pool: Pool) -> int:
	return mini(MOST, mini(pool.count(Company.JELLY), Company.paired(pool, Company.Bond.SHELTER)))


## Do they wait for the hand?
static func wait(pool: Pool) -> bool:
	return Company.meets(pool, Company.Bond.SHELTER) == 1


## The light a second that they bring by themselves, all together.
static func brings(pool: Pool) -> float:
	return 0.0 if wait(pool) else pool.rate() * share(pool)


static func share(pool: Pool) -> float:
	return GATHERS * Company.strength(pool, Company.Bond.SHELTER)


## How much this one holds of what one would that took LONG to fill.
static func large(i: int) -> float:
	return WAITS[i] / LONG


## The motes in a bell, and what a full one adds to an ordinary catch.
static func motes(pool: Pool, i: int, fill := 1.0) -> float:
	return fill * large(i) * (MOTES + MOTES_MORE * Company.strength(pool, Company.Bond.SHELTER))


static func worth(pool: Pool, i: int) -> float:
	return Company.catch_of(pool, motes(pool, i))


static func full(pool: Pool) -> Array[int]:
	var some: Array[int] = []
	for i in many(pool):
		if pool.bells[i] >= 1.0:
			some.append(i)
	return some


## A catch has touched this one. Returns its motes.
static func ring(pool: Pool, i: int) -> float:
	var found := motes(pool, i, pool.bells[i])
	pool.bells[i] = 0.0
	pool.rung += 1
	return found


## All that is in them now, in light.
static func held(pool: Pool) -> float:
	var sum := 0.0
	for one in pool.nectar:
		sum += one
	if wait(pool):
		for i in full(pool):
			sum += Company.catch_of(pool, motes(pool, i, pool.bells[i]))
	return sum


static func empty(pool: Pool) -> void:
	pool.bells.fill(0.0)
	pool.nectar.fill(0.0)


## Somebody has touched the water, or dived up to them: what hangs full needs to wait no longer than this.
static func seen(pool: Pool, after := SOON) -> void:
	pool.bell_rest = minf(pool.bell_rest, after)


static func next(pool: Pool) -> float:
	var number := many(pool)
	if number == 0 or wait(pool):
		return INF
	var soon := INF
	for i in number:
		soon = minf(soon, maxf((1.0 - pool.bells[i]) * LONG / TEMPO[i], pool.bell_rest))
	return maxf(soon, 1e-3)


## closed: nobody is there. Then they hang full and go on gathering, and open one after the other for whoever comes back.
static func pass_by(pool: Pool, seconds: float, closed: bool, rate: float) -> void:
	var number := many(pool)
	if number == 0:
		return
	if wait(pool):
		for i in number:
			pool.bells[i] = Company.fuller(pool.bells[i], seconds, WAITS[i])
		return
	var each := rate * share(pool) * seconds / number
	pool.bell_rest = maxf(0.0, pool.bell_rest - seconds)
	for i in number:
		pool.nectar[i] += each
		pool.bells[i] = minf(1.0, pool.bells[i] + seconds * TEMPO[i] / LONG)
	if closed:
		if full(pool):
			pool.bell_rest = RETURN if pool.place == 0 else ELSEWHERE
		return
	for i in number:
		if pool.bells[i] >= 1.0 - 1e-6 and pool.bell_rest <= 0.0:
			pool.earn(pool.nectar[i])
			pool.nectar[i] = 0.0
			pool.bells[i] = 0.0
			pool.bell_rest = GAP
