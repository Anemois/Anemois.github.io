extends Node2D
## The three ships that wait below the harbour until the player has chosen a course.

const PLACE := Vector2(1146, 524)

var battle: Battle
## 0: gone, 1: moored. It comes in from the left, and leaves with the wind.
var there := 0.0
var _time := 0.0


func update(delta: float) -> void:
	_time += delta
	there = move_toward(there, 0.0 if battle.ships.is_empty() else 1.0, delta / 1.8)
	visible = there > 0.0
	if visible:
		queue_redraw()


func _draw() -> void:
	if battle == null:
		return
	var come := 1.0 - pow(1.0 - there, 3.0)
	var leaving := battle.ships.is_empty()
	var at := PLACE + Vector2((1.0 - come) * (260.0 if leaving else -150.0), (1.0 - come) * (-70.0 if leaving else 130.0))
	at.y += sin(_time * 1.4) * 3.0
	# two smaller ones behind, further out
	_ship(at + Vector2(-46, -36 + 2.0 * sin(_time * 1.1 + 2.0)), 0.55, Look.ACCENT, come)
	_ship(at + Vector2(-58, 26 + 2.0 * sin(_time * 1.2 + 4.0)), 0.62, Look.ICE, come)
	_ship(at, 0.95, Look.ROSE, come)
	# the rope to the rock
	if there >= 1.0:
		draw_set_transform(at)
		draw_polyline([Vector2(22, 12), Vector2(34, 6), Vector2(46, -26)], Color(Look.WOOD_LIGHT, 0.9), 1.6, true)
	draw_set_transform(Vector2.ZERO)


func _ship(at: Vector2, big: float, color: Color, come: float) -> void:
	draw_set_transform(at, sin(_time * 0.9 + at.x) * 0.03, Vector2.ONE * big)
	var ink := Color(Look.INK, come)
	for sail: Array in [[-4.0, 1.0, Color("fff0da")], [20.0, 0.66, color]]:
		var x: float = sail[0]
		var tall: float = 46.0 * sail[1]
		var full := 13.0 + 2.0 * sin(_time * 2.0 + x)
		draw_line(Vector2(x, 6), Vector2(x, 2 - tall - 6), ink, 3.6, true)
		draw_line(Vector2(x, 6), Vector2(x, 2 - tall - 5), Color(Look.WOOD_LIGHT, come), 1.8, true)
		var shape: PackedVector2Array = [Vector2(x - 1, -tall), Vector2(x - full, -tall * 0.62), Vector2(x - full - 3, -tall * 0.3), Vector2(x - full + 1, -2), Vector2(x - 1, -4)]
		draw_colored_polygon(shape, Color(sail[2], come))
		shape.append(shape[0])
		draw_polyline(shape, ink, 1.6, true)
	var hull: PackedVector2Array = [Vector2(-32, 4), Vector2(34, 4), Vector2(27, 18), Vector2(12, 24), Vector2(-14, 24), Vector2(-26, 17)]
	draw_colored_polygon(hull, Color(Look.WOOD, come))
	draw_line(Vector2(-31, 6), Vector2(33, 6), Color(Look.WOOD_LIGHT, come), 3.0, true)
	hull.append(hull[0])
	draw_polyline(hull, ink, 1.8, true)
	for x: float in [-12.0, 2.0, 16.0]:
		draw_circle(Vector2(x, 14), 2.6, Color("ffd684", come), true, -1.0, true)
