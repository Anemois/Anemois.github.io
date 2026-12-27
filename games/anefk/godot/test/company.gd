extends RefCounted
## Who lives with whom: the rules, and players who each want another pool. "-- company 1 2" plays them on those seeds (add "always"
## for hands that never stop, "tune" to only print, "few" for only those who have moved somewhere good, "good" without the lazy ones, "rules" for the rules alone, "all" the lazy ones for every kind of hand).

const Player := preload("res://test/player.gd")

const JELLIES: Array[int] = [Company.JELLY, Company.FRILL]
const STARS: Array[int] = [Company.STAR, Company.GLIM]
const RIBBONS: Array[int] = [-1, Company.RIBBON]
const GOOD: Array[String] = ["still", "ringing", "wild"]
const CHEAP: Array[String] = ["cheapest", "cheapest, still", "cheapest, ringing", "cheapest, wild"]

## name: [how it buys, who shall live in the two hollows]
const WHO := {
	"still": [Player.Buys.SEES, JELLIES],
	"ringing": [Player.Buys.SEES, STARS],
	"wild": [Player.Buys.SEES, RIBBONS],
	"nobody moves": [Player.Buys.SEES, []],
	"cheapest": [Player.Buys.CHEAPEST, []],
	"cheapest, still": [Player.Buys.CHEAPEST, JELLIES],
	"cheapest, ringing": [Player.Buys.CHEAPEST, STARS],
	"cheapest, wild": [Player.Buys.CHEAPEST, RIBBONS],
	"anything": [Player.Buys.ANY, []],
}
const GIVES_UP := 12.0 * 3600.0


static func rules(expect: Callable) -> void:
	bonds(expect)
	rooms(expect)
	settles(expect)
	wishes(expect)
	still(expect)
	ringing(expect)
	wild(expect)
	saves(expect)


static func full(levels: Array[int]) -> Pool:
	var pool := Pool.new()
	pool.tide = 1e11
	pool.levels.assign(levels)
	pool.molts = [4, 4, 3, 3, 2, 2]
	return pool


static func with(levels: Array[int], up: int, down: int) -> Pool:
	var pool := full(levels)
	pool.lodgers = [up, down, -1]
	return pool


## Which bonds hold in every pool there can be. Three pools have two of them, and no other has more than one.
static func bonds(expect: Callable) -> void:
	var best: Array[String] = []
	for up: int in [-1, Company.JELLY, Company.STAR]:
		for down: int in [-1, Company.GLIM, Company.FRILL, Company.RIBBON]:
			var pool := with([40, 40, 20, 20, 10, 10], up, down)
			var held: Array[int] = []
			for bond in 3:
				if Company.paired(pool, bond) > 0:
					held.append(bond)
			var glims := 1 if down == Company.GLIM else 0
			var frills := 1 if down == Company.FRILL else 0
			var stars := 0 if up == Company.STAR else 1
			var jellies := 0 if up == Company.JELLY or down == Company.RIBBON else 1
			var wanted: Array[int] = []
			if glims == jellies and stars != glims:
				wanted.append(Company.Bond.SHELTER)
			if frills == stars and jellies != frills:
				wanted.append(Company.Bond.FEED)
			if down == Company.RIBBON:
				wanted.append(Company.Bond.HUNT)
			expect.call(held == wanted, "%d up and %d down hold %s, not %s" % [up, down, held, wanted])
			var brings := Bells.brings(pool) + Bells.motes(pool, 0) * Bells.many(pool) * float(Bells.wait(pool)) + float(Feast.lays(pool)) + Feast.many(pool) + float(Hunt.on(pool))
			expect.call((brings > 0.0) == not held.is_empty(), "%d up and %d down: a habit does something" % [up, down])
			expect.call(Company.whole(pool) == {"2 1": 0, "3 0": 1, "-1 4": 2, "2 4": 2}.get("%d %d" % [up, down], -1), "%d up and %d down make the water %d" % [up, down, Company.whole(pool)])
			if held.size() > 1:
				best.append("%d %d" % [up, down])
	print("  two bonds hold in the pools ", best)
	for pair: Array[int] in [JELLIES, STARS, RIBBONS]:
		expect.call(best.has("%d %d" % pair), "%s is a good pool" % [pair])


