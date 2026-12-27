class_name RulesTest
extends RefCounted
# The laws of the places, the tasks of the rooms, the new bosses and relics, each tried alone.

var check: Callable


func _init(with: Callable) -> void:
	check = with


func all() -> void:
	_water()
	_wind()
	_brush()
	_vigil()
	_candles()
	_ambush()
	_side()
	_pair()
	_bell()
	_stairs()
	_relics()
	_wake_alone()


func _idle(world: World, steps: int, pad := Pad.new()) -> void:
	var pads: Array[Pad] = []
	for hero in world.heroes:
		pads.append(pad)
	for i in steps:
		world.step(pads)


# A floor with nobody in it, and my hero beside the brazier of the first room of this kind.
func _in(place: String, task: String, boss := "") -> World:
	for world_seed in range(20, 60):
		var world := World.new(world_seed, 1, 1, place, boss)
		for room in world.dungeon.rooms:
			if (room.kind == "boss" if task == "boss" else room.task == task and room.kind == "fight" and room.id > 1):
				world.foes = world.foes.filter(func(foe: Foe) -> bool: return world.bosses.has(foe) and task == "boss")
				world.heroes[0].pos = world.dungeon.slide(room.brazier + Vector2(0, 44), Vector2.ZERO, Hero.RADIUS)
				world.god = true
				_idle(world, 1)
				return world
	return null


func _room(world: World) -> Room:
	return world.dungeon.room_at(world.heroes[0].pos)


func _tile_of(world: World, soil: int) -> Vector2:
	for i in world.dungeon.soil.size():
		if world.dungeon.soil[i] == soil and world.dungeon.soil[i + 1] == soil and world.dungeon.soil[i - 1] == soil:
			return Dungeon.middle(i)
	return Vector2.ZERO


func _water() -> void:
	var world := _in(Place.CISTERN, Tasks.FIGHT)
	var pool := _tile_of(world, Dungeon.WATER)
	check.call(pool != Vector2.ZERO, "the Cistern has no water")
	var hero := world.heroes[0]
	hero.pos = pool
	var fuel := world.flame.fuel
	_idle(world, 60)
	check.call(world.flame.burning and fuel - world.flame.fuel < 3.0, "water puts a held flame out")
	world.events.clear()
	var pad := Pad.new()
	pad.aim = pool + Vector2(6, 0)
	pad.buttons = Pad.THROW
	_idle(world, 1, pad)
	_idle(world, 40)
	var names := world.events.map(func(e: Dictionary) -> String: return e.name)
	check.call(names.has("hiss") and not names.has("burst"), "a flame bursts in water")
	_idle(world, 60 * 15)
	check.call(not world.flame.burning, "a flame lies in water and burns on")
	world.flame.take(world, hero)
	world.light_room(world.dungeon.rooms[0])
	hero.pos = world.dungeon.rooms[0].brazier + Vector2(0, 40)
	_idle(world, 3)
	check.call(world.flame.burning, "a drowned flame can't be lit again")
	var gone: Array[float] = []
	for wet: bool in [true, false]:
		hero.pos = pool if wet else world.dungeon.rooms[0].center() + Vector2(-90, 76)
		hero.vel = Vector2.ZERO
		var from := hero.pos
		pad = Pad.new()
		pad.move = Vector2.RIGHT
		_idle(world, 14, pad)
		gone.append(hero.pos.distance_to(from))
	check.call(gone[0] < gone[1] * 0.75, "wading is as fast as walking: %s" % [gone])


func _wind() -> void:
	var world := _in(Place.BELLOWS, Tasks.FIGHT)
	while world.time < 40.0 and (Wind.phase(world) >= 0.0 or not _open_way(world)):
		_idle(world, 1)
	world.flame.drop(world)
	var at := world.flame.pos
	while Wind.phase(world) < 0.0:
		_idle(world, 1)
	var husk := world.spawn("husk", at + Wind.way(world) * 90.0, _room(world).id)
	husk.awake = true
	husk.go("reel")
	husk.t = -100.0
	var calm := world.flame.radius()
	while Wind.phase(world) < 1.5:
		check.call(Wind.phase(world) >= 0.0, "a gust ends before it blows")
		_idle(world, 1)
	check.call(world.flame.pos.distance_to(at) > 100.0, "the wind does not move the flame: %.0f" % world.flame.pos.distance_to(at))
	check.call(world.flame.radius() > calm * 1.2, "the flame does not flare up")
	check.call(husk.hp < husk.max_hp, "a rolling flame burns nobody")
	_idle(world, 200)
	check.call(not world.dungeon.is_solid(world.flame.pos), "the wind blows the flame into a wall")


