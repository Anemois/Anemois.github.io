class_name Hud
extends Control
## All text on the screen, drawn like a stencilled emergency notice: heavy narrow capitals, amber and off-white.

const AMBER := Color(1.0, 0.70, 0.18)
const PAPER := Color(0.95, 0.93, 0.86)
const RED := Color(1.0, 0.27, 0.20)
const DARK := Color(0.05, 0.04, 0.04)
const NARROW := 0.76
const INK := Color(0.03, 0.03, 0.05, 0.78)

var world: World
var screen := ""  # "title", "pause", "end" or nothing
var best := {}
var hints: Array[Array] = []  # text, place on the screen
var arrows: Array[Vector2] = []  # places on the screen the horde is pouring in from, usually outside it
var overlay := ""  # F3
var loading := false
var age := 0.0  # seconds this screen has been up
var hurt := 0.0

var _font := FontVariation.new()
var _news := ""
var _news_small := ""
var _news_age := 99.0


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_font.base_font = ThemeDB.fallback_font
	_font.variation_embolden = 1.1


func news(big: String, small := "") -> void:
	_news = big
	_news_small = small
	_news_age = 0.0


func _process(dt: float) -> void:
	_news_age += dt
	age += dt
	hurt = maxf(0.0, hurt - dt * 1.6)
	queue_redraw()


func width(text: String, size_: int) -> float:
	return _font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size_).x * NARROW


## Writes narrow capitals. align: 0 from the left, 0.5 centred, 1 from the right. Returns the width.
func write(text: String, at: Vector2, size_: int, color := PAPER, align := 0.0, shadow := true) -> float:
	var wide := width(text, size_)
	draw_set_transform(at - Vector2(wide * align, 0), 0.0, Vector2(NARROW, 1.08))
	if shadow:
		draw_string(_font, Vector2(0, maxf(1.0, size_ * 0.06)), text, HORIZONTAL_ALIGNMENT_LEFT, -1, size_, Color(0, 0, 0, 0.6 * color.a))
	draw_string(_font, Vector2.ZERO, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size_, color)
	draw_set_transform(Vector2.ZERO)
	return wide


func _draw() -> void:
	if not world:
		return
	if screen == "title":
		_title()
	elif screen == "end":
		_end()
	else:
		_play()
		if screen == "pause":
			draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.02, 0.05, 0.6))
			write("PAUSED", size * 0.5 + Vector2(0, -10), 84, PAPER, 0.5)
			write("CLICK TO GO ON", size * 0.5 + Vector2(0, 40), 30, AMBER, 0.5)
	if overlay:
		write(overlay, Vector2(size.x * 0.5, 22), 16, PAPER, 0.5)


func _title() -> void:
	draw_rect(Rect2(0, 0, 520, size.y), Color(0.02, 0.02, 0.05, 0.66))
	_stripes(Rect2(520, 0, 14, size.y))
	var x := 56.0
	write("ANEZ", Vector2(x - 6, 190), 200, AMBER)
	write("HOLD THE BLOCK FOR THREE NIGHTS.", Vector2(x, 240), 28)
	write("THEN THE BUS COMES.", Vector2(x, 274), 28)
	var rows := [["WASD", "WALK"], ["LEFT CLICK", "SHOOT / BUILD BY DAY"], ["RIGHT CLICK", "SHOVE THEM BACK"], ["Q", "THROW A FIRECRACKER"], ["R", "TURN A BARRICADE"], ["E", "RESTART THE GENERATOR"], ["ESC  M", "PAUSE, MUTE"]]
	for i in rows.size():
		var y := 330.0 + i * 33.0
		write(rows[i][0], Vector2(x + 128, y), 23, AMBER, 1.0)
		write(rows[i][1], Vector2(x + 146, y), 23)
	var blink := 0.75 + 0.25 * sin(age * 4.0)
	var box := Rect2(x, size.y - 150, 330, 70)
	draw_rect(box, Color(AMBER, blink))
	write("GETTING READY" if loading else "CLICK TO START", box.get_center() + Vector2(0, 17), 44, DARK, 0.5, false)
	if best.get("nights", 0) > 0 or best.get("kills", 0) > 0:
		write("BEST: %s, %d KILLS" % ["GOT OUT" if best.get("won", false) else "%d NIGHTS HELD" % best.nights, best.kills], Vector2(x, size.y - 42), 22, Color(PAPER, 0.75))