## Everybody who finds room pays, nobody who doesn't costs anything, and the tiles tell the truth.
static func rooms(expect: Callable) -> void:
	var pool := with([40, 5, 12, 5, 0, 0], Company.JELLY, -1)
	expect.call(Company.paired(pool, Company.Bond.SHELTER) == 24 and is_equal_approx(Company.share(pool, Company.Bond.SHELTER), 0.6), "12 Jellies roof 24 of 40 Glims")
	pool.levels[Company.GLIM] = 20
	expect.call(Company.share(pool, Company.Bond.SHELTER) == 1.0, "20 Glims all find a roof")
	pool = with([0, 0, 0, 0, 0, 0], Company.JELLY, Company.FRILL)
	pool.flow(5000.0, RandomNumberGenerator.new())
	expect.call(pool.light == 0.0 and pool.eggs == 0 and Company.share(pool, Company.Bond.SHELTER) == 0.0, "an empty pool pays nothing")
	for pair: Array[int] in [JELLIES, STARS, RIBBONS, [-1, -1] as Array[int], [Company.STAR, Company.RIBBON] as Array[int]]:
		for levels: Array[int] in [[60, 60, 5, 5, 3, 3] as Array[int], [12, 12, 30, 30, 12, 12] as Array[int], [80, 30, 40, 15, 20, 0] as Array[int], [30, 80, 12, 40, 4, 9] as Array[int]]:
			pool = with(levels, pair[0], pair[1])
			for kind in 6:
				for amount: int in [1, 10]:
					var deal := pool.offer(kind, amount)
					var before := pool.steady()
					var use := of_use(pool)
					var water := pool.waters.duplicate()
					var seen := pool.outlook(kind, amount)
					pool.light = 1e30
					pool.buy(kind, amount)
					var now := of_use(pool)
					expect.call(range(4).all(func(i: int) -> bool: return now[i] >= use[i] * (1.0 - 1e-9)), "%s in %s: one more of %d never makes them worse off together" % [levels, pair, kind])
					expect.call(is_equal_approx(pool.steady() - before, seen.steady), "the outlook tells what %d does to everything" % kind)
					pool.water(0)
					if water == pool.waters:
						expect.call(absf(pool.steady() - before - deal.gain) <= 1e-6 * pool.steady(), "%s in %s: the tile of %d says %.3f, it was %.3f" % [levels, pair, kind, deal.gain, pool.steady() - before])
					pool = with(levels, pair[0], pair[1])


## What the habits are worth, each in its own unit.
static func of_use(pool: Pool) -> Array[float]:
	return [Bells.share(pool), Bells.motes(pool, 0), Feast.motes(pool, 0), Hunt.motes(pool)]


