class_name Team
extends Control
## The friends on the screen: a tag over everybody, an arrow at the edge for those outside it, the ring of a
## rescue, and the room's code. Who does what: jobs.gd.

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
	if hud.screen in ["end", "fork"]:
		return
	for p in world.players:
		_friend(p)


## The panels up here, for the others to keep clear of.
func panels() -> Array[Rect2]:
	var out: Array[Rect2] = []
	if status:
		var wide := hud.width(status, 18) + 32
		out.append(Rect2(size.x - 24 - wide, _status_top(), wide, 34))
	elif code:
		var big := world.players.size() < 2
		var wide := 300.0 if big else 190.0
		out.append(Rect2(size.x - 24 - wide, _top(), wide, 104.0 if big else 62.0))
	return out


## The tags over their heads, and what to do for one on the ground: hud.lay_out finds room for them.
func tags() -> Array[Array]:
	var out: Array[Array] = []
	for p in world.players if camera and world else []:
		var at := p.seen(part)
		var spot := camera.unproject_position(Vector3(at.x, 0.6, at.y))
		if p.id == me or not p.alive or not _room_for_tags().has_point(spot):
			continue
		var top := camera.unproject_position(Vector3(at.x, 2.5, at.y))
		if p.down:
			top.y = spot.y - 48.0
		var wide := maxf(hud.width(_tag(p), 17), 54.0) + 12.0
		out.append([p.id, Rect2(top.x - wide * 0.5, top.y - 18, wide, 27)])
		if _can_help(p):
			wide = hud.width("HOLD E: GET %s UP" % called(p.id), 21) + 22
			out.append(["up", Rect2(spot.x - wide * 0.5, spot.y + 46, wide, 30)])
	return out


func _can_help(p: Fighter) -> bool:
	var i := world.player(me)
	return p.down and i != null and i.standing() and p.saving <= 0.0 and world.fallen_near(i) == p


func _room_for_tags() -> Rect2:
	return Rect2(Vector2(40, 130), size - Vector2(80, 230))


## Underneath how many have been led away, on a night that shows it.
func _top() -> float:
	return 140.0 if world.phase == World.NIGHT and world.kind == Kinds.HERD else 96.0


## A long line: below the voice in the middle.
func _status_top() -> float:
	return 200.0


func _room() -> void:
	if status:
		var wide := hud.width(status, 18) + 32
		var mid := size.x - 24 - wide * 0.5
		draw_rect(Rect2(mid - wide * 0.5, _status_top(), wide, 34), Hud.INK)
		_write(status, Vector2(mid, _status_top() + 24), 18, Hud.AMBER, 0.5)
		return
	# big while the host is alone, smaller once somebody came
	var big := world.players.size() < 2
	var high := 104.0 if big else 62.0
	var wide := 300.0 if big else 190.0
	var mid := size.x - 24 - wide * 0.5
	draw_rect(Rect2(mid - wide * 0.5, _top(), wide, high), Hud.INK)
	_write(" ".join(code.split("")), Vector2(mid, _top() + (58 if big else 34)), 60 if big else 34, Hud.PAPER, 0.5)
	var note := "LINK COPIED" if copied > 0.0 else ("FRIENDS JOIN WITH THIS CODE.  C: COPY LINK" if big else "C: COPY LINK")
	_write(note, Vector2(mid, _top() + (92 if big else 55)), 15, Hud.AMBER, 0.5)


## Who it is, and what they are doing.
func _tag(p: Fighter) -> String:
	if p.down or world.phase > World.NIGHT:
		return called(p.id)
	return "%s: %s" % [called(p.id), "+%d" % p.carrying if p.carrying else Jobs.NAMES[p.job]]


func _friend(p: Fighter) -> void:
	if not p.alive:
		return
	var at := p.seen(part)
	var spot := camera.unproject_position(Vector3(at.x, 0.6, at.y))
	var mine := p.id == me
	var color := coat(p.id)
	if mine and not p.down:
		return
	var room := _room_for_tags()
	if not room.has_point(spot):
		_arrow(p, spot, room)
		return
	if p.down:
		_ring(p, spot, mine)
		if mine:
			return
	if not hud.tag_at.has(p.id):
		return
	var box: Rect2 = hud.tag_at[p.id]
	var wide := box.size.x
	var top := box.position + Vector2(wide * 0.5, 18)
	draw_rect(box, Hud.INK)
	_write(_tag(p), top + Vector2(0, -2), 17, color, 0.5)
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
	if not mine and hud.tag_at.has("up") and _can_help(p):
		var box: Rect2 = hud.tag_at.up
		draw_rect(box, Hud.AMBER)
		_write("HOLD E: GET %s UP" % called(p.id), Vector2(box.get_center().x, box.position.y + 22), 21, Hud.DARK, 0.5)


func _arrow(p: Fighter, spot: Vector2, room: Rect2) -> void:
	var middle := room.get_center()
	var way := (spot - middle).normalized()
	var reach := minf(room.size.x * 0.5 / maxf(absf(way.x), 0.001), room.size.y * 0.5 / maxf(absf(way.y), 0.001))
	var color := coat(p.id)
	var grow := 1.0
	if p.down:
		grow = 1.35 + 0.25 * sin(hud.age * 10.0)
		color = color.lerp(Color.WHITE, 0.35 + 0.35 * sin(hud.age * 10.0))
	# the arrow and the name beside it want one room for both
	var text := called(p.id) + " IS DOWN" if p.down else _tag(p)
	var wide := hud.width(text, 17) + 12.0
	var off := -way * (30.0 + absf(way.x) * wide * 0.5)
	var both := Rect2(-32, -32, 64, 64).merge(Rect2(off.x - wide * 0.5, off.y - 12, wide, 23))
	var from := middle + way * reach
	var at := hud.places.settle(Rect2(from + both.position, both.size), Rect2(Vector2.ZERO, size)).position - both.position
	var side := way.orthogonal() * 15.0 * grow
	var head := PackedVector2Array([at + way * 20.0 * grow, at + side - way * 8.0, at - way * 2.0, at - side - way * 8.0])
	draw_colored_polygon(PackedVector2Array([head[0] + way * 5.0, head[1] + side * 0.3 - way * 5.0, head[3] - side * 0.3 - way * 5.0]), Hud.INK)
	draw_colored_polygon(head, color)
	var label := at + off
	draw_rect(Rect2(label.x - wide * 0.5, label.y - 12, wide, 23), Hud.INK)
	_write(text, label + Vector2(0, 6), 17, color, 0.5)


func _write(text: String, at: Vector2, size_: int, color: Color, align := 0.0) -> void:
	hud.write(text, at, size_, color, align, color != Hud.DARK, self)
