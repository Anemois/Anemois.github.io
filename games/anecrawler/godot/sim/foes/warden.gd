class_name Warden
extends Foe
# Stone while light falls on it. It walks, and can be broken, only in the dark.

const REACH := 88.0

var spot := Vector2.ZERO


func _init() -> void:
	kind = "warden"
	hp = 26
	max_hp = 26
	radius = 21.0
	weight = 0.25
	ember = 18.0


func mind(world: World, dt: float) -> void:
	var prey := world.nearest(pos)
	if lit:
		if state != "stone":
			go("stone")
			world.emit("petrify", pos)
		return
	if prey == null:
		return
	match state:
		"stone":
			if t > 0.25:
				go("chase")
				world.emit("unstone", pos)
		"chase":
			walk(world, prey.pos, 96.0, dt)
			if pos.distance_to(prey.pos) < 86.0 and t > 0.3:
				strike = (prey.pos - pos).angle()
				face = strike
				spot = pos + Vector2.from_angle(strike) * 52.0
				go("windup")
				world.emit("telegraph", pos, {"kind": kind})
		"windup":
			if t > 0.8:
				go("strike")
				world.emit("slam", spot)
				for hero in world.heroes:
					if hero.pos.distance_to(spot) < REACH:
						hero.hurt(world, 1, spot.direction_to(hero.pos), kind)
		"strike":
			if t > 0.85:
				go("chase")
		"reel":
			go("chase")


func stagger() -> void:
	pass


func hurt(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy := false) -> bool:
	if world.is_lit(pos):
		world.emit("clang", pos, {"angle": dir.angle()})
		return false
	return super(world, damage, dir, shove, by, heavy)
