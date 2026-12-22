class_name Foe
extends RefCounted
# What all enemies share. Each kind has its own file in foes/ with its mind().

var id := 0
var kind := ""
var pos := Vector2.ZERO
var vel := Vector2.ZERO
var push := Vector2.ZERO
var face := 0.0
var hp := 1
var max_hp := 1
var radius := 14.0
var room := 0
var awake := false
var lit := false
var state := "idle"
var t := 0.0
var flash := 0.0
# the direction an attack was aimed in
var strike := 0.0
var flies := false
# how strongly it can be shoved
var weight := 1.0
var ember := 8.0
var way_t := 0.0
var way_to := Vector2.ZERO


func go(next: String) -> void:
	state = next
	t = 0.0


func step(world: World, dt: float) -> void:
	t += dt
	flash = maxf(0.0, flash - dt)
	push = push.move_toward(Vector2.ZERO, 1700.0 * dt)
	if (world.tick + id) % 3 == 0:
		lit = world.is_lit(pos)
	if not awake:
		_sleep(world)
		return
	vel = Vector2.ZERO
	mind(world, dt)
	pos = world.dungeon.slide(pos, (vel + push) * dt, radius, flies)


func mind(_world: World, _dt: float) -> void:
	pass


func _sleep(world: World) -> void:
	for hero in world.heroes:
		var here := world.dungeon.room_at(hero.pos)
		if (here != null and here.id == room) or hero.pos.distance_to(pos) < 200.0:
			awake = true
			go("chase")
			t = -world.rng.randf_range(0.0, 0.5)
			world.emit("wake", pos, {"kind": kind})
			return


# Walks to a point, around walls when it can't see it.
func walk(world: World, goal: Vector2, speed: float, dt: float) -> void:
	way_t -= dt
	if way_t <= 0.0:
		way_t = 0.25
		way_to = goal if flies or world.dungeon.clear_line(pos, goal) else world.dungeon.toward(pos, goal)
	if world.dungeon.clear_line(pos, goal):
		way_to = goal
	var dir := pos.direction_to(way_to)
	vel = dir * speed
	if speed > 0.0:
		face = rotate_toward(face, dir.angle(), 9.0 * dt)
	for other in world.foes:
		if other != self and other.pos.distance_to(pos) < radius + other.radius:
			vel += other.pos.direction_to(pos) * 60.0


# Returns true when the blow did something.
func hurt(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy := false) -> bool:
	if hp <= 0:
		return false
	awake = true
	hp -= damage
	flash = 0.12
	push = dir * shove * weight
	world.emit("hit", pos, {"angle": dir.angle(), "heavy": heavy, "kind": kind, "n": damage, "by": by})
	if hp <= 0:
		world.kill(self, dir)
	elif heavy:
		stagger()
	return true


func stagger() -> void:
	go("reel")
