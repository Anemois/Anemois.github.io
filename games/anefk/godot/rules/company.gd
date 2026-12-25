class_name Company
## Who lives with whom. Every species lives in one place. The Pool and the Kelp each have a hollow, where one species from another
## place can move in, all of it. Three habits hold wherever two of them meet, and everything else follows from them:
##   Glims hide under the bells of Jellies, but not where Stars are.
##   Frills follow Stars and eat their crumbs, but not where Jellies are.
##   Ribbons hunt Jellies, who flee from the Kelp up into the Pool.
## With two hollows two of the three can hold at once, so there are three good pools:
##   Jellies up and Frills down, Stars up and Glims down, or Ribbons in the Kelp.

enum {GLIM, FRILL, JELLY, STAR, RIBBON, RAY}
enum Bond {SHELTER, FEED, HUNT}

## Who may move into the hollow of each place.
const LODGERS: Array[Array] = [[JELLY, STAR], [GLIM, FRILL, RIBBON], []]
## the two of each bond, the one who seeks first; and whoever may not be around, or -1
const PAIRS: Array[Array] = [[GLIM, JELLY], [FRILL, STAR], [RIBBON, JELLY]]
const FEARS: Array[int] = [STAR, JELLY, -1]
## so many of them have to live at home before they move
const ENOUGH := 3
## the seconds until those who moved in and those who live there have found each other
const SETTLE := 25.0
## for how many of the seekers one partner has room: Glims under a bell, Frills behind a Star, Ribbons after a Jelly
const ROOM: Array[float] = [2.0, 2.0, 1.0]
## what the first seeker that has found room adds to the light of all creatures, and to that of every catch. A hundred of them add ten times as much
const LIGHT: Array[float] = [0.027, 0.022, 0.05]
const CATCH: Array[float] = [0.0, 0.02, 0.0]


## Where a species lives now.
static func at(pool: Pool, kind: int) -> int:
	for where in LODGERS.size():
		if pool.lodgers[where] == kind:
			return where
	return 0 if kind == JELLY and pool.lodgers[1] == RIBBON else Pool.place_of(kind)


## Everybody who lives in a place now.
static func living(pool: Pool, where: int) -> Array[int]:
	var some: Array[int] = []
	for kind in pool.levels.size():
		if at(pool, kind) == where:
			some.append(kind)
	return some


## Is the hollow of this place there yet? As soon as somebody could move in.
static func hollow(pool: Pool, where: int) -> bool:
	return pool.lodgers[where] >= 0 or not choices(pool, where).is_empty()


## Who could move in now. The hollow in the Kelp is the first skin that was shed there.
static func choices(pool: Pool, where: int) -> Array[int]:
	var some: Array[int] = []
	if pool.low or not pool.is_open(1) or where == 1 and pool.molts[JELLY] == 0 and pool.molts[STAR] == 0:
		return some
	for kind: int in LODGERS[where]:
		if enough(pool, kind):
			some.append(kind)
	return some


## There have to be a few of them, and into a shed skin only those move who have shed one of their own: that is what the Ribbons wait for.
static func enough(pool: Pool, kind: int) -> bool:
	return pool.count(kind) >= ENOUGH and (pool.molts[kind] > 0 or not LODGERS[1].has(kind))


## Somebody moves in, or with -1 whoever is there goes home. It costs nothing but the time until they have settled.
static func move_in(pool: Pool, where: int, kind: int) -> bool:
	if kind == pool.lodgers[where] or kind >= 0 and not choices(pool, where).has(kind):
		return false
	pool.lodgers[where] = kind
	pool.settling[where] = SETTLE
	return true


## Where the two of a bond live together, with nobody around whom the seekers fear, or -1. It says nothing about settling yet.
static func meets(pool: Pool, bond: Bond) -> int:
	if bond == Bond.HUNT:
		return 1 if pool.lodgers[1] == RIBBON else -1
	var where := at(pool, PAIRS[bond][0])
	if at(pool, PAIRS[bond][1]) != where or at(pool, FEARS[bond]) == where:
		return -1
	return where


## Whom the seekers of a bond are kept from their partner by, though both live in the same place, or -1.
static func afraid(pool: Pool, bond: Bond) -> int:
	if bond == Bond.HUNT:
		return -1
	var where := at(pool, PAIRS[bond][0])
	return FEARS[bond] if at(pool, FEARS[bond]) == where and pool.count(FEARS[bond]) > 0 else -1


## Have those who moved found each other? Every move unsettles both places for a while.
static func settled(pool: Pool) -> bool:
	return pool.settling[0] <= 0.0 and pool.settling[1] <= 0.0


## For how many of the seekers there is room with their partners.
static func room(pool: Pool, bond: Bond) -> int:
	return int(pool.count(PAIRS[bond][1]) * ROOM[bond])


## How many of the seekers have found room. 0 while the bond doesn't hold.
static func paired(pool: Pool, bond: Bond) -> int:
	if meets(pool, bond) < 0 or not settled(pool):
		return 0
	return mini(pool.count(PAIRS[bond][0]), room(pool, bond))


## The same as a share of all seekers, 0 to 1. Only for the eye: light goes by their number, so that one more never makes the pool poorer.
static func share(pool: Pool, bond: Bond) -> float:
	return float(paired(pool, bond)) / maxi(1, pool.count(PAIRS[bond][0]))


## What living together multiplies the light of all creatures by.
static func gain(pool: Pool) -> float:
	return product(pool, LIGHT)


## The same for a catch, on top of that.
static func catch_gain(pool: Pool) -> float:
	return product(pool, CATCH)


static func product(pool: Pool, adds: Array[float]) -> float:
	var all := 1.0
	if pool.lodgers[0] >= 0 or pool.lodgers[1] >= 0:
		for bond in PAIRS.size():
			if adds[bond] > 0.0:
				all *= 1.0 + adds[bond] * strength(pool, bond as Bond)
	return all


## How much a bond does: the first ones who find room count most, and every one more counts.
static func strength(pool: Pool, bond: Bond) -> float:
	return sqrt(paired(pool, bond))


## Time goes by. The caller stops at the moment they have settled, because the income changes there.
static func pass_by(pool: Pool, seconds: float) -> void:
	for where in pool.settling.size():
		pool.settling[where] = maxf(0.0, pool.settling[where] - seconds)
