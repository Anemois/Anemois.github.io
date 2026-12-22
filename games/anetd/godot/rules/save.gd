class_name Save
extends RefCounted
## The save: one JSON file with a version number. Anything odd in it is skipped or replaced,
## so a broken file gives a new game and never an error.

const VERSION := 1
const FILE := "user://anetd.json"


static func pack(battle: Battle, settings: Dictionary) -> String:
	var towers: Array = []
	for tower in battle.towers:
		# one that is under way has as good as arrived
		var spot := tower.pos if tower.sail >= 1.0 else tower.plan
		var entry := {
			"kind": tower.kind, "x": roundf(spot.x), "y": roundf(spot.y),
			"path": tower.path, "level": tower.level, "spent": tower.spent,
		}
		if tower.waiting():
			entry.to_x = roundf(tower.plan.x)
			entry.to_y = roundf(tower.plan.y)
		towers.append(entry)
	return JSON.stringify({
		"version": VERSION, "wave": battle.wave, "best": battle.best, "gold": battle.gold,
		"towers": towers, "settings": settings,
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
		var towers: Array = data.towers if data.get("towers") is Array else []
		var plans := {}
		for entry: Variant in towers:
			if not entry is Dictionary or not Tuning.TOWERS.has(entry.get("kind")):
				continue
			var spot := Vector2(_number(entry, "x", 0), _number(entry, "y", 0))
			if not battle.can_place(spot):
				continue
			var path := clampi(_number(entry, "path", -1), -1, 1)
			var level := clampi(_number(entry, "level", 0), 0, 3)
			if path < 0 or level < 1:
				path = -1
				level = 0
			var tower := battle.add_tower(entry.kind, spot, path, level, maxi(0, _number(entry, "spent", 0)))
			plans[tower] = Vector2(_number(entry, "to_x", int(spot.x)), _number(entry, "to_y", int(spot.y)))
		# once all of them stand, so that each plan is checked against everyone
		for tower: Tower in plans:
			if battle.can_place(plans[tower], tower):
				tower.plan = plans[tower]
		battle.enter_wave(clampi(_number(data, "wave", 1), 1, 100000))
		# no towers and no money to buy one would be a dead end
		if battle.towers.is_empty():
			battle.gold = maxi(battle.gold, Tuning.START_GOLD)
	else:
		battle.enter_wave(1)
	return settings


static func write(text: String) -> void:
	var file := FileAccess.open(FILE, FileAccess.WRITE)
	if file:
		file.store_string(text)


static func read() -> String:
	return FileAccess.get_file_as_string(FILE) if FileAccess.file_exists(FILE) else ""


static func _number(data: Dictionary, key: String, other: int) -> int:
	var value: Variant = data.get(key)
	return int(value) if value is float and is_finite(value) or value is int else other
