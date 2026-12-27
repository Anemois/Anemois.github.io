class_name Lead
## In each place two species live. The one that more light was spent on hatching leads its water, and its verb decides
## what becomes of the motes there and everywhere below. The numbers are in balance.gd, the drawing in scene/.
## Three verbs make long catches (many motes), three make rich ones (few motes that are worth more).

## The verbs, in the order of the species they belong to.
enum {WARM, SOW, STRING, STAR, ARC, GIANT}

const SAYS: Array[String] = [
	"warm amber motes, worth three", "spawn everywhere", "motes on strings",
	"stars that ring twice", "light that leaps on", "giants from below",
]
## the same for the tip of a species
const ABOUT: Array[String] = [
	"Leading, they warm the motes: fewer, big, each worth three.",
	"Leading, they sow spawn: more than twice as many motes.",
	"Leading, they string motes up: catch one, reel in all of its string.",
	"Leading, they turn motes into stars that burst twice.",
	"Leading, your catch leaps on from mote to mote.",
	"Leading, they raise giants: hold longer, each is worth eight.",
]


## Light spent on hatching a species. It follows from its levels and molts, so nothing has to be saved for it. A molt counts like
## one more hatching: with its real price a single buy would turn the lead over, and so would every change of that price.
static func spent(kind: int, levels: int, molts: int) -> float:
	var info := Balance.SPECIES[kind]
	var growth: float = info.growth
	var sum := (pow(growth, levels) - 1.0) / (growth - 1.0)
	for n in molts:
		sum += Balance.MOLT_WEIGHT * pow(growth, Balance.molt_level(n))
	return info.price * sum


## How firmly a species leads with this share of its place's light: nothing near one half, all from two thirds on.
static func grip(share: float) -> float:
	return pow(clampf((share - Balance.LEAD_FROM) / (Balance.LEAD_FULL - Balance.LEAD_FROM), 0.0, 1.0), 1.5)


## How strongly the verb works after so many molts. The first one teaches it.
static func skill(molts: int) -> float:
	return 0.0 if molts == 0 else 1.0 + Balance.LEAD_MORE * minf(molts - 1, Balance.LEAD_MOLTS)


## Where light leaps after a catch: always the shortest leap from anything caught to a mote that is still free.
## Returns pairs [from, index of the next mote].
static func leaps(caught: PackedVector2Array, free: PackedVector2Array, most: int) -> Array[Array]:
	var found: Array[Array] = []
	var tips := caught.duplicate()
	var taken := {}
	while found.size() < most:
		var best := -1
		var from := Vector2.ZERO
		var near := Balance.LEAP * Balance.LEAP
		for i in free.size():
			if taken.has(i):
				continue
			for tip in tips:
				var far := tip.distance_squared_to(free[i])
				if far < near:
					near = far
					best = i
					from = tip
		if best < 0:
			break
		taken[best] = true
		found.append([from, best])
		# it goes on from where it is: a leap, not a star around the hand
		if found.size() == 1:
			tips = PackedVector2Array()
		tips.append(free[best])
	return found
