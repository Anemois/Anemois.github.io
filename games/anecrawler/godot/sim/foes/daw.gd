class_name Daw
extends Foe
# A thief. It hurts nobody and keeps out of the light, watching. A flame that lies loose it cries at, dives for and
# carries off to the far end of the room, to eat it there. Any blow makes it let go.

const FLY := 178.0
const DIVE := 460.0
const CRY := 0.62
# a flame that was set down with care is harder to pull loose
const CRY_STEADY := 0.95
const EAT := 5.0
# how far above the floor it carries the flame
const HIGH := 30.0

var nest := Vector2.ZERO
var side := 1.0
# until it dares again
var shy := 0.0
# how long it has got no nearer in a dive
var _hangs := 0.0


func _init() -> void:
	kind = "daw"
	hp = 16
	max_hp = 16
	radius = 13.0
	flies = true
	ember = 2.0


func mind(world: World, dt: float) -> void:
	var flame := world.flame
	shy = maxf(0.0, shy - dt)
	if world.dungeon.rooms[room].lit and state != "flee":
		_let_go(world)
		go("flee")
		world.emit("flee", pos)
	match state:
		"chase":
			_watch(world, dt)
			if shy <= 0.0 and t > 0.4 and _loose(world):
				go("cry")
				world.emit("cry", pos, {"foe": id})
		"cry":
			vel = Vector2.ZERO
			face = (flame.pos - pos).angle()
			strike = face
			if not _loose(world):
				go("chase")
			elif t > (CRY_STEADY if flame.poise > 0 else CRY):
				go("dive")
				_hangs = 0.0
				world.emit("dive", pos, {"angle": face})
		"dive":
			face = (flame.pos - pos).angle()
			strike = face
			vel = _way_to(world, flame.pos) * minf(DIVE, 150.0 + 900.0 * t)
			# against rock it gives up at once
			_hangs = _hangs + dt if world.dungeon.slide(pos, vel * dt, radius, true).distance_to(pos) < vel.length() * dt * 0.4 else 0.0
			if not _loose(world) or t > 2.0 or _hangs > 0.15:
				shy = 0.6
				go("chase")
			elif pos.distance_to(flame.pos) < 20.0:
				_steal(world)
		"carry":
			walk(world, nest, FLY, dt)
			if pos.distance_to(nest) < 26.0 or t > 6.0:
				go("brood")
		"brood":
			flame.hurt(world, EAT * dt)
			if not flame.burning:
				_let_go(world)
				go("chase")
		"reel":
			if t > 0.6:
				shy = 1.0
				go("chase")
		"flee":
			vel = Vector2.from_angle(-PI * 0.5) * 60.0
			if t > 0.9:
				hp = 0


# Straight at it, or round the rock in between.
func _way_to(world: World, goal: Vector2) -> Vector2:
	return pos.direction_to(goal if world.dungeon.clear_line(pos, goal) else world.dungeon.toward(pos, goal))


# Somewhere on the edge of the light, never close to anyone.
func _watch(world: World, dt: float) -> void:
	var prey := world.nearest(pos)
	if prey == null:
		return
	var hub := world.flame.pos
	var far := maxf(world.flame.radius() + 26.0, 150.0)
	var goal := home(world, hub + Vector2.from_angle((pos - hub).angle() + side * 0.35) * far)
	if goal.distance_to(pos) < 18.0:
		side = -side
	walk(world, goal, 150.0 if lit or pos.distance_to(prey.pos) < 120.0 else 70.0, dt)
	face = (hub - pos).angle()


# Can it be taken? Not out of a hand, not out of a bowl, not from another daw.
func _loose(world: World) -> bool:
	var flame := world.flame
	var where := world.dungeon.room_at(flame.pos)
	return flame.state == Flame.LYING and flame.burning and not flame.nest and flame.thief < 0 and where != null and where.id == room


func _steal(world: World) -> void:
	var flame := world.flame
	flame.thief = id
	flame.poise = 0
	nest = _far_end(world)
	go("carry")
	world.emit("steal", pos, {"foe": id})


# The place in the room that is furthest from everybody.
func _far_end(world: World) -> Vector2:
	var best := pos
	var most := -1.0
	var here := world.dungeon.rooms[room]
	for y in range(here.rect.position.y + 1, here.rect.end.y - 1, 2):
		for x in range(here.rect.position.x + 1, here.rect.end.x - 1, 2):
			var p := (Vector2(x, y) + Vector2(0.5, 0.5)) * Dungeon.TILE
			if world.dungeon.is_solid(p) or world.dungeon.soil_at(p) == Dungeon.WATER:
				continue
			var near := world.nearest(p)
			var gap := (near.pos if near != null else pos).distance_to(p) + (0.0 if world.dungeon.clear_line(pos, p) else -120.0)
			if gap > most:
				most = gap
				best = p
	return best


func _let_go(world: World) -> void:
	if world.flame.thief == id:
		world.flame.fall(world)


func wound(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy: bool) -> void:
	if not world.mirror:
		_let_go(world)
	super(world, damage, dir, shove, by, heavy)
	if not world.mirror and hp > 0:
		go("reel")


func wake_alone(world: World) -> void:
	super(world)
	if world.flame.thief == id:
		world.flame.fall(world)
