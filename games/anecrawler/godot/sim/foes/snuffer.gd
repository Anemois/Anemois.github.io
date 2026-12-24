class_name Snuffer
extends Foe
# A cold moth. It wants the flame, not you, and drinks it while it sits on it. Into a flame that stands upright on the floor
# it flies and burns.

# from a hand, and from a flame that nobody holds
const DRINK := 3.5
const GULP := 8.0
# how long it flutters in a tall flame, and what it takes along
const SINGE := 0.3
const ASH := 1.0

var fed := 0.0


func _init() -> void:
	kind = "snuffer"
	hp = 3
	max_hp = 3
	radius = 11.0
	flies = true
	ember = 5.0


func mind(world: World, dt: float) -> void:
	var flame := world.flame
	var goal := flame.pos
	if not flame.burning:
		var prey := Bond.prey(world, pos)
		if prey == null:
			return
		goal = prey.pos + Vector2.from_angle(world.tick * 0.03 + id) * 120.0
	var gap := pos.distance_to(goal)
	match state:
		"chase":
			walk(world, goal, 128.0, dt)
			vel += vel.orthogonal() * sin(world.tick * 0.09 + id * 2.0) * 0.8
			if gap < 24.0 and flame.burning and flame.state != Flame.FLYING:
				go("drink")
				world.emit("telegraph", pos, {"kind": kind})
		"drink":
			vel = (goal + Vector2.from_angle(world.tick * 0.07 + id) * 16.0 - pos) * 9.0
			var sip := (DRINK if flame.state in [Flame.HELD, Flame.ORBIT] else GULP) * dt
			if too_hot(flame):
				if t > SINGE:
					flame.hurt(world, ASH)
					world.by_fire = true
					hurt(world, hp, Vector2.UP, 0.0, flame.holder)
					world.by_fire = false
				return
			flame.hurt(world, sip)
			fed += sip
			if gap > 60.0 or not flame.burning:
				go("chase")
		"reel":
			if t > 0.5:
				go("chase")


static func too_hot(flame: Flame) -> bool:
	return flame.state == Flame.LYING and flame.poise > 0 and not flame.nest and flame.loose < Loose.ALONE
