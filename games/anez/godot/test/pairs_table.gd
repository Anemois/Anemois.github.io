extends SceneTree
## Pairs against every kind of night: `-- nights kinds plans lucks first detail`, lists with commas, e.g.
## `-- 1,2,3 0,1,2,3,4 0,1,2,3 6 9700`. Kinds: Kinds, plans: SPLIT, SIDE, LAZY2, LAZY1, USUAL2. Night 1 is always plain.


func _initialize() -> void:
	var pairs: GDScript = load("res://test/pairs.gd")
	var a := OS.get_cmdline_user_args()
	for night in a[0].split(","):
		for kind in a[1].split(","):
			for plan in a[2].split(","):
				var held := 0
				var ends := ""
				for l in int(a[3]):
					var r: Dictionary = pairs.play(int(night), int(a[4]) + l, int(kind), int(plan))
					held += int(r.held as bool)
					ends += " %d" % r.at
					if a.size() > 5:
						print("      ", r)
				print("night %s, %-7s %-6s held %d of %s   lasted%s" % [night, Kinds.NAMES[int(kind)], pairs.NAMES[int(plan)], held, a[3], ends])
	quit()
