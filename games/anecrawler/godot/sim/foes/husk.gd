class_name Husk
extends Foe
# Runs in the dark. In the light it covers its eyes and shuffles, unless others push it on.

# with two more at its shoulders it dares the light
const DARING := 134.0
const SHOULDER := 84.0


func _init() -> void:
	kind = "husk"
	hp = 14
	max_hp = 14


func mind(world: World, dt: float) -> void:
	var prey := Bond.prey(world, pos)
	if prey == null:
		return
	var gap := pos.distance_to(prey.pos)
	match state:
		"chase":
			walk(world, prey.pos, _shuffle(world, prey) if lit else 158.0, dt)
			if gap < 56.0 and t > 0.0:
				strike = (prey.pos - pos).angle()
				face = strike
				go("windup")
				world.emit("telegraph", pos, {"kind": kind})
		"windup":
			if t > (0.52 if lit and not daring(world) else 0.38):
				push = Vector2.from_angle(strike) * 260.0
				go("strike")
				world.emit("claw", pos, {"angle": strike})
		"strike":
			blow(world)
			if t > 0.5:
				go("chase")
		"reel":
			if t > 0.38:
				go("chase")


# In a party they push through the light to get at whoever carries it.
func _shuffle(world: World, prey: Hero) -> float:
	if Bond.party(world) and Bond.bearer(world) == prey:
		return Bond.EAGER
	return DARING if daring(world) else 62.0


func daring(world: World) -> bool:
	var beside := 0
	for other in world.foes:
		beside += int(other != self and other.kind == kind and other.hp > 0 and other.pos.distance_squared_to(pos) < SHOULDER * SHOULDER)
	return beside >= 2


# They hold each other up: a quick blow hardly moves one, a heavy one or a burst throws them apart.
func wound(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy: bool) -> void:
	super(world, damage, dir, shove * (0.25 if not heavy and daring(world) else 1.0), by, heavy)


func blow(world: World) -> void:
	if state == "strike" and t < 0.12:
		world.claw(self, 62.0, 1.0, 1)