## Moving takes its time, and a long gap pays both halves of it.
static func settles(expect: Callable) -> void:
	var pool := full([40, 40, 2, 2, 0, 0])
	pool.tide = 1e7
	expect.call(not Company.hollow(pool, 0) and not Company.move_in(pool, 0, Company.JELLY), "nobody moves before there are enough")
	pool = full([40, 40, 9, 2, 0, 0])
	pool.molts = [2, 2, 0, 0, 0, 0]
	expect.call(Company.choices(pool, 0) == ([Company.JELLY] as Array[int]) and not Company.hollow(pool, 1), "three Jellies open the hollow in the Pool")
	pool.molts[Company.JELLY] = 1
	pool.levels[Company.RIBBON] = 2
	expect.call(Company.choices(pool, 1) == ([Company.GLIM, Company.FRILL] as Array[int]), "the first molt opens the one in the Kelp, for whom there are enough of")
	pool = full([40, 40, 20, 20, 10, 10])
	expect.call(Company.hollow(pool, 0) and not Company.hollow(pool, 2), "the Dark has no hollow")
	expect.call(not Company.move_in(pool, 0, Company.GLIM) and not Company.move_in(pool, 1, Company.RAY), "not everybody moves everywhere")
	expect.call(Company.move_in(pool, 0, Company.JELLY) and not Company.move_in(pool, 0, Company.JELLY), "one moves in once")
	expect.call(Company.at(pool, Company.JELLY) == 0 and Pool.place_of(Company.JELLY) == 1 and Bells.brings(pool) == 0.0, "they live in the Pool, and haven't settled")
	var other := with([40, 40, 20, 20, 10, 10], Company.JELLY, -1)
	other.settling[0] = Company.SETTLE
	var rng := RandomNumberGenerator.new()
	var alone := pool.rate()
	pool.light = 0.0
	pool.flow(1000.0, rng)
	for n in 2000:
		other.flow(0.5, rng)
	var wanted := alone * (1000.0 + (1000.0 - Company.SETTLE) * Bells.share(pool))
	expect.call(Company.settled(pool) and absf((pool.light + Bells.held(pool)) / wanted - 1.0) < 1e-6, "a long gap fills the bells from the moment they have settled")
	expect.call(absf((other.light + Bells.held(other)) / wanted - 1.0) < 1e-6 and absf(other.light / pool.light - 1.0) < 0.02, "and small steps pay the same")
	Company.move_in(pool, 1, Company.RIBBON)
	expect.call(Bells.brings(pool) == 0.0 and Company.living(pool, 0).has(Company.JELLY), "every move unsettles both places")
	expect.call(Company.move_in(pool, 0, -1) and Company.living(pool, 0) == ([0, 1, 2] as Array[int]), "Jellies stay up while the Ribbons hunt")
	pool.tide = pool.tide_need()
	pool.go_out()
	expect.call(pool.lodgers == ([-1, -1, -1] as Array[int]) and not Company.hollow(pool, 0), "the tide takes everybody home")
	pool.planted = ["moonpull", "openfloor"]
	pool.come_in()
	expect.call(pool.rising == 0 or Company.move_in(pool, 0, Company.JELLY), "with the open floor there are Jellies enough at once")


## One wish moves both halves, and whoever can't move yet follows by themselves, also in the middle of a long gap.
static func wishes(expect: Callable) -> void:
	var rng := RandomNumberGenerator.new()
	for from in range(-1, 3):
		for to in range(-1, 3):
			var pool := full([40, 40, 20, 20, 10, 10])
			Company.choose(pool, from)
			expect.call(from < 0 or pool.lodgers.slice(0, 2) == Company.PLANS[from], "water %d puts everybody in their place: %s" % [from, pool.lodgers])
			expect.call(Company.choose(pool, to) == (to != from or to < 0) and (to < 0 or pool.lodgers.slice(0, 2) == Company.PLANS[to]) and (to >= 0 or pool.lodgers.max() < 0), "and from %d to %d takes one touch: %s" % [from, to, pool.lodgers])
			pool.flow(Company.SETTLE + 1.0, rng)
			expect.call(Company.whole(pool) == to, "that makes the water %d, not %d" % [to, Company.whole(pool)])
	var pool := full([40, 40, 3, 2, 0, 0])
	pool.tide = 1e8
	pool.molts = [4, 4, 0, 0, 0, 0]
	expect.call(Company.begins(pool, 0) and not Company.begins(pool, 1) and not Company.begins(pool, 2), "three Jellies can begin the still water, two Stars nothing")
	expect.call(not Company.choose(pool, 1) and pool.wanted == -1 and Company.choose(pool, 0), "one can only choose what can begin")
	pool.flow(100.0, rng)
	expect.call(pool.lodgers == ([Company.JELLY, -1, -1] as Array[int]) and Bells.brings(pool) > 0.0, "the first half works by itself")
	pool.molts[Company.JELLY] = 1
	pool.flow(0.1, rng)
	expect.call(pool.lodgers[1] == Company.FRILL, "the Frills follow with the first molt in the Kelp")
	# with the budding reef the Stars split: there are three of them in the middle of a night
	var nights: Array[Pool] = []
	for steps: int in [1, 5000]:
		var night := full([0, 0, 1, 2, 0, 0])
		night.planted = ["budding"]
		night.pearls = 9
		night.wanted = 1
		for n in steps:
			night.flow(20000.0 / steps, rng)
		nights.append(night)
	expect.call(nights[0].lodgers[0] == Company.STAR and nights[1].lodgers[0] == Company.STAR, "whoever hatches while nobody is there moves as well: %s, %s" % [nights[0].lodgers, nights[1].lodgers])
	expect.call(nights[0].free == nights[1].free and absf(nights[0].bellies[0] - nights[1].bellies[0]) < 0.01, "at the same moment in one piece and in small steps")
	for wish in range(-1, 3):
		pool = full([40, 40, 20, 20, 10, 10])
		Company.choose(pool, wish)
		expect.call(Save.decode(Save.encode(pool, 1.0, false)).pool.wanted == wish, "the save keeps the wish %d" % wish)
		var data: Dictionary = JSON.parse_string(Save.encode(pool, 1.0, false))
		data.erase("wanted")
		expect.call(Save.decode(JSON.stringify(data)).pool.wanted == wish, "an older one tells it by who lives where")
		for odd: Variant in [7, "x", null, 0.5]:
			data.wanted = odd
			expect.call(Save.decode(JSON.stringify(data)).pool.wanted == wish, "an odd wish is none")
	pool = full([40, 40, 20, 20, 10, 10])
	Company.choose(pool, 1)
	pool.tide = pool.tide_need()
	pool.go_out()
	expect.call(pool.wanted == -1, "after the tide one chooses anew")


