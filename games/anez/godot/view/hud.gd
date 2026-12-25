class_name Hud
extends Control
## All text on the screen, drawn like a stencilled emergency notice: heavy narrow capitals, amber and off-white.

const AMBER := Color(1.0, 0.70, 0.18)
const PAPER := Color(0.95, 0.93, 0.86)
const RED := Color(1.0, 0.27, 0.20)
const STEEL := Color(0.45, 0.88, 0.92)  # the quiet gun
const DARK := Color(0.05, 0.04, 0.04)
const NARROW := 0.76
const INK := Color(0.03, 0.03, 0.05, 0.78)
const NEWS := 3.6  # seconds a piece of news stays
const COLUMN := 612.0  # between the panel on the left and the guns on the right
const MOST_HINTS := 1  # at once: who has to read two reads none
const READ := 2.2  # seconds the end screen only tells why, before it can be left
const STILL := 0.5  # and it wants a moment without clicks first, from whoever was still shooting

var world: World
var screen := ""  # "title", "join", "pause", "fork", "end" or nothing
var mine: Fighter  # me, or whoever I am watching
var me := 0
var shared := false  # friends are here, so nothing stops for a menu
var typed := ""  # the code on the join screen
var line := ""  # what the join screen says about the connection
var trouble := false  # and whether that is bad news
var buttons: Dictionary[String, Rect2] = {}  # what can be clicked on this screen
var best := {}
var record := false  # and this run has set it
var goes_on := ""  # where a kept run can go on
var dare := {}  # the friend's link that was opened, see Page.dared
var guest := false  # somebody else is the host, and decides
var copied := 0.0
var hints: Array[Array] = []  # text, place on the screen
var arrows: Array[Vector2] = []  # places on the screen the horde is pouring in from, usually outside it
var alarms: Array[Vector2] = []  # places on the screen of the cars that can still howl
var tags: Array[Array] = []  # over my friends: whose, and the box it wants; lay_out finds the room
var tag_at := {}  # whose -> where it went
var ask: Array[String] = []  # what is at stake, asked before the night begins
var lesson := {}  # what would have saved me, see Lesson
var target := Vector2.ZERO  # the place in the street the voice points at
var one_thing := Vector2.ZERO  # the same when it is urgent: the rest steps back
var shouts: Array[Array] = []  # text, place on the screen, how strong
var overlay := ""  # F3
var places := Places.new()  # what is taken on the screen this frame, for everybody who draws on it
var others: Array[Rect2] = []  # panels drawn by others: the room code, who is ready
var body := Rect2()  # where my own body is on the screen: no note goes over it
var quiet := 0.0  # seconds since the last click on this screen
var may_leave := false  # the end is there to be read: no shot fired while dying may press a button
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
	quiet += dt
	copied -= dt
	may_leave = screen in ["end", "fork"] and (may_leave or (age > READ and quiet > STILL))
	hurt = maxf(0.0, hurt - dt * 1.6)
	queue_redraw()


func width(text: String, size_: int) -> float:
	return _font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, size_).x * NARROW


## Writes narrow capitals. align: 0 from the left, 0.5 centred, 1 from the right. Returns the width.
func write(text: String, at: Vector2, size_: int, color := PAPER, align := 0.0, shadow := true, on: Control = self) -> float:
	var wide := width(text, size_)
	on.draw_set_transform(at - Vector2(wide * align, 0), 0.0, Vector2(NARROW, 1.08))
	if shadow:
		on.draw_string(_font, Vector2(0, maxf(1.0, size_ * 0.06)), text, HORIZONTAL_ALIGNMENT_LEFT, -1, size_, Color(0, 0, 0, 0.6 * color.a))
	on.draw_string(_font, Vector2.ZERO, text, HORIZONTAL_ALIGNMENT_LEFT, -1, size_, color)
	on.draw_set_transform(Vector2.ZERO)
	return wide


## The name of the button there, or nothing.
func hit(at: Vector2) -> String:
	for what in buttons:
		if buttons[what].has_point(at):
			return what
	return ""


func button(what: String, text: String, box: Rect2, strong := false, on: Control = self) -> void:
	buttons[what] = box
	var over := box.has_point(get_local_mouse_position())
	on.draw_rect(box, AMBER if strong or over else INK)
	if not strong and not over:
		on.draw_rect(box, AMBER, false, 3.0)
	var size_ := int(minf(box.size.y * 0.56, 30.0 * (box.size.x - 24.0) / width(text, 30)))
	write(text, box.get_center() + Vector2(0, size_ * 0.38), size_, DARK if strong or over else PAPER, 0.5, false, on)