# Is there room ahead of the next gust?
func _open_way(world: World) -> bool:
	return world.dungeon.clear_line(world.heroes[0].pos + Vector2(14, 6), world.heroes[0].pos + Vector2(14, 6) + Wind.way(world) * 260.0)


func _brush() -> void:
	var world := _in(Place.TINDER, Tasks.FIGHT)
	var tile := _tile_of(world, Dungeon.BRUSH)
	check.call(tile != Vector2.ZERO, "the Tinder Halls have no brush")
	var hero := world.heroes[0]
	world.god = false
	hero.pos = tile
	_idle(world, 30)
	check.call(world.blazes.is_empty(), "a held flame lights the brush")
	var husk := world.spawn("husk", tile + Vector2(20, 0), 1)
	husk.awake = true
	husk.go("reel")
	husk.t = -100.0
	Blaze.light(world, tile, 0.0)
	check.call(world.blazes.size() == 1, "brush does not burn")
	_idle(world, 60)
	check.call(world.is_lit(tile), "burning brush gives no light")
	check.call(hero.hp < hero.max_hp and hero.fell_to == "fire", "burning brush does not hurt a hero")
	check.call(husk.hp < husk.max_hp, "burning brush does not hurt a husk")
	hero.pos = world.dungeon.rooms[0].brazier + Vector2(0, 40)
	_idle(world, 60 * 6)
	check.call(world.dungeon.soil_at(tile) == Dungeon.ASH and world.hot.is_empty(), "brush burns for ever")


func _vigil() -> void:
	for place in Place.ALL:
		var world := _in(place, Tasks.VIGIL)
		var room := _room(world)
		var pad := Pad.new()
		_idle(world, 150)
		check.call(room.kindle == 0.0, "a vigil begins with the flame in the hand")
		pad.buttons = Pad.USE
		_idle(world, 2, pad)
		check.call(Tasks.nested(world, room), "E does not lay the flame in the bowl")
		world.heroes[0].pos = room.brazier + Vector2(60, 0)
		_idle(world, 60 * 6)
		check.call(world.foes.size() >= 2 and room.kindle > 0.3 and not room.lit, "nothing comes to a vigil: %d, %.2f" % [world.foes.size(), room.kindle])
		var warm := room.kindle
		world.flame.take(world, world.heroes[0])
		_idle(world, 60)
		check.call(room.kindle < warm and room.kindle > warm * 0.7, "the bowl does not cool slowly")
		# out in the middle of it: cold, but nothing is lost
		world.foes.clear()
		world.heroes[0].pos = room.brazier + Vector2(0, 50)
		world.flame.drop(world)
		_idle(world, 5)
		world.flame.hurt(world, 200.0)
		_idle(world, 30)
		check.call(not world.flame.burning and not room.lit, "a dead flame keeps a vigil")
		world.flame.light(world, 90.0)
		for i in 60 * 14:
			world.foes.clear()
			_idle(world, 1)
		check.call(room.lit and world.flame.burning, "a vigil in %s never ends: %.2f" % [place, room.kindle])


func _candles() -> void:
	var world := _in(Place.HALLS, Tasks.CANDLES)
	var room := _room(world)
	var mine := Tasks.of_room(world, room.id)
	check.call(mine.size() == 3, "%d candles" % mine.size())
	_idle(world, 200)
	check.call(not room.lit and room.kindle == 0.0, "a brazier among candles catches by itself")
	world.heroes[0].pos = mine[0].pos + Vector2(20, 0)
	_idle(world, 2)
	check.call(mine[0].left > 0.0 and Tasks.burning(world, room.id) == 1, "a candle does not catch")
	world.heroes[0].pos = room.brazier + Vector2(0, 44)
	_idle(world, int(Tasks.CANDLE_LIFE * 60.0) + 5)
	check.call(Tasks.burning(world, room.id) == 0, "a candle burns for ever")
	for candle in mine:
		world.heroes[0].pos = candle.pos + Vector2(20, 0)
		_idle(world, 3)
	check.call(room.lit, "three candles do not open the room")
	# in flight, too
	world = _in(Place.HALLS, Tasks.CANDLES)
	mine = Tasks.of_room(world, _room(world).id)
	world.heroes[0].pos = mine[0].pos + Vector2(0, 90)
	world.flame.throw(world, world.heroes[0], mine[0].pos + Vector2(0, -20))
	_idle(world, 40)
	check.call(mine[0].left > 0.0, "a flame that flies past lights no candle")


func _ambush() -> void:
	var world := _in(Place.HALLS, Tasks.AMBUSH)
	var room := _room(world)
	_idle(world, 110)
	check.call(room.sprung and world.foes.size() >= 2 and world.flame.pos.distance_to(room.brazier) > 100.0, "no ambush")
	world.foes.clear()
	world.flame.take(world, world.heroes[0])
	_idle(world, 120)
	check.call(room.lit, "after an ambush the brazier does not catch")


