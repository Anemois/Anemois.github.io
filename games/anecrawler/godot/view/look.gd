class_name Look
extends RefCounted
# How the light falls on one figure right now.

var level := 0.0
# where its rim is drawn: towards the light
var side := Vector2(0, -1.5)
# of a hero's blade, see actors.gd
var heat := 0.0


func follow(stage: Stage, p: Vector2, lit: bool, dt: float) -> void:
	var goal := 0.0
	var dir := Vector2.UP
	var world := stage.world
	if lit:
		goal = 0.62
		var room := world.dungeon.room_at(p)
		if room != null and room.lit:
			dir = p.direction_to(room.brazier)
		var gap := p.distance_to(world.flame.pos)
		var reach := world.flame.radius()
		if gap < reach:
			goal = maxf(goal, 1.0 - 0.6 * gap / reach)
			dir = p.direction_to(world.flame.pos)
	level = move_toward(level, goal, dt * 5.0)
	side = side.lerp(dir * 3.0, minf(1.0, dt * 14.0))


func rim() -> Color:
	return (Art.COLD * 0.42).lerp(Color(1.0, 0.68, 0.36), level)


func body(tint := Color(0.23, 0.13, 0.09)) -> Color:
	return Art.INK.lerp(tint, level * 0.3)