func _draw() -> void:
	buttons.clear()
	if not world:
		return
	if screen == "title":
		Front.title(self)
	elif screen == "join":
		_join()
	elif screen == "end":
		Front.end(self)
	elif screen != "fork":
		_play()
		if screen == "pause":
			draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.02, 0.05, 0.6))
			write("THE HORDE DOES NOT WAIT" if shared else "PAUSED", size * 0.5 + Vector2(0, -60), 60 if shared else 84, PAPER, 0.5)
			button("on", "GO ON", Rect2(size.x * 0.5 - 150, size.y * 0.5 - 20, 300, 62), true)
			button("title", "LEAVE", Rect2(size.x * 0.5 - 150, size.y * 0.5 + 56, 300, 50))
	if overlay:
		write(overlay, Vector2(size.x * 0.5, size.y - 6), 16, PAPER, 0.5)


func _join() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.02, 0.05, 0.72))
	var mid := size * 0.5
	write("JOIN A FRIEND", mid + Vector2(0, -150), 72, AMBER, 0.5)
	write("TYPE OR PASTE THE CODE ON THEIR SCREEN", mid + Vector2(0, -104), 26, PAPER, 0.5)
	for i in 4:
		var box := Rect2(mid.x - 214 + i * 109, mid.y - 76, 100, 116)
		draw_rect(box, INK)
		draw_rect(box, AMBER if i == typed.length() else Color(PAPER, 0.4), false, 4.0)
		write(typed.substr(i, 1), box.get_center() + Vector2(0, 32), 88, PAPER, 0.5)
	write(line, mid + Vector2(0, 88), 28, RED.lightened(0.25) if trouble else AMBER, 0.5)
	button("title", "BACK", Rect2(mid.x - 90, mid.y + 122, 180, 52))


## The hazard tape at the edge of a notice.
func stripes(r: Rect2, on: Control = self) -> void:
	on.draw_rect(r, AMBER)
	var ink := Color(0.05, 0.05, 0.06)
	if r.size.x > r.size.y:
		for i in int(r.size.x / 28.0):
			var x := r.position.x + i * 28.0
			on.draw_colored_polygon(PackedVector2Array([Vector2(x + 12, r.position.y), Vector2(x + 26, r.position.y), Vector2(x + 14, r.end.y), Vector2(x, r.end.y)]), ink)
		return
	for i in int(r.size.y / 28.0) + 1:
		var y := i * 28.0
		on.draw_colored_polygon(PackedVector2Array([Vector2(r.position.x, y), Vector2(r.end.x, y - 12), Vector2(r.end.x, y + 2), Vector2(r.position.x, y + 14)]), ink)


## Everything that stands still on the screen while playing.
func panels() -> Array[Rect2]:
	var y := size.y - 34.0
	var out: Array[Rect2] = [
		Rect2(24, 20, 268, 62), Rect2(24, y - 40, 268, 56), Volume.small(size),
		Rect2(size.x - 324, y - (40 if world.phase == World.DAY else 78), 300, 56 if world.phase == World.DAY else 94),
	]
	if world.phase == World.DAY or world.phase == World.NIGHT:
		out.append(Rect2(size.x * 0.5 - Petrol.WIDE * 0.5, 20, Petrol.WIDE, 78))
	if world.phase == World.NIGHT:
		out.append(Rect2(size.x - 274, 20, 250, 62))
	out.append_array(others)
	var me_ := world.player(me)
	var up := me_ != null and me_.standing()
	if me_ and not up:
		out.append(_fallen_box(me_))
	if ask:
		out.append(_ask_box())
	elif _news_age < NEWS:
		for row in news_rows():
			var wide := width(row[0] as String, row[1] as int)
			out.append(Rect2(size.x * 0.5 - wide * 0.5, row[2] - row[1] * 0.8, wide, row[1] as float))
	return out


func _ask_box() -> Rect2:
	return Rect2(size.x * 0.5 - COLUMN * 0.5, size.y - 220, COLUMN, 132)


func _fallen_box(me_: Fighter) -> Rect2:
	var high := 112.0 if not me_.alive and Lesson.short(lesson) else 84.0
	return Rect2(size.x * 0.5 - COLUMN * 0.5, size.y - 106 - high, COLUMN, high)


