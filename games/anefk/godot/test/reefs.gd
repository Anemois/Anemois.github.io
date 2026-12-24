extends RefCounted
## The second tide: does each arm of the reef ask for another shopping list? Three players let the first tide out and plant
## one arm each, then buy whatever pays itself back first by what the tiles say. Half an hour later their pools should
## look different: another leader or another biggest species, and another shopping list.

const Player := preload("res://test/player.gd")

const ARMS := {
	"lantern": ["moonpull", "undertow", "afterglow", "buoy"],
	"brood": ["moonpull", "budding", "swarm", "shells"],
	"current": ["moonpull", "openfloor", "loose", "guest"],
}
const HALF := 1800.0
const GIVES_UP := 12.0 * 3600.0


## Someone whose first tide has just gone out, with these buds as far as the pearls go.
static func planter(arm: String, seed_of: int, stays: bool, hands: Player.Hands, pearls := 3) -> Player:
	var one := Player.new(stays, hands)
	one.rng.seed = seed_of
	one.whims.seed = seed_of + 5
	one.phase = fmod(seed_of * 37.0, 2400.0)
	one.pool.tides = 1
	one.pool.pearls = pearls
	one.pool.moondrops = 3
	one.pool.goldens = 1
	one.pool.shells.assign([7, 5, 3, 2, 2, 1])
	one.pool.low = true
	for id: String in ARMS.get(arm, ["moonpull"]):
		one.pool.plant(id)
	one.pool.come_in()
	return one


## How often each tile was pressed, as shares of all presses: the shopping list. (Shares of the light spent would only show
## how far down somebody is: the newest species takes nearly all of it.)
static func pressed(pool: Pool) -> Array[float]:
	var each: Array[float] = []
	for kind in 6:
		each.append(float(pool.levels[kind] + pool.molts[kind]))
	var all: float = each.reduce(func(a: float, b: float) -> float: return a + b)
	for kind in 6:
		each[kind] /= maxf(all, 1.0)
	return each


static func biggest(values: Array) -> int:
	return values.find(values.max())


## {arm: [{leaders, by_light, by_count, spent, light, moon}, ...]}
static func compare(stays: bool, seeds: Array, hands: Player.Hands, pearls := 3) -> Dictionary:
	print("\n== the second tide after half an hour, ", pearls, " pearls: ", "stays" if stays else "looks in now and then", ", ",
		["no hand", "only golden light", "catches all the time"][hands], ", seeds ", seeds)
	var found := {}
	for arm: String in ARMS:
		found[arm] = []
		for seed_of: int in seeds:
			var one := planter(arm, seed_of, stays, hands, pearls)
			one.run(HALF)
			var pool := one.pool
			var gives := range(6).map(func(i: int) -> float: return pool.rate_of(i))
			var row := {"leaders": range(3).map(func(i: int) -> int: return pool.leader(i)), "by_light": biggest(gives),
				"by_count": biggest(range(6).map(func(i: int) -> int: return pool.count(i))), "list": pressed(pool), "light": pool.tide,
				"count": range(6).map(func(i: int) -> int: return pool.count(i)), "molts": pool.molts.duplicate(), "pressed": one.pressed, "places": range(3).map(func(i: int) -> bool: return pool.is_open(i))}
			while one.tide_at < 0.0 and one.time < GIVES_UP:
				one.step()
			row.moon = (one.tide_at if one.tide_at > 0.0 else GIVES_UP) / 60.0
			found[arm].append(row)
			print("  %-8s leaders %s, most light %s, most of %s, count %s, molts %s, list %s, earned %s, moon %d min" % [arm,
				row.leaders.map(func(k: int) -> String: return Balance.SPECIES[k].name if k >= 0 else "-"), Balance.SPECIES[row.by_light].name,
				Balance.SPECIES[row.by_count].name, row.count, row.molts, row.list.map(func(s: float) -> int: return roundi(s * 100.0)),
				Format.number(row.light), roundi(row.moon)])
	return found


## How alike two shopping lists are: 1 the same shares, 0 nothing in common.
static func alike(a: Array, b: Array) -> float:
	var sum := 0.0
	for kind in 6:
		sum += minf(a[kind], b[kind])
	return sum


## "-- reefs 1 2 3" takes these seeds, "four" a fourth pearl for the second bud of every arm, "lazy" copies the lists on all of them.
static func run(expect: Callable, seeds: Array = [11, 505, 8128]) -> void:
	rules(expect)
	var words := OS.get_cmdline_user_args()
	var asked: Array = Array(words).filter(func(one: String) -> bool: return one.is_valid_int()).map(func(one: String) -> int: return int(one))
	if asked:
		seeds = asked
	for way: Array in [[false, Player.Hands.NOW_AND_THEN], [true, Player.Hands.ALWAYS]]:
		var who := "stays" if way[0] else "looks in"
		var pearls := 4 if words.has("four") else 3
		var found := compare(way[0], seeds, way[1], pearls)
		judge(found, expect, who)
		lazy(found, way[0], seeds.slice(0, seeds.size() if words.has("lazy") else 1), way[1], pearls, expect, who)


