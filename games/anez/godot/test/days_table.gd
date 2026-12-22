extends SceneTree
## For tuning: `-- night(0 all) players lucks first detail`, `-- whole players lucks first wasted_day`, or
## `-- bus players lucks first`.


func _initialize() -> void:
	var days: GDScript = load("res://test/days.gd")
	var a := OS.get_cmdline_user_args()
	var people := int(a[1])
	var lucks := int(a[2])
	var first := int(a[3])
	if a[0] == "whole":
		var won := 0
		for l in lucks:
			var w: World = days.whole(first + l, people, int(a[4]) if a.size() > 4 else 0)
			won += int(w.phase == World.WON)
			print("  luck %d: %s, night %d at %.0f s, bus %.1f, %d kills, %d hp" % [first + l, "WON" if w.phase == World.WON else "lost", w.night, w.lost_at, w.bus_in, w.all_killed, w.players[0].health])
		print("whole run, %d players: %d of %d" % [people, won, lucks])
	elif a[0] == "bus":
		for health: float in [100.0, 60.0, 25.0]:
			var won := 0
			var left := ""
			for l in lucks:
				var w: World = days.escape(first + l, health, people)
				won += int(w.phase == World.WON)
				left += " %d" % w.players[0].health
			print("the last run with %d health, %d players: %d of %d, left %s" % [health, people, won, lucks, left])
	else:
		for n: int in ([1, 2, 3] if a[0] == "0" else [int(a[0])]):
			for good: bool in [true, false]:
				var held := 0
				for l in lucks:
					var r: Dictionary = days.play(n, first + l, good, people)
					held += int(r.held as bool)
					if a.size() > 4:
						print("   ", r)
				print("night %d, %d players, %s day: held %d of %d" % [n, people, "good" if good else "wasted", held, lucks])
	quit()
