class_name Tile
extends Control
## The base of everything on the shelf: hover, press, and holding it down to repeat.

signal tapped

const REPEAT_AFTER := 0.45
const REPEAT_EVERY := 0.11

var hover := false
var down := false
var repeats := false
var wait := 0.0
## 0 to 1 after a buy, fades
var pulse := 0.0
## 0 to 1, slides towards hover
var warmth := 0.0


func _init() -> void:
	mouse_default_cursor_shape = CURSOR_POINTING_HAND
	mouse_entered.connect(func() -> void: hover = true)
	mouse_exited.connect(func() -> void:
		hover = false
		down = false)


## On the shelf or out of sight. A hidden tile forgets the pointer.
func put_out(on: bool) -> void:
	visible = on
	set_process(on)
	if not on:
		hover = false
		down = false
	pulse = 0.6


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		down = event.pressed
		wait = REPEAT_AFTER
		if down:
			tapped.emit()
		accept_event()


func _process(delta: float) -> void:
	pulse = maxf(0.0, pulse - delta * 2.4)
	warmth = move_toward(warmth, 1.0 if hover else 0.0, delta * 7.0)
	if down and repeats:
		wait -= delta
		if wait <= 0.0:
			wait = REPEAT_EVERY
			tapped.emit()
	queue_redraw()


## The tile's background. ready: it can be bought.
func back(ready: bool, hue: Color, urgent := 0.0) -> void:
	var fill := Style.PANEL.lerp(Color(hue.darkened(0.72), 0.90), (0.42 if ready else 0.0) + warmth * 0.30 + pulse * 0.5)
	var line := Color(hue, (0.62 if ready else 0.14) + warmth * 0.3 + urgent * 0.4)
	var box := Style.box(fill, line, 14, 2 if ready else 1)
	draw_style_box(box, Rect2(Vector2.ZERO, size).grow(-1.5 if down else 0.0))
