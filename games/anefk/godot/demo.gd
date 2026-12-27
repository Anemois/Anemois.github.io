class_name Demo
## Prepared games to look at later stages, only on this computer and never saved. ?demo= takes 1 (an early pool),
## opening (the floor is giving way), 2 (the kelp has just opened), 3 (the first time in the dark), pool, kelp or dark (a late game seen from there),
## and away: 9.4 hours later, or as long as you like, under whom you like: demo=away&gone=60&lead=1 is an hour later
## under the Frills, seen from their place (gone: minutes; lead: 0 to 5 as in Balance.SPECIES, -1: nobody leads, in the
## place asked for with &place=0 to 2). The tide: moon (full, ready to go out), low (low tide, pearls to plant), second (a second tide some
## minutes in), demo=second&arm=0 to 2 (the same eight minutes in with only that arm's first bud: by hand, the creatures, the water),
## demo=start&arm=0 to 2 (such a tide has just come in), reef (everything planted, late). molt1 to molt6: species 0 to 5 is ready to molt, with 60% of the price in hand
## and the rest coming in within 15 seconds. What wakes in the Pool, some seconds before it does: wake1 (anemones),
## wake2 (rain), wake3 (a falling star), wake4 (the moon), wake5 (a stray Jelly). Golden light, three waiting: gold1 (Pool), gold2 (Kelp), gold3 (Dark);
## golden: the lantern is golden already, three times over. visit: somebody comes by in the Kelp within ten seconds, demo=visit&lead=2&which=0 to 4 (as in
## Visits.Call; lead: 2 or 3, -1 nobody, 4 or 5 in the Dark; &place=2 with nobody). visited: the same place after half an hour of them, all
## answered, &hatch=1 by somebody who lets the clutches hatch. Who lives with whom (rules/company.gd): hollow (the Pool's has just opened),
## still (the bells in the Pool, the next opens at once; &place=1: Frills that lay eggs), stillaway (the same after &gone=480 minutes),
## hands (the bells in the Kelp, some full; &place=0: fat Frills), wild (a hunt every 80 s), hunt (one begins at once; &place=0 to 2),
## afraid (Stars up, and the Glims still there). &settle=25 lets those who moved arrive before your eyes, &down=0, 1 or 4 puts somebody into
## the Kelp's hollow.


## The number after a name in the address, or what it is without one.
static func number(name: String, without: float) -> float:
	if not OS.has_feature("web"):
		return without
	var value: Variant = JavaScriptBridge.eval("new URLSearchParams(location.search).get('%s') || ''" % name, true)
	return float(value) if value is String and value.is_valid_float() else without


## How long demo=away was away, in seconds.
static func gone() -> float:
	return clampf(number("gone", 564.0), 0.0, 1e5) * 60.0


## The same pool for every leader: each place is even, but for the one asked for.
static func led(made: Pool, lead: int, place: int) -> void:
	fill(made, 7.5e11, 4.7e10, [150, 129, 82, 58, 40, 26], [7, 6, 4, 3, 2, 2], [3, 4, 3], [2, 2, 2])
	made.place = Pool.place_of(lead) if lead >= 0 else clampi(place, 0, 2)
	made.visited = [1, 1, 1]
	for where in 3:
		for tries in 40:
			var who := made.leader(where)
			if who < 0 and (where != made.place or lead < 0):
				break
			if who == lead and where == made.place:
				break
			# take from the one that is ahead, or from the rival
			var kinds := Pool.kinds_in(where)
			var rival := who if where != made.place or lead < 0 else kinds[0] + kinds[1] - lead
			made.levels[rival] -= 1


static func asked() -> String:
	if not OS.has_feature("web"):
		# to look for script errors: DEMO=roof godot --headless --path . --quit-after 300
		return OS.get_environment("DEMO") if OS.is_debug_build() else ""
	var host: Variant = JavaScriptBridge.eval("location.hostname", true)
	if host != "localhost" and host != "127.0.0.1":
		return ""
	var value: Variant = JavaScriptBridge.eval("new URLSearchParams(location.search).get('demo') || ''", true)
	return value if value is String else ""


