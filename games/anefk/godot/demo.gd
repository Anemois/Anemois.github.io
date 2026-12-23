class_name Demo
## Prepared games to look at later stages, only on this computer and never saved. ?demo= takes 1 (an early pool),
## opening (the floor is giving way), 2 (the kelp has just opened), 3 (the first time in the dark), pool, kelp or dark (a late game seen from there),
## and away. The tide: moon (full, ready to go out), low (low tide, pearls to plant), second (a second tide some
## minutes in), reef (everything planted, late). Golden light, three waiting: gold1 (Pool), gold2 (Kelp), gold3 (Dark).


static func asked() -> String:
	if not OS.has_feature("web"):
		return ""
	var host: Variant = JavaScriptBridge.eval("location.hostname", true)
	if host != "localhost" and host != "127.0.0.1":
		return ""
	var value: Variant = JavaScriptBridge.eval("new URLSearchParams(location.search).get('demo') || ''", true)
	return value if value is String else ""


## The numbers are those of the simulated player who never leaves (test/player.gd), at 4, 11, 18, 63 and 137 minutes.
static func pool(which: String) -> Pool:
	var made := Pool.new()
	match which:
		"1":
			fill(made, 2900.0, 310.0, [25, 6, 0, 0, 0, 0], [1, 0, 0, 0, 0, 0], [1, 0, 0], [0, 0, 0])
		"opening":
			fill(made, 4.6e5, 6.0e3, [63, 38, 0, 0, 0, 0], [3, 2, 0, 0, 0, 0], [1, 1, 1], [1, 0, 0])
		"2":
			fill(made, Balance.SPECIES[2].need * 1.01, 4.0e5, [99, 57, 0, 0, 0, 0], [4, 3, 0, 0, 0, 0], [1, 1, 2], [2, 0, 0])
		"3":
			fill(made, Balance.SPECIES[4].need * 1.01, 5.0e8, [146, 73, 44, 31, 0, 0], [6, 3, 2, 2, 0, 0], [3, 2, 3], [2, 2, 0])
			made.visited = [1, 1, 0]
			made.place = 1
		"gold1":
			fill(made, 4.0e4, 900.0, [38, 18, 0, 0, 0, 0], [2, 1, 0, 0, 0, 0], [1, 0, 0], [0, 0, 0])
		"gold2":
			fill(made, 1.6e8, 4.0e6, [122, 66, 27, 12, 0, 0], [5, 3, 2, 1, 0, 0], [2, 2, 2], [2, 1, 0])
			made.visited = [1, 1, 0]
			made.place = 1
		"gold3":
			fill(made, 3.0e10, 9.0e8, [165, 91, 66, 40, 16, 1], [6, 4, 3, 2, 1, 0], [3, 3, 3], [2, 2, 1])
			made.visited = [1, 1, 1]
			made.place = 2
		"moon", "low":
			fill(made, Balance.TIDE_NEED * 1.3, 2.1e10, [181, 107, 78, 47, 29, 5], [7, 4, 3, 2, 2, 0], [3, 4, 3], [2, 2, 2])
			made.visited = [1, 1, 1]
			made.tide_time = 4.72 * 3600.0
			made.drops = 1
			if which == "low":
				made.go_out()
		"second":
			reefed(made, 1, 3, ["moonpull", "undertow", "budding"])
			fill(made, 4.0e5, 5.0e3, [52, 27, 0, 0, 0, 0], [2, 2, 0, 0, 0, 0], [1, 1, 1], [1, 0, 0])
			made.free[0] = 5
			made.bud_in = 12.0
		"reef":
			reefed(made, 6, 22, ["moonpull", "undertow", "afterglow", "buoy", "budding", "swarm", "shells", "openfloor", "loose", "guest"])
			made.guest_in = 22.0
			fill(made, 6.0e18, 4.0e17, [240, 150, 130, 80, 62, 30], [10, 6, 6, 4, 3, 2], [3, 4, 3], [2, 2, 2])
			made.visited = [1, 1, 1]
			made.buoy = 31.0
			made.season_in = 6.0
			made.seasons = 5
			made.bud_in = 14.0
		_:
			fill(made, 7.5e11, 4.7e10, [199, 116, 93, 59, 40, 8], [8, 5, 4, 3, 2, 0], [3, 4, 3], [2, 2, 2])
			made.visited = [1, 1, 1]
			made.place = maxi(0, ["pool", "kelp", "dark"].find(which))
			made.drops = 1
	made.catches = 40
	if which.begins_with("gold"):
		made.drops = 3
	else:
		# knows golden light and what it leaves
		made.moondrops = 3
		made.golds = [1, 1, 1]
		made.goldens = 1
	return made


## Tides that went out, the pearls they left and what grew.
static func reefed(made: Pool, tides: int, pearls: int, planted: Array[String]) -> void:
	made.tides = tides
	made.pearls = pearls
	made.planted = planted
	made.free[0] = Balance.RETURNING


static func fill(made: Pool, earned: float, light: float, levels: Array[int], molts: Array[int], hand: Array[int], wonders: Array[int]) -> void:
	made.wonders = wonders
	made.tide = earned
	made.ever = earned
	made.light = light
	made.levels = levels
	made.molts = molts
	made.hand = hand
