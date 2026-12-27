class_name Tip
extends Control
## The small panel that says what a buy does. It stands beside the shelf, over the stones in the corner, where it never
## covers water one can catch in.

const EDGE := 10.0
const WIDEST := 270.0
const TEXT := 15
const LINE := 18.0

var title := ""
## how much a title of more than one line pushes the rest down
var lower := 0.0
var lines: Array[String] = []
var shown := 0.0


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE


## content: {title, lines}, or empty for none. right: beside the right end of the shelf. shelf: its place on the screen.
func update(content: Dictionary, right: bool, shelf: Rect2, screen: Vector2, delta: float) -> void:
	shown = move_toward(shown, 0.0 if content.is_empty() else 1.0, delta * 7.0)
	if content:
		title = content.title
		lines.assign(content.lines)
		var room := shelf.position.x - EDGE * 2.8
		var wide := minf(room, WIDEST)
		lower = maxf(0.0, title_height(wide) - 26.0)
		var tall := 34.0 + lower
		for line in lines:
			tall += height(line, wide) + 5.0
		size = Vector2(wide, tall + 6.0)
		position = Vector2(shelf.size.x + EDGE if right else -EDGE * 1.8 - wide, screen.y - 14.0 - size.y - shelf.position.y)
	modulate.a = shown
	visible = shown > 0.0
	queue_redraw()


func title_height(wide: float) -> float:
	return Style.bold().get_multiline_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, wide - 22.0, 19).y


static func height(line: String, wide: float) -> float:
	return roundf(Style.plain().get_multiline_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, wide - 24.0, TEXT).y / Style.plain().get_height(TEXT)) * LINE


func _draw() -> void:
	draw_style_box(Style.box(Color(0.018, 0.055, 0.075, 0.93), Color(Style.IVORY, 0.28)), Rect2(Vector2.ZERO, size))
	draw_multiline_string(Style.bold(), Vector2(12, 25), title, HORIZONTAL_ALIGNMENT_LEFT, size.x - 22.0, 19, -1, Style.IVORY)
	var y := 34.0 + lower
	for i in lines.size():
		var color := Style.DIM if i == 0 else Color("e4e8d8")
		var words := TextParagraph.new()
		words.width = size.x - 24.0
		words.line_spacing = LINE - Style.plain().get_height(TEXT)
		words.add_string(lines[i], Style.plain(), TEXT)
		words.draw(get_canvas_item(), Vector2(12.0, y - 1.0), color)
		y += height(lines[i], size.x) + 5.0