## The numbers are those of the simulated player who never leaves (test/player.gd), at 4, 11, 18, 63 and 137 minutes.
## pool, kelp and dark stand where neither of the two species leads and the light in hand can go to either.
static func pool(which: String) -> Pool:
	var made := Pool.new()
	match which:
		"1":
			fill(made, 2900.0, 310.0, [25, 6, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0], [1, 0, 0], [0, 0, 0])
		"opening":
			fill(made, 4.6e5, 6.0e3, [63, 38, 0, 0, 0, 0], [3, 2, 0, 0, 0, 0], [1, 1, 1], [1, 0, 0])
		"2":
			fill(made, Balance.SPECIES[2].need * 1.01, 4.0e5, [99, 57, 0, 0, 0, 0], [4, 3, 0, 0, 0, 0], [1, 1, 2], [2, 0, 0])
		"3":
			fill(made, Balance.SPECIES[4].need * 1.01, 5.0e8, [146, 73, 44, 31, 0, 0], [6, 3, 2, 2, 0, 0], [3, 2, 3], [2, 2, 0])
			made.visited = [1, 1, 0]
			made.place = 1
		"gold1", "golden":
			fill(made, 4.0e4, 900.0, [38, 18, 0, 0, 0, 0], [2, 1, 0, 0, 0, 0], [1, 0, 0], [0, 0, 0])
		"gold2":
			fill(made, 1.6e8, 4.0e6, [122, 66, 27, 12, 0, 0], [5, 3, 2, 1, 0, 0], [2, 2, 2], [2, 1, 0])
			made.visited = [1, 1, 0]
			made.place = 1
		"gold3":
			fill(made, 3.0e10, 9.0e8, [165, 91, 66, 40, 16, 1], [6, 4, 3, 2, 1, 0], [3, 3, 3], [2, 2, 1])
			made.visited = [1, 1, 1]
			made.place = 2
		"wake1", "wake2", "wake3", "wake4", "wake5":
			var which_one := int(which.right(1)) - 1
			var levels: Array = [[24, 5], [36, 14], [56, 30], [66, 40], [78, 48]][which_one]
			var molts: Array = [[1, 0], [2, 1], [3, 2], [3, 2], [4, 2]][which_one]
			fill(made, 0.0, 0.0, [levels[0], levels[1], 0, 0, 0, 0], [molts[0], molts[1], 0, 0, 0, 0], [1, int(which_one > 1), int(which_one > 1)], [0, 0, 0])
			for i in which_one:
				made.woke[i] = 1
				made.tended[i] = 1
			if which_one:
				made.fed = [1.0, 0.7, 0.4]
			made.tide = Stirs.light_at(Stirs.ALL[which_one].depth) - made.rate() * 7.0
			made.ever = made.tide
			made.light = made.rate() * 20.0
			made.drop_in = 150.0
			made.stir_in = 200.0
		"molt1", "molt2", "molt3", "molt4", "molt5", "molt6":
			molting(made, int(which.right(1)) - 1)
		"moon", "low":
			fill(made, Balance.TIDE_NEED * 1.3, 2.1e10, [181, 107, 78, 47, 29, 5], [7, 4, 3, 2, 2, 0], [3, 4, 3], [2, 2, 2])
			made.visited = [1, 1, 1]
			made.tide_time = 4.72 * 3600.0
			made.drops = 1
			if which == "low":
				made.go_out()
		"start":
			begin(made, clampi(int(number("arm", 0.0)), 0, 2))
		"second" when number("arm", -1.0) >= 0.0:
			grow(made, clampi(int(number("arm", 0.0)), 0, 2))
		"second":
			reefed(made, 1, 3, ["moonpull", "undertow", "budding"])
			fill(made, 4.0e5, 5.0e3, [52, 27, 0, 0, 0, 0], [2, 2, 0, 0, 0, 0], [1, 1, 1], [1, 0, 0])
			made.free[0] = 5
			made.bud_in = 12.0
		"reef":
			reefed(made, 6, 22, ["moonpull", "undertow", "afterglow", "buoy", "budding", "swarm", "shells", "openfloor", "loose", "guest"])
			made.guest_in = 22.0
			fill(made, 6.0e18, 4.0e17, [240, 150, 130, 80, 62, 30], [10, 6, 6, 4, 3, 2], [3, 4, 3], [2, 2, 2])
			made.visited = [1, 1, 1]
			made.buoy = 31.0
			made.season_in = 6.0
			made.seasons = 5
			made.bud_in = 14.0
		"pool":
			# the Glims and the Frills are even: whoever gets the light in hand leads
			fill(made, 3.2e8, 1.6e7, [112, 81, 31, 14, 0, 0], [5, 4, 2, 1, 0, 0], [2, 2, 2], [2, 1, 0])
			made.visited = [1, 1, 0]
			made.drops = 1
		"kelp":
			fill(made, 7.2e9, 3.6e9, [119, 94, 60, 32, 1, 0], [5, 4, 3, 2, 0, 0], [2, 3, 3], [2, 2, 0])
			made.visited = [1, 1, 1]
			made.place = 1
			made.drops = 1
		"dark":
			fill(made, 1.5e11, 6.0e10, [119, 94, 64, 27, 18, 9], [5, 4, 3, 2, 1, 0], [3, 3, 3], [2, 2, 1])
			made.visited = [1, 1, 1]
			made.place = 2
			made.drops = 1
		"still", "stillaway", "hands", "wild", "hunt", "hollow", "afraid":
			company(made, which)
		"visit", "visited":
			var lead := clampi(int(number("lead", 2.0)), -1, 5)
			led(made, lead, maxi(int(number("place", 1.0)), 1))
			if which == "visit":
				made.nears[Visits.at(maxi(made.place, 1), clampi(int(number("which", 0.0)), 0, 4))] = 1.0
				made.visit_rest = Visits.BREATH - 7.0
				made.bounty[maxi(made.place, 1)] = 6
			else:
				host(made, 1800, number("hatch", float(lead % 2)) > 0.0)
		_:
			led(made, clampi(int(number("lead", 1.0)), -1, 5), int(number("place", 0.0)))
			made.drops = 1
	if made.is_open(1) or made.tides:
		# the Pool has long been awake
		Stirs.remember(made)
		made.tended.fill(1)
		made.stir_in = 40.0
	made.catches = 40
	if which == "golden":
		made.charges = 3
		made.golds = [1, 1, 1]
		made.moondrops = 3
	elif which.begins_with("gold"):
		made.drops = 3
	else:
		# knows golden light and what it leaves
		made.moondrops = 3
		made.golds = [1, 1, 1]
		made.goldens = 1
	return made


