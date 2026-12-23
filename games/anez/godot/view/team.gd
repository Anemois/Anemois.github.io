class_name Team
extends Control
## The friends on the screen: a tag over everybody, an arrow at the edge for those outside it, the ring of a
## rescue, the room's code, and who is ready.

const NAMES: Array[String] = ["YELLOW", "RED", "BLUE", "GREEN"]
const COATS: Array[Color] = [Color(1.0, 0.82, 0.10), Color(1.0, 0.25, 0.20), Color(0.30, 0.62, 1.0), Color(0.30, 0.92, 0.45)]

var world: World
var camera: Camera3D
var hud: Hud
var me := 0
var part := 0.0
var code := ""
var status := ""  # about the line, instead of the code
var copied := 0.0


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


static func called(id: int) -> String:
	return NAMES[clampi(id, 0, 3)]


static func coat(id: int) -> Color:
	return COATS[clampi(id, 0, 3)]


func _process(dt: float) -> void:
	copied -= dt
	queue_redraw()


func _draw() -> void:
	if not world or hud.screen in ["title", "join"]:
		return
	if code or status:
		_room()
	if hud.screen == "end":
		return
	for p in world.players:
		_friend(p)
	if world.players.size() > 1 and world.phase == World.DAY:
		_ready_line()


## The panels up here, for the others to keep clear of.
func panels() -> Array[Rect2]:
	var out: Array[Rect2] = []
	if status:
		var wide := hud.width(status, 18) + 32
		out.append(Rect2(size.x - 24 - wide, 96, wide, 34))
	elif code:
		var big := world.players.size() < 2
		var wide := 300.0 if big else 190.0
		out.append(Rect2(size.x - 24 - wide, 96, wide, 104.0 if big else 62.0))
	if world.players.size() > 1 and world.phase == World.DAY:
		out.append(Rect2(24, 88, 268, 34))
	return out


func _room() -> void:
	if status:
		var wide := hud.width(status, 18) + 32
		var mid := size.x - 24 - wide * 0.5
		draw_rect(Rect2(mid - wide * 0.5, 96, wide, 34), Hud.INK)
		_write(status, Vector2(mid, 120), 18, Hud.AMBER, 0.5)
		return
	# big while the host is alone, smaller once somebody came
	var big := world.players.size() < 2
	var high := 104.0 if big else 62.0
	var wide := 300.0 if big else 190.0
	var mid := size.x - 24 - wide * 0.5
	draw_rect(Rect2(mid - wide * 0.5, 96, wide, high), Hud.INK)
	_write(" ".join(code.split("")), Vector2(mid, 154 if big else 130), 60 if big else 34, Hud.PAPER, 0.5)
	var note := "LINK COPIED" if copied > 0.0 else ("FRIENDS JOIN WITH THIS CODE.  C: COPY LINK" if big else "C: COPY LINK")
	_write(note, Vector2(mid, 188 if big else 151), 15, Hud.AMBER, 0.5)


## Under the clock: who is waiting for whom.
func _ready_line() -> void:
	var n := world.players.filter(func(p: Fighter) -> bool: return p.ready).size()
	draw_rect(Rect2(24, 88, 268, 34), Hud.INK)
	for i in world.players.size():
		var p := world.players[i]
		draw_rect(Rect2(262 - i * 24, 96, 18, 18), Color(coat(p.id), 1.0 if p.ready else 0.22))
	_write("%d OF %d READY" % [n, world.players.size()], Vector2(36, 113), 21, Hud.PAPER)


