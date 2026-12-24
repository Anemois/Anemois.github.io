class_name Fork
extends Control
## After the bus: the road forks, and on each side stands a sign that says what waits there: what one finds, what is
## missing, and which three nights come. With friends the host chooses and everybody sees the same signs.

const BOARD := Vector2(500, 372)
const TOP := 150.0
const GREEN := Color(0.56, 0.90, 0.50)
const ASPHALT := Color(0.10, 0.10, 0.13)

var world: World
var hud: Hud
var me := 0

var _age := 0.0
var _seen_for := 0  # the roads belong to this way and luck
var _roads: Array[Roads.Road] = []


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(dt: float) -> void:
	_age += dt
	queue_redraw()


## Where the two signs stand.
func boards() -> Array[Rect2]:
	return [Rect2(Vector2(size.x * 0.5 - 14 - BOARD.x, TOP), BOARD), Rect2(Vector2(size.x * 0.5 + 14, TOP), BOARD)]


func _draw() -> void:
	if not world or hud.screen != "fork" or world.phase != World.WON:
		return
	var key := hash([world.luck_, world.way])
	if key != _seen_for or _roads.is_empty():
		_seen_for = key
		_roads = Roads.offered(world.luck_, world.way)
	var show_ := clampf(hud.age * 1.3 - 0.4, 0.0, 1.0)
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.02, 0.05, 0.72 * show_))
	if show_ <= 0.0:
		return
	modulate.a = show_
	var mid := size.x * 0.5
	var mine := world.player(me)
	var left_behind := mine != null and not mine.out and world.players.size() > 1
	hud.write("THE BUS LEFT WITHOUT YOU" if left_behind else "YOU GOT OUT", Vector2(mid, 72), 66, Hud.AMBER, 0.5, true, self)
	var told := "%d KILLS" % world.all_killed
	if left_behind:
		told = "YOU CATCH UP ON FOOT.   " + told
	elif world.players.size() > 1:
		told = "IN THE BUS: %s.   " % ", ".join(world.players.filter(func(p: Fighter) -> bool: return p.out).map(func(p: Fighter) -> String: return Team.called(p.id))) + told
	hud.write("STOP %d IS BEHIND YOU.   %s%s" % [world.stop(), told, "   NEW RECORD" if hud.record else ""], Vector2(mid, 108), 25, Hud.PAPER, 0.5, true, self)
	_road()
	for i in 2:
		_board(i, boards()[i], _roads[i])
	var hint := "THE HOST CHOOSES THE ROAD" if hud.guest else "WHICH ROAD?  CLICK A SIGN, OR PRESS 1 OR 2"
	var wide := hud.width(hint, 28) + 40
	draw_rect(Rect2(mid - wide * 0.5, size.y - 88, wide, 44), Hud.INK)
	hud.write(hint, Vector2(mid, size.y - 57), 28, Hud.AMBER.lerp(Hud.PAPER, 0.5 + 0.5 * sin(_age * 3.0)), 0.5, true, self)
	if hud.may_leave:
		hud.button("title", "TITLE", Rect2(24, size.y - 60, 130, 40), false, self)
	hud.write("SAVED: YOU CAN GO ON FROM HERE ANOTHER DAY" if not hud.guest else "", Vector2(mid, size.y - 20), 18, Color(Hud.PAPER, 0.7), 0.5, true, self)


## The road from below, and where it parts. The lines in its middle run towards whoever looks.
func _road() -> void:
	var mid := size.x * 0.5
	var fork_ := Vector2(mid, size.y - 96)
	draw_colored_polygon(PackedVector2Array([Vector2(mid - 150, size.y), fork_ + Vector2(-62, 0), fork_ + Vector2(62, 0), Vector2(mid + 150, size.y)]), ASPHALT)
	for side: float in [-1.0, 1.0]:
		var to := Vector2(mid + side * 330.0, TOP + BOARD.y - 30)
		draw_colored_polygon(PackedVector2Array([fork_ + Vector2(-62 * side, 2), fork_ + Vector2(62 * side, 2), to + Vector2(34 * side, 0), to + Vector2(-34 * side, 0)]), ASPHALT)
		for k in 5:
			var a := fposmod(k / 5.0 - _age * 0.12, 1.0)
			var from := fork_.lerp(to, a)
			var long := fork_.lerp(to, minf(a + 0.09, 1.0))
			draw_line(from, long, Color(Hud.AMBER, 0.75), lerpf(7.0, 3.0, a))