static func company(made: Pool, which: String) -> void:
	fill(made, 1.6e8, 4.0e6, [104, 52, 27, 14, 0, 0], [5, 3, 2, 1, 0, 0], [2, 2, 2], [2, 1, 0])
	made.visited = [1, 1, 0]
	match which:
		"hollow":
			fill(made, 2.4e7, 9.0e5, [96, 40, 6, 1, 0, 0], [4, 3, 0, 0, 0, 0], [1, 1, 2], [2, 0, 0])
		"still", "stillaway":
			made.lodgers = [Company.JELLY, Company.FRILL, -1]
			made.bells = [0.96, 0.75, 0.55, 0.88, 0.30, 0.12]
			for i in 6:
				made.nectar[i] = made.rate() * 9.0 * made.bells[i]
			made.egg = 0.9
			made.eggs = 5
		"hands":
			made.lodgers = [Company.STAR, Company.GLIM, -1]
			made.bells = [1.0, 0.9, 1.3, 1.0, 0.5, 0.97]
			made.bellies = [1.0, 0.95, 0.6, 1.2, 0.3]
			made.place = 1
		"afraid":
			made.lodgers = [Company.STAR, -1, -1]
		"wild", "hunt":
			fill(made, 3.0e10, 9.0e8, [165, 91, 66, 40, 16, 1], [6, 4, 3, 2, 1, 0], [3, 3, 3], [2, 2, 1])
			made.visited = [1, 1, 1]
			made.lodgers = [-1, Company.RIBBON, -1]
			made.place = 1
			made.hunts = int(which == "hunt")
			made.hunt_in = 20.0
	var down := int(number("down", -1.0))
	if down >= 0:
		made.lodgers[1] = down
	made.wanted = Company.wish_of(made.lodgers) if down < 0 and which != "afraid" else -1
	made.place = clampi(int(number("place", made.place)), 0, 2)
	if made.lodgers.max() >= 0:
		made.settling.fill(clampf(number("settle", 0.0), 0.0, Company.SETTLE))


