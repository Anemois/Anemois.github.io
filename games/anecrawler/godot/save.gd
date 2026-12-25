class_name Save
extends RefCounted
# The best result and what the player has learned, in user://.

const PATH := "user://anecrawler.json"
const VERSION := 1


static func read() -> Dictionary:
	return complete(JSON.parse_string(FileAccess.get_file_as_string(PATH)) if FileAccess.file_exists(PATH) else null)


# Whatever was saved, by whichever version, with all that is missing in it.
static func complete(data: Variant) -> Dictionary:
	var out := {"v": VERSION, "depth": 0, "time": 0.0, "known": [], "lesson": ""}
	if data is Dictionary:
		out.merge(data, true)
	out.volume = Volume.from_save(out)
	return out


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
