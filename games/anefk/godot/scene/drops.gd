class_name Drops
extends Node2D
## The moondrops that lie on the water and wait for a hand.

const WIDE := 58.0

class Drop:
	var at := Vector2.ZERO
	var from := Vector2.ZERO
	var goal := Vector2.ZERO
	var age := 0.0
	var beat := 0.0


## one has washed in
signal landed(at: Vector2)

var all: Array[Drop] = []
var area := Rect2(100, 100, 1000, 500)
var rng := RandomNumberGenerator.new()


func _init() -> void:
	var look := ShaderMaterial.new()
	look.shader = preload("res://scene/drop.gdshader")
	material = look


## Drifts in from outside the rocks.
func add() -> void:
	var drop := Drop.new()
	var turn := rng.randf() * TAU
	for tries in 12:
		turn = rng.randf() * TAU
		drop.goal = area.get_center() + Vector2(cos(turn), sin(turn)) * area.size * 0.5 * rng.randf_range(0.3, 0.72)
		var free := true
		for other in all:
			free = free and other.goal.distance_to(drop.goal) > 130.0
		if free:
			break
	drop.from = area.get_center() + Vector2(cos(turn), sin(turn)) * area.size * 0.62
	drop.beat = rng.randf()
	all.append(drop)


func at(point: Vector2) -> int:
	for i in all.size():
		if all[i].age > 0.3 and all[i].at.distance_to(point) < WIDE:
			return i
	return -1


func advance(delta: float) -> void:
	for drop in all:
		var before := drop.age
		drop.age += delta
		drop.beat = fposmod(drop.beat + delta * 0.4, 1.0)
		var t := clampf(drop.age / 2.6, 0.0, 1.0)
		drop.at = drop.from.lerp(drop.goal, 1.0 - pow(1.0 - t, 3.0)) + Vector2(sin(drop.age * 0.7), cos(drop.age * 0.9)) * 7.0
		if before < 1.2 and drop.age >= 1.2:
			landed.emit(drop.at)
	if all:
		queue_redraw()


func _draw() -> void:
	for drop in all:
		var squash := 0.07 * sin(drop.age * 2.6) + 0.35 * exp(-drop.age * 1.3) * sin(drop.age * 9.0)
		var wide := WIDE * minf(1.0, drop.age * 1.5)
		draw_rect(Rect2(drop.at.x - wide * (1.0 + squash), drop.at.y - wide * (1.0 - squash), wide * 2.0 * (1.0 + squash), wide * 2.0 * (1.0 - squash)),
			Color(drop.beat, 0.0, 0.0, minf(1.0, drop.age * 2.0)))