## The still water works alone: bells open one after the other, eggs hatch, later and later, and an absence is worth the same however one counts it.
static func still(expect: Callable) -> void:
	var rng := RandomNumberGenerator.new()
	var pool := with([40, 40, 20, 20, 10, 10], Company.JELLY, Company.FRILL)
	expect.call(Bells.many(pool) == 6 and Bells.brings(pool) > 0.0 and is_equal_approx(pool.income(), pool.rate() + Bells.brings(pool)), "six bells, and what they bring counts as income")
	var opened := 0
	var least := INF
	var before := pool.bells.duplicate()
	var since := 100.0
	for n in 3000:
		pool.flow(0.1, rng)
		since += 0.1
		for i in 6:
			if pool.bells[i] < before[i] - 0.5:
				opened += 1
				least = minf(least, since)
				since = 0.0
		before = pool.bells.duplicate()
	expect.call(opened >= 13 and opened <= 18, "within five minutes a bell opens every 20 seconds or so, not %d" % opened)
	expect.call(least >= Bells.GAP - 0.15, "never two at once (%.1f s)" % least)
	expect.call(pool.eggs >= 3 and pool.levels == ([40, 40, 20, 20, 10, 10] as Array[int]) and pool.free.reduce(func(a: int, b: int) -> int: return a + b) == pool.eggs, "every egg is a free creature")
	var turns := {}
	for kind in pool.laid:
		turns[kind] = true
	expect.call(turns.size() == pool.laid.size(), "each time of another species: %s" % [pool.laid])
	for hours: float in [0.05, 0.5, 8.0, 24.0]:
		var whole := with([40, 40, 20, 20, 10, 10], Company.JELLY, Company.FRILL)
		var steps := with([40, 40, 20, 20, 10, 10], Company.JELLY, Company.FRILL)
		var started := Time.get_ticks_msec()
		whole.flow(hours * 3600.0, rng, true)
		expect.call(Time.get_ticks_msec() - started < 60, "%.1f hours take %d ms" % [hours, Time.get_ticks_msec() - started])
		for n in int(hours * 360.0):
			steps.flow(10.0, rng)
		var all := whole.light + Bells.held(whole)
		expect.call(absf(all / (steps.light + Bells.held(steps)) - 1.0) < 1e-6 and whole.eggs == steps.eggs and whole.free == steps.free, "%.1f hours in one piece are worth the same as in small steps" % hours)
		expect.call(hours < 0.1 or Bells.full(whole).size() == 6 and whole.light < all * 0.9, "but the bells still hold their part, all of them full")
		if hours == 24.0:
			expect.call(whole.eggs < 160, "eggs come later and later: %d in a day" % whole.eggs)
			var light := whole.light
			for n in 200:
				whole.flow(0.1, rng)
			expect.call(whole.light < light * 1.01, "they wait for the first touch")
			Bells.seen(whole)
			for n in 200:
				whole.flow(0.1, rng)
			expect.call(Bells.full(whole).is_empty() and whole.light > light + 0.99 * (all - light), "and then open one after the other, all within twenty seconds")
	pool = with([40, 40, 20, 20, 10, 10], Company.JELLY, Company.FRILL)
	pool.flow(60.0, rng)
	var kept := pool.light + Bells.held(pool)
	Company.move_in(pool, 0, -1)
	expect.call(is_equal_approx(pool.light, kept) and Bells.held(pool) == 0.0, "whoever moves away leaves what they gathered")