func _side() -> void:
	var world := World.new(31)
	world.foes.clear()
	world.god = true
	for i in world.dungeon.doors.size():
		var door := world.dungeon.doors[i]
		if not door.toll:
			continue
		world.light_room(world.dungeon.rooms[door.a])
		check.call(not door.open, "a side door opens for nothing")
		world.heroes[0].pos = Dungeon.gate(door) - Vector2(door.dir) * 50.0
		world.flame.fuel = 25.0
		_idle(world, 120)
		check.call(not door.open and world.flame.burning, "a side door drinks a weak flame")
		world.flame.fuel = 90.0
		_idle(world, 90)
		check.call(door.open and world.flame.fuel < 72.0, "a side door does not take its price")
		return
	check.call(false, "no side room")


func _pair() -> void:
	var world := _in(Place.HALLS, "boss", "pair")
	var room := _room(world)
	var hero := world.heroes[0]
	var dusk := world.bosses[0]
	var glare := world.bosses[1]
	check.call(dusk.kind == "dusk" and glare.kind == "glare", "no pair")
	for lit: bool in [true, false]:
		world.flame.burning = lit
		for foe: Foe in [dusk, glare]:
			foe.pos = hero.pos + Vector2(50, 0)
			check.call(world.is_lit(foe.pos) == lit, "the light in the boss room")
			check.call(foe.hurt(world, 2, Vector2.RIGHT, 0.0, 0) == (lit == (foe.kind == "dusk")), "%s, lit: %s" % [foe.kind, lit])
	dusk.hp = 1
	world.flame.burning = true
	dusk.hurt(world, 5, Vector2.RIGHT, 0.0, 0)
	check.call(world.boss == glare and not world.stairs_open, "half a pair opens the stairs")
	_idle(world, 30)
	check.call((glare as Twin).alone, "the last of a pair does not rage")
	world.flame.burning = false
	glare.hp = 1
	glare.hurt(world, 5, Vector2.RIGHT, 0.0, 0)
	check.call(world.stairs_open and room.lit and world.flame.burning, "a fallen pair does not open the stairs")
	# they do trade places
	world = _in(Place.HALLS, "boss", "pair")
	_idle(world, 60 * 40)
	check.call(world.events.any(func(e: Dictionary) -> bool: return e.name == "swap"), "the pair never trades places")


func _bell() -> void:
	var world := _in(Place.HALLS, "boss", "bell")
	var bell := world.boss
	var hero := world.heroes[0]
	hero.pos = bell.pos + Vector2(0, 70)
	_idle(world, 20)
	check.call(not bell.hurt(world, 5, Vector2.UP, 0.0, 0), "a cold bell can be hurt")
	world.events.clear()
	for candle in world.candles:
		if candle.room == bell.room:
			hero.pos = candle.pos + Vector2(20, 0)
			_idle(world, 3)
	check.call(bell.state == "open" and bell.hurt(world, 5, Vector2.UP, 0.0, 0), "four candles do not open the bell: %s" % bell.state)
	hero.pos = _room(world).center() + Vector2(0, 150)
	_idle(world, int(Bell.OPEN_TIME * 60.0) + 20)
	check.call(bell.state != "open" and Tasks.burning(world, bell.room) == 0, "the bell stays open")
	world.events.clear()
	_idle(world, 60 * 12)
	check.call(world.events.any(func(e: Dictionary) -> bool: return e.name == "ring" and e.wide > 0.0), "the bell never tolls")
	# the gap in a ring is safe, the rest is not
	for safe: bool in [true, false]:
		world.god = false
		world.foes.clear()
		world.rings.clear()
		hero.hp = 5
		hero.down = false
		hero.safe_t = 0.0
		hero.pos = _room(world).center() + Vector2(0, 120)
		world.out_t = 0.0
		hero.push = Vector2.ZERO
		world.ring(hero.pos + Vector2(-100, 0), 0.0 if safe else PI, 0.4)
		_idle(world, 30)
		check.call((hero.hp == 5) == safe, "a ring, in its gap: %s, life %d, %s" % [safe, hero.hp, hero.fell_to])


func _stairs() -> void:
	for pick in 2:
		var world := _in(Place.CISTERN, "boss", "bell")
		world.boss.hp = 0
		world.kill(world.boss, Vector2.UP)
		check.call(world.ways.size() == 2 and world.dungeon.ways.size() == 2 and world.ways[0] != world.ways[1] and not world.ways.has(world.place), "the ways down: %s" % [world.ways])
		var to := world.ways[pick]
		world.heroes[0].pos = world.dungeon.ways[pick]
		_idle(world, 45)
		check.call(world.depth == 1, "the stairs are taken in passing")
		_idle(world, 90)
		check.call(world.depth == 2 and world.place == to and world.passed == [Place.CISTERN, to], "the stairs lead to %s, not %s" % [world.place, to])
	var pair := World.new(9, 2, 1, Place.HALLS, "bell")
	pair.foes.clear()
	pair.stairs_open = true
	pair.heroes[1].pos = pair.dungeon.ways[0]
	_idle(pair, 120)
	check.call(pair.depth == 1, "someone without the flame takes the stairs")


