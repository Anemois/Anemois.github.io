class_name Save
extends RefCounted
# The best result and what the player has learned, in user://.

const PATH := "user://anecrawler.json"
const VERSION := 1


static func read() -> Dictionary:
	var empty := {"v": VERSION, "depth": 0, "time": 0.0, "known": [], "muted": false, "lesson": ""}
	if not FileAccess.file_exists(PATH):
		return empty
	var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(PATH))
	if data is Dictionary:
		empty.merge(data, true)
	return empty


static func write(data: Dictionary) -> void:
	data.v = VERSION
	var file := FileAccess.open(PATH, FileAccess.WRITE)
	if file != null:
		file.store_string(JSON.stringify(data))


# Keeps the deepest floor, and the fastest way out. Returns true for a new best.
static func record(data: Dictionary, world: World) -> bool:
	var better := false
	if world.depth > int(data.depth):
		data.depth = world.depth
		better = world.depth > 1
	if world.over == "won" and (float(data.time) <= 0.0 or world.time < float(data.time)):
		data.time = world.time
		better = true
	return better
