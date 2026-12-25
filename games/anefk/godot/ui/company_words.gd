class_name CompanyWords
## The sentences about living together. One habit always has the same words, wherever it is told.

const HABIT: Array[String] = ["Glims hide under the bells of Jellies", "Frills eat the crumbs of Stars", "Ribbons hunt the Jellies up into the Pool"]
const FEAR: Array[String] = ["Stars scare the Glims", "Jellies scare the Frills", ""]
const LOST: Array[String] = ["The Glims lose their roofs", "The Frills lose their crumbs", "The hunt is over"]
const RELIEF: Array[String] = ["The Glims calm down", "The Frills calm down", ""]
const ROOM: Array[String] = ["%d of %d Glims have a roof", "%d of %d Frills have crumbs", "%d of %d Ribbons have prey"]

const MORE: Array[String] = ["Each new Jelly has room for %d more", "Each new Star feeds %d more", "Each new Jelly is prey for %d more"]
## what somebody in the Kelp's hollow is still waiting for
const WAITS: Array[String] = ["Good once the Stars have moved up", "Good once the Jellies have moved up"]


static func room(pool: Pool, bond: int, share: float) -> String:
	var seekers := pool.count(Company.PAIRS[bond][0])
	return ROOM[bond] % [roundi(share * seekers), seekers]


## What a bond brings with so many of them in it.
static func worth(pool: Pool, bond: int, share: float) -> String:
	var found := sqrt(roundf(share * pool.count(Company.PAIRS[bond][0])))
	var words := "all light +%d%%" % roundi(100.0 * Company.LIGHT[bond] * found)
	if Company.CATCH[bond] > 0.0:
		words += ", catches +%d%%" % roundi(100.0 * Company.CATCH[bond] * found)
	return words


## The share a bond would have once everybody has settled, or -1 where it doesn't hold.
static func settled_share(pool: Pool, bond: int) -> float:
	var seekers := pool.count(Company.PAIRS[bond][0])
	if Company.meets(pool, bond as Company.Bond) < 0 or seekers == 0:
		return -1.0
	return minf(1.0, float(Company.room(pool, bond as Company.Bond)) / seekers)


## What would be different with this species in the hollow of this place (-1: nobody). Lines of [words, good, small print].
static func would(pool: Pool, where: int, kind: int) -> Array[Array]:
	var before: Array[float] = []
	var feared: Array[int] = []
	for bond in Company.PAIRS.size():
		before.append(settled_share(pool, bond))
		feared.append(Company.afraid(pool, bond as Company.Bond))
	var now := pool.lodgers[where]
	pool.lodgers[where] = kind
	var good: Array[Array] = []
	var bad: Array[Array] = []
	for bond in Company.PAIRS.size():
		var share := settled_share(pool, bond)
		if share >= 0.0 and before[bond] < 0.0:
			good.append([HABIT[bond], true, worth(pool, bond, share)])
		elif Company.afraid(pool, bond as Company.Bond) >= 0 and feared[bond] < 0:
			bad.append([FEAR[bond], false, ""])
		elif feared[bond] >= 0 and Company.afraid(pool, bond as Company.Bond) < 0:
			good.append([RELIEF[bond], true, ""])
		elif share < 0.0 and before[bond] >= 0.0:
			bad.append([LOST[bond], false, ""])
	pool.lodgers[where] = now
	if where == 1 and good.is_empty() and kind in [Company.GLIM, Company.FRILL]:
		good.append([WAITS[kind], true, ""])
	good.append_array(bad)
	return good


## How much more light there would be in all with this species in the hollow, once everybody has settled: 0.2 is a fifth more.
static func net(pool: Pool, where: int, kind: int) -> float:
	var now := pool.lodgers[where]
	var times := pool.settling.duplicate()
	pool.settling.fill(0.0)
	var before := Company.gain(pool)
	pool.lodgers[where] = kind
	var after := Company.gain(pool)
	pool.lodgers[where] = now
	pool.settling.assign(times)
	return after / before - 1.0


## What holds in this place right now, in the same kind of lines.
static func here(pool: Pool, where: int) -> Array[Array]:
	var lines: Array[Array] = []
	for bond in Company.PAIRS.size():
		if Company.at(pool, Company.PAIRS[bond][0]) != where:
			continue
		var share := settled_share(pool, bond)
		if share >= 0.0:
			lines.append([HABIT[bond] if not Company.settled(pool) else room(pool, bond, share), true, "" if not Company.settled(pool) else worth(pool, bond, share)])
			if share < 1.0 and Company.settled(pool):
				lines.append([MORE[bond] % int(Company.ROOM[bond]), true, ""])
		elif Company.afraid(pool, bond as Company.Bond) >= 0:
			lines.append([FEAR[bond], false, ""])
	return lines
