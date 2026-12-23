class_name Husk
extends Foe
# Runs in the dark. In the light it covers its eyes and shuffles.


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
			if t > (0.52 if lit else 0.38):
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
	return Bond.EAGER if Bond.party(world) and Bond.bearer(world) == prey else 62.0


func blow(world: World) -> void:
	if state == "strike" and t < 0.12:
		world.claw(self, 62.0, 1.0, 1)
