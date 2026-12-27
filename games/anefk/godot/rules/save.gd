class_name Save
## The save file: versioned JSON, with the one before it kept as a backup.

## 2 added the wonders and the places, 3 the tide and its reef. Older saves simply lack them: light and
## creatures decide what is open and how full the moon is. 4: golden light in parts, and the golden catch.
## 5: what was laid while nobody was there, and its young. 6: the Pool wakes. 7: the first bud of each arm changes what one
## buys. A tide that began before that goes on without a current: only "rising" says that there is one. 8: visitors, and what they leave.
## 9: who has moved in with whom. 10: what is in the bells and the Frills, the eggs, and the hunts that wait.
## 11: the water somebody wants.
const VERSION := 11
const FILE := "user://anefk.json"
const NUMBERS: Array[String] = ["light", "tide", "ever", "drop_in", "played", "tide_time", "shine", "buoy", "bud_in", "season_in", "guest_in", "gold", "gold_rest", "stir_in", "quiet", "reeled", "hunt_in", "egg", "bell_rest"]
const COUNTS: Array[String] = ["drops", "catches", "best_chain", "moondrops", "place", "tides", "pearls", "splits", "seasons", "charges", "goldens", "nudged", "rising", "eggs", "hunts", "rung", "hunted"]
const LISTS: Array[String] = ["levels", "free", "molts", "hand", "wonders", "visited", "shells", "golds", "broods", "woke", "tended", "led", "visits", "greets", "traces", "bounty"]
## lists of parts, each with the most that one of them can be
const PARTS := {"nears": 1.0, "bells": Company.HEAVY, "bellies": Company.HEAVY, "nectar": 1e300}


static func encode(pool: Pool, now: float, volume: float, before := Sounds.START) -> String:
	var data := {"game": "anefk", "version": VERSION, "time": now, "volume": volume, "volume_before": before,
		"low": pool.low, "planted": pool.planted, "season": pool.season, "wanted": pool.wanted}
	for key in NUMBERS + COUNTS + LISTS:
		data[key] = pool.get(key)
	data.clutches = pool.clutches.map(func(one: Clutch) -> Array: return [one.kind, one.seconds, one.light])
	data.fed = pool.fed
	for key: String in PARTS:
		data[key] = pool.get(key)
	data.lodgers = pool.lodgers
	data.settling = pool.settling
	return JSON.stringify(data, "", true, true)


## {pool, time, volume, before}, or an empty dictionary when the text is no save. Odd values fall back to a new game's.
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
	tide(pool, data)
	clutches(pool, data.get("clutches"))
	if not data.has("woke"):
		Stirs.remember(pool)
	elif data.get("fed") is Array:
		for n in mini(pool.fed.size(), data.fed.size()):
			if is_number(data.fed[n]):
				pool.fed[n] = clampf(data.fed[n], 0.0, 1.0)
	for key: String in PARTS:
		var list: Array = pool.get(key)
		var from: Variant = data.get(key)
		if from is Array:
			for n in mini(list.size(), from.size()):
				if is_number(from[n]):
					list[n] = clampf(from[n], 0.0, PARTS[key])
	company(pool, data.get("lodgers"), data.get("settling"))
	if not pool.low:
		pool.wanted = int(data.wanted) if is_number(data.get("wanted")) and data.wanted in [-1.0, 0.0, 1.0, 2.0] else Company.wish_of(pool.lodgers)
	for n in pool.traces.size():
		pool.traces[n] = mini(pool.traces[n], 3)
	pool.stir_in = minf(pool.stir_in, Stirs.AGAIN_MAX)
	pool.news = Stirs.met(pool)
	pool.drops = mini(pool.drops, Balance.AWAY_DROPS)
	pool.drop_in = minf(pool.drop_in, Balance.DROP_MAX)
	pool.charges = mini(pool.charges, Balance.GOLDEN_MOST)
	# closed while golden light was playing: its pieces sink
	pool.gold_rest = minf(pool.gold_rest, pool.gold)
	pool.end_gold(0.0)
	# older saves only knew sound on or off
	var volume: float = clampf(data.volume, 0.0, 100.0) if is_number(data.get("volume")) else (0.0 if data.get("muted") == true else Sounds.START)
	var before: float = clampf(data.volume_before, 1.0, 100.0) if is_number(data.get("volume_before")) else Sounds.START
	return {"pool": pool, "time": data.time if is_number(data.get("time")) else 0.0, "volume": volume, "before": before}


## Only those who could move in at all are there.
static func company(pool: Pool, who: Variant, times: Variant) -> void:
	pool.egg = minf(pool.egg, 1.0)
	pool.eggs = mini(pool.eggs, 5000)
	pool.hunts = mini(pool.hunts, Hunt.WAITING)
	pool.hunt_in = minf(pool.hunt_in, Hunt.EVERY)
	pool.bell_rest = minf(pool.bell_rest, Bells.ELSEWHERE)
	if not who is Array or pool.low:
		return
	for where in mini(pool.lodgers.size(), who.size()):
		if is_number(who[where]) and Company.LODGERS[where].has(int(who[where])) and Company.enough(pool, int(who[where])):
			pool.lodgers[where] = int(who[where])
			var left: Variant = times[where] if times is Array and times.size() > where else null
			pool.settling[where] = clampf(left, 0.0, Company.SETTLE) if is_number(left) else 0.0


## Its eggs follow from its time. One that no species of its place can have laid is nobody's.
static func clutches(pool: Pool, from: Variant) -> void:
	if not from is Array or pool.low:
		return
	for where in mini(pool.clutches.size(), from.size()):
		var row: Variant = from[where]
		if not row is Array or row.size() < 3 or not row.all(is_number) or row[1] <= 0.0:
			continue
		var clutch := pool.clutches[where]
		clutch.kind = int(row[0]) if Pool.kinds_in(where).has(int(row[0])) else -1
		clutch.grow(clampf(row[1], 0.0, 1e9), 0.0)
		clutch.light = clampf(row[2], 0.0, 1e300)


static func tide(pool: Pool, data: Dictionary) -> void:
	if not data.has("tide_time"):
		pool.tide_time = pool.played
	pool.low = data.get("low") == true and pool.tides > 0
	# the table has every bud after its parent, so no odd save can grow one without it or without its pearls
	if data.get("planted") is Array:
		for node in Reef.NODES:
			if data.planted.has(node.id) and pool.can_plant(node.id):
				pool.planted.append(node.id)
	if is_number(data.get("season")) and pool.has("swarm"):
		pool.season = int(clampf(data.season, -1.0, pool.levels.size() - 1))
	pool.rising = mini(pool.rising, 1) if pool.has("openfloor") and not pool.low else 0
	pool.shine = minf(pool.shine, Balance.SHINE_MOST)
	pool.buoy = minf(pool.buoy, Balance.BUOY_MOST)
	pool.season_in = minf(pool.season_in, Balance.SEASON_WAIT)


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
