extends RefCounted
## For the first waves of a new game, as a newcomer meets them: one tower, the place where the wave is weak and one close
## by where it isn't, and what gets through with it at either. Used by judge.gd -- places and by the tests.

const Bot := preload("res://demo.gd")
## So far apart at most.
const CLOSE := 190.0


static var _firsts := {}
static var _known := {}


## The newcomer's waves 3 to 8, and the pair for each: worked out once for all tests.
static func firsts() -> Dictionary:
	if _firsts.is_empty():
		_firsts = newcomer(range(3, 9))
	return _firsts


static func known(wave: int) -> Dictionary:
	if not _known.has(wave):
		_known[wave] = pair(firsts()[wave], wave)
	return _known[wave]


## A new game of somebody who buys sensibly and never moves a tower: a save at the start of each of these waves.
static func newcomer(waves: Array) -> Dictionary:
	var battle := Battle.new()
	battle.enter_wave(1)
	var saves := {}
	var steps := 0
	while battle.wave <= waves.max() and steps < 60 * 60 * 15:
		if battle.wave in waves and not saves.has(battle.wave):
			saves[battle.wave] = Save.pack(battle, {})
		if steps % 90 == 0:
			Bot.shop(battle)
		battle.step()
		battle.events.clear()
		steps += 1
	return saves


## The wave with one tower moved there and nothing bought: [lives lost, whether it was won].
static func fly(save: String, wave: int, tower: int, spot: Vector2) -> Array:
	var battle := Battle.new()
	Save.unpack(save, battle)
	battle.enter_wave(wave)
	battle.gold = 0
	if tower >= 0:
		battle.move(battle.towers[tower], spot)
	var lost := 0
	while true:
		battle.events.clear()
		battle.step()
		for event in battle.events:
			if event[0] == "leak":
				lost += event[2]
			elif event[0] in ["lost", "clear"]:
				return [lost, event[0] == "clear"]
	return []


## The clearest pair for a wave: {tower, from, right, wrong, words, leaks}, or {} when there is none.
static func pair(save: String, wave: int) -> Dictionary:
	var battle := Battle.new()
	Save.unpack(save, battle)
	battle.enter_wave(wave)
	var best := {}
	for i in battle.towers.size():
		var tower := battle.towers[i]
		if tower.kind == "bellows":
			continue
		var crew := battle.outlook._crew(0, battle.towers, tower)
		var rights := []
		var wrongs := []
		for x in range(50, 930, 40):
			for y in range(120, 550, 40):
				var spot := Vector2(x, y)
				if not battle.can_place(spot, tower):
					continue
				var met := battle.outlook.meets(0, Waves.leads(wave)[0], tower.kind, tower.stats, spot, crew)
				if met.good > 0:
					rights.append([battle.outlook.gain(0, battle.towers, tower, spot), spot, met.words])
				elif met.good < 0 and not battle.outlook.misses(0, tower.stats, spot):
					# it reaches much of the river: it looks good
					wrongs.append([met.seconds, spot, met.words])
		rights.sort_custom(func(a: Array, b: Array) -> bool: return a[0] > b[0])
		for right: Array in rights.slice(0, 2):
			var near := wrongs.filter(func(wrong: Array) -> bool: return wrong[1].distance_to(right[1]) <= CLOSE)
			near.sort_custom(func(a: Array, b: Array) -> bool: return a[0] > b[0])
			if near.is_empty():
				continue
			var good := fly(save, wave, i, right[1])
			for wrong: Array in near.slice(0, 6):
				var bad := fly(save, wave, i, wrong[1])
				if best.is_empty() or bad[0] - 3 * good[0] > best.leaks[1] - 3 * best.leaks[0]:
					best = {"tower": "%s %d" % [tower.kind, tower.level], "from": tower.pos, "right": right[1], "wrong": wrong[1],
						"words": [right[2], wrong[2]], "leaks": [good[0], bad[0]], "won": [good[1], bad[1]]}
	return best
