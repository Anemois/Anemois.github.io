class_name Save
## The save file: versioned JSON, with the one before it kept as a backup.

## 2 added the wonders and the places. Older saves simply lack them: light and creatures decide what is open.
const VERSION := 2
const FILE := "user://anefk.json"
const NUMBERS: Array[String] = ["light", "tide", "ever", "drop_in", "played"]
const COUNTS: Array[String] = ["drops", "catches", "best_chain", "moondrops", "place"]
const LISTS: Array[String] = ["levels", "free", "molts", "hand", "wonders", "visited"]


static func encode(pool: Pool, now: float, muted: bool) -> String:
	var data := {"game": "anefk", "version": VERSION, "time": now, "muted": muted}
	for key in NUMBERS + COUNTS + LISTS:
		data[key] = pool.get(key)
	return JSON.stringify(data, "", true, true)


## {pool, time, muted}, or an empty dictionary when the text is no save. Odd values fall back to a new game's.
static func decode(text: String) -> Dictionary:
	var json := JSON.new()
	if text.is_empty() or json.parse(text) != OK or not json.data is Dictionary:
		return {}
	var data: Dictionary = json.data
	if data.get("game") != "anefk" or not is_number(data.get("version")):
		return {}
	var pool := Pool.new()
	for key in NUMBERS:
		if is_number(data.get(key)):
			pool.set(key, clampf(data[key], 0.0, 1e300))
	for key in COUNTS:
		if is_number(data.get(key)):
			pool.set(key, int(clampf(data[key], 0.0, 1e9)))
	for key in LISTS:
		var list: Array = pool.get(key)
		var from: Variant = data.get(key)
		if from is Array:
			for i in mini(list.size(), from.size()):
				if is_number(from[i]):
					list[i] = int(clampf(from[i], 0.0, 5000.0))
	for i in pool.hand.size():
		pool.hand[i] = mini(pool.hand[i], Balance.HAND[i].prices.size())
	for i in pool.wonders.size():
		pool.wonders[i] = mini(pool.wonders[i], Balance.WONDERS[i].prices.size())
	pool.place = mini(pool.place, Balance.PLACES.size() - 1)
	if not pool.is_open(pool.place):
		pool.place = 0
	pool.drops = mini(pool.drops, Balance.AWAY_DROPS)
	pool.drop_in = minf(pool.drop_in, Balance.DROP_MAX)
	return {"pool": pool, "time": data.time if is_number(data.get("time")) else 0.0, "muted": data.get("muted") == true}


static func is_number(value: Variant) -> bool:
	return (value is float or value is int) and is_finite(value)


static func write(text: String, file := FILE) -> void:
	var out := FileAccess.open(file + ".new", FileAccess.WRITE)
	if out == null:
		return
	out.store_string(text)
	out.close()
	if FileAccess.file_exists(file):
		DirAccess.rename_absolute(file, file + ".bak")
	DirAccess.rename_absolute(file + ".new", file)


static func read(file := FILE) -> Dictionary:
	for name: String in [file, file + ".bak"]:
		if FileAccess.file_exists(name):
			var found := decode(FileAccess.get_file_as_string(name))
			if found:
				return found
	return {}


## Seconds since the save was written. A clock that was set back gives nothing, never less.
static func gap(from: float, now: float) -> float:
	return maxf(0.0, now - from) if from > 0.0 else 0.0