## The lazy way: another arm's shopping list, or the one of a tide without any arm (the first tide's, but for more light), press
## by press in the same order. It has to be slower than what the tiles say, by a tenth of the time to the moon at least.
static func lazy(found: Dictionary, stays: bool, seeds: Array, hands: Player.Hands, pearls: int, expect: Callable, who: String) -> void:
	for n in seeds.size():
		var lists := {}
		var plain := planter("plain", seeds[n], stays, hands, pearls)
		while plain.tide_at < 0.0:
			plain.step()
		lists["first tide"] = plain.pressed
		for arm: String in ARMS:
			lists[arm] = found[arm][n].pressed
		for arm: String in ARMS:
			var own: float = found[arm][n].moon
			var line := "  seed %d, %s: by the tiles %d min" % [seeds[n], arm, roundi(own)]
			for from: String in lists:
				if from == arm:
					continue
				var one := planter(arm, seeds[n], stays, hands, pearls)
				one.list.assign(lists[from])
				while one.tide_at < 0.0 and one.time < own * 60.0 * 1.6:
					one.step()
				var moon := one.time / 60.0
				line += ", list of %s %s%d (%+d%%)" % [from, "" if one.tide_at > 0.0 else "over ", roundi(moon), roundi(100.0 * (moon / own - 1.0))]
				expect.call(moon >= 1.1 * own, "%s, %s: the list of %s does as well as the tiles (%d to %d min)" % [who, arm, from, roundi(moon), roundi(own)])
			print(line)


## The rules behind it, one by one.
static func rules(expect: Callable) -> void:
	var pool := Pool.new()
	pool.earn(1e9)
	pool.levels = [90, 20, 0, 0, 0, 0]
	pool.molts = [4, 1, 0, 0, 0, 0]
	var price := pool.price(1)
	var plain: float = pool.offer(0, 1).gain
	pool.pearls = 3
	pool.planted = ["moonpull", "budding"]
	var deal := pool.offer(0, 1)
	var before := pool.rate()
	expect.call(deal.more == 2 and is_equal_approx(deal.gain, plain * 3.0 * pool.pull()), "ninety Glims bring two more with the next one, and the tile says so")
	expect.call(pool.offer(1, 1).more == 0, "only the kind there is most of comes in litters")
	expect.call(is_equal_approx(pool.outlook(0, 1).rate, deal.gain) and pool.free[0] == 0, "looking changes nothing")
	pool.buy(0, 1)
	expect.call(pool.levels[0] == 91 and pool.free[0] == 2 and is_equal_approx(pool.rate() - before, deal.gain), "a litter gives what the tile promised")
	pool.planted = ["moonpull", "undertow"]
	expect.call(is_equal_approx(pool.price(1), price), "nothing is cheaper before the first catch")
	pool.feed(Balance.FED_HALF)
	expect.call(is_equal_approx(pool.price(1) * (1.0 + Balance.FED_GAIN) * 0.5, price), "catches make the Frills cheaper")
	# an old save in the middle of a tide with the floor open goes on without a current
	pool.planted = ["moonpull", "openfloor"]
	var old: Dictionary = JSON.parse_string(Save.encode(pool, 1.0, false))
	old.erase("rising")
	old.erase("reeled")
	old.version = 6
	var back: Pool = Save.decode(JSON.stringify(old)).pool
	expect.call(back.carried(0) == 0 and back.count(0) == pool.count(0) and back.reeled == 0.0, "an old tide goes on as it was")
	pool.low = true
	pool.levels.fill(0)
	pool.molts.fill(0)
	pool.come_in()
	back = Save.decode(Save.encode(pool, 1.0, false)).pool
	expect.call(back.rising == 1 and back.count(0) == pool.count(0) and back.carried(0) == Balance.CARRIED_FIRST[0] + 1, "a new one keeps its current")
	deal = pool.offer(2, 1)
	pool.light = 1e9
	before = pool.rate()
	var small := pool.count(0)
	pool.buy(2, 1)
	expect.call(pool.count(0) == small + 1 and is_equal_approx(pool.rate() - before, deal.gain), "a Jelly brings a Glim up, and the tile counts it in")


## Every two arms: another leader or another biggest species on most seeds, a quarter of all presses on another tile,
## and moons that are not too far apart.
static func judge(found: Dictionary, expect: Callable, who: String) -> void:
	var arms: Array = found.keys()
	var moons := {}
	for arm: String in arms:
		moons[arm] = found[arm].reduce(func(sum: float, row: Dictionary) -> float: return sum + row.moon, 0.0) / found[arm].size()
	for i in arms.size():
		for k in range(i + 1, arms.size()):
			var apart := 0
			var same := 0.0
			var tries: int = found[arms[i]].size()
			for n in tries:
				var a: Dictionary = found[arms[i]][n]
				var b: Dictionary = found[arms[k]][n]
				apart += int(a.leaders != b.leaders or a.by_light != b.by_light)
				same += alike(a.list, b.list) / tries
			print("  %s and %s: another leader or biggest species on %d of %d seeds, shopping lists %d%% alike" % [arms[i], arms[k], apart, tries, roundi(same * 100.0)])
			expect.call(apart == tries, "%s: %s and %s grow the same pool on %d of %d seeds" % [who, arms[i], arms[k], tries - apart, tries])
			expect.call(same <= 0.75, "%s: %s and %s buy the same things (%d%%)" % [who, arms[i], arms[k], roundi(same * 100.0)])
	var times: Array = moons.values()
	print("  moons: ", moons, ", the slowest takes %.2f times the fastest" % (times.max() / times.min()))
	expect.call(times.max() <= 1.5 * times.min(), "%s: an arm takes %.2f times the best one" % [who, times.max() / times.min()])
