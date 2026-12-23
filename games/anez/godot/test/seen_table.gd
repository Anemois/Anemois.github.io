extends SceneTree
## `-- night 3 lucks first [camera distance]`, `-- shell lucks first` or `-- new lucks first`.


func _initialize() -> void:
	var seen: GDScript = load("res://test/seen.gd")
	var a := OS.get_cmdline_user_args()
	if a[0] == "night":
		var sum := 0
		var shots := 0
		var kills := 0
		var least := 9999
		for l in int(a[2]):
			var r: Dictionary = seen.night(int(a[1]), int(a[3]) + l, float(a[4]) if a.size() > 4 else 0.0)
			print("  luck %d: %d seen at %.0f s, %d alive, %d of %d, %s, %d hp, %d shells into crowds kill %.1f, best %d" % [
				int(a[3]) + l, r.seen, r.peak_at, r.alive, r.seen, r.total, "held" if r.held else "lost", r.health, r.shots, r.kills / maxf(1.0, r.shots), r.best])
			sum += r.seen
			least = mini(least, r.seen)
			shots += r.shots
			kills += r.kills
		print("night %s: %d on screen on average, least %d; %.1f kills a shell into a crowd (%d shells)" % [a[1], sum / int(a[2]), least, kills / maxf(1.0, shots), shots])
	elif a[0] == "shell":
		for away: float in [5.0, 7.0, 10.0]:
			var text := ""
			for l in int(a[1]):
				var r: Dictionary = seen.shell(away, int(a[2]) + l)
				text += "  %d (%d>%d>%d)" % [r.kills, r.before, r.after, r.closed]
			print("%2d m, kills (lane before > after 0.5 s > after 3 s):%s" % [away, text])
	else:
		for good: bool in [true, false]:
			var held := 0
			var text := ""
			for l in int(a[1]):
				var r: Dictionary = seen.newcomer(int(a[2]) + l, good)
				held += int(r.held as bool)
				text += " %d" % (r.health if r.held else -r.at)
			print("a newcomer, %s first day: held %d of %d, health left (or -second lost)%s" % ["good" if good else "wasted", held, int(a[1]), text])
	quit()
