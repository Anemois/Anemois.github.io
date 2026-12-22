class_name Amounts
extends Control
## How many to buy at once.

signal chosen(amount: int)

const CHOICES: Array[int] = [1, 10, 100, Pool.MAX]
const SIZE := Vector2(64, 124)

var amount := 1
var hovered := -1


func _init() -> void:
	size = SIZE
	mouse_default_cursor_shape = CURSOR_POINTING_HAND
	mouse_exited.connect(func() -> void:
		hovered = -1
		queue_redraw())


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouse:
		hovered = clampi(int(event.position.y / 31.0), 0, 3)
		queue_redraw()
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			amount = CHOICES[hovered]
			chosen.emit(amount)
		accept_event()


func _draw() -> void:
	draw_style_box(Style.box(Style.PANEL, Color(Style.DIM, 0.14)), Rect2(Vector2.ZERO, size))
	for i in 4:
		var on := CHOICES[i] == amount
		var row := Rect2(3, 2 + i * 30.0, size.x - 6, 30)
		if on or hovered == i:
			draw_style_box(Style.box(Color(Style.IVORY, 0.92 if on else 0.13), Color.TRANSPARENT, 11), row)
		var words := "max" if CHOICES[i] == Pool.MAX else "x%d" % CHOICES[i]
		Style.text(self, Style.bold(), Vector2(size.x * 0.5, row.position.y + 21), words, 17, Style.INK if on else Style.DIM, HORIZONTAL_ALIGNMENT_CENTER, false)
