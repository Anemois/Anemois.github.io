extends SceneTree
## Every plan against every kind of night: `-- nights kinds plans lucks first detail`, lists with commas, e.g.
## `-- 2,3 1,2,3,4 0,1,2 10 9100`. Kinds: Kinds, plans: Bot (0 is what the street shows), plan 9 is it after a wasted day, 8 without a
## single can, 6 FIRE and 7 CURRENT (planner.gd).


func _initialize() -> void:
	var plans: GDScript = load("res://test/plans.gd")
	var a := OS.get_cmdline_user_args()
	var deeds := {}
	for night in a[0].split(","):
		for kind in a[1].split(","):
			for plan in a[2].split(","):
				var held := 0
				deeds = {}
				var led := 0
				var killed := 0
				var ends := ""
				for l in int(a[3]):
					var wasted := plan == "9"
					var dry := plan == "8"
					var r: Dictionary = plans.play(int(night), int(a[4]) + l, int(kind), 0 if wasted or dry else int(plan), wasted, dry)
					held += int(r.held as bool)
					led += r.led
					killed += r.killed
					for how: String in r.deeds:
						deeds[how] = deeds.get(how, 0) + int(r.deeds[how]) / int(a[3])
					ends += " %d" % r.at
					if a.size() > 5:
						print("      ", r)
				print("night %s, kind %s, %-6s held %2d of %s   %4d killed, %4d led away   lasted%s   %s" % [night, kind, "wasted" if plan == "9" else "no can" if plan == "8" else plans.NAMES[int(plan)], held, a[3], killed / int(a[3]), led / int(a[3]), ends, deeds])
	quit()
