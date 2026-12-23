class_name Moon
extends Control
## The stop above the Pool: a moon that waxes with the light of this tide. Full, the tide can go out.

signal chosen

const HUE := Color("f3e6c4")

var pool: Pool
var hover := false
var warmth := 0.0
var time := 0.0
## fades in when the Dark first opens
var seen := 0.0


func _init(with: Pool) -> void:
	pool = with
	size = Vector2(72, 88)
	mouse_default_cursor_shape = CURSOR_POINTING_HAND
	mouse_entered.connect(func() -> void: hover = true)
	mouse_exited.connect(func() -> void: hover = false)


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			chosen.emit()
		accept_event()


func _process(delta: float) -> void:
	time += delta
	visible = pool.moon_known()
	seen = move_toward(seen, 1.0 if visible else 0.0, delta * 0.7)
	modulate.a = seen
	warmth = move_toward(warmth, 1.0 if hover else 0.0, delta * 7.0)
	queue_redraw()


## A moon of this phase, 0 new to 1 full, lit from the right.
static func paint(on: CanvasItem, at: Vector2, wide: float, phase: float, color: Color) -> void:
	on.draw_circle(at, wide, Color(color, 0.13 * color.a), true, -1.0, true)
	if phase > 0.985:
		on.draw_circle(at, wide, color, true, -1.0, true)
	else:
		var points := PackedVector2Array()
		for i in 25:
			points.append(at + Vector2.from_angle(-PI * 0.5 + PI * i / 24.0) * wide)
		for i in range(1, 24):
			var side := Vector2.from_angle(PI * 0.5 - PI * i / 24.0) * wide
			points.append(at + Vector2(side.x * (1.0 - 2.0 * phase), side.y))
		on.draw_colored_polygon(points, color)
	on.draw_circle(at + Vector2(0.30, -0.24) * wide, wide * 0.20, Color(Style.INK, 0.16 * color.a), true, -1.0, true)
	on.draw_circle(at + Vector2(0.42, 0.30) * wide, wide * 0.14, Color(Style.INK, 0.14 * color.a), true, -1.0, true)


func _draw() -> void:
	var at := Vector2(size.x * 0.5, 30.0)
	var wide := 23.0 + warmth * 1.5
	var full := pool.tide_ready()
	draw_line(at + Vector2(0, 46), at + Vector2(0, 62), Color(Style.IVORY, 0.12), 2.0)
	if full:
		for n in 2:
			var t := fposmod(time * 0.55 + n * 0.5, 1.0)
			draw_arc(at, wide + 26.0 * t, 0.0, TAU, 44, Color(HUE, (1.0 - t) * 0.9), 2.5, true)
		draw_texture_rect(Textures.glow, Rect2(at - Vector2(66, 66), Vector2(132, 132)), false, Color(HUE, 0.42 + 0.16 * sin(time * 3.0)))
	draw_circle(at, wide, Color(Style.PANEL, 0.62), true, -1.0, true)
	paint(self, at, 14.5, maxf(0.09, pool.moon()), Color(HUE, 1.0 if full else 0.9))
	draw_arc(at, wide, 0.0, TAU, 44, Color(HUE, 0.95 if full else 0.35 + 0.4 * warmth), 2.2 if full else 1.4, true)
	Style.text(self, Style.plain(), at + Vector2(0, 41), "full" if full else "%d%%" % int(pool.moon() * 100.0), 15, Color(Style.IVORY, 0.9), HORIZONTAL_ALIGNMENT_CENTER)
	if warmth > 0.0:
		var title := "The moon is full" if full else "The moon pulls the tide"
		var line := "The tide can go out: press 4" if full else "Full at %s light, now %s" % [Format.number(pool.tide_need()), Format.number(pool.tide)]
		var room := maxf(Style.bold().get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x, Style.plain().get_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x) + 32.0
		var box := Rect2(-room - 6.0, 1.0, room, 60.0)
		draw_style_box(Style.box(Color(0.018, 0.055, 0.075, 0.95 * warmth), Color(Style.IVORY, 0.28 * warmth)), box)
		Style.text(self, Style.bold(), box.position + Vector2(16, 25), title, 19, Color(Style.IVORY, warmth), HORIZONTAL_ALIGNMENT_LEFT, false)
		Style.text(self, Style.plain(), box.position + Vector2(16, 47), line, 16, Color(Style.DIM, warmth), HORIZONTAL_ALIGNMENT_LEFT, false)