## Low down, away from the bar and the marks: the big line above the guns, the small one between them and my health, in
## two rows when it is long. Each row: text, size of the letters, height on the screen.
func news_rows() -> Array[Array]:
	var me_ := world.player(me)
	var low := _fallen_box(me_).position.y - 50.0 if me_ and not me_.standing() else size.y - 128.0
	var rows: Array[Array] = []
	var small: Array[String] = [_news_small]
	if width(_news_small, 27) > COLUMN:
		small = _halves(_news_small)
		low -= 30.0
	if _news:
		rows.append([_news, _fitting(_news, 70, size.x - 60.0), low])
	for k in small.size():
		if small[k]:
			rows.append([small[k], _fitting(small[k], 27, COLUMN), low + 38.0 + k * 30.0])
	return rows


## The letters as big as asked, or smaller so that the line has room.
func _fitting(text: String, size_: int, wide: float) -> int:
	return mini(size_, int(size_ * wide / maxf(1.0, width(text, size_))))


## A long line in two, at the space nearest to its middle.
static func _halves(text: String) -> Array[String]:
	var cut := -1
	for k in text.length():
		if text[k] == " " and absf(k - text.length() * 0.5) < absf(cut - text.length() * 0.5):
			cut = k
	if cut < 0:
		return [text]
	return [text.left(cut).strip_edges(), text.substr(cut + 1).strip_edges()]


## Where each hint, shout and red arrow goes. The rest of the screen then asks `places` in turn.
func lay_out() -> Dictionary:
	places.taken = []
	for p in panels():
		places.taken.append(p.grow(Places.GAP))
	var room := Rect2(24, 96, size.x - 48, size.y - 130)
	if body.has_area():
		places.taken.append(body)
	var out := {"hints": [], "shouts": [], "arrows": [], "alarms": []}
	tag_at = {}
	for t in tags:
		tag_at[t[0]] = places.settle(t[1] as Rect2, Rect2(24, 96, size.x - 48, size.y - 120))
	for h in hints.slice(0, MOST_HINTS):
		var wide := width(h[0] as String, 23) + 24
		out.hints.append(places.settle(Rect2((h[1] as Vector2) - Vector2(wide * 0.5, 23), Vector2(wide, 40)), room))
	for s in shouts:
		var wide := width(s[0] as String, 40) + 32
		out.shouts.append(places.settle(Rect2((s[1] as Vector2) - Vector2(wide * 0.5, 37), Vector2(wide, 48)), room))
	for a in arrows:
		var edge := a.clamp(Vector2(46, 130), size - Vector2(46, 110))
		if edge.distance_to(a) > 20.0:
			out.arrows.append([places.settle(Rect2(edge - Vector2(28, 28), Vector2(56, 56)), room).get_center(), (a - size * 0.5).normalized()])
	for a in alarms:
		if room.has_point(a) and a.y < size.y - 100.0:
			var spot := places.settle(Rect2(a - Vector2(17, 17), Vector2(34, 34)), room).get_center()
			if spot.distance_to(a) < 70.0:  # further off nobody would know which car it means
				out.alarms.append(spot)
	return out


