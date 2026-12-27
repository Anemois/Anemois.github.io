class_name Bell
extends Foe
# A boss that hangs in the middle of its room and never moves. While all four candles burn it cracks open. It answers with
# rings of cold that have one gap, and blows out candles that nobody guards with the flame.

const OPEN_TIME := 6.5
const REACH := 128.0
const GUARD := 130.0
const SNUFF_TIME := 1.7
const RING_REST := 0.95
const GAP := 0.55

var tolls := 0
var gap := 0.0
var turn := 1.0
var spot := Vector2.ZERO
var last := ""
var called := 0
var depth := 1


func _init() -> void:
	kind = "bell"
	radius = 36.0
	weight = 0.0
	ember = 60.0
	scale_to(1)


func scale_to(floor_depth: int) -> void:
	depth = floor_depth
	max_hp = 84 + 44 * (depth - 1)
	hp = max_hp


func open() -> bool:
	return state == "open"


func mind(world: World, _dt: float) -> void:
	var mine := Tasks.of_room(world, room)
	var lights := Tasks.burning(world, room)
	if state != "open" and lights == mine.size():
		go("open")
		world.rings.clear()
		world.emit("break", pos)
		return
	match state:
		"chase":
			if t > (1.9 if depth == 1 else (1.5 if hp * 2 > max_hp else 1.0)):
				_choose(world, mine, lights)
		"slam":
			if t > 0.9:
				go("strike")
				world.emit("slam", pos)
				blow(world)
		"strike":
			blow(world)
			if t > 0.6:
				go("chase")
		"toll":
			if t > 0.8:
				world.ring(pos, gap, GAP + (0.15 if depth == 1 else 0.0))
				tolls -= 1
				gap += turn * 0.75
				if tolls <= 0:
					go("chase")
				else:
					t = 0.8 - RING_REST
		"snuff":
			if t > SNUFF_TIME:
				_blow_out(world, mine)
				go("chase")
		"open":
			if t > OPEN_TIME:
				for candle in mine:
					candle.left = 0.0
				world.emit("mend", pos)
				last = ""
				go("chase")
				_call(world)


func _choose(world: World, mine: Array[Dictionary], lights: int) -> void:
	var prey := Bond.prey(world, pos)
	if prey == null:
		return
	if pos.distance_to(prey.pos) < REACH and last != "slam":
		last = "slam"
		go("slam")
	elif lights >= 2 and last != "snuff":
		last = "snuff"
		var best := {}
		for candle in mine:
			if candle.left > 0.0 and candle.pos.distance_to(world.flame.pos) > GUARD and (best.is_empty() or candle.left < best.left):
				best = candle
		if best.is_empty():
			return
		spot = best.pos
		go("snuff")
	else:
		last = "toll"
		tolls = 1 + int(hp * 3 < max_hp * 2) + int(hp * 3 < max_hp or depth > 1)
		turn = -turn
		gap = (prey.pos - pos).angle() + turn * 0.8
		go("toll")
	world.emit("telegraph", pos, {"kind": kind})


func _blow_out(world: World, mine: Array[Dictionary]) -> void:
	world.emit("chill", pos, {"angle": (spot - pos).angle(), "r": pos.distance_to(spot)})
	for candle in mine:
		if candle.pos.distance_to(spot) < 8.0 and not (world.flame.burning and world.flame.pos.distance_to(spot) < GUARD):
			candle.left = 0.0
			world.emit("snuffed", spot)


func _call(world: World) -> void:
	if world.foes.size() > 3 + world.crowd:
		return
	called += 1
	Tasks.rise(world, world.dungeon.rooms[room], Packs.foes(Packs.WATCH, 1.0 + 0.6 * depth + 0.8 * (world.crowd - 1)))
	world.emit("call", pos)


func wound(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy: bool) -> void:
	var before := hp
	super(world, damage, dir, shove, by, heavy)
	bleed(world, before, 9.0)


func blow(world: World) -> void:
	if state != "strike" or t > 0.05:
		return
	for hero in world.here:
		if hero.pos.distance_to(pos) < REACH:
			hero.hurt(world, 1, pos.direction_to(hero.pos), kind)


func extra() -> Array:
	return [roundi(gap * 100.0), roundi(spot.x), roundi(spot.y)]


func set_extra(row: Array) -> void:
	gap = row[0] * 0.01
	spot = Vector2(row[1], row[2])


func wake_alone(world: World) -> void:
	super(world)
	depth = world.depth


func can_stagger() -> bool:
	return false


func hurt(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy := false) -> bool:
	if state != "open":
		world.emit("clang", pos, {"angle": dir.angle()})
		return false
	return super(world, damage, dir, shove, by, heavy)
