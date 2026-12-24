extends SceneTree
## `-- night 3 lucks first [camera distance]`, `-- shell lucks first` or `-- new lucks first [all] [hasty]`:
## newcomers, who read the screen and who don't, with a line for each luck; hasty ones start
## the first night in its first second.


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
		var hasty := a.size() > 4
		for reads: bool in [true, false]:
			var held := 0
			for l in int(a[1]):
				var r: Dictionary = seen.newcomer(int(a[2]) + l, reads, hasty)
				held += int(r.held as bool)
				if a.size() > 3:
					print("  luck %d: %s at %d s, %d hp, light for %d s at nightfall, %d s in the dark, %d boards, %d cans left%s %s" % [int(a[2]) + l, "held" if r.held else "LOST", r.at, r.health, r.fuel, r.dark, r.boards, r.cans, "" if r.power else ", generator down", r.heard])
			print("a newcomer who %s the screen, lucks %s up: holds night 1 on %d of %s" % ["reads" if reads else "ignores", a[2], held, a[1]])
	quit()