func _with(relic: String) -> World:
	var world := World.new(7)
	world.foes.clear()
	world.heroes[0].relics.append(relic)
	return world


func _relics() -> void:
	var world := _with(Relics.GOLF)
	var hero := world.heroes[0]
	hero.pos = world.dungeon.rooms[0].center() + Vector2(-150, 80)
	world.flame.drop(world)
	world.flame.pos = hero.pos + Vector2(40, 0)
	var husk := world.spawn("husk", hero.pos + Vector2(190, 0), 0)
	var pad := Pad.new()
	pad.aim = hero.pos + Vector2(100, 0)
	pad.buttons = Pad.STRIKE
	_idle(world, 16, pad)
	check.call(world.flame.state == Flame.ROLLING, "the Long Swing does not strike the flame")
	_idle(world, 90)
	check.call(world.flame.state == Flame.LYING and husk.hp < husk.max_hp and world.flame.pos.distance_to(hero.pos) > 100.0 and not world.dungeon.is_solid(world.flame.pos), "the struck flame burns nobody")
	world = _with(Relics.TRAIL)
	pad = Pad.new()
	pad.move = Vector2.LEFT
	pad.buttons = Pad.DASH
	husk = world.spawn("husk", world.heroes[0].pos + Vector2(-70, 30), 0)
	husk.awake = true
	husk.go("reel")
	husk.t = -100.0
	_idle(world, 30, pad)
	check.call(world.coals.size() > 2 and husk.hp < husk.max_hp, "the Comet Heel leaves no fire: %d" % world.coals.size())
	world = _with(Relics.BANK)
	var from := world.heroes[0].pos
	world.flame.throw(world, world.heroes[0], from + Vector2(100, 0))
	_idle(world, 60)
	world.flame.burning = false
	check.call(world.is_lit(from), "the Banked Coal gives no light")
	_idle(world, 60 * 7)
	check.call(not world.is_lit(from), "the Banked Coal burns for ever")
	world = _with(Relics.OATH)
	hero = world.heroes[0]
	hero.hurt(world, 9, Vector2.RIGHT, "test")
	check.call(not hero.down and hero.hp == 1 and world.flame.fuel < 65.0, "the Last Oath does not hold")
	hero.safe_t = 0.0
	hero.hurt(world, 9, Vector2.RIGHT, "test")
	check.call(hero.down, "the Last Oath holds twice")
	for dark: bool in [true, false]:
		world = _with(Relics.PROWL)
		hero = world.heroes[0]
		world.flame.burning = not dark
		hero.dash_rest = 0.5
		husk = world.spawn("husk", hero.pos + Vector2(50, 0), 0)
		husk.hurt(world, 99, Vector2.RIGHT, 0.0, 0)
		check.call((hero.fleet_t > 0.0 and hero.dash_rest == 0.0) == dark, "Night Legs, dark: %s" % dark)
	world = _with(Relics.FEAST)
	hero = world.heroes[0]
	husk = world.spawn("husk", hero.pos + Vector2(130, 0), 0)
	world.burst(hero.pos, 92.0, 4, 0.0, 0)
	check.call(husk.hp < husk.max_hp, "the Glutton Wick does not burst wider")


# A guest whose host is gone in the middle of a task can still finish it.
func _wake_alone() -> void:
	for boss: String in ["pair", "bell"]:
		var world := _in(Place.TINDER, "boss", boss)
		for room in world.dungeon.rooms:
			if room.kind != "boss":
				world.light_room(room)
		world.gifts.clear()
		world.dishes.clear()
		world.foes.assign(world.bosses)
		_idle(world, 200)
		world.mirror = true
		world.shared = true
		world.wake_alone()
		world.god = true
		var bot := Bot.new(world.heroes[0])
		var steps := 0
		while world.depth == 1 and steps < 60 * 60 * 6:
			steps += 1
			world.step([bot.think(world)] as Array[Pad])
			world.events.clear()
		check.call(world.depth == 2, "a guest left alone with the %s can't go on: at %s, fuel %d, flame %d at %s, %s, %d candles" % [boss, world.heroes[0].pos,
			world.flame.fuel, world.flame.state, world.flame.pos, world.bosses.map(func(foe: Foe) -> String: return "%s %s %d" % [foe.kind, foe.state, foe.hp]), Tasks.burning(world, world.boss.room)])
