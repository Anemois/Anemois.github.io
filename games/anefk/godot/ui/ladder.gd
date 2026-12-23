class_name Ladder
extends Control
## The three depths at the right edge. A closed one shows how deep it lies and how far the light has come;
## a dot says that something can be bought there.

signal chosen(where: int)

const STEP := 88.0
const HUES: Array[Color] = [Color("f3e6c4"), Color("b9cf62"), Color("8c9bff")]

var pool: Pool
var hovered := -1
var time := 0.0
var warmth: Array[float] = [0.0, 0.0, 0.0]


func _init(with: Pool) -> void:
	pool = with
	size = Vector2(72, STEP * 3.0)
	mouse_exited.connect(func() -> void: hovered = -1)


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouse:
		hovered = clampi(int(event.position.y / STEP), 0, 2)
		mouse_default_cursor_shape = CURSOR_POINTING_HAND if pool.is_open(hovered) else CURSOR_ARROW
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			chosen.emit(hovered)
		accept_event()


func _process(delta: float) -> void:
	time += delta
	for i in 3:
		warmth[i] = move_toward(warmth[i], 1.0 if hovered == i else 0.0, delta * 7.0)
	queue_redraw()


func _draw() -> void:
	for i in 3:
		stop(i, Vector2(size.x * 0.5, 30.0 + i * STEP))
	if hovered >= 0:
		say(hovered)


func stop(i: int, at: Vector2) -> void:
	var here := pool.place == i
	var open := pool.is_open(i)
	var hue := HUES[i]
	var wide := 23.0 + warmth[i] * 1.5
	if i < 2:
		# the line down: as bright as the light has come
		var reached := pool.opening(i + 1)
		draw_line(at + Vector2(0, 46), at + Vector2(0, STEP - 26.0), Color(Style.IVORY, 0.12), 2.0)
		draw_line(at + Vector2(0, 46), at + Vector2(0, lerpf(46.0, STEP - 26.0, reached)), Color(Style.IVORY, 0.5), 2.0)
	if open and pool.visited[i] == 0:
		# nobody has been there: it calls
		for n in 2:
			var t := fposmod(time * 0.7 + n * 0.5, 1.0)
			draw_arc(at, wide + 26.0 * t, 0.0, TAU, 40, Color(hue, (1.0 - t) * 0.9), 2.5, true)
		draw_texture_rect(Textures.glow, Rect2(at - Vector2(60, 60), Vector2(120, 120)), false, Color(hue, 0.35 + 0.2 * sin(time * 4.0)))
	draw_circle(at, wide, Color(Style.PANEL, 0.62 if open else 0.50), true, -1.0, true)
	if here:
		draw_circle(at, wide, Color(hue, 0.16), true, -1.0, true)
	picture(i, at, Color(hue, 1.0 if here else (0.75 if open else 0.22)))
	draw_arc(at, wide, 0.0, TAU, 44, Color(hue if open else Style.DIM, 1.0 if here else (0.45 + warmth[i] * 0.4 if open else 0.22)), 2.6 if here else 1.4, true)
	if pool.season >= 0 and Pool.place_of(pool.season) == i and not here:
		# a season is on down there
		var warm := Looks.HUES[pool.season]
		draw_texture_rect(Textures.glow, Rect2(at - Vector2(46, 46), Vector2(92, 92)), false, Color(warm, 0.30 + 0.12 * sin(time * 4.0)))
		draw_arc(at, wide + 4.0, 0.0, TAU, 44, Color(warm, 0.8), 2.0, true)
	if not open:
		draw_arc(at, wide, -PI * 0.5, -PI * 0.5 + TAU * pool.opening(i), 44, Color(hue, 0.85), 2.4, true)
	var words := Format.depth(Balance.SPECIES[i * Balance.PER_PLACE].depth)
	Style.text(self, Style.plain(), at + Vector2(0, 41), words, 15, Color(Style.IVORY if open else Style.DIM, 0.95 if here else 0.8), HORIZONTAL_ALIGNMENT_CENTER)
	var calls := pool.calls(i) if not here else 0
	if calls == 1:
		draw_circle(at + Vector2(17, -17), 4.0, Color(Style.GOLD, 0.75), true, -1.0, true)
	elif calls == 2:
		var spot := at + Vector2(17, -17)
		var beat := 0.5 + 0.5 * sin(time * 4.0)
		draw_texture_rect(Textures.glow, Rect2(spot - Vector2(20, 20), Vector2(40, 40)), false, Color(Style.GOLD, 0.45 + 0.4 * beat))
		draw_circle(spot, 6.5 + beat, Style.INK, true, -1.0, true)
		draw_circle(spot, 5.2 + beat, Style.GOLD, true, -1.0, true)


## The moon, kelp, or lights in the dark.
func picture(i: int, at: Vector2, ink: Color) -> void:
	match i:
		0:
			draw_circle(at, 9.0, ink, true, -1.0, true)
			draw_circle(at + Vector2(-3, -2), 2.4, Color(Style.INK, 0.25 * ink.a), true, -1.0, true)
			draw_circle(at + Vector2(2.5, 3), 1.8, Color(Style.INK, 0.25 * ink.a), true, -1.0, true)
		1:
			for n in 3:
				var points := PackedVector2Array()
				for k in 9:
					var t := k / 8.0
					points.append(at + Vector2(-13.0 + 26.0 * t, (n - 1) * 7.5 + sin(t * 5.0 + time * 1.2 + n) * 2.6))
				draw_polyline(points, Color(ink, ink.a * (1.0 if n == 1 else 0.7)), 2.6, true)
		2:
			for n in 6:
				var a := n * 2.4 + time * 0.12
				var beat := 0.6 + 0.4 * sin(time * 1.5 + n * 1.9)
				draw_circle(at + Vector2.from_angle(a) * (3.0 + 2.3 * n), 1.4 + 0.3 * (n % 3), Color(ink.lerp(Color("7ff5e0"), 0.5 if n % 2 else 0.0), ink.a * beat), true, -1.0, true)


## A small label beside the stop under the pointer.
func say(i: int) -> void:
	var title: String = Balance.PLACES[i].name if pool.is_open(i) else "Something waits here"
	var line := "press %d to dive" % (i + 1)
	if pool.place == i:
		line = Balance.PLACES[i].about
	elif not pool.is_open(i):
		line = "Your light must reach %s, now %s" % [Format.depth(Balance.SPECIES[i * Balance.PER_PLACE].depth), Format.depth(pool.depth())]
	elif pool.calls(i) == 2:
		line = "Something big is waiting: press %d" % (i + 1)
	var wide := maxf(Style.bold().get_string_size(title, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x, Style.plain().get_string_size(line, HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x) + 32.0
	var box := Rect2(-wide - 6.0, 1.0 + i * STEP, wide, 60.0)
	draw_style_box(Style.box(Color(0.018, 0.055, 0.075, 0.95 * warmth[i]), Color(Style.IVORY, 0.28 * warmth[i])), box)
	Style.text(self, Style.bold(), box.position + Vector2(16, 25), title, 19, Color(Style.IVORY, warmth[i]), HORIZONTAL_ALIGNMENT_LEFT, false)
	Style.text(self, Style.plain(), box.position + Vector2(16, 47), line, 16, Color(Style.DIM, warmth[i]), HORIZONTAL_ALIGNMENT_LEFT, false)
