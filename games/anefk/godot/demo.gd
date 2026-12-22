class_name Demo
## Prepared pools to look at later stages: ?demo=1 to 4, or ?demo=away. Only on this computer, never saved.


static func asked() -> String:
	if not OS.has_feature("web"):
		return ""
	var host: Variant = JavaScriptBridge.eval("location.hostname", true)
	if host != "localhost" and host != "127.0.0.1":
		return ""
	var value: Variant = JavaScriptBridge.eval("new URLSearchParams(location.search).get('demo') || ''", true)
	return value if value is String else ""


static func pool(which: String) -> Pool:
	var made := Pool.new()
	match which:
		"1":
			fill(made, 1400.0, [12, 4, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0], [1, 0, 0])
		"2":
			fill(made, 9.0e5, [50, 28, 7, 0, 0, 0], [1, 1, 0, 0, 0, 0], [2, 1, 1])
		"4":
			fill(made, 5.0e9, [150, 104, 60, 27, 12, 4], [4, 3, 2, 1, 0, 0], [3, 3, 2])
		_:
			fill(made, 1.6e8, [105, 74, 33, 11, 3, 0], [3, 2, 1, 0, 0, 0], [3, 2, 2])
	made.drops = 1 if which != "1" else 0
	made.catches = 40
	return made


static func fill(made: Pool, earned: float, levels: Array[int], molts: Array[int], hand: Array[int]) -> void:
	made.tide = earned
	made.ever = earned
	made.light = earned * 0.22
	made.levels = levels
	made.molts = molts
	made.hand = hand
