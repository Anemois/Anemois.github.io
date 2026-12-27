extends Button
## One level of a path in the dock: its plain number, a few words and its price. The next one is the button to buy it.

enum State {BOUGHT, NEXT, LATER}

const SIZE := Vector2(141, 84)
const MARGIN := 9.0

var path := 0
var level := 1
var state := State.LATER
var number := ""
var unit := ""
var price := ""
## The mouse is on it, and means it: no tower hangs at the mouse.
var meant := false
## How much of its price is there: 1 when it can be bought.
var part := 0.0
var words := Style.label("", 14, Look.CREAM)
var _time := 0.0


func _init() -> void:
	custom_minimum_size = SIZE
	size = SIZE
	focus_mode = Control.FOCUS_NONE
	for name: String in ["normal", "hover", "pressed", "disabled", "focus"]:
		add_theme_stylebox_override(name, StyleBoxEmpty.new())
	words.position = Vector2(MARGIN, 26)
	words.size = Vector2(SIZE.x - MARGIN - 5.0, 34)
	words.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	words.add_theme_constant_override("line_spacing", -4)
	add_child(words)


func show_level(tower: Tower, cost: int, gold: int, pace: float) -> void:
	var info: Dictionary = Tuning.TOWERS[tower.kind].paths[path].levels[level - 1]
	var done := tower.level if tower.path == path else 0
	state = State.BOUGHT if level <= done else State.NEXT if level == done + 1 else State.LATER
	number = Plain.written(tower.kind, path, level, pace)
	unit = info.unit
	words.text = info.words
	price = "free" if state == State.NEXT and cost == 0 else str(info.cost)
	part = 1.0 if cost <= 0 else clampf(gold / float(cost), 0.0, 1.0)
	words.add_theme_color_override("font_color", Color(Look.CREAM, 0.95) if state != State.LATER else Color("d6c7e2"))
	mouse_default_cursor_shape = Control.CURSOR_POINTING_HAND if ready_to_buy() else Control.CURSOR_ARROW
	queue_redraw()


func ready_to_buy() -> bool:
	return state == State.NEXT and part >= 1.0


func _process(delta: float) -> void:
	_time += delta
	if ready_to_buy() and is_visible_in_tree():
		queue_redraw()


## How wide the line with the number is.
func number_width() -> float:
	var font := get_theme_default_font()
	return font.get_string_size(number, HORIZONTAL_ALIGNMENT_LEFT, -1, 24).x + 5.0 + font.get_string_size(unit, HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x


func _draw() -> void:
	var font := get_theme_default_font()
	var calm := state == State.LATER
	var glow := 0.5 + 0.5 * sin(_time * 3.4)
	var over := meant
	var fill := Color(Look.ACCENT, 0.2)
	var edge := Color(Look.ACCENT, 0.35)
	if state == State.NEXT:
		fill = Color(Look.ACCENT, 0.05 + 0.05 * glow) if part >= 1.0 else Color(1, 1, 1, 0.05)
		edge = Color(Look.ACCENT, 0.6 + 0.4 * glow) if part >= 1.0 else Color(1, 1, 1, 0.22)
	elif calm:
		fill = Color(0, 0, 0, 0.14)
		edge = Color(1, 1, 1, 0.07)
	if over:
		fill = fill.lerp(Color(1, 1, 1, 0.22), 0.4)
		edge = Color(edge, 1.0) if state == State.NEXT and part >= 1.0 else Color(1, 1, 1, 0.45)
	if button_pressed:
		fill = Color(Look.ACCENT, 0.3)
	var box := Style.box(fill, 11, edge)
	box.set_border_width_all(2 if ready_to_buy() else 1)
	draw_style_box(box, Rect2(Vector2.ZERO, size))

	var strong := Look.ACCENT if state != State.LATER else Color(Look.ACCENT, 0.78)
	draw_string(font, Vector2(MARGIN, 23), number, HORIZONTAL_ALIGNMENT_LEFT, -1, 24, strong)
	var after := MARGIN + font.get_string_size(number, HORIZONTAL_ALIGNMENT_LEFT, -1, 24).x + 5.0
	draw_string(font, Vector2(after, 23), unit, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Look.CREAM if not calm else Color(Look.CREAM, 0.82))

	var low := size.y - 8.0
	if state == State.BOUGHT:
		draw_polyline([Vector2(MARGIN + 1, low - 5), Vector2(MARGIN + 5, low - 1), Vector2(MARGIN + 12, low - 10)], Look.ACCENT, 2.4, true)
		draw_string(font, Vector2(MARGIN + 18, low), "yours", HORIZONTAL_ALIGNMENT_LEFT, -1, 14, Color(Look.ACCENT, 0.9))
		return
	var ink := Look.ACCENT if ready_to_buy() else Color(Look.SOFT, 1.0 if state == State.NEXT else 0.85)
	draw_circle(Vector2(MARGIN + 5, low - 5), 5.0, ink, true, -1.0, true)
	draw_string(font, Vector2(MARGIN + 15, low), price, HORIZONTAL_ALIGNMENT_LEFT, -1, 16, ink)
	if ready_to_buy():
		draw_string(font, Vector2(0, low), "Buy", HORIZONTAL_ALIGNMENT_RIGHT, size.x - MARGIN - 2.0, 15, Look.CREAM)
	elif state == State.NEXT:
		# how far the gold goes already
		var from := Vector2(MARGIN + 58, low - 5)
		var long := size.x - from.x - MARGIN - 2.0
		draw_line(from, from + Vector2(long, 0), Color(1, 1, 1, 0.14), 4.0)
		draw_line(from, from + Vector2(long * part, 0), Color(Look.ACCENT, 0.75), 4.0)
