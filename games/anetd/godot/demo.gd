extends RefCounted
## Plays the real rules like a sensible player: puts towers where they reach much of the route
## in this wind and the next, and mixes the three kinds. The tests balance the game with it, and
## a page on localhost can start in a later wave with it: ?wave=14&gold=2000&demo=1
## or with a small scene to look at one thing: ?wave=14&show=fence (see SCENES)
## skip=12 begins so many seconds later, when the balloons are there
## or for the rest: away=60 (minutes), ships=1 (or storm: with that course), rise=1, pennants=headwind,lone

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
	"live": [["lantern", -1, 0, 0.36, 64], ["needler", -1, 0, 0.37, 122], ["needler", 1, 1, 0.31, 110]],
	"ride": [["bellows", -1, 0, 0.55, 62], ["needler", -1, 0, 0.55, 118], ["needler", 1, 1, 0.5, 100]],
	"thunder": [["mortar", -1, 0, 0.45, 100], ["mortar", -1, 0, 0.38, 95], ["lantern", -1, 0, 0.42, -70]],
	"storm": [["lantern", 0, 1, 0.52, 26], ["bellows", 0, 1, 0.55, 62], ["needler", 1, 2, 0.55, 118], ["mortar", -1, 0, 0.45, 100], ["mortar", -1, 0, 0.4, -100]],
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
		var cost := battle.level_cost(tower, path)
		if battle.can_be_free(tower, path):
			# a free level goes where it is worth most
			cost = -tower.price(path)
		elif cost <= 0:
			continue
		if cost < price:
			price = cost
			cheapest = tower
			cheapest.set_meta("path", path)
	# the first one has to be cheap enough to start with
	var kind := PLAN[(count + taste * 5) % PLAN.size()] if count > 0 else "needler"
	if battle.free_towers > 0:
		kind = "mortar"
	elif price < 0:
		return battle.upgrade(cheapest, cheapest.get_meta("path"))
	# while upgrades are cheap and towers dear, no more towers
	var wait: bool = Courses.rule(battle, "tower", 1.0) > 1.0 and cheapest != null and count >= 3
	if count < 3 or battle.free_towers > 0 or count < 26 and levels >= (count - 2) * depth and not wait or cheapest == null:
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


## Moves at most this many towers for a wave, and the second only when it changes much.
static var moves := 2
const SECOND := 1.4


## A ship was taken: puts the towers where its winds want them. Before a storm that is for all five at once.
static func prepare(battle: Battle) -> void:
	if Courses.LIST[battle.course.course].has("chained"):
		arrange(battle, 6, range(int(battle.course.first), int(battle.course.last) + 1))
	else:
		plan(battle, battle.moves_for())


## Moves up to so many towers to where they do most in the winds of all these waves together.
static func arrange(battle: Battle, most: int, waves: Array) -> void:
	var skies: Array[Outlook] = []
	for wave: int in waves:
		var sky := Outlook.new()
		sky.headwind = battle.flies("headwind")
		sky.summit = battle.summit
		sky.standings[0].pennants = battle.pennants
		Courses.tell(battle, wave, sky.standings[0])
		sky.turn_to(battle.wind_of(wave), battle.wind_of(wave), wave)
		skies.append(sky)
	for i in most:
		var best := [1.04, null, Vector2.ZERO]
		for tower in battle.towers:
			if tower.stats.get("aura", 0.0) > 0.0 or tower.waiting():
				continue
			var crews := skies.map(func(sky: Outlook) -> Dictionary: return sky._crew(0, battle.towers, tower))
			var before := range(skies.size()).map(func(k: int) -> float: return skies[k]._with(0, crews[k], tower, tower.plan))
			for spot in skies[0]._places(0, tower) + skies[-1]._places(0, tower).slice(0, 18):
				if not battle.can_place(spot, tower):
					continue
				# the worst wind counts most
				var pains := 0.0
				var pained := 0.0
				for k in skies.size():
					pains += pow(before[k], -2.0)
					pained += pow(skies[k]._with(0, crews[k], tower, spot), -2.0)
				var gain := sqrt(pains / pained)
				if gain > best[0]:
					best = [gain, tower, spot]
		if best[1] == null or not battle.move(best[1], best[2]):
			return