## In the ringing water all of it waits for the hand, goes on filling more slowly, and pays more the more a catch touches.
static func ringing(expect: Callable) -> void:
	var rng := RandomNumberGenerator.new()
	var pool := with([40, 40, 20, 20, 10, 10], Company.STAR, Company.GLIM)
	expect.call(is_equal_approx(pool.income(), pool.rate()) and Bells.many(pool) == 6 and Feast.many(pool) == 5, "bells and Frills bring nothing by themselves")
	var alone := pool.rate()
	pool.flow(200.0, rng)
	expect.call(is_equal_approx(pool.light, alone * 200.0) and Bells.full(pool).size() == 6 and Feast.fat(pool).size() == 5, "they are full, and wait")
	var fresh := Bells.motes(pool, 2)
	pool.flow(36000.0, rng)
	expect.call(pool.bells.max() == Company.HEAVY and pool.bellies.max() == Company.HEAVY and pool.eggs == 0, "after hours they hold %.0f times as much and no more" % Company.HEAVY)
	expect.call(is_equal_approx(Bells.ring(pool, 2), fresh * Company.HEAVY) and pool.bells[2] == 0.0 and Bells.full(pool).size() == 5 and pool.rung == 1, "a bell rings once")
	expect.call(Company.catch_of(pool, 2.0 * fresh) > 2.0 * Company.catch_of(pool, fresh), "two in one catch are worth more than one and one")
	# whoever rings all of them has a next one soon, and again and again
	pool.bells.fill(0.0)
	var waited := 0.0
	for n in 1200:
		pool.flow(0.1, rng)
		waited += 0.1
		if Bells.full(pool):
			expect.call(waited <= 16.0, "never more than a quarter of a minute without a full bell: %.1f s" % waited)
			waited = 0.0
			for i in Bells.full(pool):
				Bells.ring(pool, i)
	var steps := with([40, 40, 20, 20, 10, 10], Company.STAR, Company.GLIM)
	var whole := with([40, 40, 20, 20, 10, 10], Company.STAR, Company.GLIM)
	whole.flow(700.0, rng)
	for n in 7000:
		steps.flow(0.1, rng)
	expect.call(range(6).all(func(i: int) -> bool: return absf(whole.bells[i] - steps.bells[i]) < 1e-6) and range(5).all(func(i: int) -> bool: return absf(whole.bellies[i] - steps.bellies[i]) < 1e-6), "they fill the same in one piece and in small steps")


## Hunts come by the clock, some wait for whoever was away, and one that nobody catches pays a little.
static func wild(expect: Callable) -> void:
	var rng := RandomNumberGenerator.new()
	var pool := with([40, 40, 20, 20, 10, 10], -1, Company.RIBBON)
	pool.hunt_in = Hunt.EVERY
	pool.flow(Hunt.EVERY * 2.5, rng)
	expect.call(pool.hunts == 2 and absf(pool.hunt_in - Hunt.EVERY * 0.5) < 1e-6, "a hunt every %d seconds" % int(Hunt.EVERY))
	pool.flow(36000.0, rng, true)
	expect.call(pool.hunts == Hunt.WAITING, "after a night only a few of them wait")
	Hunt.begin(pool)
	var light := pool.light
	Hunt.missed(pool, Hunt.ALONE)
	expect.call(pool.hunts == Hunt.WAITING - 1 and pool.light > light and pool.light - light < 0.1 * Hunt.worth(pool), "one that got away pays a little")
	pool = with([40, 40, 20, 20, 10, 10], Company.JELLY, Company.FRILL)
	pool.flow(1000.0, rng)
	expect.call(pool.hunts == 0, "no Ribbons, no hunt")