func _stripes(r: Rect2) -> void:
	draw_rect(r, AMBER)
	for i in int(r.size.y / 28.0) + 1:
		var y := i * 28.0
		draw_colored_polygon(PackedVector2Array([Vector2(r.position.x, y), Vector2(r.end.x, y - 12), Vector2(r.end.x, y + 2), Vector2(r.position.x, y + 14)]), Color(0.05, 0.05, 0.06))


func _play() -> void:
	var me := world.players[0]
	var w := world
	if hurt > 0.0 or me.health < 30.0:
		var deep := maxf(hurt * 0.5, (1.0 - me.health / 30.0) * 0.32)
		for i in 5:
			draw_rect(Rect2(i * 14.0 - 14, i * 14.0 - 14, size.x - i * 28.0 + 28, size.y - i * 28.0 + 28), Color(0.8, 0.05, 0.03, deep * (1.0 - i * 0.19)), false, 15.0)

	# bottom left: you
	var y := size.y - 34.0
	draw_rect(Rect2(24, y - 40, 268, 56), INK)
	write("%d" % ceili(me.health), Vector2(36, y + 3), 36, PAPER if me.health > 35 else RED)
	draw_rect(Rect2(98, y - 20, 180, 18), Color(1, 1, 1, 0.13))
	draw_rect(Rect2(98, y - 20, 1.8 * me.health, 18), PAPER if me.health > 35 else RED)

	# bottom right: the gun, or by day the planks
	var right := size.x - 24.0
	draw_rect(Rect2(right - 300, y - 40, 300, 56), INK)
	if w.phase == World.DAY:
		var wide := write("%d" % w.planks, Vector2(right - 288, y + 3), 36, AMBER if w.planks > 0 else RED)
		write("BARRICADES LEFT", Vector2(right - 276 + wide, y), 24)
	else:
		for i in Fighter.SHELLS:
			draw_rect(Rect2(right - 288 + i * 17, y - 28, 11, 32), Color(0.85, 0.20, 0.14) if i < me.shells else Color(1, 1, 1, 0.13))
			draw_rect(Rect2(right - 288 + i * 17, y - 2, 11, 7), AMBER if i < me.shells else Color(1, 1, 1, 0.13))
		write("%d" % me.reserve, Vector2(right - 140, y + 1), 30, PAPER if me.reserve > 0 else RED, 0.5)
		for i in 2:
			draw_circle(Vector2(right - 92 + i * 22, y - 12), 8.0, AMBER if i < me.crackers else Color(1, 1, 1, 0.13))
		var ready_ := clampf(1.0 - me.shove_wait / 1.5, 0.0, 1.0)
		draw_arc(Vector2(right - 28, y - 12), 13.0, -PI * 0.5, -PI * 0.5 + TAU * ready_, 24, PAPER if ready_ >= 1.0 else Color(PAPER, 0.4), 5.0)

	# top left: which night, top right: how many are left
	draw_rect(Rect2(24, 20, 268, 62), INK)
	var name_ := "DAY %d" % w.night if w.phase == World.DAY else ("NIGHT %d" % w.night if w.phase == World.NIGHT else ("DAWN" if w.phase == World.DAWN else "GET TO THE BUS"))
	write(name_, Vector2(36, 53), 34, AMBER)
	var all := World.DAY_TIME if w.phase == World.DAY else World.NIGHT_TIME
	if w.phase == World.DAY or w.phase == World.NIGHT:
		if name_.length() < 9:
			write("OF 3", Vector2(152, 52), 22, Color(PAPER, 0.6))
		var clock := write("%d" % ceili(maxf(0.0, all - w.time)), Vector2(280, 52), 28, PAPER, 1.0)
		write("DUSK" if w.phase == World.DAY else "DAWN", Vector2(273 - clock, 51), 17, Color(PAPER, 0.6), 1.0)
		draw_rect(Rect2(36, 64, 244, 7), Color(1, 1, 1, 0.13))
		draw_rect(Rect2(36, 64, 244 * clampf(1.0 - w.time / all, 0.0, 1.0), 7), AMBER)
	if w.phase == World.BUS:
		write("SOUTH, DOWN THE AVENUE", Vector2(36, 76), 19, PAPER)
	if w.phase == World.NIGHT:
		draw_rect(Rect2(right - 250, 20, 250, 62), INK)
		var wide := write("%d" % maxi(0, w.left()), Vector2(right - 238, 60), 42, PAPER)
		write("STILL COMING", Vector2(right - 226 + wide, 58), 22, Color(PAPER, 0.7))
		draw_rect(Rect2(right - 250, 88, 250, 26), INK)
		write("GENERATOR", Vector2(right - 238, 108), 17, PAPER if w.power else RED)
		draw_rect(Rect2(right - 150, 96, 138, 9), Color(1, 1, 1, 0.13))
		draw_rect(Rect2(right - 150, 96, 1.38 * w.generator, 9), AMBER if w.generator > 40.0 else RED)

	for a in arrows:
		var edge := a.clamp(Vector2(46, 150), size - Vector2(46, 110))
		var way := (a - size * 0.5).normalized()
		if edge.distance_to(a) > 20.0:
			var side := way.orthogonal() * 20.0
			var beat := edge + way * 6.0 * sin(age * 9.0)
			for k in 2:
				var tip := beat + way * (16.0 - k * 17.0)
				draw_polyline(PackedVector2Array([tip - way * 17.0 + side, tip, tip - way * 17.0 - side]), Color(RED, 1.0 - k * 0.45), 8.0)

	for h in hints:
		var text: String = h[0]
		var at: Vector2 = h[1]
		var wide := width(text, 23)
		at = at.clamp(Vector2(wide * 0.5 + 30, 150), size - Vector2(wide * 0.5 + 30, 90))
		draw_rect(Rect2(at.x - wide * 0.5 - 12, at.y - 23, wide + 24, 32), Color(AMBER, 0.95))
		write(text, at + Vector2(0, 1), 23, DARK, 0.5, false)
		if h.size() > 2 and h[2] > 0.0:
			draw_rect(Rect2(at.x - wide * 0.5 - 12, at.y + 11, (wide + 24) * h[2], 6), PAPER)

	if _news_age < 3.6 and screen == "":
		var show_ := minf(1.0, minf(_news_age * 5.0, (3.6 - _news_age) * 2.0))
		write(_news, Vector2(size.x * 0.5, 178), 76, Color(AMBER, show_), 0.5)
		write(_news_small, Vector2(size.x * 0.5, 218), 27, Color(PAPER, show_), 0.5)

	var mouse := get_local_mouse_position()
	if screen == "":
		var c := Color(PAPER, 0.9)
		if w.phase != World.DAY:
			for k in 4:
				var way := Vector2.from_angle(k * PI * 0.5 + PI * 0.25)
				var gap := 9.0 + maxf(0.0, me.gun_wait) * 22.0
				draw_line(mouse + way * gap, mouse + way * (gap + 9.0), c, 3.0)
		draw_circle(mouse, 2.5, c)


func _end() -> void:
	var won := world.phase == World.WON
	var show_ := clampf(age * 1.5 - 0.3, 0.0, 1.0)
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.02, 0.05, 0.62 * show_))
	var mid := size * 0.5
	write("YOU GOT OUT" if won else "THE BLOCK FELL", mid + Vector2(0, -120), 104, Color(AMBER if won else RED, show_), 0.5)
	var held := World.NIGHTS if won else world.night - 1
	if world.phase == World.LOST and world.bus_in > 0.0:
		held = World.NIGHTS
	write("%d OF 3 NIGHTS HELD     %d KILLS" % [held, world.all_killed], mid + Vector2(0, -52), 34, Color(PAPER, show_), 0.5)
	write("BEST: %s, %d KILLS" % ["GOT OUT" if best.get("won", false) else "%d NIGHTS" % best.get("nights", 0), best.get("kills", 0)], mid + Vector2(0, -8), 24, Color(PAPER, show_ * 0.7), 0.5)
	if age > 1.0:
		var box := Rect2(mid.x - 130, mid.y + 40, 260, 84)
		draw_rect(box, AMBER)
		write("AGAIN", box.get_center() + Vector2(0, 21), 58, DARK, 0.5, false)
