class_name Shade
extends Foe
# Only a pair of eyes in the dark, and nothing there to hit. It circles the edge of the light and lunges in.

const LUNGE := 610.0
# into the tall light of a flame that was set down: it falls short, and lies there to be struck
const TIRED := 390.0

var side := 1.0
var wait := 1.6


func _init() -> void:
	kind = "shade"
	hp = 9
	max_hp = 9
	radius = 13.0
	flies = true
	ember = 10.0


func mind(world: World, dt: float) -> void:
	var prey := Bond.prey(world, pos)
	if prey == null:
		Fallen.loom(world, self, dt)
		return
	match state:
		"chase":
			_circle(world, prey, dt)
			var gap := pos.distance_to(prey.pos)
			if t > wait and not _taken(world) and gap < 400.0 and world.dungeon.clear_line(pos, prey.pos):
				strike = (prey.pos - pos).angle()
				face = strike
				go("windup")
				world.emit("telegraph", pos, {"kind": kind})
		"windup":
			vel = Vector2.from_angle(strike) * -30.0
			if t < 0.34:
				strike = (prey.pos - pos).angle()
			face = strike
			if t > 0.52:
				go("strike")
				world.emit("lunge", pos, {"angle": strike})
		"strike":
			vel = Vector2.from_angle(strike) * (TIRED if lit and world.flame.poise > 0 and world.flame.loose < Loose.ALONE else LUNGE)
			blow(world)
			if t > 0.62 or world.dungeon.is_wall(pos + vel.normalized() * 24.0):
				go("spent")
		"spent":
			# out of breath: the moment to hit it, if there is light
			if t > 0.95:
				wait = world.rng.randf_range(1.0, 2.0)
				side = -side
				go("chase")
		"reel":
			if t > 0.45:
				go("chase")


func blow(world: World) -> void:
	if state == "strike":
		world.claw(self, 26.0, 3.2, 1)


# One lunge at a time, so that each can be seen coming. Two at once in a party.
func _taken(world: World) -> bool:
	var others := 0
	for other in world.foes:
		others += int(other != self and other.kind == kind and other.state == "windup")
	return others >= (2 if Bond.party(world) else 1)


func _circle(world: World, prey: Hero, dt: float) -> void:
	var flame := world.flame
	var hub := prey.pos
	var ring := 170.0
	if flame.burning and flame.pos.distance_to(prey.pos) < flame.radius():
		hub = flame.pos
		ring = flame.radius() + 22.0
	var angle := (pos - hub).angle() + side * 0.5
	var goal := hub + Vector2.from_angle(angle) * ring
	if world.dungeon.is_wall(goal):
		# no room there: come in from the other way
		goal = hub + Vector2.from_angle(angle + side * 1.1) * minf(ring, 210.0)
		if world.dungeon.is_wall(goal) and int(t * 2.0) % 2 == 0:
			goal = world.dungeon.toward(pos, prey.pos)
	walk(world, goal, 185.0 if not lit else 120.0, dt)
	face = (prey.pos - pos).angle()


func hurt(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy := false) -> bool:
	if not world.is_lit(pos):
		world.emit("smoke", pos, {"angle": dir.angle()})
		return false
	return super(world, damage, dir, shove, by, heavy)