static func saves(expect: Callable) -> void:
	for up: int in [-1, Company.JELLY, Company.STAR]:
		for down: int in [-1, Company.GLIM, Company.FRILL, Company.RIBBON]:
			var pool := with([40, 40, 20, 20, 10, 10], up, down)
			if down >= 0:
				pool.settling[1] = 11.0
			var back: Pool = Save.decode(Save.encode(pool, 1.0, false)).pool
			expect.call(back.lodgers == pool.lodgers and back.settling == pool.settling, "the save keeps %s, not %s" % [pool.lodgers, back.lodgers])
	var used := with([40, 40, 20, 20, 10, 10], Company.JELLY, Company.FRILL)
	used.flow(300.0, RandomNumberGenerator.new())
	used.bellies = [0.5, 1.5, 0.0, 0.2, 1.0]
	used.hunts = 3
	var again: Pool = Save.decode(Save.encode(used, 1.0, false)).pool
	for key: String in ["bells", "nectar", "bellies", "bell_rest", "egg", "eggs", "hunts", "hunt_in", "rung", "hunted", "free"]:
		# written as text, a number can lose its sixteenth digit
		var was: Array = used.get(key) if used.get(key) is Array else [used.get(key)]
		var is_now: Array = again.get(key) if again.get(key) is Array else [again.get(key)]
		expect.call(range(was.size()).all(func(i: int) -> bool: return is_equal_approx(was[i], is_now[i])), "the save keeps %s: %s, not %s" % [key, was, is_now])
	# before the Dark, after whoever had moved up went home again
	var early := with([40, 40, 20, 20, 0, 0], -1, Company.FRILL)
	early.tide = 1e8
	expect.call(Save.decode(Save.encode(early, 1.0, false)).pool.lodgers == early.lodgers, "and who lives in the Kelp alone")
	var text := Save.encode(with([40, 40, 20, 20, 10, 10], 2, 1), 1.0, false)
	var data: Dictionary = JSON.parse_string(text)
	data.version = 8
	for key: String in ["bells", "nectar", "bellies", "bell_rest", "egg", "eggs", "hunts", "hunt_in", "rung", "hunted"]:
		data.erase(key)
	data.erase("lodgers")
	data.erase("settling")
	expect.call(Save.decode(JSON.stringify(data)).pool.lodgers == ([-1, -1, -1] as Array[int]), "in an old save everybody is at home")
	for odd: Variant in [[0, 2, 5], ["x", null], 7, [3.5e9, -4], {}]:
		data.lodgers = odd
		data.settling = odd
		expect.call(Save.decode(JSON.stringify(data)).pool.lodgers == ([-1, -1, -1] as Array[int]), "nobody moves by %s" % [odd])
	data.lodgers = [2, 1]
	data.settling = [1e9, "x"]
	var found: Pool = Save.decode(JSON.stringify(data)).pool
	expect.call(found.lodgers == ([2, 1, -1] as Array[int]) and found.settling == ([Company.SETTLE, 0.0, 0.0] as Array[float]), "odd times are cut")
	for odd: Variant in [[-5, 1e99, "x", null, 3, 2, 1, 9], 7, {}, [[1]]]:
		for key: String in ["bells", "nectar", "bellies", "egg", "eggs", "hunts", "hunt_in", "bell_rest"]:
			data[key] = odd if key in ["bells", "nectar", "bellies"] else (1e99 if odd is Array else -3)
		found = Save.decode(JSON.stringify(data)).pool
		var fine: bool = found.bells.max() <= Company.HEAVY and found.bells.min() >= 0.0 and found.nectar.min() >= 0.0 and found.bellies.size() == 5 and found.egg >= 0.0 and found.egg <= 1.0 and found.hunts <= Hunt.WAITING and found.bell_rest <= Bells.ELSEWHERE
		found.flow(500.0, RandomNumberGenerator.new())
		expect.call(fine and is_finite(found.light), "odd bells are cut: %s" % [odd])
	data.levels = [40, 40, 0, 0, 0, 0]
	expect.call(Save.decode(JSON.stringify(data)).pool.lodgers[0] == -1, "nobody moves who isn't there")


