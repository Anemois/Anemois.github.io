extends SceneTree
# Not a test: how two bots, one bot and one of two who does it all alone get through rooms with a rift.
#   ~/.cache/anemois-godot/Godot_* --headless --path games/anecrawler/godot --script res://test/rift_pace.gd -- rooms=12 from=300 god=1
# god=0: they can die.   calm=1: no foes come.   depth=2   way=two (or alone)


func _init() -> void:
	var options := {"rooms": "12", "from": "300", "god": "1", "depth": "0", "calm": "0", "way": ""}
	for arg in OS.get_cmdline_user_args():
		options[arg.get_slice("=", 0)] = arg.get_slice("=", 1)
	var count := int(options.rooms)
	for depth: int in ([1, 2, 3] if options.depth == "0" else [int(options.depth)]):
		for way: String in (["two", "one of two", "alone"] if options.way == "" else [options.way]):
			var sum := {}
			var worst := 0.0
			for i in count:
				var out := RiftsTest.play(int(options.from) + i, 1 if way == "alone" else 2, way != "two", depth, options.god == "1", options.calm == "1")
				for key: String in out:
					sum[key] = sum.get(key, 0.0) + float(out[key])
				worst = maxf(worst, out.time)
			var line := "floor %d, %-10s" % [depth, way]
			for key: String in sum:
				line += "  %s %.2f" % [key, sum[key] / count]
			print(line, "  longest %.0f" % worst)
	quit(0)
