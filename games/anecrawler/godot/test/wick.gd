class_name WickTest
extends RefCounted
# What a flame left alone costs in the rooms after, and what gives it back.

var check: Callable


func _init(with: Callable) -> void:
	check = with


func all() -> void:
	_burns_down()
	_safe()
	_floor()
	_mends()
	_pass()
	_same_hands()
	_stairs()


func _idle(world: World, seconds: float) -> void:
	for i in int(seconds * 60.0):
		world.step([Pad.new()] as Array[Pad])


func _names(world: World) -> Array:
	return world.events.map(func(e: Dictionary) -> String: return e.name)


# The flame set down in the first room, with a shade there that never gets near it.
func _lying(kind := "shade") -> World:
	var world := World.new(7)
	world.foes.clear()
	world.god = true
	var room := world.dungeon.rooms[1]
	room.wave = 9
	# out of reach of the bowl
	world.heroes[0].pos = world.dungeon.slide(room.brazier + Vector2(-130, 60), Vector2.ZERO, Hero.RADIUS)
	_idle(world, 0.05)
	world.flame.set_down(world, world.heroes[0])
	if kind != "":
		_watcher(world, kind)
	world.events.clear()
	return world


func _watcher(world: World, kind: String) -> void:
	var foe := world.spawn(kind, world.flame.pos + Vector2(150, 0), 1)
	foe.awake = true
	foe.hp = 9999
	foe.max_hp = 9999
	# rooted to the spot
	foe.go("rest")


# It warns first, then the wick goes piece by piece, and the next bowl fills no more than what is left.
func _burns_down() -> void:
	var world := _lying()
	_idle(world, Loose.ALONE + 0.2)
	check.call(_names(world).has("gutter") and not _names(world).has("char") and world.flame.wick == Flame.FULL, "the wick burns down without a warning")
	_idle(world, 4.0)
	var left := world.flame.wick
	check.call(_names(world).count("char") >= 3 and left <= 70.0, "a flame left alone keeps its wick: %.0f" % left)
	world.flame.take(world, world.heroes[0])
	_idle(world, 0.1)
	for i in 3:
		world.light_room(world.dungeon.rooms[1])
	check.call(world.flame.fuel == left, "bowls fill the flame to %.0f past a wick of %.0f" % [world.flame.fuel, left])
	world.flame.light(world, Flame.FULL)
	check.call(world.flame.fuel == left, "a boss's fire fills the flame past its wick")
	world.flame.feed(world, 50.0, world.flame.pos)
	check.call(world.flame.fuel == left, "embers fill the flame past its wick")


# Fetched before it gutters, with only stone about, or with nobody there, it loses nothing.
func _safe() -> void:
	var world := _lying()
	_idle(world, Loose.ALONE - 0.1)
	world.flame.take(world, world.heroes[0])
	_idle(world, 3.0)
	check.call(world.flame.wick == Flame.FULL, "a quick throw costs a piece of the wick")
	for kind: String in ["", "warden"]:
		world = _lying(kind)
		_idle(world, 6.0)
		check.call(world.flame.wick == Flame.FULL and _names(world).has("gutter"), "the wick burns down with nothing living near (%s)" % kind)


func _floor() -> void:
	var world := _lying()
	world.flame.wick = Wick.LEAST + 4.0
	_idle(world, 9.0)
	check.call(world.flame.wick == Wick.LEAST and _names(world).count("char") == 1, "the last of the wick burns away: %.0f" % world.flame.wick)
	check.call(Wick.LEAST >= Flame.REVIVE, "a burnt wick can never lift anyone again")


# A kill mends a little, if the flame had a part in it.
func _mends() -> void:
	for how: String in ["hand", "throw", "floor"]:
		var world := _lying("")
		world.flame.wick = 50.0
		if how == "hand":
			world.flame.take(world, world.heroes[0])
		elif how == "throw":
			world.flame.poise = -1
		world.by_fire = how == "throw"
		world.kill(world.spawn("husk", world.flame.pos, 1), Vector2.UP, 0)
		world.by_fire = false
		check.call((world.flame.wick > 50.0) == (how != "floor") and _names(world).has("regrow") == (how != "floor"), "a kill (%s) leaves a wick of %.1f" % [how, world.flame.wick])


# A pass that the flame longed for mends a lot, any other none.
func _pass() -> void:
	for ripe: bool in [false, true]:
		var world := World.new(7, 2)
		world.foes.clear()
		world.heroes[1].pos = world.heroes[0].pos + Vector2(150, 0)
		world.flame.wick = 40.0
		world.flame.fuel = 40.0
		world.flame.yearn = Bond.RIPE if ripe else 0.0
		var pad := Pad.new()
		pad.aim = world.heroes[1].pos
		pad.buttons = Pad.THROW
		for i in 40:
			world.step([pad, Pad.new()] as Array[Pad])
		check.call(world.flame.in_hand(world.heroes[1]) and is_equal_approx(world.flame.wick, 40.0 + (Wick.PASS if ripe else 0.0)), "a %s pass leaves a wick of %.1f" % ["longed for" if ripe else "hasty", world.flame.wick])
		check.call(not ripe or world.flame.fuel > 45.0, "a mended wick is not filled")


# Two in a fight: hands that keep a flame that longs for others burn its wick, after a warning. Not where nobody could
# take it, and never alone.
func _same_hands() -> void:
	for case: String in ["friend", "far", "alone"]:
		var world := World.new(7, 1 if case == "alone" else 2)
		world.foes.clear()
		world.god = true
		var room := world.dungeon.rooms[1]
		room.wave = 9
		for hero in world.heroes:
			hero.pos = world.dungeon.slide(room.brazier + Vector2(-130, 60 + 40 * hero.id), Vector2.ZERO, Hero.RADIUS)
		if case == "far":
			world.heroes[1].pos = world.dungeon.rooms[0].center()
		world.flame.pos = world.heroes[0].pos
		world.flame.yearn = 0.0 if case == "alone" else Bond.RIPE - 0.1
		_watcher(world, "shade")
		var warned := -1.0
		var burnt := -1.0
		for i in int((Bond.PATIENCE + 1.0) * 60.0):
			var pads: Array[Pad] = []
			for hero in world.heroes:
				pads.append(Pad.new())
			world.step(pads)
			warned = i / 60.0 if warned < 0.0 and _names(world).has("fret") else warned
			burnt = i / 60.0 if burnt < 0.0 and _names(world).has("char") else burnt
		check.call((burnt > 0.0) == (case == "friend") and (case != "friend" or warned > 0.0 and burnt - warned > 2.0), "the same hands (%s) burn the wick after %.1f s, warned after %.1f" % [case, burnt, warned])


func _stairs() -> void:
	var world := World.new(7)
	world.foes.clear()
	world.flame.wick = 40.0
	world.flame.fuel = 40.0
	world.stairs_open = true
	world.heroes[0].pos = world.dungeon.stairs
	_idle(world, World.LEAVE_TIME + 0.2)
	check.call(world.depth == 2 and is_equal_approx(world.flame.wick, 40.0 + Wick.STAIRS) and world.flame.fuel <= world.flame.wick, "the stairs leave a wick of %.1f" % world.flame.wick)
