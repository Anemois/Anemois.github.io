class_name RiftsTest
extends RefCounted
# The room that takes two: where it is, who has to do what in it, and what falls into the chasm.

const Pace := preload("res://test/pace.gd")

var check: Callable


func _init(with: Callable) -> void:
	check = with


func all() -> void:
	_floors()
	_plates()
	_flame()
	_falls()
	_together()


static func room_of(world: World) -> Room:
	for room in world.dungeon.rooms:
		if room.task == Tasks.RIFT:
			return room
	return null


# Everybody just inside the door of the rift, all before it lit. calm: no foes ever come.
static func enter(world: World, calm := false) -> Room:
	var room := room_of(world)
	Debug.enter(world, room, Packs.WATCH)
	world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != room.id)
	room.seen = true
	for side in world.dungeon.rooms:
		side.lit = side.lit or side.kind == "side"
	if calm:
		room.wave = 99
	return room


func _idle(world: World, seconds: float) -> void:
	var pads: Array[Pad] = []
	for hero in world.heroes:
		pads.append(Pad.new())
	for i in int(seconds * 60.0):
		world.step(pads)


func _floors() -> void:
	for i in 240:
		var world := World.new(i, 1 + i % 2, i % 3 + 1, Place.ALL[i / 3 % 4])
		var d := world.dungeon
		var rifts := d.rooms.filter(func(room: Room) -> bool: return room.task == Tasks.RIFT)
		check.call(rifts.size() == 1 and rifts[0].id in [2, 3], "seed %d has no rift within three rooms" % i)
		if rifts.is_empty():
			continue
		var room: Room = rifts[0]
		for j in d.doors.size():
			d.open_door(j)
		var gap := room.plates[0].distance_to(room.plates[1])
		check.call(gap > 430.0 and gap < 470.0, "seed %d: the plates are %.0f apart" % [i, gap])
		check.call(room.bank(room.plates[0]) == 0 and room.bank(room.plates[1]) == 1 and room.bank(room.entry) == room.sun, "seed %d: the plates are on the wrong banks" % i)
		var start := Dungeon.tile_of(world.heroes[0].pos)
		for plate in room.plates:
			var way := d.paths.get_id_path(start, Dungeon.tile_of(plate))
			check.call(not way.is_empty() and way.all(func(tile: Vector2i) -> bool: return d.grid[tile.y * Dungeon.W + tile.x] != Dungeon.RIFT), "seed %d: a plate can't be reached" % i)
			for angle in 8:
				var p := plate + Vector2.from_angle(angle * TAU / 8.0) * Rift.PLATE
				check.call(not d.is_solid(p) and d.soil_at(p) == Dungeon.STONE, "seed %d: something lies on a plate" % i)
		check.call(d.clear_line(room.plates[0], room.plates[1]) and not d.clear_way(room.plates[0], room.plates[1]), "seed %d: no sight over the rift, or feet cross it" % i)
		# nothing torn before a door
		for door in d.doors:
			var hall: Rect2i = door.hall
			for y in range(hall.position.y - 1, hall.end.y + 1):
				for x in range(hall.position.x - 1, hall.end.x + 1):
					check.call(d.grid[y * Dungeon.W + x] != Dungeon.RIFT, "seed %d: the chasm runs into a door" % i)


# Only both together feed the fire, a flame on the floor more slowly, and then they change places.
func _plates() -> void:
	var world := World.new(3, 2, 1, Place.HALLS)
	var room := enter(world, true)
	world.heroes[0].pos = Rift.sun(room)
	world.heroes[1].pos = Rift.sun(room) + Vector2(0, 90)
	_idle(world, 1.0)
	check.call(room.kindle == 0.0, "the rift burns for one plate")
	world.heroes[1].pos = Rift.moon(room)
	_idle(world, 1.0)
	var held := room.kindle
	check.call(held > 0.05 and not world.is_lit(world.heroes[1].pos), "two plates held do nothing, or the moon lies in the light: %.2f" % held)
	world.flame.set_down(world, world.heroes[0])
	_idle(world, 1.0)
	check.call(absf(room.kindle - held * 1.5) < 0.02, "a flame on the floor warms its plate by %.3f, a held one by %.3f" % [room.kindle - held, held])
	world.flame.take(world, world.heroes[0])
	var first := room.sun
	_idle(world, Rift.PART)
	check.call(room.turning > 0.0 or room.sun != first, "the plates never turn")
	_idle(world, Rift.WARN)
	check.call(room.sun != first and room.kindle >= 0.5, "the plates have not changed places")
	_idle(world, 5.0)
	check.call(room.kindle == 0.5, "the fire of the first part is lost again: %.2f" % room.kindle)
	# the flame flies over
	var pad := Pad.new()
	pad.aim = world.heroes[1].pos
	pad.buttons = Pad.THROW
	world.step([pad, Pad.new()] as Array[Pad])
	_idle(world, 1.0)
	check.call(world.flame.in_hand(world.heroes[1]), "the flame can't be passed over the rift")
	_idle(world, Rift.PART)
	check.call(room.lit, "the rift does not light its bowl")


