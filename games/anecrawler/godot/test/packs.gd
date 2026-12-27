extends SceneTree
# Not a test: every group against every way to use the flame, and whole runs of bots who only know one way.
#   ~/.cache/anemois-godot/Godot_* --headless --path games/anecrawler/godot --script res://test/packs.gd -- rooms=30 from=100
#   ... -- runs=16 from=700 style=choose        (or hold, throw, set)   players=2 help=1 pass=1
#   ... diet=rime,thunder   what they feed the flame (sim/bot_feeds.gd), "any" for whatever comes. pantry=1: every fight holds two.
const Pace := preload("res://test/pace.gd")
const LIMIT := 60 * 60


var diet := "none"
var pantry := false


func _init() -> void:
	var options := {"rooms": "30", "runs": "0", "from": "100", "style": "", "only": "", "players": "1", "help": "0", "pass": "0", "depth": "0", "diet": "none", "pantry": "0"}
	for arg in OS.get_cmdline_user_args():
		options[arg.get_slice("=", 0)] = arg.get_slice("=", 1)
	diet = options.diet if options.diet != "any" else ""
	pantry = options.pantry == "1"
	if int(options.runs) > 0:
		for style: String in (["hold", "throw", "set", "choose"] if options.style == "" else [options.style]):
			_runs(style, int(options.from), int(options.runs), int(options.players), options.help == "1", options["pass"] == "1")
	else:
		for pack: String in Packs.ALL:
			if pack == Packs.WATCH or options.only != "" and not pack in options.only.split(","):
				continue
			print("%s, for %s" % [pack, options.players])
			for style: String in ["hold", "throw", "set", "choose"]:
				_rooms(pack, style, int(options.from), int(options.rooms), int(options.players), int(options.depth))
	quit(0)


# The same rooms for every way: hits taken, flame lost, seconds, and all in one number (a hit counts as much as 20 of the
# flame or 20 seconds, a room that is never lit as 5 hits).
func _rooms(pack: String, style: String, from: int, count: int, players: int, only_depth: int) -> void:
	var hits := 0
	var fuel := 0.0
	var time := 0.0
	var done := 0
	for i in count:
		var depth := only_depth if only_depth > 0 else i % 3 + 1
		var world := World.new(from + i, players, depth, Place.ALL[i / 3 % 4])
		world.god = true
		var room := fight(world, 2 + i % 3)
		Debug.enter(world, room, pack)
		for side in world.dungeon.rooms:
			side.lit = side.lit or side.kind == "side"
		var bots := _bots(world, style, i, false)
		var steps := 0
		var before := world.flame.fuel
		while not room.lit and steps < LIMIT:
			steps += 1
			before = world.flame.fuel
			_step(world, bots)
			for e in world.events:
				hits += int(e.name == "hurt")
			# a flame that died would end the fight for good: it only counts as lost
			if not world.flame.burning:
				world.flame.light(world, 10.0)
				fuel += 10.0
		done += int(room.lit)
		fuel += 75.0 - before
		time += steps / 60.0
	var n := float(count)
	print("  %-7s hits %4.1f  flame %5.1f  %4.1f s  lit %3.0f%%   cost %.2f" % [style, hits / n, fuel / n, time / n, 100.0 * done / n,
		hits / n + fuel / n / 20.0 + time / n / 20.0 + 5.0 * (1.0 - done / n)])


static func fight(world: World, nth: int) -> Room:
	var rooms := world.dungeon.rooms.filter(func(room: Room) -> bool: return room.kind == "fight" and room.task == Tasks.FIGHT)
	return rooms[mini(nth, rooms.size()) - 1]


func _bots(world: World, style: String, dice: int, gives_in: bool) -> Array[Pace.Person]:
	var bots: Array[Pace.Person] = []
	for hero in world.heroes:
		bots.append(Pace.Person.new(hero))
		bots[-1]._dice.seed = dice
		bots[-1].style = "" if style == "choose" else style
		bots[-1].gives_in = gives_in
		bots[-1].diet = diet
	return bots


# Two different things beside each bowl, to measure with before the doors have a say in it.
func _fill(world: World) -> void:
	for room in world.dungeon.rooms:
		if pantry and room.kind == "fight" and room.feeds.is_empty() and not room.lit:
			var first := (room.id * 7 + world.seed_id + world.depth) % 3
			room.feeds.assign([Feeds.ALL[first], Feeds.ALL[(first + 1 + room.id % 2) % 3]])


func _step(world: World, bots: Array[Pace.Person]) -> void:
	_fill(world)
	var pads: Array[Pad] = []
	for bot in bots:
		pads.append(bot.think(world))
	# they have seen what happened a step ago
	world.events.clear()
	world.step(pads)


func _runs(style: String, from: int, count: int, players: int, helps: bool, gives: bool) -> void:
	var lit: Array[int] = []
	var won := 0
	var ends := {}
	var passes := 0
	var wicks := []
	for i in range(from, from + count):
		var world := World.new(i, players, 1, "")
		var bots := _bots(world, style, i, true)
		for bot in bots:
			bot.helps = helps
			bot.passes = gives
			# a pair that never passes doesn't do it by accident either, except to lift the fallen
			bot.keeps = players > 1 and not gives
		var rooms := 0
		var wick := 0.0
		var steps := 0
		var last := 0
		while world.over == "" and steps - last < 60 * 60 * 5:
			steps += 1
			_step(world, bots)
			for e in world.events:
				if e.name == "lit":
					rooms += 1
					wick += world.flame.wick
					last = steps
				passes += int(e.name == "take" and e.caught)
		lit.append(rooms)
		wicks.append(roundi(wick / maxi(rooms, 1)))
		won += int(world.over == "won")
		var end := "won" if world.over == "won" else ("stuck %d %s" % [world.depth, _where(world)] if world.over == "" else "%s %d" % [world.heroes[0].fell_to, world.depth])
		ends[end] = ends.get(end, 0) + 1
		print("  %d: %d rooms, %s, wick %d, %d passes so far" % [i, rooms, end, wicks[-1], passes])
	lit.sort()
	var sum := 0
	for n in lit:
		sum += n
	print("%s, %d players%s, seeds %d to %d: won %d of %d, rooms lit median %d, mean %.1f %s  passes %d  %s  wick %s" % [style, players, (", helping" if helps else "") + (", passing" if gives else ""), from, from + count - 1, won, count,
		lit[count / 2], float(sum) / count, lit, passes, ends, wicks])


func _where(world: World) -> String:
	var room := world.dungeon.room_at(world.heroes[0].pos)
	return "seed state %d, room %s %s, %s, flame %d at %s, hero %s, foes %s" % [world.seed_id, room.id if room != null else -1, room.pack if room != null else "", world.place, world.flame.state, world.flame.pos,
		world.heroes[0].pos, world.foes.filter(func(foe: Foe) -> bool: return foe.awake).map(func(foe: Foe) -> String: return "%s %s %s" % [foe.kind, foe.state, foe.pos])]