func _friend(p: Fighter) -> void:
	if not p.alive:
		return
	var at := p.seen(part)
	var spot := camera.unproject_position(Vector3(at.x, 0.6, at.y))
	var mine := p.id == me
	var color := coat(p.id)
	if mine and not p.down:
		return
	var room := Rect2(Vector2(40, 130), size - Vector2(80, 230))
	if not room.has_point(spot):
		_arrow(p, spot, room)
		return
	if p.down:
		_ring(p, spot, mine)
		if mine:
			return
	var top := camera.unproject_position(Vector3(at.x, 2.5, at.y))
	if p.down:
		top.y = spot.y - 48.0
	var wide := maxf(hud.width(called(p.id), 17), 54.0) + 12.0
	draw_rect(Rect2(top.x - wide * 0.5, top.y - 18, wide, 27), Hud.INK)
	_write(called(p.id), top + Vector2(0, -2), 17, color, 0.5)
	if not p.down:
		draw_rect(Rect2(top.x - wide * 0.5 + 5, top.y + 2, wide - 10, 4), Color(1, 1, 1, 0.2))
		draw_rect(Rect2(top.x - wide * 0.5 + 5, top.y + 2, (wide - 10) * p.health / Fighter.HEALTH, 4), Hud.PAPER if p.health > 35.0 else Hud.RED)


## Around somebody on the ground: red for the time left, their colour filling up while they are helped.
func _ring(p: Fighter, spot: Vector2, mine: bool) -> void:
	var left := clampf(p.bleed / World.bleed_time(p.downs), 0.0, 1.0)
	var beat := 0.7 + 0.3 * sin(hud.age * 8.0)
	draw_arc(spot, 34.0, 0, TAU, 40, Color(0, 0, 0, 0.55), 11.0, true)
	if p.saving > 0.0:
		draw_arc(spot, 34.0, -PI * 0.5, -PI * 0.5 + TAU * p.saving, 40, Hud.PAPER, 8.0, true)
	else:
		draw_arc(spot, 34.0, -PI * 0.5, -PI * 0.5 + TAU * left, 40, Color(Hud.RED.lightened(0.2), beat), 8.0, true)
	var i := world.player(me)
	if not mine and i and i.standing() and p.saving <= 0.0 and world.fallen_near(i) == p:
		var wide := hud.width("HOLD E: GET %s UP" % called(p.id), 21) + 22
		draw_rect(Rect2(spot.x - wide * 0.5, spot.y + 46, wide, 30), Hud.AMBER)
		_write("HOLD E: GET %s UP" % called(p.id), spot + Vector2(0, 68), 21, Hud.DARK, 0.5)


func _arrow(p: Fighter, spot: Vector2, room: Rect2) -> void:
	var middle := room.get_center()
	var way := (spot - middle).normalized()
	var reach := minf(room.size.x * 0.5 / maxf(absf(way.x), 0.001), room.size.y * 0.5 / maxf(absf(way.y), 0.001))
	var color := coat(p.id)
	var grow := 1.0
	if p.down:
		grow = 1.35 + 0.25 * sin(hud.age * 10.0)
		color = color.lerp(Color.WHITE, 0.35 + 0.35 * sin(hud.age * 10.0))
	var at := hud.places.settle(Rect2(middle + way * reach - Vector2(32, 32), Vector2(64, 64)), Rect2(Vector2.ZERO, size)).get_center()
	var side := way.orthogonal() * 15.0 * grow
	var head := PackedVector2Array([at + way * 20.0 * grow, at + side - way * 8.0, at - way * 2.0, at - side - way * 8.0])
	draw_colored_polygon(PackedVector2Array([head[0] + way * 5.0, head[1] + side * 0.3 - way * 5.0, head[3] - side * 0.3 - way * 5.0]), Hud.INK)
	draw_colored_polygon(head, color)
	var text := called(p.id) + (" IS DOWN" if p.down else "")
	var wide := hud.width(text, 17) + 12.0
	var label := at - way * (30.0 + absf(way.x) * wide * 0.5)
	draw_rect(Rect2(label.x - wide * 0.5, label.y - 12, wide, 23), Hud.INK)
	_write(text, label + Vector2(0, 6), 17, color, 0.5)


func _write(text: String, at: Vector2, size_: int, color: Color, align := 0.0) -> void:
	hud.write(text, at, size_, color, align, color != Hud.DARK, self)
