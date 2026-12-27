class_name CompanyWords
## The sentences about living together. One habit always has the same words, wherever it is told, and its size comes in the unit that
## fits it: what bells bring by themselves, what one brings in a catch, how often something comes. Numbers that can't be ranked.

## What each habit does in the Pool and in the Kelp.
const HABIT: Array[Array] = [
	["Bells fill and open by themselves", "Bells fill and wait for your catch"],
	["Frills eat, grow fat: catch them", "Frills eat, and lay eggs"],
	["", "Ribbons chase a Jelly past you"],
]
## who does it, for the tip of a species
const WHO: Array[String] = ["Glims hide under the bells of Jellies and fill them with light", "Frills eat what Stars drop", "Ribbons hunt the Jellies up into the Pool"]
const FEAR: Array[String] = ["Stars scare the Glims", "Jellies scare the Frills", ""]
## The three waters, as in Company.Mood: what they are called, what each is for, who makes it, and the two habits in it.
const WATERS: Array[String] = ["The still water", "The ringing water", "The wild water"]
const PROMISES: Array[String] = ["works by itself", "waits for your hand", "look up when it stirs"]
const HUES: Array[Color] = [Color("9fd8ff"), Color("ffd98a"), Color("a8ffcf")]
const PAIR: Array[Array] = [[Company.JELLY, Company.FRILL], [Company.STAR, Company.GLIM], [Company.RIBBON, Company.JELLY]]
const HABITS: Array[Array] = [[Company.Bond.SHELTER, Company.Bond.FEED], [Company.Bond.SHELTER, Company.Bond.FEED], [Company.Bond.HUNT, Company.Bond.SHELTER]]


static func habit(pool: Pool, bond: int) -> String:
	return HABIT[bond][maxi(0, Company.meets(pool, bond as Company.Bond))]


## What a habit brings, as it is now.
static func size(pool: Pool, bond: int) -> String:
	var still := Company.mood_of(pool, bond as Company.Bond) == Company.Mood.STILL
	match bond:
		Company.Bond.SHELTER:
			return "+%s a second, even while you are away" % Format.number(Bells.brings(pool)) if still else "+%s to +%s each, in a catch" % [Format.number(Bells.worth(pool, 0)), Format.number(Bells.worth(pool, Bells.MOST - 1))]
		Company.Bond.FEED:
			return "a free creature every %s, slowing down" % Format.wait(Feast.every(pool)) if still else "+%s to +%s each, in a catch" % [Format.number(Feast.worth(pool, 0)), Format.number(Feast.worth(pool, Feast.MOST - 1))]
	return "every %d s, up to +%s each" % [int(Hunt.EVERY), Format.number(Hunt.worth(pool))]


## Asks something of the pool as it would be with these two in the hollows, once everybody has settled.
static func as_if(pool: Pool, plan: Array, ask: Callable) -> Variant:
	var now := pool.lodgers.duplicate()
	var times := pool.settling.duplicate()
	pool.lodgers.assign(plan + [-1])
	pool.settling.fill(0.0)
	var found: Variant = ask.call()
	pool.lodgers.assign(now)
	pool.settling.assign(times)
	return found


## What the menu says about a water: two lines of [what happens, what it brings], or one with what it still needs.
static func card(pool: Pool, mood: int) -> Dictionary:
	if not Company.begins(pool, mood):
		return {"lines": [], "needs": needs(pool, mood)}
	var later := follows(pool, mood)
	return {"needs": "", "lines": as_if(pool, Company.PLANS[mood], func() -> Array:
		return HABITS[mood].map(func(bond: int) -> Array:
			var waits: bool = later != "" and bond != HABITS[mood][0 if mood != Company.Mood.RINGING else 1]
			return [habit(pool, bond), later if waits else size(pool, bond)]))}


## The one thing a water needs before it can begin. Nobody is named whom the light hasn't reached yet.
static func needs(pool: Pool, mood: int) -> String:
	var kind := Company.FIRST[mood]
	if not pool.known(kind):
		return "needs somebody who lives at %s" % Format.depth(Balance.SPECIES[kind].depth)
	if pool.count(kind) < Company.ENOUGH:
		return "needs %d %s, you have %d" % [Company.ENOUGH, Beam.names(kind), pool.count(kind)]
	return "needs the first molt in the Kelp"


## When the other half of a water comes along that has begun or could, or "" when nothing keeps it.
static func follows(pool: Pool, mood: int) -> String:
	if mood == Company.Mood.WILD:
		return ""
	var kind: int = Company.PLANS[mood][1]
	if pool.lodgers[1] == kind or Company.choices(pool, 1).has(kind):
		return ""
	return "the %s follow with the first molt in the Kelp" % Beam.names(kind) if pool.count(kind) >= Company.ENOUGH else "once there are %d %s" % [Company.ENOUGH, Beam.names(kind)]


## What holds in this place right now: lines of [what happens, what it brings]. Ribbons hunt everywhere.
static func here(pool: Pool, where: int) -> Array[Array]:
	var lines: Array[Array] = []
	for bond in Company.PAIRS.size():
		if Company.meets(pool, bond as Company.Bond) == where and pool.count(Company.PAIRS[bond][0]) > 0:
			lines.append([habit(pool, bond), size(pool, bond) if Company.settled(pool) else ""])
	if pool.wanted >= 0 and follows(pool, pool.wanted):
		lines.append([follows(pool, pool.wanted), ""])
	return lines


## What a buy does for the habits beyond the light that comes in by itself, for the tip: so and so much more in each bell, and the like.
static func buys(pool: Pool, kind: int, amount: int) -> Array[String]:
	var worth := func() -> Array:
		return [Bells.worth(pool, Bells.MOST - 1) if Bells.many(pool) and Bells.wait(pool) else 0.0, Feast.worth(pool, Feast.MOST - 1) if Feast.many(pool) else 0.0,
			Hunt.worth(pool) if Hunt.on(pool) else 0.0, Feast.every(pool) if Feast.lays(pool) else 0.0]
	var now: Array = worth.call()
	var then: Array = pool.with(kind, amount, worth)
	var lines: Array[String] = []
	for i in 3:
		if now[i] > 0.0 and then[i] > now[i]:
			lines.append(["The largest bell you ring then brings %s, not %s.", "The fattest Frill you catch then brings %s, not %s.", "A hunt then brings up to %s, not %s."][i] % [Format.number(then[i]), Format.number(now[i])])
	if now[3] > 0.0 and then[3] < now[3] * 0.998:
		lines.append("Eggs then come every %.1f s, not %.1f s." % [then[3], now[3]])
	return lines


## What waits for somebody who was away, or "".
static func waiting(pool: Pool) -> String:
	var full := Bells.full(pool).size()
	var where := Company.meets(pool, Company.Bond.SHELTER)
	if full and pool.place == where and not Bells.wait(pool):
		# one question at a time: with a clutch in the water its answer opens them as well
		return ("%d bells hang full" % full if full > 1 else "a bell hangs full") + (": touch the water" if pool.clutches[where].is_empty() else "")
	if full:
		return "%s in %s" % ["%d full bells wait" % full if full > 1 else "a full bell waits", Balance.PLACES[where].name.replace("The", "the")]
	var fat := Feast.fat(pool).size()
	if fat:
		return "%s in the Pool" % ("%d fat Frills wait" % fat if fat > 1 else "a fat Frill waits")
	return "%d hunts are near" % pool.hunts if pool.hunts > 1 else ""