## So many seconds with somebody there who answers every visitor, and twice comes back to a clutch.
static func host(made: Pool, seconds: int, hatch: bool) -> void:
	if made.place < 1:
		return
	Visits.welcome(made, made.place)
	for n in seconds:
		Visits.wait(made, 1.0)
		if n % 700 == 200:
			var call := Visits.Call.HATCHED if hatch else Visits.Call.CAUGHT
			made.nears[Visits.at(made.place, call)] = 1.0
		var who := Visits.due(made)
		if who >= 0:
			Visits.begin(made, who)
			Visits.answered(made, who)
			Visits.end(made)


## A second tide that has just come in, with Moonpull and the first bud of one arm.
static func begin(made: Pool, arm: int) -> void:
	reefed(made, 1, 3, ["moonpull", ["undertow", "budding", "openfloor"][arm]])
	made.low = true
	made.come_in()
	made.place = int(arm == 2)


## The same tide eight minutes later, as the simulated player of test/reefs.gd who only plays golden light has it.
static func grow(made: Pool, arm: int) -> void:
	const LEVELS: Array[Array] = [[44, 74, 9, 0, 0, 0], [93, 38, 0, 0, 0, 0], [0, 0, 34, 1, 0, 0]]
	const MOLTS: Array[Array] = [[2, 3, 0, 0, 0, 0], [4, 2, 0, 0, 0, 0], [0, 4, 2, 0, 0, 0]]
	const FREE: Array[Array] = [[3, 3, 0, 0, 0, 0], [112, 0, 0, 0, 0, 0], [3, 0, 2, 0, 0, 0]]
	begin(made, arm)
	var levels: Array[int] = []
	var molts: Array[int] = []
	var hand: Array[int] = []
	var wonders: Array[int] = []
	levels.assign(LEVELS[arm])
	molts.assign(MOLTS[arm])
	hand.assign([[2, 2, 2], [1, 1, 2], [3, 2, 3]][arm])
	wonders.assign([0, 2 if arm == 2 else 0, 0])
	fill(made, [2.9e7, 5.0e6, 1.16e9][arm], [4.3e6, 2.0e6, 3.8e8][arm], levels, molts, hand, wonders)
	made.free.assign(FREE[arm])
	made.tide_time = 480.0
	made.reeled = 323.0 if arm == 0 else 0.0
	made.visited = [1, int(arm != 1), 0]


## One species is due for its next molt. The pearls are only there to make its light come in fast.
static func molting(made: Pool, kind: int) -> void:
	const LEVELS: Array[Array] = [[100, 62, 0, 0, 0, 0], [66, 50, 0, 0, 0, 0], [112, 78, 25, 12, 0, 0], [122, 80, 42, 25, 0, 0], [146, 91, 68, 49, 25, 7], [150, 91, 66, 44, 19, 10]]
	const MOLTS: Array[Array] = [[4, 3, 0, 0, 0, 0], [3, 2, 0, 0, 0, 0], [5, 4, 1, 1, 0, 0], [5, 4, 2, 1, 0, 0], [6, 4, 3, 2, 1, 0], [7, 4, 3, 2, 1, 0]]
	var levels: Array[int] = []
	var molts: Array[int] = []
	levels.assign(LEVELS[kind])
	molts.assign(MOLTS[kind])
	var where := Pool.place_of(kind)
	fill(made, [3.0e6, 5.0e7, 3.0e10][where], 0.0, levels, molts, [1 + where, where, where], [mini(where, 2), int(where > 1), 0])
	for i in where + 1:
		made.visited[i] = 1
	made.place = where
	var price: float = made.offer(kind, 1).price
	made.pearls = ceili(maxf(0.0, price * 0.4 / 15.0 / made.income() - 1.0) / Balance.PEARL_SHARE)
	made.light = price * 0.6
	made.drop_in = 150.0


## Tides that went out, the pearls they left and what grew.
static func reefed(made: Pool, tides: int, pearls: int, planted: Array[String]) -> void:
	made.tides = tides
	made.pearls = pearls
	made.planted = planted
	made.free[0] = Balance.RETURNING


static func fill(made: Pool, earned: float, light: float, levels: Array[int], molts: Array[int], hand: Array[int], wonders: Array[int]) -> void:
	made.wonders = wonders
	made.tide = earned
	made.ever = earned
	made.light = light
	made.levels = levels
	made.molts = molts
	made.hand = hand
