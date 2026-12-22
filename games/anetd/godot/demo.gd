extends RefCounted
## Plays the real rules like a sensible player: puts towers where they reach much of the route
## in this wind and the next, and mixes the three kinds. The tests balance the game with it, and
## a page on localhost can start in a later wave with it: ?wave=14&gold=2000&demo=1

const PLAN: Array[String] = ["needler", "needler", "lantern", "bellows", "mortar", "needler", "lantern", "bellows",
	"needler", "mortar", "needler", "lantern"]
## The path each kind takes, in turn.
const PATHS := {"needler": [1, 0], "bellows": [0, 1], "lantern": [0, 0, 1], "mortar": [0, 1]}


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
	var kind := PLAN[count % PLAN.size()]
	if count < 3 or count < 26 and levels >= count - 2 or cheapest == null:
		if battle.gold < battle.cost_of(kind):
			return false
		return battle.place(kind, random_spot(battle, luck) if luck else best_spot(battle, kind)) != null
	return battle.gold >= price and battle.upgrade(cheapest, cheapest.get_meta("path"))


static func random_spot(battle: Battle, luck: RandomNumberGenerator) -> Vector2:
	for i in 200:
		var side := luck.randf_range(50, 130) * (1.0 if luck.randf() < 0.5 else -1.0)
		var spot := battle.route.at(luck.randf_range(120, battle.route.length - 150), side).round()
		if battle.can_place(spot):
			return spot
	return best_spot(battle, "needler")


static func best_spot(battle: Battle, kind: String) -> Vector2:
	var base: Dictionary = Tuning.TOWERS[kind].base
	var winds: Array[Vector2] = [Wind.vector(battle.wave), Wind.vector(battle.wave + 1)]
	var routes: Array[Route] = [Route.new(winds[0]), Route.new(winds[1])]
	var best := Vector2(640, 300)
	var most := -1.0
	for x in range(100, 1060, 48):
		for y in range(120, 600, 48):
			var spot := Vector2(x, y)
			if not battle.can_place(spot):
				continue
			var score := 0.0
			for w in 2:
				var center: Vector2 = spot + winds[w] * float(base.drift)
				for i in range(0, routes[w].points.size(), 4):
					if routes[w].points[i].distance_to(center) < base.range:
						score += 1.0
					if routes[w].points[i].distance_to(spot) < 40.0:
						score -= 1.0
			for tower in battle.towers:
				# spread out over the route
				score -= maxf(0.0, 1.0 - tower.pos.distance_to(spot) / 260.0) * 4.0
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
	battle.wave = maxi(1, int(wanted.get("wave", "1")))
	battle.gold = int(wanted.get("gold", "110"))
	if wanted.get("demo", "0") != "0":
		while _buy(battle):
			pass
	battle.events.clear()
	battle.enter_wave(battle.wave)
