class_name Save
extends RefCounted
## The save: one JSON file with a version number. Anything odd in it is skipped or replaced,
## so a broken file gives a new game and never an error.

const VERSION := 2
const FILE := "user://anetd.json"


static func pack(battle: Battle, settings: Dictionary) -> String:
	var towers: Array = []
	for tower in battle.towers:
		# one that is under way has as good as arrived
		var spot := tower.pos if tower.sail >= 1.0 else tower.plan
		var entry := {
			"kind": tower.kind, "x": roundf(spot.x), "y": roundf(spot.y),
			"path": tower.path, "level": tower.level, "spent": tower.spent, "fresh": tower.fresh, "still": tower.still,
		}
		if tower.sail < 1.0:
			entry.still = 0
			if tower.sail_from.distance_to(tower.plan) >= Pennants.FRESH_FAR:
				entry.fresh = battle.wave
		if tower.waiting():
			entry.to_x = roundf(tower.plan.x)
			entry.to_y = roundf(tower.plan.y)
		towers.append(entry)
	# a wave left behind by an early call is not won yet
	var at: int = battle.behind.get("wave", battle.wave)
	var winds := {}
	for wave: int in battle.forecast:
		if wave >= at:
			winds[str(wave)] = Courses.pack_winds([battle.forecast[wave]])
	return JSON.stringify({
		"version": VERSION, "wave": at, "best": battle.best, "gold": battle.gold,
		"towers": towers, "settings": settings,
		# since version 2
		"seen": battle.seen, "luck": battle.luck, "income": snappedf(battle.income, 0.01), "resting": battle.resting,
		"ships": Courses.pack(battle.ships), "course": battle.course, "winds": winds,
		"tries": battle.behind.get("tries", battle.tries), "ledger": battle.pack_ledger(),
		"free_levels": battle.free_levels, "free_towers": battle.free_towers,
		"pennants": battle.pennants, "height": battle.height, "summit": battle.summit,
		"found": battle.found,
	})


## Fills a new battle from a save's text and returns the settings in it.
static func unpack(text: String, battle: Battle) -> Dictionary:
	var json := JSON.new()
	var settings := {}
	if json.parse(text) == OK and json.data is Dictionary and _number(json.data, "version", 0) >= 1:
		var data: Dictionary = json.data
		battle.best = clampi(_number(data, "best", 1), 1, 100000)
		battle.gold = clampi(_number(data, "gold", Tuning.START_GOLD), 0, 1000000000)
		if data.get("settings") is Dictionary:
			settings = data.settings
		_unpack_sky(data, battle)
		var towers: Array = data.towers if data.get("towers") is Array else []
		var plans := {}
		for entry: Variant in towers:
			if not entry is Dictionary or not Tuning.TOWERS.has(entry.get("kind")):
				continue
			var spot := battle.nearest_free(Vector2(_number(entry, "x", 0), _number(entry, "y", 0)))
			var path := clampi(_number(entry, "path", -1), -1, 1)
			var level := clampi(_number(entry, "level", 0), 0, 3)
			if path < 0 or level < 1:
				path = -1
				level = 0
			var tower := battle.add_tower(entry.kind, spot, path, level, maxi(0, _number(entry, "spent", 0)))
			tower.fresh = maxi(0, _number(entry, "fresh", 0))
			tower.still = clampi(_number(entry, "still", 0), 0, 100000)
			plans[tower] = Vector2(_number(entry, "to_x", int(spot.x)), _number(entry, "to_y", int(spot.y)))
		# once all of them stand, so that each plan is checked against everyone
		for tower: Tower in plans:
			if battle.can_place(plans[tower], tower):
				tower.plan = plans[tower]
		battle.enter_wave(clampi(_number(data, "wave", 1), 1, 100000))
		# no towers and no money to buy one would be a dead end
		if battle.towers.is_empty():
			battle.gold = maxi(battle.gold, Tuning.START_GOLD)
		# a ship that waited must not be lost, whatever happened to its papers
		if battle.ships.is_empty() and data.get("ships") is Array and not data.ships.is_empty():
			Courses.arrive(battle)
	else:
		battle.enter_wave(1)
	return settings


## What came with version 2. A save from before has none of it, and gets the same as a new game.
static func _unpack_sky(data: Dictionary, battle: Battle) -> void:
	battle.seen = maxi(0, _number(data, "seen", 0))
	battle.luck = _number(data, "luck", battle.luck)
	battle.income = clampf(_number(data, "income", 0), 0.0, 1e7)
	battle.resting = data.get("resting") is bool and data.resting
	battle.free_levels = clampi(_number(data, "free_levels", 0), 0, 99)
	battle.free_towers = clampi(_number(data, "free_towers", 0), 0, 99)
	battle.tries = clampi(_number(data, "tries", 0), 0, 1000)
	battle.unpack_ledger(data.get("ledger"))
	battle.height = clampi(_number(data, "height", 0), 0, 1000)
	battle.summit = clampi(_number(data, "summit", 0), 0, 100000)
	for name: Variant in data.pennants if data.get("pennants") is Array else []:
		if name is String and Pennants.LIST.has(name) and not battle.flies(name):
			battle.pennants.append(name)
	for name: Variant in data.found if data.get("found") is Array else []:
		if name is String and Carry.FINDS.has(name) and name not in battle.found:
			battle.found.append(name)
	battle.ships = Courses.unpack(data.get("ships"))
	var winds: Dictionary = data.winds if data.get("winds") is Dictionary else {}
	for wave: String in winds:
		var wind := Courses.unpack_winds(winds[wave])
		if wave.is_valid_int() and wind.size() == 1:
			battle.forecast[int(wave)] = wind[0]
	var course: Variant = data.get("course")
	if course is Dictionary and Courses.LIST.has(course.get("course")) and Courses.CARGO.has(course.get("cargo")):
		var first := _number(course, "first", 0)
		battle.course = {"course": course.course, "cargo": course.cargo, "first": first, "last": mini(_number(course, "last", 0), first + Courses.WAVES - 1),
			"dues": clampi(_number(course, "dues", Courses.dues(battle)), 0, 1000000), "begun": course.get("begun") is bool and course.begun}


static func write(text: String) -> void:
	var file := FileAccess.open(FILE, FileAccess.WRITE)
	if file:
		file.store_string(text)


static func read() -> String:
	return FileAccess.get_file_as_string(FILE) if FileAccess.file_exists(FILE) else ""


static func _number(data: Dictionary, key: String, other: int) -> int:
	var value: Variant = data.get(key)
	return int(value) if value is float and is_finite(value) or value is int else other
