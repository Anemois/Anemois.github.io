class_name Tasks
extends RefCounted
# What a room asks for before its brazier burns. Only the host's world runs this.

const FIGHT := "fight"
const VIGIL := "vigil"
const CANDLES := "candles"
const AMBUSH := "ambush"

# seconds the flame has to lie in the bowl
const VIGIL_TIME := 12.0
const NEST := 84.0
const CANDLE_REACH := 50.0
const CANDLE_LIFE := 14.0
const BELL_CANDLE_LIFE := 20.0
# a sealed side door drinks this much
const TOLL := 20.0
const TOLL_TIME := 1.2


static func nested(world: World, room: Room) -> bool:
	return room != null and room.task == VIGIL and not room.lit and world.flame.state == Flame.LYING and world.flame.pos.distance_to(room.brazier) < NEST


static func step(world: World) -> void:
	var flame := world.flame
	var here := world.dungeon.room_at(flame.pos)
	_candles(world)
	for room in world.dungeon.rooms:
		if room.lit:
			if room == here and not flame.burning and flame.pos.distance_to(room.brazier) < 76.0:
				flame.light(world, 60.0)
			continue
		if room.kind == "boss":
			continue
		match room.task:
			VIGIL:
				_vigil(world, room)
			CANDLES:
				_candle_room(world, room)
			_:
				_kindle(world, room, room == here)


static func _kindle(world: World, room: Room, here: bool) -> void:
	var flame := world.flame
	if not (here and flame.burning and flame.state != Flame.FLYING and flame.pos.distance_to(room.brazier) < World.KINDLE_REACH):
		room.kindle = maxf(0.0, room.kindle - World.DT * 0.7)
		return
	if room.kindle == 0.0:
		world.emit("kindle", room.brazier)
	room.kindle += World.DT / (0.5 if room.kind == "start" else 1.6)
	if room.task == AMBUSH and not room.sprung and room.kindle > 0.6:
		_snatch(world, room)
	elif room.kindle >= 1.0:
		world.light_room(room)


# The dark tears the flame away, to the other end of the room, and rises.
static func _snatch(world: World, room: Room) -> void:
	room.sprung = true
	room.kindle = 0.0
	var best := room.brazier
	for i in 40:
		var p := world.some_tile(room)
		if world.dungeon.clear_line(room.brazier, p) and p.distance_to(room.brazier) > best.distance_to(room.brazier) and world.dungeon.soil_at(p) != Dungeon.WATER:
			best = p
	var flame := world.flame
	flame.state = Flame.FLYING
	flame.from = flame.pos
	flame.to = best
	flame.flight = 0.65
	flame.t = 0.0
	world.emit("snatch", room.brazier, {"room": room.id})
	wave(world, room, room.budget)


static func _vigil(world: World, room: Room) -> void:
	var flame := world.flame
	flame.nest = false
	if not nested(world, room):
		room.kindle = maxf(0.0, room.kindle - World.DT * 0.03)
		return
	flame.nest = true
	flame.pos = room.brazier + Vector2(0, 3)
	if not flame.burning:
		return
	if room.kindle == 0.0:
		world.emit("vigil", room.brazier)
	room.kindle += World.DT / VIGIL_TIME
	var waves := 3 if world.depth < 3 else 4
	if room.wave < waves and room.kindle > room.wave * 0.8 / waves:
		room.wave += 1
		wave(world, room, room.budget * (0.62 if world.depth < 3 else 0.55))
	if room.kindle >= 1.0:
		flame.nest = false
		world.light_room(room)


# Enemies step out of the dark, away from everyone.
static func wave(world: World, room: Room, budget: float) -> void:
	var kinds := Place.draw(world.rng, world.place, budget)
	kinds.append_array(Bond.hunters(world, budget / room.budget))
	for kind in kinds:
		if kind == "warden" and room.task == VIGIL:
			kind = "husk"
		var best := room.center()
		var far := -1.0
		for i in 14:
			var p := world.some_tile(room)
			var near := world.nearest(p)
			var gap := minf(330.0, near.pos.distance_to(p) if near != null else 330.0) + minf(200.0, p.distance_to(world.flame.pos)) * 0.4 + world.rng.randf() * 60.0
			if gap > far:
				far = gap
				best = p
		var foe := world.spawn(kind, best, room.id)
		foe.awake = true
		foe.go("chase")
		foe.t = -0.7
		world.emit("rise", best, {"kind": kind})


static func _candles(world: World) -> void:
	var flame := world.flame
	for candle in world.candles:
		var room: Room = world.dungeon.rooms[candle.room]
		if room.lit:
			candle.left = 0.0
			continue
		var was: float = candle.left
		candle.left = maxf(0.0, candle.left - World.DT)
		if was > 0.0 and candle.left == 0.0:
			world.emit("snuffed", candle.pos)
		if flame.burning and flame.pos.distance_to(candle.pos) < CANDLE_REACH and world.boss_minds_candles(room):
			candle.left = BELL_CANDLE_LIFE if room.kind == "boss" else CANDLE_LIFE
			if was == 0.0:
				world.emit("candle", candle.pos, {"n": burning(world, room.id)})


static func burning(world: World, room: int) -> int:
	return world.candles.filter(func(one: Dictionary) -> bool: return one.room == room and one.left > 0.0).size()


static func of_room(world: World, room: int) -> Array[Dictionary]:
	return world.candles.filter(func(one: Dictionary) -> bool: return one.room == room)


static func _candle_room(world: World, room: Room) -> void:
	var all := of_room(world, room.id)
	var now := burning(world, room.id)
	room.kindle = 0.0
	if now >= 2 and room.wave == 0 and world.depth > 1 or now >= 1 and room.wave == 0 and world.crowd > 1:
		room.wave = 1
		wave(world, room, room.budget * 0.5)
	if now == all.size():
		world.light_room(room)


# Side doors open for a price. Runs in a mirror too, so that a guest sees the seal melt; only the host opens it.
static func tolls(world: World) -> void:
	var flame := world.flame
	for i in world.dungeon.doors.size():
		var door := world.dungeon.doors[i]
		if not door.toll or door.open:
			continue
		var near: bool = world.dungeon.rooms[door.a].lit and flame.burning and flame.fuel > TOLL + 12.0 and flame.state in [Flame.HELD, Flame.LYING] \
			and flame.pos.distance_to(Dungeon.gate(door)) < 74.0
		door.warm = minf(1.0, door.warm + World.DT / TOLL_TIME) if near else maxf(0.0, door.warm - World.DT)
		if door.warm >= 1.0 and not world.mirror:
			flame.hurt(world, TOLL)
			world.open(i)
