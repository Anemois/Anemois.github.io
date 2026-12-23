extends RefCounted
## Plays the real rules like a sensible player: puts towers where they reach much of the route
## in this wind and the next, and mixes the three kinds. The tests balance the game with it, and
## a page on localhost can start in a later wave with it: ?wave=14&gold=2000&demo=1
## or with a small scene to look at one thing: ?wave=14&show=fence (see SCENES)
## or for the rest: away=60 (minutes), ships=1, rise=1, pennants=headwind,lone

const PLAN: Array[String] = ["needler", "needler", "lantern", "bellows", "mortar", "needler", "lantern", "bellows",
	"needler", "mortar", "needler", "lantern"]
## The path each kind takes, in turn.
const PATHS := {"needler": [1, 0], "bellows": [0, 1], "lantern": [0, 0, 1], "mortar": [0, 1]}
## The strongest paths, the judge's bot: Flurry, Cold front, Chain and Ember rain.
const STRONGEST := {"needler": [1], "bellows": [0], "lantern": [0], "mortar": [1]}


## Scenes: [kind, path, level, how far along the route (0 to 1), how far beside it].
const SCENES := {
	"lance": [["needler", 0, 2, 0.4, 150], ["needler", 0, 1, 0.7, -80]],
	"harpoon": [["needler", 0, 3, 0.2, 70], ["bellows", 0, 1, 0.6, -70]],
	"flurry": [["needler", 1, 2, 0.45, -70], ["needler", 1, 3, 0.62, 70]],
	"frost": [["bellows", 0, 2, 0.32, 65], ["needler", 1, 1, 0.38, -70], ["needler", 1, 1, 0.45, 75]],
	"whirl": [["bellows", 1, 2, 0.5, 65], ["needler", 0, 1, 0.5, -80]],
	"fling": [["bellows", 1, 3, 0.66, 65], ["needler", 1, 1, 0.45, -70]],
	"fence": [["lantern", 0, 2, 0.42, 85], ["lantern", -1, 0, 0.42, -85]],
	"fork": [["lantern", 0, 3, 0.42, 85], ["lantern", 0, 2, 0.46, -85], ["lantern", -1, 0, 0.64, 90]],
	"beacon": [["lantern", 1, 2, 0.5, 100], ["bellows", 0, 1, 0.42, 65], ["mortar", 1, 1, 0.56, 85], ["needler", 0, 1, 0.5, -65]],
	"beam": [["lantern", 1, 3, 0.5, 100], ["needler", 1, 1, 0.42, 65], ["needler", 1, 1, 0.58, 75]],
	"choose": [["lantern", 0, 1, 0.42, 85], ["lantern", -1, 0, 0.42, -85], ["needler", 0, 1, 0.2, 90], ["mortar", 0, 1, 0.62, 80],
		["mortar", 1, 1, 0.8, 80], ["bellows", 1, 2, 0.7, -70], ["bellows", 0, 1, 0.5, 80], ["lantern", 1, 1, 0.56, 125]],
	"walk": [["mortar", 0, 2, 0.5, 60]],
	"roll": [["mortar", 0, 3, 0.75, 60]],
	"ember": [["mortar", 1, 2, 0.2, 60]],
	"fire": [["mortar", 1, 3, 0.2, 60], ["needler", 1, 2, 0.45, -70], ["needler", 1, 1, 0.6, 70]],
}


## Bots with another taste buy in another order and look at slightly other spots, so that a test can ask several.
static var taste := 0
## How many levels each tower gets before the next tower is bought.
static var depth := 1
static var paths := PATHS


## luck: puts towers at random places near the route instead of the best ones.
static func shop(battle: Battle, luck: RandomNumberGenerator = null) -> void:
	for i in 4:
		if not _buy(battle, luck):
			return


static func _buy(battle: Battle, luck: RandomNumberGenerator = null) -> bool:
	var count := battle.towers.size()
	var levels := 0
	var cheapest: Tower = null
	var price := 1 << 30
	for i in count:
		var tower := battle.towers[i]
		levels += tower.level
		var same := 0
		for j in i:
			if battle.towers[j].kind == tower.kind:
				same += 1
		var choices: Array = paths[tower.kind]
		var path: int = tower.path if tower.path >= 0 else choices[same % choices.size()]
		var cost := tower.price(path)
		if cost > 0 and cost < price:
			price = cost
			cheapest = tower
			cheapest.set_meta("path", path)
	# the first one has to be cheap enough to start with
	var kind := PLAN[(count + taste * 5) % PLAN.size()] if count > 0 else "needler"
	if count < 3 or count < 26 and levels >= (count - 2) * depth or cheapest == null:
		if battle.gold < battle.cost_of(kind):
			return false
		return battle.place(kind, random_spot(battle, luck) if luck else best_spot(battle, Tuning.TOWERS[kind].base, null, kind)) != null
	return battle.gold >= price and battle.upgrade(cheapest, cheapest.get_meta("path"))


static func random_spot(battle: Battle, luck: RandomNumberGenerator) -> Vector2:
	for i in 200:
		var side := luck.randf_range(50, 130) * (1.0 if luck.randf() < 0.5 else -1.0)
		var spot := battle.route.at(luck.randf_range(120, battle.route.length - 150), side).round()
		if battle.can_place(spot):
			return spot
	return best_spot(battle, Tuning.TOWERS.needler.base)


## Moves at most this many towers for a wind, like a person who has other things to do.
const MOVES := 2


