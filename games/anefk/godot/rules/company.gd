class_name Company
## Who lives with whom. Every species lives in one place. The Pool and the Kelp each have a hollow, where one species from another
## place can move in, all of it. Three habits hold wherever two of them meet:
##   Glims hide under the bells of Jellies, but not where Stars are.
##   Frills follow Stars and eat their crumbs, but not where Jellies are.
##   Ribbons hunt Jellies, who flee from the Kelp up into the Pool.
## What comes of a habit depends on where it happens, and that makes three ways to spend an evening (the numbers are in rules/company/):
##   the still water, Jellies up and Frills down: bells fill and open by themselves, fed Frills lay eggs. It works alone.
##   the ringing water, Stars up and Glims down: bells and fat Frills wait until a catch touches them. It is there for the hand.
##   the wild water, Ribbons down: now and then a hunt comes through. It is there for whoever looks up.

enum {GLIM, FRILL, JELLY, STAR, RIBBON, RAY}
enum Bond {SHELTER, FEED, HUNT}
enum Mood {STILL, RINGING, WILD}

## Who may move into the hollow of each place.
const LODGERS: Array[Array] = [[JELLY, STAR], [GLIM, FRILL, RIBBON], []]
## the two of each bond, the one who seeks first; and whoever may not be around, or -1
const PAIRS: Array[Array] = [[GLIM, JELLY], [FRILL, STAR], [RIBBON, JELLY]]
const FEARS: Array[int] = [STAR, JELLY, -1]
## so many of them have to live at home before they move
const ENOUGH := 3
## who lives in the hollow of the Pool and in that of the Kelp in each water, and with which of the two it begins
const PLANS: Array[Array] = [[JELLY, FRILL], [STAR, GLIM], [-1, RIBBON]]
const FIRST: Array[int] = [JELLY, STAR, RIBBON]
## the seconds until those who moved in and those who live there have found each other
const SETTLE := 25.0
## for how many of the seekers one partner has room: Glims under a bell, Frills behind a Star, Ribbons after a Jelly
const ROOM: Array[float] = [2.0, 2.0, 1.0]
## the motes in an ordinary catch, to say what something adds to it
const ORDINARY := 12.0
## what is full and waits for the hand goes on filling, up to so many times as much after so many seconds
const HEAVY := 2.0
const HEAVY_LONG := 2000.0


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


## There have to be a few of them.
static func enough(pool: Pool, kind: int) -> bool:
	return pool.count(kind) >= ENOUGH


## Somebody moves in, or with -1 whoever is there goes home. It costs nothing but the time until they have settled.
static func move_in(pool: Pool, where: int, kind: int) -> bool:
	if kind == pool.lodgers[where] or kind >= 0 and not choices(pool, where).has(kind):
		return false
	var before := [meets(pool, Bond.SHELTER), meets(pool, Bond.FEED)]
	var held := Bells.held(pool)
	var fat := Feast.held(pool)
	pool.lodgers[where] = kind
	pool.settling[where] = SETTLE
	# what they had gathered isn't lost with them
	if meets(pool, Bond.SHELTER) != before[0]:
		pool.earn(held)
		Bells.empty(pool)
	if meets(pool, Bond.FEED) != before[1]:
		pool.earn(fat)
		pool.bellies.fill(0.0)
	return true


# --- the water one wants: both halves with one wish

## Could this water begin now, or has it?
static func begins(pool: Pool, mood: int) -> bool:
	var where: int = PLANS[mood].find(FIRST[mood])
	return pool.lodgers[where] == FIRST[mood] or choices(pool, where).has(FIRST[mood])


## This water from now on, or with -1 everybody goes home. Whoever can't move yet follows as soon as they can: arrange().
static func choose(pool: Pool, mood: int) -> bool:
	if mood == pool.wanted and mood >= 0 or mood >= 0 and not begins(pool, mood):
		return false
	pool.wanted = mood
	arrange(pool)
	return true


## Moves whoever of the wanted water can move now, and sends home whoever doesn't belong to it.
static func arrange(pool: Pool) -> void:
	for where in 2:
		var who: int = PLANS[pool.wanted][where] if pool.wanted >= 0 else -1
		if pool.lodgers[where] != who:
			move_in(pool, where, who if choices(pool, where).has(who) else -1)


## Which water somebody wants who lives like this, or -1: for saves from before one could say so.
static func wish_of(lodgers: Array[int]) -> int:
	for mood in PLANS.size():
		var plan := PLANS[mood]
		if lodgers.max() >= 0 and range(2).all(func(where: int) -> bool: return lodgers[where] in [plan[where], -1]):
			return mood
	return -1


# --- what holds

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
	if pool.lodgers[0] < 0 and pool.lodgers[1] < 0:
		return 0
	if meets(pool, bond) < 0 or not settled(pool):
		return 0
	return mini(pool.count(PAIRS[bond][0]), room(pool, bond))


## The same as a share of all seekers, 0 to 1. Only for the eye: light goes by their number, so that one more never makes the pool poorer.
static func share(pool: Pool, bond: Bond) -> float:
	return float(paired(pool, bond)) / maxi(1, pool.count(PAIRS[bond][0]))


## How much of a habit there is: the first ones who find room count most, and every one more counts.
static func strength(pool: Pool, bond: Bond) -> float:
	return sqrt(paired(pool, bond))


## Which water a habit makes, by where it happens.
static func mood_of(pool: Pool, bond: Bond) -> Mood:
	return Mood.WILD if bond == Bond.HUNT else (Mood.STILL if (meets(pool, bond) == 0) == (bond == Bond.SHELTER) else Mood.RINGING)


## The water that two habits make together, or -1. Ribbons make it wild whatever else holds.
static func whole(pool: Pool) -> int:
	var some: Array[int] = []
	for bond in PAIRS.size():
		if paired(pool, bond as Bond) > 0:
			some.append(mood_of(pool, bond as Bond))
	return -1 if some.size() < 2 else some.max()


## What so many motes more bring in an ordinary catch, with its echo.
static func catch_of(pool: Pool, motes: float) -> float:
	return (pool.mote_worth(ORDINARY + motes) * (ORDINARY + motes) - pool.mote_worth(ORDINARY) * ORDINARY) * (1.0 + pool.echo_share())


# --- time

## The seconds until the next moment at which the income changes or a bell opens. closed: nobody is there, and the bells stay shut.
static func next_change(pool: Pool, closed: bool) -> float:
	var next := INF
	if pool.lodgers.max() < 0 and settled(pool):
		return next
	for one in pool.settling:
		if one > 0.0:
			next = minf(next, one)
	return minf(next, minf(Feast.next(pool), INF if closed else Bells.next(pool)))


## Time goes by, at most until the next change. rate: what the creatures give meanwhile.
static func pass_by(pool: Pool, seconds: float, closed: bool, rate: float) -> void:
	if pool.lodgers.max() < 0 and settled(pool):
		return
	Bells.pass_by(pool, seconds, closed, rate)
	Feast.pass_by(pool, seconds)
	Hunt.pass_by(pool, seconds)
	for where in pool.settling.size():
		pool.settling[where] = maxf(0.0, pool.settling[where] - seconds)


## What waits for the hand fills in so many seconds, and then goes on more slowly, until it holds a few times as much.
static func fuller(fill: float, seconds: float, long: float) -> float:
	var quick := minf(seconds, maxf(0.0, 1.0 - fill) * long)
	return minf(HEAVY, fill + quick / long + (seconds - quick) * (HEAVY - 1.0) / HEAVY_LONG)
