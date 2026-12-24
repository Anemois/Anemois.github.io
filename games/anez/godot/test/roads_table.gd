extends SceneTree
## Whole stops, night after night: `-- starts plans lucks first [stop] [kinds]`, e.g. `-- 0,1,2,3,4 0,1 4 11000`. Starts: Roads (0 is
## the first stop), plans: Bot (0 takes what suits the night, 1 is LAZY). A lost night is taken as over, and the next
## day begins from what was kept that morning. Kinds are those a luck deals, or `2,3,1` for every luck.


func _initialize() -> void:
	var a := OS.get_cmdline_user_args()
	for start in a[0].split(","):
		for plan in a[1].split(","):
			var held := [0, 0, 0]
			var kinds := {}
			for l in int(a[2]):
				var nights := play(int(a[3]) + l, int(start), int(plan), int(a[4]) if a.size() > 4 else 2, a[5].split(",") if a.size() > 5 else PackedStringArray())
				for n in nights.size():
					held[n] += int(nights[n].held as bool)
					var k: Array = kinds.get_or_add(nights[n].kind, [0, 0, ""])
					k[0] += int(nights[n].held as bool)
					k[1] += 1
					k[2] += " %d/%d" % [nights[n].at, nights[n].dark]
			var text := ""
			for k: int in [0, 1, 2, 3, 4]:
				if kinds.has(k):
					text += "   %s %d of %d (%s)" % [Kinds.NAMES[k], kinds[k][0], kinds[k][1], (kinds[k][2] as String).trim_prefix(" ")]
			print("%-14s %-6s nights 1, 2, 3 held %d, %d, %d of %s: %d of %d%s" % [Roads.NAMES[int(start)] if int(start) else "stop 1", ["BEST", "LAZY", "WALL", "LURE", "WATCH", "USUAL", "FORT"][int(plan)], held[0], held[1], held[2], a[2], held[0] + held[1] + held[2], 3 * int(a[2]), text])
	quit()


static func play(luck: int, start: int, plan: int, stop: int, kinds: PackedStringArray) -> Array[Dictionary]:
	var world := World.new(1, luck)
	var road := Roads.here(luck, 1)
	if start:
		world.way = 1 << (stop - 1)
		world.wish_start = start
		var dice := RandomNumberGenerator.new()
		dice.seed = luck
		road.kinds = Roads._nights(start, dice)
	if kinds.size():
		road.kinds.assign(Array(kinds).map(func(k: String) -> int: return int(k)))
	world.wish = road.kinds[0]
	if start:
		world.arrive()
	else:
		world._begin_day()
	var out: Array[Dictionary] = []
	for night in 3:
		var bot := Bot.new()
		bot.plan = plan
		while world.phase == World.DAY or world.phase == World.NIGHT:
			world.step({0: bot.order(world, world.players[0])})
			world.events.clear()
		var fine := world.phase == World.DAWN
		out.append({"held": fine, "kind": world.kind, "at": roundi(World.NIGHT_TIME if fine else world.lost_at), "dark": roundi(world.dark)})
		if night == 2:
			break
		world.wish = road.kinds[night + 1]
		if fine:
			while world.phase == World.DAWN:
				world.step({0: bot.order(world, world.players[0])})
				world.events.clear()
		if world.phase != World.DAY:
			var kept := world.kept.duplicate(true)
			kept.night = night + 2
			world = World.new(1, luck)
			world.wish = road.kinds[night + 1]
			world.wish_start = start
			Keep.restore(world, kept)
			world.players[0].health = 60.0
	return out