## Looks at the next wave (1), or after a lost one at that same wave (0), and makes the move that is worth most against
## its wind and its balloons, by the judgement the player sees too (Outlook). Gives how many it moved.
static func plan(battle: Battle, which := 1, most := moves) -> int:
	if battle.chained():
		return 0
	var sails := Courses.blowing(battle, battle.wave + which)
	var trips: int = Courses.LIST[sails.course].get("most", 0) if sails else 0
	if battle.flies("fresh"):
		trips = maxi(trips, 4)
	for i in most:
		var best := best_move(battle, which)
		if best.is_empty() or best[0] < (Outlook.WORTH if i == 0 else SECOND) or not battle.move(best[1], best[2]):
			most = i
			break
	# where a long trip is worth something in itself, others go too, as long as they do no harm
	for i in trips - most:
		var best := best_move(battle, which, Pennants.FRESH_FAR)
		if best.is_empty() or best[0] < 0.97 or not battle.move(best[1], best[2]):
			return most + i
	return maxi(most, trips)


## [gain, tower, spot] of the best single move, or nothing.
static func best_move(battle: Battle, which: int, far := 0.0) -> Array:
	var best := []
	for tower in battle.towers:
		if tower.stats.get("aura", 0.0) > 0.0 or far > 0.0 and tower.waiting():
			continue
		var found := battle.outlook.best_place(which, battle.towers, tower, battle.can_place, far)
		if best.is_empty() or found[0] > best[0]:
			best = [found[0], tower, found[1]]
	return best


## The spot that has balloons in reach the longest: for a new tower in this wind and the next,
## for one that moves only in the wind it moves for.
static func best_spot(battle: Battle, stats: Dictionary, mover: Tower = null, kind := "", wanted := 1) -> Vector2:
	var best := mover.plan if mover else Vector2(640, 300)
	var most := -1.0
	var outlook := battle.outlook
	var area := Tuning.BUILD_AREA
	var others := PackedVector2Array(battle.towers.filter(func(tower: Tower) -> bool: return tower != mover).map(func(tower: Tower) -> Vector2: return tower.plan))
	# the slow air of a Headwind is in the route itself
	var ruled := battle.pennants.any(func(name: String) -> bool: return name in ["loose", "tail", "lone", "close", "last"])
	for x in range(int(area.position.x) + 6 + taste * 17 % 48, int(area.end.x), 48):
		for y in range(int(area.position.y) + 6 + taste * 29 % 48, int(area.end.y), 48):
			var spot := Vector2(x, y)
			if not battle.can_place(spot, mover):
				continue
			var score := 0.0
			for which in [wanted] if mover else [0, 1]:
				var route := outlook.routes[which]
				var center: Vector2 = spot + outlook.winds[which] * float(stats.drift)
				var part := (route.air_in(center, stats.range, 4) - route.air_in(spot, 40.0, 4)) / (Route.GAP * 4.0) if not ruled \
					else _ruled_air(battle, outlook.standings[which], route, kind if kind else mover.kind, stats, center, spot, others)
				score += part * 2.0 if mover else part
			for tower in battle.towers:
				# spread out over the route
				if tower != mover and not battle.flies("close"):
					score -= maxf(0.0, 1.0 - tower.plan.distance_to(spot) / 260.0) * 2.5
			if kind == "lantern":
				score += _company(battle, stats, spot, mover, wanted)
			if score > most:
				most = score
				best = spot
	return best


## The same with the pennants: what the rules make of a tower there, of each stretch of the river, and of its neighbours.
static func _ruled_air(battle: Battle, rules: Standing, route: Route, kind: String, stats: Dictionary, center: Vector2, spot: Vector2, others: PackedVector2Array) -> float:
	var sum := 0.0
	for i in range(0, route.points.size(), 4):
		if route.points[i].distance_squared_to(center) < stats.range * stats.range and route.points[i].distance_to(spot) > 40.0:
			sum += rules.along(kind, spot, route.points[i], i * Route.GAP) / route.flow[i]
	sum *= 1.0 + rules.haste(stats, spot, others)
	if rules.flies("lone"):
		for other in others:
			sum -= 6.0 if other.distance_to(spot) <= Pennants.LONE_FAR else 0.0
	if rules.flies("close"):
		var many := rules.company(spot, others, Pennants.CLOSE_FAR)
		sum *= 1.0 + 0.25 * mini(many, 5)
		if not others.is_empty() and many == 0:
			sum *= 0.4
	return sum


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
		if parts[0] in ["wave", "gold", "demo", "speed", "show", "away", "ships", "rise", "pennants", "skip"] and parts.size() == 2:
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
		if Courses.LIST.has(wanted.ships):
			# this course on the first ship: ships=storm
			battle.ships = battle.ships.filter(func(offer: Dictionary) -> bool: return offer.course != wanted.ships)
			var random := RandomNumberGenerator.new()
			random.seed = 3
			battle.ships.push_front({"course": wanted.ships, "cargo": "powder", "winds": Courses._winds(wanted.ships, 1, random)})
			battle.ships.resize(Courses.OFFERS)
	battle.enter_wave(battle.wave)
	for i in int(float(wanted.get("skip", "0")) / Tuning.STEP):
		battle.step()
