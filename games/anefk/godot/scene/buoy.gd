class_name Buoy
extends Node2D
## The floating lantern that gathers motes by itself. The rules count them by the clock; this shows them as a
## swarm that grows around it.

var at := Vector2.ZERO
var motes := 0.0
var tint := Color.WHITE
var time := 0.0
## 0 to 1 after it was emptied, fades
var pulse := 0.0


func _init() -> void:
	visible = false


func advance(delta: float, area: Rect2, amount: float) -> void:
	time += delta
	pulse = maxf(0.0, pulse - delta * 1.5)
	motes = amount
	at = area.position + area.size * Vector2(0.29, 0.40) + Vector2(sin(time * 0.31) * 16.0, cos(time * 0.43) * 9.0)
	queue_redraw()


func has_point(point: Vector2) -> bool:
	return visible and motes >= 1.0 and at.distance_to(point) < 46.0 + motes * 0.5


## Where its motes are right now: a sunflower that turns.
func places() -> PackedVector2Array:
	var all := PackedVector2Array()
	for i in int(motes):
		all.append(at + Vector2.from_angle(i * 2.4 + time * 0.5) * (20.0 + 6.2 * sqrt(i)) * Vector2(1.0, 0.92))
	return all


func _draw() -> void:
	var full := motes / Balance.BUOY_MOST
	var beat := 0.85 + 0.15 * sin(time * (2.0 + 2.0 * full))
	var wide := 56.0 + 60.0 * full + 40.0 * pulse
	draw_texture_rect(Textures.glow, Rect2(at - Vector2.ONE * wide, Vector2.ONE * wide * 2.0), false, Color(1.0, 0.86, 0.52, (0.30 + 0.35 * full) * beat))
	for spot in places():
		draw_texture_rect(Textures.glow, Rect2(spot - Vector2(11, 11), Vector2(22, 22)), false, Color(tint, 0.85))
		draw_circle(spot, 1.9, Color(1.0, 1.0, 0.88, 0.95))
	# seen from above: a paper lantern on a round float
	draw_circle(at + Vector2(3, 5), 17.0, Color(0.0, 0.02, 0.04, 0.35), true, -1.0, true)
	draw_circle(at, 16.0, Color("7a4a2c"), true, -1.0, true)
	draw_arc(at, 16.0, 0.0, TAU, 40, Color("c98a52"), 2.0, true)
	draw_circle(at, 11.5, Color("ffc86a").lerp(Color.WHITE, 0.25 * beat + 0.5 * pulse), true, -1.0, true)
	for i in 6:
		var way := Vector2.from_angle(i * TAU / 6.0 + time * 0.12)
		draw_line(at + way * 4.0, at + way * 11.5, Color("a5602e", 0.7), 1.3, true)
	draw_circle(at, 4.0, Color("fff6da"), true, -1.0, true)
	if full >= 1.0:
		draw_arc(at, 62.0 + 4.0 * sin(time * 3.0), 0.0, TAU, 48, Color(1.0, 0.86, 0.52, 0.55 * beat), 1.6, true)
