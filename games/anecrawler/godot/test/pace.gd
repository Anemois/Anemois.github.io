extends SceneTree
# Not a test: how long runs last and how often they are won, by a bot that plays more like a person. A few minutes:
# last=2 stops after the second floor, for a quicker look.
# care=0 never gets out of the way of a blow, care=-1 falls on purpose and fights from the floor.
# With two or more: help=1 they go back for the fallen, pass=1 they throw the flame to each other when it longs for it.
#   ~/.cache/anemois-godot/Godot_* --headless --path games/anecrawler/godot --script res://test/pace.gd -- runs=12 players=1


# Sees a warning late and steps out of it most of the time, rests after a fight, looks round in a new room.
class Person extends Bot:
	var _seen := {}
	var _rest := 0
	var _room := -1
	var _dice := RandomNumberGenerator.new()
	var care := 1


	func think(world: World) -> Pad:
		var pad := super.think(world)
		var here := world.dungeon.room_at(hero.pos)
		if here != null and here.id != _room:
			_room = here.id
			_rest = 50
		for e in world.events:
			if e.name == "lit":
				_rest = 130
			elif e.name == "floor":
				_rest = 200
		_rest -= 1
		if _rest > 0 and _target(world) == null:
			pad.move = Vector2.ZERO
		if care < 1:
			if care < 0 and not hero.down and _target(world) != null and hero.pos.distance_to(_target(world).pos) < 90.0:
				pad.buttons = 0
				pad.move = Vector2.ZERO
			return pad
		for foe in world.foes:
			var off := foe.pos.distance_to(hero.pos)
			if foe.state not in ["windup", "aim", "slam", "lift"] or off > (420.0 if foe.state == "aim" or foe.kind in ["shade", "dusk"] else 170.0):
				_seen.erase(foe.id)
				continue
			if not _seen.has(foe.id):
				_seen[foe.id] = [0, _dice.randf() < 0.78]
			_seen[foe.id][0] += 1
			if _seen[foe.id][0] > 17 and _seen[foe.id][1] and hero.dash_rest <= 0.0:
				var away := foe.pos.direction_to(hero.pos)
				pad.move = away.orthogonal() if foe.state == "aim" or foe.kind in ["shade", "dusk"] else away
				if world.dungeon.is_solid(hero.pos + pad.move * 90.0):
					pad.move = -pad.move if foe.kind in ["shade", "dusk"] else away.orthogonal()
				pad.buttons |= Pad.DASH
		for ring in world.rings:
			if ring.r + 34.0 > hero.pos.distance_to(ring.pos) and ring.r < hero.pos.distance_to(ring.pos) and int(ring.r) % 7 < 5:
				pad.move = hero.pos.direction_to(ring.pos)
				pad.buttons |= Pad.DASH
		return pad


func _name(room: Room) -> String:
	return "nowhere" if room == null else "%d %s %s %s %.2f %s" % [room.id, room.kind, room.task, room.shape, room.kindle, room.brazier]


func _init() -> void:
	var options := {"runs": "12", "players": "1", "god": "0", "help": "0", "pass": "0", "last": "3", "care": "1"}
	for arg in OS.get_cmdline_user_args():
		options[arg.get_slice("=", 0)] = arg.get_slice("=", 1)
	var times: Array[float] = []
	var floors: Array[Array] = [[], [], []]
	var won := 0
	var ends := {}
	var fell := {}
	# rooms lit over a whole run
	var lit: Array[int] = []
	var falls := 0
	var saves := {"saved": 0, "lifted": 0, "frost": 0, "take": 0}
	for i in range(int(options.get("from", "0")), int(options.get("from", "0")) + int(options.runs)):
		var world := World.new(500 + i, int(options.players), 1, "")
		world.god = options.god == "1"
		var bots: Array[Person] = []
		for hero in world.heroes:
			bots.append(Person.new(hero))
			bots[-1]._dice.seed = i
			bots[-1].care = int(options.care)
			bots[-1].helps = options.help == "1"
			bots[-1].passes = options["pass"] == "1"
		var rooms := 0
		var depth := 1
		var began := 0.0
		var steps := 0
		while world.over == "" and world.depth <= int(options.last) and steps < 60 * 60 * 25:
			steps += 1
			world.events.clear() if steps % 2 == 0 else null
			var pads: Array[Pad] = []
			for bot in bots:
				pads.append(bot.think(world))
			var old := world.events.size()
			world.step(pads)
			for e in world.events.slice(old):
				rooms += int(e.name == "lit")
				falls += int(e.name == "down")
				if saves.has(e.name) and (e.name != "take" or e.caught):
					saves[e.name] += 1
			if world.depth != depth or world.over == "won":
				floors[depth - 1].append(world.time - began)
				depth = world.depth
				began = world.time
		if world.over == "" and world.depth <= int(options.last):
			var me := world.heroes[0]
			var room := bots[0].next_room(world)
			print("    stairs %s way %d t %.2f freeze %d ways %s" % [world.stairs_open, world.leave_way, world.leave_t, world.freeze, world.dungeon.ways])
			print("    stuck at %s in %s, next %s, fuel %d, flame %d at %s, boss %s, foes %s" % [me.pos, _name(world.dungeon.room_at(me.pos)), _name(room), world.flame.fuel,
				world.flame.state, world.flame.pos, world.bosses.map(func(foe: Foe) -> String: return "%s %s %d %s" % [foe.kind, foe.state, foe.hp, foe.pos]),
				world.foes.filter(func(foe: Foe) -> bool: return foe.awake).map(func(foe: Foe) -> String: return "%s %s %s" % [foe.kind, foe.state, foe.pos])])
		var end := "%s %d" % [world.over if world.over != "" else ("alive" if world.depth > int(options.last) else "stuck"), world.depth]
		ends[end] = ends.get(end, 0) + 1
		if world.over == "won":
			won += 1
			times.append(world.time)
		elif world.over == "dead":
			var by := "%s/%s" % [world.heroes[0].fell_to, world.place]
			fell[by] = fell.get(by, 0) + 1
		lit.append(rooms)
		print("  %d: %s, %s, %d s, %d kills, relics %d, rooms %d" % [500 + i, end, world.passed, world.time, world.kills, world.heroes[0].relics.size(), rooms])
	times.sort()
	print("players %s: won %d of %s, median %s s, ends %s, felled %s" % [options.players, won, options.runs, times[times.size() / 2] if times.size() > 0 else "-", ends, fell])
	lit.sort()
	print("  rooms lit: median %d of %s, falls %d, %s" % [lit[lit.size() / 2], lit, falls, saves])
	for i in 3:
		var list: Array = floors[i]
		list.sort()
		print("  floor %d: median %s s of %d" % [i + 1, list[list.size() / 2] if list.size() > 0 else "-", list.size()])
	quit(0)