func _play() -> void:
	var w := world
	if not mine:
		return
	var spots := lay_out()
	if mine.id == me and (hurt > 0.0 or mine.health < 30.0):
		var deep := maxf(hurt * 0.5, (1.0 - mine.health / 30.0) * 0.32)
		for i in 5:
			draw_rect(Rect2(i * 14.0 - 14, i * 14.0 - 14, size.x - i * 28.0 + 28, size.y - i * 28.0 + 28), Color(0.8, 0.05, 0.03, deep * (1.0 - i * 0.19)), false, 15.0)

	# bottom left: you
	var y := size.y - 34.0
	draw_rect(Rect2(24, y - 40, 268, 56), INK)
	write("%d" % ceili(mine.health), Vector2(36, y + 3), 36, PAPER if mine.health > 35 else RED)
	draw_rect(Rect2(98, y - 20, 180, 18), Color(1, 1, 1, 0.13))
	draw_rect(Rect2(98, y - 20, 1.8 * mine.health, 18), PAPER if mine.health > 35 else RED)

	# bottom right: the gun, or by day the planks
	var right := size.x - 24.0
	draw_rect(Rect2(right - 300, y - 40, 300, 56), INK)
	if w.phase == World.DAY:
		var wide := write("%d" % w.planks, Vector2(right - 288, y + 3), 36, AMBER if w.planks > 0 else RED)
		write("BARRICADES LEFT", Vector2(right - 276 + wide, y), 24)
	else:
		_guns(right, y)
		for i in 2:
			draw_circle(Vector2(right - 92 + i * 22, y - 12), 8.0, AMBER if i < mine.crackers else Color(1, 1, 1, 0.13))
		var ready_ := clampf(1.0 - mine.shove_wait / 1.5, 0.0, 1.0)
		draw_arc(Vector2(right - 28, y - 12), 13.0, -PI * 0.5, -PI * 0.5 + TAU * ready_, 24, PAPER if ready_ >= 1.0 else Color(PAPER, 0.4), 5.0)

	# top left: which night, top right: how many are left
	draw_rect(Rect2(24, 20, 268, 62), INK)
	var name_ := "DAY %d" % w.night if w.phase == World.DAY else ("NIGHT %d" % w.night if w.phase == World.NIGHT else ("DAWN" if w.phase == World.DAWN else "GET TO THE BUS"))
	write(name_, Vector2(36, 53), 34, AMBER)
	var all := w.day_time if w.phase == World.DAY else World.NIGHT_TIME
	if w.phase == World.DAY or w.phase == World.NIGHT:
		if name_.length() < 9:
			if w.stop() == 1:
				write("OF 3", Vector2(152, 52), 22, Color(PAPER, 0.6))
			else:
				# one line: the day is of three, the stop is of none
				write("OF 3", Vector2(name_.length() * 14.0 + 64.0, 41), 15, Color(PAPER, 0.6))
				write("STOP %d" % w.stop(), Vector2(name_.length() * 14.0 + 64.0, 58), 15, AMBER)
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

	for a: Array in spots.arrows:
		var way: Vector2 = a[1]
		var side := way.orthogonal() * 20.0
		var beat := (a[0] as Vector2) + way * 6.0 * sin(age * 9.0)
		for k in 2:
			var tip := beat + way * (16.0 - k * 17.0)
			draw_polyline(PackedVector2Array([tip - way * 17.0 + side, tip, tip - way * 17.0 - side]), Color(RED, 1.0 - k * 0.45), 8.0)

	for i in spots.hints.size():
		var h := hints[i]
		var box: Rect2 = spots.hints[i]
		draw_rect(Rect2(box.position, Vector2(box.size.x, 32)), Color(AMBER, 0.95))
		write(h[0] as String, Vector2(box.get_center().x, box.position.y + 24), 23, DARK, 0.5, false)
		if h.size() > 2 and h[2] > 0.0:
			draw_rect(Rect2(box.position + Vector2(0, 34), Vector2(box.size.x * h[2], 6)), PAPER)

	for a: Vector2 in spots.alarms:
		var strong := 0.55 + 0.45 * float(fmod(age, 1.2) < 0.5)
		draw_circle(a, 15.0, INK)
		draw_circle(a, 4.5, Color(RED, strong))
		for k in 2:
			draw_arc(a, 8.5 + k * 4.0, -0.7, 0.7, 6, Color(RED, strong), 2.5)
			draw_arc(a, 8.5 + k * 4.0, PI - 0.7, PI + 0.7, 6, Color(RED, strong), 2.5)
	for i in spots.shouts.size():
		var s := shouts[i]
		var box: Rect2 = spots.shouts[i]
		draw_rect(box, Color(INK, 0.7 * s[2]))
		write(s[0] as String, Vector2(box.get_center().x, box.position.y + 38), 40, Color(AMBER, s[2] as float), 0.5)

	_fallen(world.player(me))
	if ask and screen == "":
		_question()
	elif _news_age < NEWS and screen == "":
		var show_ := minf(1.0, minf(_news_age * 5.0, (NEWS - _news_age) * 2.0))
		for row in news_rows():
			write(row[0] as String, Vector2(size.x * 0.5, row[2]), row[1] as int, Color(AMBER if row[0] == _news else PAPER, show_), 0.5)

	var mouse := get_local_mouse_position()
	if screen == "":
		var c := Color(PAPER, 0.9)
		if w.phase != World.DAY:
			if mine.gun == Fighter.NAILER:
				draw_arc(mouse, 8.0 + maxf(0.0, mine.gun_wait) * 14.0, 0, TAU, 20, STEEL, 2.0)
			for k in (4 if mine.gun == Fighter.SHOTGUN else 0):
				var way := Vector2.from_angle(k * PI * 0.5 + PI * 0.25)
				var gap := 9.0 + maxf(0.0, mine.gun_wait) * 22.0
				draw_line(mouse + way * gap, mouse + way * (gap + 9.0), c, 3.0)
		draw_circle(mouse, 2.5, c)


