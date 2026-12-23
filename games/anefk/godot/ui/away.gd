class_name Away
extends Control
## The calm panel after some time away: how long, how much light, and what happened.

signal closed

const WIDE := 540.0

var report: Dictionary
var lines: Array[String] = []
var age := 0.0
var leaving := false
var hover := false


func _init(of: Dictionary) -> void:
	report = of
	mouse_filter = MOUSE_FILTER_STOP
	if report.drops > 0:
		lines.append("Golden light came in and waits for your hand" if report.drops == 1 else "%d golden lights came in and wait for your hand" % report.drops)
	for where in Balance.PLACES.size():
		var kinds: Array[String] = []
		for kind in Pool.kinds_in(where):
			var n: int = report.hatched.count(kind)
			if n:
				kinds.append("%d %s" % [n, Balance.SPECIES[kind].name])
		if kinds:
			lines.append(" and ".join(kinds) + " hatched in " + Balance.PLACES[where].name.replace("The", "the"))
	if report.shoal > 0.0:
		lines.append("The shoal brought %s of the light" % Format.number(report.shoal))
	if lines.is_empty():
		lines.append("The water was calm")


func panel() -> Rect2:
	var tall := 262.0 + lines.size() * 28.0
	return Rect2((size.x - WIDE) * 0.5, (size.y - tall) * 0.5 - 30.0, WIDE, tall)


func button() -> Rect2:
	var box := panel()
	return Rect2(box.get_center().x - 105.0, box.end.y - 68.0, 210.0, 46.0)


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouse:
		hover = button().has_point(event.position)
		mouse_default_cursor_shape = CURSOR_POINTING_HAND if hover else CURSOR_ARROW
	if event is InputEventMouseButton and event.pressed and hover and not leaving:
		leaving = true
		age = 0.0
		closed.emit()
	accept_event()


func _process(delta: float) -> void:
	age += delta
	if leaving and age > 0.3:
		queue_free()
	queue_redraw()


func _draw() -> void:
	var seen := 1.0 - age / 0.3 if leaving else minf(age * 2.5, 1.0)
	modulate.a = clampf(seen, 0.0, 1.0)
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.01, 0.03, 0.045, 0.58))
	var box := panel()
	var middle := box.get_center().x
	draw_style_box(Style.box(Color(0.020, 0.062, 0.084, 0.95), Color(Style.IVORY, 0.32), 22), box)
	Style.text(self, Style.bold(), Vector2(middle, box.position.y + 48), "While you were away", 27, Style.IVORY, HORIZONTAL_ALIGNMENT_CENTER, false)
	Style.text(self, Style.plain(), Vector2(middle, box.position.y + 77), "for " + Format.duration(report.seconds), 18, Style.DIM, HORIZONTAL_ALIGNMENT_CENTER, false)

	var t := clampf((age - 0.3) / 1.6, 0.0, 1.0) if not leaving else 1.0
	var light: float = report.light * (1.0 - pow(1.0 - t, 3.0))
	var big := box.position.y + 134.0
	draw_texture_rect(Textures.glow, Rect2(middle - 190, big - 88, 380, 150), false, Color(Style.GOLD, 0.20))
	Style.text(self, Style.bold(), Vector2(middle, big), "+%s light" % Format.number(light), 46, Style.GOLD, HORIZONTAL_ALIGNMENT_CENTER, false)
	for i in lines.size():
		var fade := clampf((age - 1.0 - i * 0.35) * 2.5, 0.0, 1.0) if not leaving else 1.0
		Style.text(self, Style.plain(), Vector2(middle, big + 38 + i * 28.0), lines[i], 19, Color("dbe0cf", fade), HORIZONTAL_ALIGNMENT_CENTER, false)
	var press := button()
	draw_style_box(Style.box(Style.IVORY if hover else Color(Style.IVORY, 0.88), Color.TRANSPARENT, 23), press.grow(1.5 if hover else 0.0))
	Style.text(self, Style.bold(), press.get_center() + Vector2(0, 7), "Back to the water", 20, Style.INK, HORIZONTAL_ALIGNMENT_CENTER, false)
