class_name Eddy
extends ColorRect
## The Pool's wonder: a whirl in the water that motes drift into and circle in, ready to be caught together.

var look := Textures.shaded(preload("res://scene/pool/eddy.gdshader"))
var level := 0
var middle := Vector2.ZERO
var shown := 0.0


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	material = look


## Between the moon and the hole, wandering a little.
func advance(delta: float, area: Rect2, now: int) -> void:
	level = now
	visible = level > 0
	if level == 0:
		return
	shown = move_toward(shown, 1.0, delta * 0.5)
	var time := Time.get_ticks_msec() * 0.001
	middle = area.position + area.size * Vector2(0.73, 0.74) + Vector2(sin(time * 0.13), cos(time * 0.17)) * area.size * 0.03
	size = Vector2.ONE * reach() * 2.1 * (0.6 + 0.4 * shown)
	position = middle - size * 0.5
	look.set_shader_parameter("strength", shown * (0.75 if level == 1 else 0.95))
	look.set_shader_parameter("arms", 3.0 if level == 1 else 4.0)


func reach() -> float:
	return Balance.EDDY_REACH[level]
