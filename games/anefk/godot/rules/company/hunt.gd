class_name Hunt
## Ribbons in the Kelp are on the hunt: every so often a Jelly bolts through whatever water is in view, the Ribbons right behind it, and
## what lies on its trail is charged for a few seconds. The Jelly flees to the light of a lantern: whoever holds one leads the hunt,
## and a longer trail holds more motes. Letting go on the trail catches all of it.

const EVERY := 75.0
## so many wait for somebody who comes back
const WAITING := 4
## the motes on the trail of a hunt that was led well, and of one that nobody led
const LED := 20
const ALONE := 8
## what a mote on it counts for in plain ones, and how much more for each step of Company.strength
const MOTES := 1.0
const MOTES_MORE := 0.12
## what is left of the trail for the pool when nobody catches it, as a share
const MISSED := 0.25


static func on(pool: Pool) -> bool:
	return Company.paired(pool, Company.Bond.HUNT) > 0


static func pass_by(pool: Pool, seconds: float) -> void:
	if not on(pool):
		return
	pool.hunt_in -= seconds
	if pool.hunt_in <= 0.0:
		pool.hunts = mini(WAITING, pool.hunts + 1 + int(-pool.hunt_in / EVERY))
		pool.hunt_in = EVERY - fmod(-pool.hunt_in, EVERY)


## One of them begins.
static func begin(pool: Pool) -> void:
	pool.hunts = maxi(0, pool.hunts - 1)


static func motes(pool: Pool) -> float:
	return MOTES + MOTES_MORE * Company.strength(pool, Company.Bond.HUNT)


## What one brings that was led all the way, in an ordinary catch.
static func worth(pool: Pool) -> float:
	return Company.catch_of(pool, LED * motes(pool))


## Nobody caught these many motes of its trail.
static func missed(pool: Pool, many: float) -> float:
	var found := MISSED * many * motes(pool) * pool.mote_worth(1.0)
	pool.earn(found)
	return found
