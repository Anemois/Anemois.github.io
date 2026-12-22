class_name Mute
extends Tile
## The sound button in the corner.

var sounds: Sounds


func _init(with: Sounds) -> void:
	super()
	sounds = with
	size = Vector2(44, 44)


func _draw() -> void:
	draw_style_box(Style.box(Color(Style.PANEL, 0.45 + warmth * 0.4), Color(Style.IVORY, 0.14 + warmth * 0.3), 22), Rect2(Vector2.ZERO, size))
	var ink := Color(Style.IVORY, 0.6 + warmth * 0.4)
	draw_colored_polygon(PackedVector2Array([Vector2(12, 18), Vector2(17, 18), Vector2(23, 12), Vector2(23, 32), Vector2(17, 26), Vector2(12, 26)]), ink)
	if sounds.muted:
		draw_line(Vector2(27, 18), Vector2(34, 26), ink, 2.0, true)
		draw_line(Vector2(34, 18), Vector2(27, 26), ink, 2.0, true)
	else:
		draw_arc(Vector2(23, 22), 6.0, -0.9, 0.9, 10, ink, 2.0, true)
		draw_arc(Vector2(23, 22), 11.0, -0.9, 0.9, 14, ink, 2.0, true)
