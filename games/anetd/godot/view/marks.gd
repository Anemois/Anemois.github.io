class_name Marks
extends RefCounted
## Small signs drawn by several views.


## A dart that is crossed out: hits that glance off.
static func crossed_dart(on: CanvasItem, at: Vector2, size: float, ink: Color) -> void:
	var way := Vector2(1, -1) * 0.72 * size
	var tip := at + way
	on.draw_line(at - way, tip - way * 0.25, ink, 1.8, true)
	on.draw_colored_polygon([tip + way * 0.12, tip - Vector2(size * 0.72, 0), tip + Vector2(0, size * 0.72)], ink)
	var side := Vector2(1, 1) * 0.72 * size
	on.draw_line(at - side, at + side, ink, 1.8, true)