## {name: [Kelp, Dark, moon]} in minutes, the mean of all seeds. Prints them.
static func compare(seeds: Array, hands: Player.Hands, who := WHO.keys()) -> Dictionary:
	if OS.get_cmdline_user_args().has("few"):
		who = GOOD + CHEAP.slice(1)
	if OS.get_cmdline_user_args().has("good"):
		who = GOOD
	print("\n== who lives with whom: ", ["looks in now and then, no hand", "looks in now and then", "never leaves, catches all the time"][hands], ", seeds ", seeds)
	var found := {}
	for name: String in who:
		var times: Array[Array] = [[], [], []]
		var last: Player
		for n in seeds.size():
			# whoever catches all the time never leaves either
			last = Player.new(hands == Player.Hands.ALWAYS, hands)
			last.thorough = true
			last.rng.seed = seeds[n]
			last.whims.seed = seeds[n] + 5
			last.phase = 2400.0 * n / seeds.size() + fmod(seeds[n] * 7.0, 400.0)
			last.buys = WHO[name][0]
			last.wish.assign(WHO[name][1])
			while last.tide_at < 0.0 and last.time < GIVES_UP:
				last.step()
			for i in 3:
				times[i].append([last.opened[1], last.opened[2], last.tide_at if last.tide_at > 0.0 else GIVES_UP][i] / 60.0)
		var middle: Array[float] = []
		for list in times:
			middle.append(list.reduce(func(sum: float, one: float) -> float: return sum + one) / list.size())
		found[name] = middle
		print("  %-20s Kelp %3d, Dark %3d, moon %3d min (%s); hollows at %d and %d, moved at %d and %d; levels %s, molts %s, found room %s; bells x%.2f, %d eggs, %d rung, by hand %.2f" % [name, roundi(middle[0]), roundi(middle[1]), roundi(middle[2]),
			", ".join(times[2].map(func(one: float) -> String: return str(roundi(one)))), last.hollows[0] / 60.0, last.hollows[1] / 60.0, last.moved[0] / 60.0, last.moved[1] / 60.0,
			last.pool.levels, last.pool.molts, range(3).map(func(bond: int) -> int: return Company.paired(last.pool, bond)), last.pool.steady() / last.pool.rate(), last.pool.eggs, last.pool.rung, last.by_hand / last.alone])
	return found


static func run(expect: Callable) -> void:
	rules(expect)
	var asked := OS.get_cmdline_user_args()
	if asked.has("rules"):
		return
	var seeds: Array = Array(asked).filter(func(one: String) -> bool: return one.is_valid_int()).map(func(one: String) -> int: return int(one))
	if seeds.is_empty():
		seeds = [1, 2, 3, 4]
	for hands: Player.Hands in [Player.Hands.NOW_AND_THEN, Player.Hands.ALWAYS, Player.Hands.NEVER]:
		# the lazy ones are only compared for whoever looks in now and then, unless "all" asks for it
		var found := compare(seeds, hands, WHO.keys() if hands == Player.Hands.NOW_AND_THEN or asked.has("all") else GOOD)
		if asked.has("tune"):
			continue
		var good: Array = GOOD.map(func(name: String) -> float: return found[name][2])
		if hands == Player.Hands.NOW_AND_THEN:
			expect.call(good.max() <= 1.16 * good.min(), "for whoever looks in the three waters take about the same time: %s" % [good.map(roundi)])
		else:
			# the ringing one is there for the hand, the still one for whoever hardly touches it
			var best: int = 1 if hands == Player.Hands.ALWAYS else 0
			var others := range(3).filter(func(i: int) -> bool: return i != best).map(func(i: int) -> float: return good[i])
			expect.call(others.min() >= 1.05 * good[best], "%s is clearly the best one here: %s" % [GOOD[best], good.map(roundi)])
		if asked.has("few") or asked.has("good"):
			continue
		if hands != Player.Hands.NOW_AND_THEN:
			continue
		expect.call(found["nobody moves"][2] >= 1.2 * good.max(), "it matters who lives with whom: %d min without" % roundi(found["nobody moves"][2]))
		expect.call(found["cheapest"][2] >= 1.2 * good.max(), "the cheapest is far behind: %d min" % roundi(found["cheapest"][2]))
		# the plan asks for 15% here as well
		var evenly: Array = CHEAP.slice(1).map(func(name: String) -> float: return found[name][2])
		expect.call(evenly.min() >= good.min(), "nobody beats the good pools by buying the cheapest in one: %s" % [evenly.map(roundi)])
		for name: String in GOOD + CHEAP:
			expect.call(found[name][2] >= 180.0 and found[name][2] <= 360.0, "%s: the moon comes after %d min, not in 3 to 6 hours" % [name, roundi(found[name][2])])