# It is never lost down there, a hero can't leave the bank, and what flies crosses.
func _flame() -> void:
	for i in 40:
		var world := World.new(50 + i, 1, i % 3 + 1, Place.HALLS)
		var room := enter(world, true)
		var hero := world.heroes[0]
		hero.pos = room.plates[i % 2] + Vector2(0, i % 5 * 12.0)
		var pad := Pad.new()
		pad.aim = Vector2(room.center().x - 100.0 + i * 5.0, hero.pos.y)
		pad.buttons = Pad.THROW
		check.call(world.dungeon.over_rift(Vector2(room.center().x, hero.pos.y)), "seed %d: no chasm between the plates" % (50 + i))
		world.step([pad] as Array[Pad])
		_idle(world, 1.6)
		check.call(world.flame.burning and world.flame.state == Flame.LYING and not world.dungeon.is_solid(world.flame.pos), "seed %d: the flame is lost in the rift" % (50 + i))
		var bank := room.bank(hero.pos)
		pad = Pad.new()
		pad.move = Vector2.RIGHT if bank == 0 else Vector2.LEFT
		for j in 120:
			pad.buttons = Pad.DASH if j % 45 < 3 else 0
			world.step([pad] as Array[Pad])
		check.call(room.bank(hero.pos) == bank and not world.dungeon.over_rift(hero.pos), "seed %d: a hero steps into the rift" % (50 + i))


func _falls() -> void:
	for kind: String in ["husk", "warden", "shade"]:
		var world := World.new(3, 1, 1, Place.HALLS)
		var room := enter(world, true)
		var mid := room.center().x
		var p := Vector2(mid - 190.0, room.plates[0].y)
		while not world.dungeon.over_rift(p + Vector2(26, 0)):
			p.x += 4.0
		var foe := world.spawn(kind, p, room.id)
		foe.awake = true
		foe.lit = true
		foe.go("reel")
		foe.wound(world, 1, Vector2.RIGHT, 430.0, 0, true)
		var names: Array = []
		for i in 30:
			_idle(world, 0.02)
			names.append_array(world.events.map(func(e: Dictionary) -> String: return e.name))
			world.events.clear()
		check.call(names.has("plunge") == (kind == "husk") and (foe.hp <= 0) == (kind == "husk"), "a %s at the lip: %s" % [kind, names])


# Two bots: each holds a plate, and the flame flies across. One alone gets there too.
func _together() -> void:
	for players: int in [2, 1]:
		var out := play(11, players, players == 1)
		check.call(out.lit, "%d bots never light the rift: %s" % [players, out])
		if players == 2:
			check.call(out.passes > 0 and out.both > 0.5, "two bots do it without each other: %s" % out)


# One rift from the door to the lit bowl. lonely: one does it all, whoever else is there stands by the door.
static func play(world_seed: int, players: int, lonely: bool, depth := 1, god := true, calm := false) -> Dictionary:
	var world := World.new(world_seed, players, depth, Place.ALL[world_seed % 4])
	world.god = god
	var room := enter(world, calm)
	var bots: Array[Bot] = []
	for hero in world.heroes:
		bots.append(Pace.Person.new(hero))
		bots[-1]._dice.seed = world_seed
		bots[-1].helps = true
		bots[-1].passes = not lonely
		bots[-1].lonely = lonely
	if lonely and players > 1:
		# the friend waits far away
		world.heroes[1].pos = world.dungeon.rooms[0].brazier + Vector2(0, 50)
	var out := {"lit": false, "time": 0.0, "hits": 0, "passes": 0, "plunges": 0, "both": 0.0, "idle": 0.0, "falls": 0, "fuel": 0.0, "wick": 0.0}
	var steps := 0
	var busy := 0
	while not room.lit and steps < 60 * 180 and world.over == "":
		steps += 1
		var pads: Array[Pad] = []
		for bot in bots:
			pads.append(Pad.new() if lonely and bot.hero.id > 0 else bot.think(world))
		world.events.clear()
		world.step(pads)
		if room.lit:
			break
		if OS.get_cmdline_user_args().has("trace") and steps % 60 == 0:
			print("  %3d s  %.2f sun %d turning %.1f  flame %d by %d at %s  heroes %s  plates %s  foes %s" % [steps / 60, room.kindle, room.sun, room.turning, world.flame.state, world.flame.holder, world.flame.pos.round(),
				world.here.map(func(hero: Hero) -> String: return "%s hp %d" % [hero.pos.round(), hero.hp]), room.plates, world.foes.filter(func(foe: Foe) -> bool: return foe.awake).map(func(foe: Foe) -> String: return "%s %s %s" % [foe.kind, foe.state, foe.pos.round()])])
		var ends: Array = world.here.map(func(hero: Hero) -> int:
			return 0 if hero.pos.distance_to(room.plates[0]) < Rift.PLATE else (1 if hero.pos.distance_to(room.plates[1]) < Rift.PLATE else -1))
		busy += int(ends.has(0) and ends.has(1))
		for i in world.here.size():
			var hero := world.here[i]
			var fights := world.foes.any(func(foe: Foe) -> bool: return foe.awake and foe.pos.distance_to(hero.pos) < 260.0)
			out.idle += float(ends[i] < 0 and hero.vel.length() < 30.0 and not fights) / world.here.size()
		for e in world.events:
			out.hits += int(e.name == "hurt")
			out.falls += int(e.name == "down")
			out.plunges += int(e.name == "plunge")
			out.passes += int(e.name == "take" and e.caught)
	out.lit = room.lit
	out.time = snappedf(steps / 60.0, 0.1)
	out.both = snappedf(float(busy) / steps, 0.01)
	out.idle = snappedf(out.idle / steps, 0.01)
	out.fuel = snappedf(75.0 - world.flame.fuel, 1.0)
	out.wick = world.flame.wick
	return out
