class_name CompanyWords
## The sentences about living together. One habit always has the same words, wherever it is told, and its size comes in the unit that
## fits it: what bells bring by themselves, what one brings in a catch, how often something comes. Numbers that can't be ranked.

## What each habit does in the Pool and in the Kelp.
const HABIT: Array[Array] = [
	["Bells fill with light and open by themselves", "Bells fill with light and wait for your catch"],
	["Frills eat what Stars drop, grow fat: catch them", "Frills eat what Stars drop, and lay eggs"],
	["", "Ribbons chase a Jelly through your water"],
]
## who does it, for the tip of a species
const WHO: Array[String] = ["Glims hide under the bells of Jellies and fill them with light", "Frills eat what Stars drop", "Ribbons hunt the Jellies up into the Pool"]
const FEAR: Array[String] = ["Stars scare the Glims", "Jellies scare the Frills", ""]
const LOST: Array[String] = ["The Glims leave the bells", "The Frills lose the Stars", "The hunts are over"]
const RELIEF: Array[String] = ["The Glims calm down", "The Frills calm down", ""]
## What the first half of a water is still waiting for: [who moves in, who has yet to move into the other hollow]
const WAITS := {
	Company.GLIM: ["Good once the Stars have moved up", Company.Mood.RINGING],
	Company.FRILL: ["Good once the Jellies have moved up", Company.Mood.STILL],
	Company.JELLY: ["Good once the Frills live in the Kelp", Company.Mood.STILL],
	Company.STAR: ["Good once the Glims live in the Kelp", Company.Mood.RINGING],
}
## The three waters, as in Company.Mood: what they are called, and what each is for.
const WATERS: Array[String] = ["The still water", "The ringing water", "The wild water"]
const PROMISES: Array[String] = ["works by itself", "waits for your hand", "look up when it stirs"]
const HUES: Array[Color] = [Color("9fd8ff"), Color("ffd98a"), Color("a8ffcf")]


static func habit(pool: Pool, bond: int) -> String:
	return HABIT[bond][maxi(0, Company.meets(pool, bond as Company.Bond))]


## What a habit brings, as it is now.
static func size(pool: Pool, bond: int) -> String:
	var water := Company.mood_of(pool, bond as Company.Bond)
	match bond:
		Company.Bond.SHELTER:
			return "+%s a second, also while you are away" % Format.number(Bells.brings(pool)) if water == Company.Mood.STILL else "each +%s in a catch" % Format.number(Bells.worth(pool))
		Company.Bond.FEED:
			return "a free creature every %s, slower and slower" % Format.wait(Feast.every(pool)) if water == Company.Mood.STILL else "each +%s in a catch" % Format.number(Feast.worth(pool))
	return "every %d s, up to +%s if you catch it" % [int(Hunt.EVERY), Format.number(Hunt.worth(pool))]


## Asks something of the pool as it would be with this species in the hollow of this place, once everybody has settled.
static func as_if(pool: Pool, where: int, kind: int, ask: Callable) -> Variant:
	var now := pool.lodgers[where]
	var times := pool.settling.duplicate()
	pool.lodgers[where] = kind
	pool.settling.fill(0.0)
	var found: Variant = ask.call()
	pool.lodgers[where] = now
	pool.settling.assign(times)
	return found


## What would be different with this species in the hollow of this place (-1: nobody). Lines of [words, good, what it brings, water or -1].
static func would(pool: Pool, where: int, kind: int) -> Array[Array]:
	var look := func() -> Array:
		return Company.PAIRS.map(func(pair: Array) -> Array:
			var bond := Company.PAIRS.find(pair)
			var holds := Company.paired(pool, bond) > 0
			return [Company.meets(pool, bond) if holds else -1, Company.afraid(pool, bond), habit(pool, bond), size(pool, bond) if holds else "", Company.mood_of(pool, bond) if holds else -1])
	var before: Array = as_if(pool, where, pool.lodgers[where], look)
	var after: Array = as_if(pool, where, kind, look)
	var good: Array[Array] = []
	var bad: Array[Array] = []
	for bond in Company.PAIRS.size():
		var had: Array = before[bond]
		var gets: Array = after[bond]
		if gets[0] >= 0 and gets[0] != had[0]:
			good.append([gets[2], true, gets[3], gets[4]])
		elif gets[1] >= 0 and had[1] < 0:
			bad.append([FEAR[bond], false, "", -1])
		elif had[1] >= 0 and gets[1] < 0:
			good.append([RELIEF[bond], true, "", -1])
		elif gets[0] < 0 and had[0] >= 0:
			bad.append([LOST[bond], false, "", -1])
	if good.is_empty() and WAITS.has(kind) and not good.any(func(line: Array) -> bool: return line[3] >= 0):
		good.append([WAITS[kind][0], true, "", WAITS[kind][1]])
	good.append_array(bad)
	return good


## What holds in this place right now, in the same kind of lines. Ribbons hunt everywhere.
static func here(pool: Pool, where: int) -> Array[Array]:
	var lines: Array[Array] = []
	for bond in Company.PAIRS.size():
		if Company.meets(pool, bond as Company.Bond) == where and pool.count(Company.PAIRS[bond][0]) > 0:
			lines.append([habit(pool, bond), true, size(pool, bond) if Company.settled(pool) else "", Company.mood_of(pool, bond as Company.Bond)])
		elif Company.afraid(pool, bond as Company.Bond) >= 0 and Company.at(pool, Company.PAIRS[bond][0]) == where:
			lines.append([FEAR[bond], false, "", -1])
	return lines


## What a buy does for the habits beyond the light that comes in by itself, for the tip: so and so much more in each bell, and the like.
static func buys(pool: Pool, kind: int, amount: int) -> Array[String]:
	var worth := func() -> Array:
		return [Bells.worth(pool) if Bells.many(pool) and Bells.wait(pool) else 0.0, Feast.worth(pool) if Feast.many(pool) else 0.0,
			Hunt.worth(pool) if Hunt.on(pool) else 0.0, Feast.every(pool) if Feast.lays(pool) else 0.0]
	var now: Array = worth.call()
	var then: Array = pool.with(kind, amount, worth)
	var lines: Array[String] = []
	for i in 3:
		if now[i] > 0.0 and then[i] > now[i]:
			lines.append(["Every bell you ring then brings %s, not %s.", "Every fat Frill you catch then brings %s, not %s.", "A hunt then brings up to %s, not %s."][i] % [Format.number(then[i]), Format.number(now[i])])
	if now[3] > 0.0 and then[3] < now[3] * 0.998:
		lines.append("Eggs then come every %.1f s, not %.1f s." % [then[3], now[3]])
	return lines


## What waits for somebody who was away, or "".
static func waiting(pool: Pool) -> String:
	var full := Bells.full(pool).size()
	if full:
		var where := "" if pool.place == Company.meets(pool, Company.Bond.SHELTER) else " in %s" % Balance.PLACES[Company.meets(pool, Company.Bond.SHELTER)].name.replace("The", "the")
		return "%d full bells%s" % [full, where] if full > 1 else "a full bell" + where
	var fat := Feast.fat(pool).size()
	if fat:
		return "%d fat Frills%s" % [fat, "" if pool.place == 0 else " in the Pool"] if fat > 1 else "a fat Frill"
	return "%d hunts are near" % pool.hunts if pool.hunts > 1 else ""
