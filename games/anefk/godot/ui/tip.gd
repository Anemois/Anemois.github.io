class_name Tip
extends Control
## The small panel over a tile that says what a buy does.

var title := ""
var lines: Array = []
var shown := 0.0


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE


## content: {title, lines}, or empty for none. over: the top middle of the tile it belongs to.
func update(content: Dictionary, over: Vector2, room: float, delta: float) -> void:
	shown = move_toward(shown, 0.0 if content.is_empty() else 1.0, delta * 7.0)
	if content:
		title = content.title
		lines = content.lines
		var wide := Style.bold().get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, 21).x
		for line: String in lines:
			wide = maxf(wide, Style.plain().get_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x)
		size = Vector2(wide + 36.0, 46.0 + lines.size() * 24.0)
		position = Vector2(clampf(over.x - size.x * 0.5, 12.0, room - size.x - 12.0), over.y - size.y - 12.0)
	modulate.a = shown
	visible = shown > 0.0
	queue_redraw()


func _draw() -> void:
	draw_style_box(Style.box(Color(0.018, 0.055, 0.075, 0.95), Color(Style.IVORY, 0.28)), Rect2(Vector2.ZERO, size))
	Style.text(self, Style.bold(), Vector2(18, 30), title, 21, Style.IVORY, HORIZONTAL_ALIGNMENT_LEFT, false)
	for i in lines.size():
		Style.text(self, Style.plain(), Vector2(18, 55 + i * 24.0), lines[i], 17, Style.DIM if i == 0 else Color("dbe0cf"), HORIZONTAL_ALIGNMENT_LEFT, false)