## Looks at the next wind (1), or after a lost wave at the one that beat it (0), and moves the towers that gain most.
## Gives how many it moved.
static func plan(battle: Battle, which := 1) -> int:
	var moved := 0
	for tower: Tower in losing_most(battle, which).slice(0, MOVES):
		var spot := best_spot(battle, tower.stats, tower, tower.kind, which)
		if battle.outlook.air(which, tower.stats, spot) > 1.4 * battle.outlook.air(which, tower.stats, tower.plan) and battle.move(tower, spot):
			moved += 1
	return moved


## The towers by how much gold stands idle in this wind: what they cost, times the part of their best reach that they miss.
static func losing_most(battle: Battle, which: int) -> Array[Tower]:
	var idle := {}
	for tower in battle.towers:
		if tower.stats.get("aura", 0.0) <= 0.0:
			var most := battle.outlook.air(which, tower.stats, best_spot(battle, tower.stats, tower, tower.kind, which))
			idle[tower] = (1.0 - battle.outlook.air(which, tower.stats, tower.plan) / maxf(most, 1.0)) * (tower.spent + 1.0)
	var order: Array[Tower] = []
	order.assign(idle.keys())
	order.sort_custom(func(a: Tower, b: Tower) -> bool: return idle[a] > idle[b])
	return order


## The spot that has balloons in reach the longest: for a new tower in this wind and the next,
## for one that moves only in the wind it moves for.
static func best_spot(battle: Battle, stats: Dictionary, mover: Tower = null, kind := "", wanted := 1) -> Vector2:
	var best := mover.plan if mover else Vector2(640, 300)
	var most := -1.0
	var outlook := battle.outlook
	var area := Tuning.BUILD_AREA
	for x in range(int(area.position.x) + 6 + taste * 17 % 48, int(area.end.x), 48):
		for y in range(int(area.position.y) + 6 + taste * 29 % 48, int(area.end.y), 48):
			var spot := Vector2(x, y)
			if not battle.can_place(spot, mover):
				continue
			var score := 0.0
			for which in [wanted] if mover else [0, 1]:
				var route := outlook.routes[which]
				var center: Vector2 = spot + outlook.winds[which] * float(stats.drift)
				var part := (route.air_in(center, stats.range, 4) - route.air_in(spot, 40.0, 4)) / (Route.GAP * 4.0)
				score += part * 2.0 if mover else part
			for tower in battle.towers:
				# spread out over the route
				if tower != mover:
					score -= maxf(0.0, 1.0 - tower.plan.distance_to(spot) / 260.0) * 2.5
			if kind == "lantern":
				score += _company(battle, stats, spot, mover, wanted)
			if score > most:
				most = score
				best = spot
	return best


## A lantern likes company: arcs that cross the route, and for a Beacon towers in its light.
static func _company(battle: Battle, stats: Dictionary, spot: Vector2, mover: Tower, which: int) -> float:
	if stats.aura > 0.0:
		return 2.0 * mini(Bonds.lit(battle, stats, spot, true, mover).size(), 6)
	var score := 0.0
	for other in Bonds.partners(battle, stats, spot, true, mover):
		score += 6.0 * Bonds.cuts(battle.outlook.routes[which], spot, other.plan).size()
	return minf(score, 14.0)


## What the page's address asks for: {} for a normal start. Only works on the developer's own computer.
static func asked() -> Dictionary:
	if not OS.has_feature("web"):
		return {}
	var host := str(JavaScriptBridge.eval("location.hostname", true))
	if host != "localhost" and host != "127.0.0.1":
		return {}
	var result := {}
	for pair in str(JavaScriptBridge.eval("location.search", true)).trim_prefix("?").split("&", false):
		var parts := pair.split("=")
		if parts[0] in ["wave", "gold", "demo", "speed", "show", "away", "ships", "rise", "pennants"] and parts.size() == 2:
			result[parts[0]] = parts[1]
	return result


static func begin(battle: Battle, wanted: Dictionary) -> void:
	for name in str(wanted.get("pennants", "")).split(",", false):
		if Pennants.LIST.has(name):
			battle.pennants.append(name)
			battle.height += 1
			battle.summit = Ascent.need(battle) if battle.height > 1 else Ascent.FIRST
	if wanted.has("rise"):
		wanted.wave = str(maxi(int(wanted.get("wave", "0")), Ascent.need(battle)))
	# first, so that the bot knows the winds
	battle.enter_wave(maxi(1, int(wanted.get("wave", "1"))))
	battle.gold = int(wanted.get("gold", "110"))
	if wanted.get("demo", "0") != "0":
		while _buy(battle):
			pass
	for entry: Array in SCENES.get(wanted.get("show", ""), []):
		var stats := Tuning.stats(entry[0], entry[1], entry[2])
		var route := battle.outlook.routes[0]
		var spot := route.at(route.length * entry[3], entry[4]) - battle.outlook.winds[0] * float(stats.drift)
		battle.add_tower(entry[0], spot.clamp(Tuning.BUILD_AREA.position, Tuning.BUILD_AREA.end).round(), entry[1], entry[2])
	for tower in battle.towers:
		tower.born = 1.0
	battle.events.clear()
	# with pennants but no towers it looks like the start of a run in a higher sky
	battle.resting = battle.height > 0 and battle.towers.is_empty()
	if wanted.has("ships"):
		Courses.arrive(battle)
	battle.enter_wave(battle.wave)
