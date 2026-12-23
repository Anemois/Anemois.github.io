extends RefCounted
## Whole games of the bot with the strongest paths, for the judge and the tests: does the wind decide?

const Bot := preload("res://demo.gd")
const UNTIL := 25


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
	var result := {"losses": 0, "saves": {}, "lost_in": [], "minutes": 0.0, "wave": 1, "moves": 0}
	var steps := 0
	while battle.wave < UNTIL and steps < 60 * 60 * 60:
		if steps % 90 == 0:
			Bot.shop(battle)
		battle.step()
		steps += 1
		for event in battle.events:
			if event[0] == "lost":
				result.losses += 1
				result.lost_in.append(battle.wave)
				if moves:
					result.moves += Bot.plan(battle, 0)
			elif event[0] == "start":
				if battle.wave in keep and not result.saves.has(battle.wave):
					result.saves[battle.wave] = Save.pack(battle, {})
				if moves:
					result.moves += Bot.plan(battle)
		battle.events.clear()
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
		battle.events.clear()
		battle.step()
		for event in battle.events:
			if event[0] in ["lost", "clear"]:
				return event[0] == "clear"
	return false


## Does it win after one or two moves? A player looks for the good move too: tries the pairs among the four heaviest idle towers.
static func can_be_saved(save: String, wave: int, wind: Vector2) -> bool:
	for pair: Array in [[0, 1], [0, 2], [1, 2], [0, 3]]:
		if wins_in(save, wave, wind, func(battle: Battle) -> void:
			var idle := Bot.losing_most(battle, 0)
			for i: int in pair:
				if i < idle.size():
					battle.move(idle[i], Bot.best_spot(battle, idle[i].stats, idle[i], idle[i].kind, 0))
		):
			return true
	return false
