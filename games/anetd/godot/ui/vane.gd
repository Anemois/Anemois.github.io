extends Control
## The wind now and the next one: an arrow each (longer when stronger) with its name.

var battle: Battle
var _turn := Vector2.ZERO
## Shortly after the last tower that missed got a better place.
var _solved := 0.0
var _late := 0
var _late_side := 0


func _init() -> void:
	custom_minimum_size = Vector2(506, 58)
	size = custom_minimum_size
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(delta: float) -> void:
	var late := battle.late(_side()).size()
	# only when the player did it, not when the wave changed
	_solved = 2.5 if late == 0 and _late > 0 and _late_side == _side() else _solved - delta
	_late = late
	_late_side = _side()
	_turn = battle.wind
	queue_redraw()


## Before a wave moves are for the wind that is coming now, in a fight for the next one.
func _side() -> int:
	return 0 if battle.phase == Battle.Phase.BREAK else 1


## "3 of 7 miss it"
func _verdict() -> String:
	var count := battle.towers.size()
	if _late > 0:
		return "your tower misses" if count == 1 else "%d of %d miss it" % [_late, count]
	return "every tower reaches it" if _solved > 0.0 and count > 1 else ""


func _draw() -> void:
	draw_style_box(Style.box(Look.PANEL, 16), Rect2(Vector2.ZERO, size))
	var turning := battle.phase == Battle.Phase.BREAK
	_one(0.0, "now", Wind.title(battle.wind_of(battle.wave)), _turn, Look.CREAM, Look.ACCENT)
	_one(254.0, "next", Wind.title(battle.wind_of(battle.wave + 1)), battle.wind_of(battle.wave + 1), Look.SOFT, Look.NEXT)
	draw_line(Vector2(252, 12), Vector2(252, 46), Color(1, 1, 1, 0.14), 1.0)
	if turning:
		draw_arc(Vector2(32, 29), 21, 0, TAU, 40, Color(Look.ACCENT, 0.8), 1.5, true)


func _one(x: float, head: String, text: String, wind: Vector2, ink: Color, color: Color) -> void:
	var center := Vector2(x + 32, 29)
	draw_circle(center, 20, Color(0, 0, 0, 0.25), true, -1.0, true)
	draw_arc(center, 20, 0, TAU, 40, Color(1, 1, 1, 0.16), 1.0, true)
	if wind.length() < 0.05:
		draw_circle(center, 4, color, true, -1.0, true)
	else:
		var way := wind.normalized()
		var side := way.orthogonal()
		var long := 8.0 + 8.0 * wind.length()
		var tip := center + way * long
		draw_line(center - way * long, tip - way * 5, color, 3.0, true)
		draw_colored_polygon([tip + way * 2, tip - way * 8 + side * 6, tip - way * 8 - side * 6], color)
	var font := get_theme_default_font()
	draw_string(font, Vector2(x + 60, 24), head, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color(Look.SOFT, 0.9))
	if (x > 0.0) == (_side() == 1):
		draw_string(font, Vector2(x + 98, 24), _verdict(), HORIZONTAL_ALIGNMENT_LEFT, 150, 15, color)
	draw_string(font, Vector2(x + 60, 45), text, HORIZONTAL_ALIGNMENT_LEFT, 186, 17, ink)
