extends RefCounted
## Plays the real rules like a sensible player: puts towers where they reach much of the route
## in this wind and the next, and mixes the three kinds. The tests balance the game with it, and
## a page on localhost can start in a later wave with it: ?wave=14&gold=2000&demo=1

const PLAN: Array[String] = ["needler", "needler", "lantern", "bellows", "mortar", "needler", "lantern", "bellows",
	"needler", "mortar", "needler", "lantern"]
## The path each kind takes, in turn.
const PATHS := {"needler": [1, 0], "bellows": [0, 1], "lantern": [0, 0, 1], "mortar": [0, 1]}


## Bots with another taste buy in another order and look at slightly other spots, so that a test can ask several.
static var taste := 0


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
		var choices: Array = PATHS[tower.kind]
		var path: int = tower.path if tower.path >= 0 else choices[same % choices.size()]
		var cost := tower.price(path)
		if cost > 0 and cost < price:
			price = cost
			cheapest = tower
			cheapest.set_meta("path", path)
	# about one level per tower before the next tower
	var kind := PLAN[(count + taste * 5) % PLAN.size()]
	if count < 3 or count < 26 and levels >= count - 2 or cheapest == null:
		if battle.gold < battle.cost_of(kind):
			return false
		return battle.place(kind, random_spot(battle, luck) if luck else best_spot(battle, Tuning.TOWERS[kind].base)) != null
	return battle.gold >= price and battle.upgrade(cheapest, cheapest.get_meta("path"))


static func random_spot(battle: Battle, luck: RandomNumberGenerator) -> Vector2:
	for i in 200:
		var side := luck.randf_range(50, 130) * (1.0 if luck.randf() < 0.5 else -1.0)
		var spot := battle.route.at(luck.randf_range(120, battle.route.length - 150), side).round()
		if battle.can_place(spot):
			return spot
	return best_spot(battle, Tuning.TOWERS.needler.base)


## Looks at the next wind and plans a better place for the few towers that reach least of its route,
## when it is much better.
static func plan(battle: Battle) -> void:
	var reach := func(tower: Tower) -> float: return battle.outlook.air(1, tower.stats, tower.plan)
	var least := battle.towers.filter(func(tower: Tower) -> bool: return tower.stats.get("aura", 0.0) <= 0.0)
	least.sort_custom(func(a: Tower, b: Tower) -> bool: return reach.call(a) / a.stats.range < reach.call(b) / b.stats.range)
	for tower: Tower in least.slice(0, 2 + least.size() / 6):
		var spot := best_spot(battle, tower.stats, tower)
		if battle.outlook.air(1, tower.stats, spot) > 1.4 * float(reach.call(tower)):
			battle.move(tower, spot)


## The spot that has balloons in reach the longest: for a new tower in this wind and the next,
## for one that moves in the next only.
static func best_spot(battle: Battle, stats: Dictionary, mover: Tower = null) -> Vector2:
	var best := mover.plan if mover else Vector2(640, 300)
	var most := -1.0
	var outlook := battle.outlook
	for x in range(100 + taste * 17 % 48, 1060, 48):
		for y in range(120 + taste * 29 % 48, 600, 48):
			var spot := Vector2(x, y)
			if not battle.can_place(spot, mover):
				continue
			var score := 0.0
			for which in [1] if mover else [0, 1]:
				var route := outlook.routes[which]
				var center: Vector2 = spot + outlook.winds[which] * float(stats.drift)
				var part := (route.air_in(center, stats.range, 4) - route.air_in(spot, 40.0, 4)) / (Route.GAP * 4.0)
				score += part * 2.0 if mover else part
			for tower in battle.towers:
				# spread out over the route
				if tower != mover:
					score -= maxf(0.0, 1.0 - tower.plan.distance_to(spot) / 260.0) * 2.5
			if score > most:
				most = score
				best = spot
	return best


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
		if parts[0] in ["wave", "gold", "demo", "speed"] and parts.size() == 2:
			result[parts[0]] = parts[1]
	return result if result.has("wave") or result.has("gold") else {}


static func begin(battle: Battle, wanted: Dictionary) -> void:
	# first, so that the bot knows the winds
	battle.enter_wave(maxi(1, int(wanted.get("wave", "1"))))
	battle.gold = int(wanted.get("gold", "110"))
	if wanted.get("demo", "0") != "0":
		while _buy(battle):
			pass
	battle.events.clear()
	battle.enter_wave(battle.wave)