func _board(i: int, box: Rect2, road: Roads.Road) -> void:
	var over := not hud.guest and hud.may_leave and box.has_point(get_local_mouse_position())
	if not hud.guest and hud.may_leave:
		hud.buttons["road%d" % i] = box
	for x: float in [0.2, 0.8]:
		draw_rect(Rect2(box.position + Vector2(box.size.x * x - 7, box.size.y), Vector2(14, 46)), Color(0.30, 0.30, 0.33))
	draw_rect(box, Color(0.045, 0.045, 0.065, 0.97))
	hud.stripes(Rect2(box.position, Vector2(box.size.x, 16)), self)
	draw_rect(box, Hud.AMBER if over else Color(Hud.PAPER, 0.55), false, 6.0 if over else 3.0)
	var at := box.position + Vector2(24, 0)
	_start_sign(road.start, at + Vector2(34, 66))
	hud.write(Roads.NAMES[road.start], at + Vector2(84, 84), 52, Hud.AMBER, 0.0, true, self)
	for k in 2:
		var line := at + Vector2(12, 126 + k * 35)
		var color := GREEN if k == 0 else Hud.RED.lightened(0.18)
		draw_rect(Rect2(line + Vector2(-12, -13), Vector2(22, 6)), color)
		if k == 0:
			draw_rect(Rect2(line + Vector2(-4, -21), Vector2(6, 22)), color)
		hud.write(Roads.gives(road.start, world.players.size()) if k == 0 else Roads.TAKES[road.start], line + Vector2(22, 0), 30, color, 0.0, true, self)
	var each := (box.size.x - 48) / 3.0
	for n in road.kinds.size():
		var cell := Rect2(at + Vector2(n * each + 3, 182), Vector2(each - 6, 134))
		draw_rect(cell, Color(1, 1, 1, 0.055))
		hud.write("NIGHT %d" % (n + 1), Vector2(cell.get_center().x, cell.position.y + 23), 18, Color(Hud.PAPER, 0.75), 0.5, true, self)
		draw_set_transform(Vector2(cell.get_center().x, cell.position.y + 65), 0.0, Vector2(1.35, 1.35))
		Tonight.draw_sign(self, road.kinds[n], Vector2.ZERO, _age, 1.0)
		draw_set_transform(Vector2.ZERO)
		hud.write(Words.KINDS[road.kinds[n]], Vector2(cell.get_center().x, cell.end.y - 10), 25, Hud.PAPER, 0.5, true, self)
	var foot := Rect2(box.position + Vector2(0, box.size.y - 44), Vector2(box.size.x, 44))
	if over:
		draw_rect(foot, Hud.AMBER)
	hud.write(["1:  LEFT", "2:  RIGHT"][i] if not hud.guest else ["LEFT", "RIGHT"][i], Vector2(foot.get_center().x, foot.end.y - 12), 28, Hud.DARK if over else Hud.PAPER, 0.5, not over, self)


## What a start looks like, in a square of 64.
func _start_sign(start: int, at: Vector2) -> void:
	var wood := Color(0.80, 0.58, 0.32)
	match start:
		Roads.BOARDED:
			for x: float in [-18.0, 18.0]:
				draw_rect(Rect2(at + Vector2(x - 4, -26), Vector2(8, 54)), wood.darkened(0.35))
			for k in 3:
				draw_rect(Rect2(at + Vector2(-32, -20 + k * 16), Vector2(64, 11)), wood.darkened(0.1 * (k % 2)))
		Roads.DEPOT:
			for k in 3:
				var spot := at + Vector2([-19, 19, 0][k], [6, 6, -12][k])
				draw_rect(Rect2(spot + Vector2(-16, -12), Vector2(32, 34)), Color(0.05, 0.04, 0.05))
				draw_rect(Rect2(spot + Vector2(-14, -10), Vector2(28, 30)), Color(0.95, 0.20, 0.12))
				draw_rect(Rect2(spot + Vector2(-14, 0), Vector2(28, 7)), Hud.AMBER)
				draw_rect(Rect2(spot + Vector2(3, -17), Vector2(8, 8)), Hud.PAPER)
		Roads.CARS:
			draw_rect(Rect2(at + Vector2(-26, 0), Vector2(52, 16)), Hud.STEEL.darkened(0.25))
			draw_colored_polygon(PackedVector2Array([at + Vector2(-17, 1), at + Vector2(-10, -13), at + Vector2(12, -13), at + Vector2(19, 1)]), Hud.STEEL.darkened(0.45))
			for x: float in [-15.0, 15.0]:
				draw_circle(at + Vector2(x, 17), 6.5, Color(0.02, 0.02, 0.03))
			var beat := 0.55 + 0.45 * sin(_age * 9.0)
			for k in 3:
				draw_arc(at + Vector2(0, -14), 9.0 + k * 7.0, -PI * 0.82, -PI * 0.18, 10, Color(Hud.RED, beat), 3.5)
		Roads.DUSK:
			for k in 7:
				var way := Vector2.from_angle(-PI * (0.06 + k * 0.147))
				draw_line(at + Vector2(0, 14) + way * 25.0, at + Vector2(0, 14) + way * 36.0, Hud.AMBER, 4.0)
			var sun := PackedVector2Array()
			for k in 13:
				sun.append(at + Vector2(0, 14) + Vector2.from_angle(-PI * k / 12.0) * 20.0)
			draw_colored_polygon(sun, Color(1.0, 0.45, 0.16))
			draw_rect(Rect2(at + Vector2(-34, 15), Vector2(68, 6)), Hud.PAPER)
