class_name Flora
extends Node2D
## What grows on the floor near the rim: weed first, anemones as the pool deepens.

class Plant:
	var turn := 0.0
	var far := 0.0
	var wide := 0.0
	var from := 0.0
	var info := Color.WHITE


var plants: Array[Plant] = []
var area := Rect2()
var drawn := -1.0


func _init() -> void:
	var look := ShaderMaterial.new()
	look.shader = preload("res://scene/pool/flora.gdshader")
	material = look
	var rng := RandomNumberGenerator.new()
	rng.seed = 5
	for i in 30:
		var plant := Plant.new()
		plant.turn = i * 2.39996 + rng.randf_range(-0.2, 0.2)
		plant.far = rng.randf_range(0.86, 1.06)
		var weed := i % 5 < 2
		plant.wide = rng.randf_range(58.0, 92.0) if weed else rng.randf_range(24.0, 50.0)
		plant.from = i * 0.036
		plant.info = Color(rng.randf(), rng.randf(), 1.0 if weed else 0.0, 1.0)
		plants.append(plant)


func show_open(open: float, water: Rect2) -> void:
	drawn = open
	area = water
	queue_redraw()


func _draw() -> void:
	for plant in plants:
		var grown := clampf((drawn + 0.13 - plant.from) * 6.0, 0.0, 1.0)
		if grown <= 0.0:
			continue
		var at := area.get_center() + Vector2.from_angle(plant.turn) * area.size * 0.5 * plant.far
		# the numbers stand in the upper left corner
		if at.x < 270.0 and at.y < 200.0:
			continue
		var info := plant.info
		info.a = 0.3 + 0.7 * grown
		draw_rect(Rect2(at.x - plant.wide, at.y - plant.wide, plant.wide * 2.0, plant.wide * 2.0), info)
