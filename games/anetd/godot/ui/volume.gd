extends Control
## The volume, 0 to 100: a speaker that mutes and a slider. The whole box can be grabbed.

## done: let go, so this is the value to keep.
signal changed(value: int, done: bool)
signal muted

const SPEAKER := 38.0
const FROM := 48.0
const TO := 122.0
const NOTCH := 5

var value := 0
var _dragged := false
## Pressed on the speaker: a mute, unless the mouse moves away and drags.
var _pressed_at := -1.0
## The number stays for a moment after the last change.
var _number_left := 0.0
var _wheel_left := 0.0
var _wheel_at := 0
var _box := Style.box(Look.PANEL, 12)
var _box_number := Style.box(Color(Look.PANEL, 1.0), 12, Color(1, 1, 1, 0.3))
var _box_lit := Style.box(Look.PANEL.lightened(0.12), 12, Color(1, 1, 1, 0.3))


func _ready() -> void:
	custom_minimum_size = Vector2(136, 44)
	mouse_entered.connect(queue_redraw)
	mouse_exited.connect(queue_redraw)


## Up to the edges of the screen, so that nobody has to aim.
func _has_point(point: Vector2) -> bool:
	return Rect2(Vector2.ZERO, size).grow_individual(4, 18, 14, 8).has_point(point)


func show_value(now: int) -> void:
	value = now
	queue_redraw()


func _process(delta: float) -> void:
	if _wheel_left > 0.0:
		_wheel_left -= delta
		if _wheel_left <= 0.0:
			changed.emit(value, true)
	if _number_left > 0.0 and not _dragged:
		_number_left -= delta
		z_index = int(_number_left > 0.0)
		queue_redraw()


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton:
		if event.button_index == MOUSE_BUTTON_LEFT:
			if not event.pressed:
				_let_go()
			elif event.position.x < SPEAKER:
				_pressed_at = maxf(event.position.x, 0.0)
			else:
				_dragged = true
				_drag_to(event.position.x)
		elif event.pressed and event.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
			_nudge(NOTCH if event.button_index == MOUSE_BUTTON_WHEEL_UP else -NOTCH)
	elif event is InputEventMouseMotion:
		if _pressed_at >= 0.0 and absf(event.position.x - _pressed_at) > 10.0:
			_pressed_at = -1.0
			_dragged = true
		if _dragged:
			_drag_to(event.position.x)
	accept_event()


func _let_go() -> void:
	if _dragged:
		_dragged = false
		changed.emit(value, true)
	elif _pressed_at >= 0.0:
		_pressed_at = -1.0
		muted.emit()
	queue_redraw()


func _drag_to(x: float) -> void:
	_set_value(roundi(clampf(inverse_lerp(FROM, TO, x), 0.0, 1.0) * 100.0))


## A touchpad sends a whole swarm of wheel events: not all of them count.
func _nudge(by: int) -> void:
	var now := Time.get_ticks_msec()
	if now - _wheel_at < 40:
		return
	_wheel_at = now
	_wheel_left = 0.4
	_set_value(clampi(value + by, 0, 100))


func _set_value(now: int) -> void:
	_number_left = 1.0
	# over the button below it
	z_index = 1
	queue_redraw()
	if now != value:
		value = now
		changed.emit(value, false)


func _draw() -> void:
	var lit := _dragged or Rect2(Vector2.ZERO, size).has_point(get_local_mouse_position())
	draw_style_box(_box_lit if lit else _box, Rect2(Vector2.ZERO, size))
	_draw_speaker(Vector2(21, size.y / 2.0))
	var left := Vector2(FROM, size.y / 2.0)
	var right := Vector2(TO, left.y)
	var knob := left.lerp(right, value / 100.0)
	_draw_line(left, right, Color(1, 1, 1, 0.2))
	if value > 0:
		_draw_line(left, knob, Look.ACCENT)
	draw_circle(knob, 11.0 if _dragged else 9.0, Look.CREAM if value > 0 else Look.SOFT, true, -1.0, true)
	if _number_left > 0.0:
		_draw_number(knob.x)


func _draw_line(from: Vector2, to: Vector2, color: Color) -> void:
	var bar := StyleBoxFlat.new()
	bar.bg_color = color
	bar.set_corner_radius_all(3)
	draw_style_box(bar, Rect2(from - Vector2(3, 3), to - from + Vector2(6, 6)))


## With more waves the louder it is, and a cross when it is silent.
func _draw_speaker(at: Vector2) -> void:
	var color := Look.CREAM if value > 0 else Look.SOFT
	draw_colored_polygon([at + Vector2(-11, -4), at + Vector2(-6, -4), at + Vector2(1, -10), at + Vector2(1, 10),
		at + Vector2(-6, 4), at + Vector2(-11, 4)], color)
	if value == 0:
		draw_line(at + Vector2(5, -5), at + Vector2(14, 5), Look.BAD, 3.0, true)
		draw_line(at + Vector2(5, 5), at + Vector2(14, -5), Look.BAD, 3.0, true)
		return
	for i in 1 + int(value > 20) + int(value > 60):
		draw_arc(at + Vector2(1, 0), 5.0 + 4.0 * i, -0.8, 0.8, 10, color, 2.2, true)


func _draw_number(x: float) -> void:
	var font := get_theme_default_font()
	var text := str(value)
	var wide := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, 24).x
	var box := Rect2(minf(x - wide / 2.0 - 11.0, size.x - wide - 22.0), size.y + 6.0, wide + 22.0, 36.0)
	draw_style_box(_box_number, box)
	draw_string(font, box.position + Vector2(11, 27), text, HORIZONTAL_ALIGNMENT_LEFT, -1, 24, Look.CREAM)