## The two guns: the one in hand is lit, and says whether it calls them.
func _guns(right: float, y: float) -> void:
	for gun in 2:
		var tab := Rect2(right - 300 + gun * 151, y - 78, 149, 36)
		var on := mine.gun == gun
		draw_rect(tab, (AMBER if gun == Fighter.SHOTGUN else STEEL) if on else INK)
		var ink := DARK if on else Color(PAPER, 0.45)
		write("%d" % (gun + 1), tab.position + Vector2(8, 26), 20, Color(ink, ink.a * 0.7), 0.0, false)
		write("LOUD" if gun == Fighter.SHOTGUN else "QUIET", tab.position + Vector2(28, 27), 25, ink, 0.0, false)
		var ear := tab.position + Vector2(108, 18)
		draw_circle(ear, 4.0, ink)
		if gun == Fighter.SHOTGUN:
			for k in 3:
				draw_arc(ear, 11.0 + k * 7.0, -0.8, 0.8, 8, ink, 3.0)
	if mine.gun == Fighter.SHOTGUN:
		for i in Fighter.SHELLS:
			draw_rect(Rect2(right - 288 + i * 17, y - 28, 11, 32), Color(0.85, 0.20, 0.14) if i < mine.shells else Color(1, 1, 1, 0.13))
			draw_rect(Rect2(right - 288 + i * 17, y - 2, 11, 7), AMBER if i < mine.shells else Color(1, 1, 1, 0.13))
		write("%d" % mine.reserve, Vector2(right - 140, y + 1), 30, PAPER if mine.reserve > 0 else RED, 0.5)
		return
	for i in Fighter.NAILS:
		var nail := STEEL if i < mine.nails else Color(1, 1, 1, 0.13)
		draw_rect(Rect2(right - 288 + i * 15, y - 28, 10, 5), nail)
		draw_rect(Rect2(right - 285 + i * 15, y - 23, 4, 28), nail)
	if mine.reload_wait < World.NAIL_RELOAD - 0.05:
		draw_rect(Rect2(right - 288, y + 8, 118 * (1.0 - mine.reload_wait / World.NAIL_RELOAD), 5), STEEL)


## What is at stake when the night is about to begin. The day goes on behind it.
func _question() -> void:
	var box := _ask_box()
	draw_rect(box, Color(DARK, 0.92))
	stripes(Rect2(box.position, Vector2(box.size.x, 12)))
	var mid := box.get_center().x
	write(ask[0], Vector2(mid, box.position.y + 54), _fitting(ask[0], 40, COLUMN - 40.0), AMBER, 0.5)
	write(ask[1], Vector2(mid, box.position.y + 84), 27, PAPER, 0.5)
	write("ENTER AGAIN, AND THE NIGHT BEGINS ANYWAY", Vector2(mid, box.position.y + 116), 20, Color(PAPER, 0.7), 0.5)


## What happens to me when I am not on my feet.
func _fallen(me_: Fighter) -> void:
	if not me_ or me_.standing() or world.phase >= World.WON:
		return
	var box := _fallen_box(me_)
	var at := Vector2(size.x * 0.5, box.position.y + 40)
	draw_rect(box, INK)
	if me_.down:
		write("HOLD ON..." if me_.saving > 0.0 else "YOU ARE DOWN", at, 40, PAPER if me_.saving > 0.0 else RED, 0.5)
		write("A FRIEND NEXT TO YOU CAN HOLD E.  %d SECONDS LEFT" % ceili(me_.bleed), at + Vector2(0, 30), 20, PAPER, 0.5)
	else:
		write("YOU BLED OUT", at, 40, RED, 0.5)
		var who := "WATCHING %s.  " % Team.called(mine.id) if mine != me_ else ""
		write(who + "YOU ARE BACK AT DAWN" if world.phase == World.NIGHT else who, at + Vector2(0, 30), 20, PAPER, 0.5)
		write(Lesson.short(lesson), at + Vector2(0, 58), 22, AMBER, 0.5)
