class_name Feast
## Frills eat what Stars drop. In the Kelp the well-fed ones lay an egg now and then, and a creature of yours hatches from it, for
## free: the next of all species each time. In the Pool they grow fat, and one that a catch touches gives back what it ate.

## the seconds until the first egg for a single Frill with crumbs, and how much later each one comes than the one before
const EGG := 300.0
const SLOWER := 1.035
const MOST := 5
## the seconds until each is fat: small and soon, or large and late, as with the bells in the Kelp
const LONG := 80.0
const WAITS: Array[float] = [12.0, 24.0, 37.0, 52.0, 70.0]
## the motes in one that ate for LONG seconds, and how many more for each step of Company.strength
const MOTES := 2.8
const MOTES_MORE := 0.68


static func lays(pool: Pool) -> bool:
	return Company.meets(pool, Company.Bond.FEED) == 1 and Company.paired(pool, Company.Bond.FEED) > 0


## The seconds from one egg to the next, as it is now.
static func every(pool: Pool) -> float:
	return EGG * pow(SLOWER, pool.eggs) / maxf(1.0, Company.strength(pool, Company.Bond.FEED))


static func next(pool: Pool) -> float:
	return maxf((1.0 - pool.egg) * every(pool), 1e-3) if lays(pool) else INF


## Who hatches from the next egg: all who live here take turns.
static func hatches(pool: Pool) -> int:
	var some := range(pool.levels.size()).filter(func(kind: int) -> bool: return pool.levels[kind] > 0)
	return some[pool.eggs % some.size()] if some else Company.FRILL


## How many Frills there are to grow fat.
static func many(pool: Pool) -> int:
	return mini(MOST, Company.paired(pool, Company.Bond.FEED)) if Company.meets(pool, Company.Bond.FEED) == 0 else 0


static func large(i: int) -> float:
	return WAITS[i] / LONG


static func motes(pool: Pool, i: int, fill := 1.0) -> float:
	return fill * large(i) * (MOTES + MOTES_MORE * Company.strength(pool, Company.Bond.FEED))


## What a fat one adds to an ordinary catch.
static func worth(pool: Pool, i: int) -> float:
	return Company.catch_of(pool, motes(pool, i))


static func fat(pool: Pool) -> Array[int]:
	var some: Array[int] = []
	for i in many(pool):
		if pool.bellies[i] >= 1.0:
			some.append(i)
	return some


## A catch has touched this one. Returns its motes.
static func give(pool: Pool, i: int) -> float:
	var found := motes(pool, i, pool.bellies[i])
	pool.bellies[i] = 0.0
	pool.rung += 1
	return found


static func held(pool: Pool) -> float:
	return fat(pool).reduce(func(sum: float, i: int) -> float: return sum + Company.catch_of(pool, motes(pool, i, pool.bellies[i])), 0.0)


static func pass_by(pool: Pool, seconds: float) -> void:
	for i in many(pool):
		pool.bellies[i] = Company.fuller(pool.bellies[i], seconds, WAITS[i])
	if not lays(pool):
		return
	pool.egg += seconds / every(pool)
	if pool.egg >= 1.0 - 1e-6:
		var kind := hatches(pool)
		pool.egg = 0.0
		pool.eggs += 1
		pool.free[kind] += 1
		pool.laid.append(kind)
