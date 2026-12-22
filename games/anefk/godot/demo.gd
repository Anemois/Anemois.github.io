class_name Demo
## Prepared games to look at later stages, only on this computer and never saved. ?demo= takes 1 (an early pool),
## opening (the floor is giving way), 2 (the kelp has just opened), 3 (the first time in the dark), pool, kelp or dark (a late game seen from there),
## and away.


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
		_:
			fill(made, 7.5e11, 4.7e10, [199, 116, 93, 59, 40, 8], [8, 5, 4, 3, 2, 0], [3, 4, 3], [2, 2, 2])
			made.visited = [1, 1, 1]
			made.place = maxi(0, ["pool", "kelp", "dark"].find(which))
			made.drops = 1
	made.moondrops = 1
	made.catches = 40
	return made


static func fill(made: Pool, earned: float, light: float, levels: Array[int], molts: Array[int], hand: Array[int], wonders: Array[int]) -> void:
	made.wonders = wonders
	made.tide = earned
	made.ever = earned
	made.light = light
	made.levels = levels
	made.molts = molts
	made.hand = hand
