extends RefCounted
## Whole games of the bot with the strongest paths, for the judge and the tests: does the wind decide?

const Bot := preload("res://demo.gd")
const UNTIL := 25
## No wave takes this many seconds.
const ENDLESS := 900.0


## The judge's bot from now on, or (false) the usual one again.
static func strong(on := true) -> void:
	Bot.paths = Bot.STRONGEST if on else Bot.PATHS
	Bot.depth = 2 if on else 1
	Bot.taste = 0


## Every seed has winds of its own and a bot that buys in another order.
static func start(luck: int) -> Battle:
	Bot.taste = luck
	var battle := Battle.new()
	battle.luck = luck
	for wave in range(3, UNTIL + 3):
		battle.forecast[wave] = Wind.vector(wave + luck * 7).normalized() * Wind.strength(wave)
	battle.enter_wave(1)
	return battle


static func play(luck: int, moves: bool, keep: Array = []) -> Dictionary:
	var battle := start(luck)
	var result := {"losses": 0, "saves": {}, "lost_in": [], "minutes": 0.0, "wave": 1, "moves": 0, "in_a_row": 0}
	var steps := 0
	var planned := 1
	while battle.wave < UNTIL and steps < 60 * 60 * 60:
		if steps % 90 == 0:
			Bot.shop(battle)
		battle.step()
		steps += 1
		for event in battle.events:
			if event[0] == "lost":
				result.losses += 1
				result.lost_in.append(battle.wave)
				result.in_a_row = maxi(result.in_a_row, battle.tries)
				planned = 0
				if moves:
					result.moves += Bot.plan(battle, 0)
			elif event[0] == "start":
				if battle.wave in keep and not result.saves.has(battle.wave):
					result.saves[battle.wave] = Save.pack(battle, {})
		battle.events.clear()
		# once in each fight, when moves are for the next wave
		if moves and planned != battle.wave and battle.phase == Battle.Phase.FIGHT and battle.moves_for() == 1:
			planned = battle.wave
			result.moves += Bot.plan(battle)
	result.minutes = battle.time / 60.0
	result.wave = battle.wave
	return result


static func wins_in(save: String, wave: int, wind: Vector2, prepare := Callable()) -> bool:
	var battle := Battle.new()
	Save.unpack(save, battle)
	# only now: a save brings winds of its own
	battle.forecast[wave] = wind
	battle.forecast[wave + 1] = wind
	battle.enter_wave(wave)
	battle.gold = 0
	if prepare.is_valid():
		prepare.call(battle)
	while true:
		if battle.time > ENDLESS:
			push_error("wave %d never ends: %s" % [wave, " ".join(battle.balloons.map(func(b: Balloon) -> String: return "%s%d hp %.2f armour %.2f at %d of %d tired %.1f push %.0f chill %.1f bound %d" % [
				b.kind, b.layers, b.hp, b.armour, b.d, battle.route.length, b.tired, b.push, b.chill, b.bound]))])
			return false
		battle.events.clear()
		battle.step()
		for event in battle.events:
			if event[0] in ["lost", "clear"]:
				return event[0] == "clear"
	return false


## Does it win after this many moves, chosen once for its wind and its balloons, without trying them out first?
static func can_be_saved(save: String, wave: int, wind: Vector2, moves := 1) -> bool:
	return wins_in(save, wave, wind, func(battle: Battle) -> void: Bot.plan(battle, 0, moves))


## Does it win without thinking? The two dearest crossed towers, dropped at the bit of the river nearest to each.
static func lazily(save: String, wave: int, wind: Vector2) -> bool:
	return wins_in(save, wave, wind, func(battle: Battle) -> void:
		for tower in dearest(battle):
			battle.move(tower, nearest_bit(battle, tower)))


static func dearest(battle: Battle) -> Array:
	var crossed: Array = battle.late(0).duplicate()
	crossed.sort_custom(func(a: Tower, b: Tower) -> bool: return a.spent > b.spent)
	return crossed.slice(0, 2)


static func nearest_bit(battle: Battle, tower: Tower) -> Vector2:
	var best := Vector2(-INF, 0)
	for point in battle.outlook.routes[0].points:
		if Tuning.BUILD_AREA.has_point(point) and point.distance_to(tower.plan) < best.distance_to(tower.plan):
			best = point
	return battle.nearest_free(best)
