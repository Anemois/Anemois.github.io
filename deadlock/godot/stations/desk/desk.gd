extends Node3D
## The folder on the desk. It is taken out of the drawer (or from under the arm, for a file that isn't kept there), carried
## before the eye while the camera walks, opened on the way and laid on the blotter; and the same backwards. What is read is
## the page's (deadlock/next/desk.js): the page says where its papers lie, the folder ends right under them, and until then
## this tells it with every picture where they are. In the desk's own axes, the same as the place `desk`.

signal laid(papers: Dictionary)

## as modelled in dev/deadlock/office3d/things.py (case, folders): along the spine, across, the tab
const WIDE := 0.366
const HIGH := 0.22
const TAB := 0.057
## how far the board shows round the papers, and the sheet's width at most: the eye comes nearer for a small one
const EDGE := 0.011
const PAGE := 0.39
## seconds: without a walk to go with, and for another file in the place of the one there
const CARRY := 0.75
const SWAP := 0.42
## in hand: before the eye, a little low, leaning back
const HAND := Vector3(0.03, -0.03, -0.92)
const TILT := -0.38
## where it comes from when it isn't out of the drawer
const ARM := Vector3(0.30, -0.95, -0.80)

## 0: kept, 1: on the desk; how far it is open; how far its place in the drawer is known
var _way := 0.0
var _open := 0.0
var _known := 1.0
## 1: on its way to the desk, 0: back. The camera turns ahead of the feet, so it is in hand early either way
var _bound := 1.0
var _here := false
var _back := false
var _shutting := false
var _move: Tween
var _turn: Tween
var _know: Tween
## where it was taken from, in the room; the folder's place in the drawer it goes back to
var _from := Transform3D()
var _drawn := false
var _slot: Node3D
## the hands of whoever brings it from the line-up, or takes it back; or its place before the projector's picture or the shelves
var _hands: Node3D
## the size of a page (across, along the spine) and the middle of the spine on the desk; the sheet and the card on it
var _page := Vector2(HIGH, WIDE)
var _spine := Vector2.ZERO
var _sheet := Rect2()
var _cover := Rect2()
var _last := ""
var _paint: ShaderMaterial = load("res://stations/desk/case.tres")

@onready var _case := Node3D.new()
@onready var _hinge := Node3D.new()
@onready var _place: Place = $"../Places/desk"
@onready var _camera: Camera3D = $"../Camera"
@onready var _cabinet: Node3D = $"../Cabinet"
@onready var _lineup: Node3D = $"../Lineup"
@onready var _projector: Node3D = $"../Projector"
@onready var _shelf: Node3D = $"../Shelf"
@onready var _wanted: Node3D = $"../Wanted"
@onready var _report: Node3D = $"../Report"
@onready var _notes: Node3D = $"../Notes"
var _part := {}
var _shadow := MeshInstance3D.new()


func _ready() -> void:
	add_child(_case)
	_case.top_level = true
	_case.add_child(_hinge)
	var made: Node3D = $"../Still/Case"
	for piece: MeshInstance3D in made.get_children():
		piece.reparent(_hinge if piece.name == &"front" else _case, false)
		piece.material_override = _paint
		_part[str(piece.name)] = piece
	_hinge.position.z = 0.0030
	_part.front.position.z = 0.0015
	_shadow.mesh = (_part.paper as MeshInstance3D).mesh
	_shadow.material_override = ShaderMaterial.new()
	_shadow.material_override.shader = load("res://stations/desk/shadow.gdshader")
	add_child(_shadow)
	_shadow.basis = Basis(Vector3.RIGHT, -PI / 2)
	_show(false)
	RenderingServer.frame_pre_draw.connect(_lay)
	get_viewport().size_changed.connect(_pose)


## A file comes: message `open` of bridge.gd.
func open(message: Dictionary) -> void:
	lie_under(message)
	var cut: bool = message.get("cut", false) == true
	var there := _here and _way == 1.0
	_stop()
	_back = false
	_shutting = false
	_last = ""
	if cut:
		_hands = null
		_here = true
		_way = 1.0
		_open = 1.0
		_show(true)
		return _pose()
	if there:
		# shut and opened again: another file
		_turn = create_tween()
		_shutting = true
		_turn.tween_method(_turned, _open, 0.12, SWAP * 0.38).set_ease(Tween.EASE_IN).set_trans(Tween.TRANS_QUAD)
		_turn.tween_callback(func() -> void: _shutting = false)
		_turn.tween_method(_turned, 0.12, 1.0, SWAP * 0.62).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
		return
	var kept: Node3D = _cabinet.lend(int(message.get("from", -1))) if not _here else null
	if not _here:
		_bound = 1.0
		_way = 0.0
		_open = 0.0
		_drawn = kept != null
		if _drawn:
			_from = kept.global_transform
		_hands = _brought(message, false)
	elif _slot:
		_from = _slot.global_transform
	_slot = null
	_known = 1.0
	_here = true
	_show(true)
	_go.call_deferred(1.0)


## It is put away: message `shut`.
func shut(message: Dictionary) -> void:
	if not _here:
		return
	_stop()
	_back = message.get("back", false) == true
	if _way == 1.0:
		_bound = 0.0
	_drawn = _drawn and _way < 0.5
	_slot = null
	var goes := _brought(message, true)
	if goes or _way == 1.0:
		_hands = goes
	if message.get("cut", false) == true:
		return _gone()
	_go.call_deferred(0.0)


# whoever or whatever has the folder at the other end of its way: a match's is before the projector, an item's where the item stands, a player's where they stand on the wanted wall
func _brought(message: Dictionary, home: bool) -> Node3D:
	if message.get("reel", false) == true:
		return _projector.lend(true)
	if message.get("item", false) == true:
		return _shelf.lend(true, message.get("stood"))
	if message.get("wanted", false) == true:
		return _wanted.lend(true, message.get("stood"))
	var line := int(message.get("line", -1))
	return _lineup.lend(line, home) if line >= 0 or not home else null


## The drawer has its folders again; the one that was out is the one at `i`.
func stood(i: int) -> void:
	if not _back or not _here or i < 0:
		return
	_slot = _cabinet.lend(i)
	if not _slot:
		return
	_drawn = true
	_known = 0.0
	_know = create_tween()
	_know.tween_property(self, "_known", 1.0, 0.3)


## Where the page's papers lie: x, y, width and height as shares of the window.
func lie_under(message: Dictionary) -> void:
	var sheet := _rect(message.get("sheet"))
	if sheet.size == Vector2.ZERO:
		return
	var cover := _rect(message.get("cover"))
	var screen := get_viewport().get_visible_rect().size
	var aspect := screen.x / maxf(1.0, screen.y)
	# as large as a folder really is
	var high := PAGE / (sheet.size.x * aspect)
	if aspect < 1.0:
		high *= 0.62
	high = minf(high, 0.62)
	_place.hold = Vector2(0.01, high)
	_place.middle.x = 0.10 if cover.size.x > 0.0 else 0.24
	_place.tall_hold = _place.hold
	_place.tall_middle = _place.middle
	var middle := Vector2(_place.middle.x, _place.middle.z)
	var there := func(r: Rect2) -> Rect2: return Rect2(middle + (r.position - Vector2(0.5, 0.5)) * Vector2(aspect, 1) * high, r.size * Vector2(aspect, 1) * high)
	_sheet = there.call(sheet)
	_cover = there.call(cover) if cover.size.x > 0.0 else Rect2()
	_page = _sheet.size + Vector2(EDGE * 2.0, EDGE * 2.0)
	_spine = Vector2(_sheet.position.x - EDGE, _sheet.get_center().y)
	_camera.settle()
	if _here:
		_last = ""
		_pose()


## Ends every move where it was going.
func skip() -> void:
	for move: Tween in [_know, _move, _turn]:
		if move and move.is_valid():
			move.custom_step(9.0)


func _rect(four: Variant) -> Rect2:
	return Rect2(four[0], four[1], four[2], four[3]) if four is Array and four.size() == 4 else Rect2()


func _stop() -> void:
	for move: Tween in [_know, _move, _turn]:
		if move:
			move.kill()


# in step with the camera, which was told to go in the same loop (so this is called after it)
func _go(goal: float) -> void:
	if not _here:
		return
	var seconds: float = _camera.seconds()
	var wait: float = _camera.waits()
	_move = create_tween().set_parallel()
	if wait > 0.0:
		_move.tween_method(func(_k: float) -> void: _pose(), 0.0, 1.0, wait)
	_move.tween_method(_went, _way, goal, seconds if seconds > 0.0 else CARRY).set_delay(wait)
	if goal == 0.0:
		_move.tween_method(_turned, _open, 0.0, 0.26).set_ease(Tween.EASE_IN_OUT).set_trans(Tween.TRANS_SINE)
	_move.chain().tween_callback(_arrive.bind(goal))


func _went(way: float) -> void:
	var out := way >= _way
	_bound = move_toward(_bound, 1.0 if out else 0.0, 0.1)
	_way = way
	# opened on the way, so it can be read before it lies there
	if out and not _back:
		_open = maxf(_open, smoothstep(0.22, 0.70, way))
	_pose()


func _turned(open_: float) -> void:
	_open = open_
	_pose()


func _arrive(goal: float) -> void:
	if goal == 0.0:
		_gone()


func _gone() -> void:
	_here = false
	_back = false
	_way = 0.0
	_open = 0.0
	_cabinet.lend(-1)
	_cabinet.covered = false
	_hands = null
	_lineup.lend(-1)
	_projector.lend(false)
	_shelf.lend(false)
	_wanted.lend(false)
	_report.lend(false)
	_notes.lend(false)
	_show(false)


func _show(on: bool) -> void:
	_case.visible = on
	_shadow.visible = on


# ------------------------------------------------------------ where it is

func _pose() -> void:
	if not _here:
		return
	var t := _way
	_cabinet.covered = t > 0.02
	_lineup.covered = t > (0.02 if _bound == 1.0 else 0.08)
	_projector.covered = t > (0.02 if _bound == 1.0 else 0.08)
	_shelf.covered = _projector.covered
	_wanted.covered = _projector.covered
	_report.covered = _projector.covered
	_notes.covered = _projector.covered
	var eye := _camera.global_transform
	# in the drawer (or under the arm), in hand, on the desk: from each to the next, one curve
	# (bent over the desk the eye is near to it, and the folder has to stay above)
	var near := minf(-HAND.z, _place.hold.y / 2 / tan(deg_to_rad(_place.lens) / 2) * 0.88)
	var far := lerpf(-HAND.z, near, smoothstep(0.2, 0.55, t))
	# (and at the cabinet nearer still, clear of the drawer)
	if _drawn:
		far = minf(far, lerpf(0.70, -HAND.z, smoothstep(0.36, 0.52, t)))
	var held := Vector3(HAND.x, HAND.y, -far)
	var hand := eye * Transform3D(Basis(Vector3.RIGHT, TILT * (1.0 - smoothstep(0.3, 0.65, t))) * Basis(Vector3.DOWN, Vector3.RIGHT, Vector3.BACK), held)
	var arm := eye * Transform3D(Basis(Vector3.RIGHT, -1.1) * Basis(Vector3.DOWN, Vector3.RIGHT, Vector3.BACK), ARM)
	var kept := arm
	if _slot and is_instance_valid(_slot):
		kept = arm.interpolate_with(_slot.global_transform, smoothstep(0.0, 1.0, _known))
	elif _drawn:
		kept = _from
	elif _hands:
		kept = _hands.global_transform
	if _drawn:
		# up out of the row first
		kept.origin += kept.basis.y.normalized() * 0.30 * smoothstep(0.0, 0.16, t) * (_known if _slot else 1.0)
	var taken := smoothstep(0.05 if _drawn else 0.0, lerpf(0.36, 0.30, _bound), t)
	var put := smoothstep(lerpf(0.74, 0.60, _bound), 1.0, t)
	var lies := global_transform * Transform3D(Basis(Vector3.BACK, Vector3.RIGHT, Vector3.UP), Vector3(_spine.x, _place.middle.y - 0.0016, _spine.y))
	# (seen from where the eye will be: so it stays in the middle of the picture while the last steps are made)
	if t < 1.0:
		lies = eye * _camera.stand("desk").affine_inverse() * lies
	# in hand it is held by the middle of what is open, on the desk by its spine
	var size := Vector2(HIGH, WIDE).lerp(_page, smoothstep(0.3, 0.9, t))
	hand.origin -= hand.basis.y * size.x * (0.5 - (0.5 * _open if _cover.size.x > 0.0 else 0.0))
	var pose := kept.interpolate_with(hand, taken)
	if _drawn:
		pose.origin.y += 0.15 * sin(PI * taken)
	_case.global_transform = pose.interpolate_with(lies, put)
	_shape(size)
	_hinge.basis = Basis(Vector3.RIGHT, PI * _open * lerpf(0.93, 0.998, put))
	_paint.set_shader_parameter("desk", 1.0 if _hands else smoothstep(0.05, 0.5, t))
	_paint.set_shader_parameter("nearer", 0.3 if t > 0.16 and t < 0.97 else 1.0)
	var fall := smoothstep(0.62, 1.0, t)
	var wide := _page.x * (1.0 + clampf(-cos(PI * _open), 0.0, 1.0))
	_shadow.visible = fall > 0.0
	_shadow.position = Vector3(_spine.x + _page.x - wide / 2, _place.middle.y - 0.0036, _spine.y + 0.004)
	var soft := lerpf(0.16, 0.035, fall)
	_shadow.scale = Vector3(wide + 2 * soft, _page.y + 2 * soft, 1)
	_shadow.material_override.set_shader_parameter("size", Vector3(wide / 2, _page.y / 2, soft))
	_shadow.material_override.set_shader_parameter("dark", 0.85 * fall)


# the boards as large as the page wants them, the papers on them where it has its own
func _shape(size: Vector2) -> void:
	var grown := Vector3(size.y / WIDE, size.x / HIGH, 1)
	_part.back.scale = grown
	_part.front.scale = grown
	# (as wide as the folder in the drawer, with the name on it; while the folder opens it draws back behind the board, as
	# the name stands on the page from there on)
	var small := smoothstep(0.3, 0.6, _open)
	_part.tab.position = Vector3(0, size.x - TAB * small, -0.001 * small)
	_part.tab.scale = Vector3(size.y / WIDE, 1, 1)
	# (the sheet lies on its face: its own up is the page's top, the spine on its left)
	var edge := Vector2(EDGE, EDGE) * smoothstep(0.3, 0.9, _way) + Vector2(0.006, 0.010) * (1.0 - smoothstep(0.3, 0.9, _way))
	_part.paper.transform = Transform3D(Basis(Vector3.UP * (size.x - 2 * edge.x), Vector3.LEFT * (size.y - 2 * edge.y), Vector3.BACK), Vector3(0, size.x / 2, 0.0016))


# ------------------------------------------------------------ for the page: where its papers lie

func _lay() -> void:
	if not _here:
		return
	var camera := get_viewport().get_camera_3d()
	var rest := _way == 1.0 and _open == 1.0 and not _back
	# a page can be read from the side it is seen on
	var seen := func(what: Node3D, out: Vector3, least := 0.12) -> bool: return (what.global_basis * out).normalized().dot((camera.global_position - what.global_position).normalized()) > least
	var papers := {"sheet": [], "cover": [], "tab": [], "rest": rest, "way": snappedf(_way, 0.01)}
	var paper: Node3D = _part.paper
	# whoever sees the inside of the cover, or its edge, has it out of the way
	var clear: bool = _open > 0.4 and not _back and not _shutting and seen.call(_hinge, Vector3.FORWARD, 0.0)
	if clear and seen.call(paper, Vector3.BACK):
		papers.sheet = _corners(camera, paper, Rect2(-0.5, -0.5, 1, 1), 0.0, false)
	if clear and _cover.size.x > 0.0 and seen.call(_hinge, Vector3.FORWARD):
		# seen from behind: the far edge from the spine is on the left
		var left := _spine.x - _cover.position.x
		var top := _cover.position.y - _spine.y
		# (on the way the board is still smaller, and what lies on it with it)
		var k := Vector2(_part.front.scale.x * WIDE / _page.y, _part.front.scale.y * HIGH / _page.x)
		papers.cover = _corners(camera, _hinge, Rect2(Vector2(top, left - _cover.size.x) * k, Vector2(_cover.size.y, _cover.size.x) * k), _part.front.position.z - 0.0005, true)
	if _open < 0.3:
		var tab: MeshInstance3D = _part.tab
		if seen.call(_case, Vector3.BACK):
			var box := Rect2(-WIDE / 2 + 0.006, 0, WIDE - 0.012, TAB)
			papers.tab = _upright(camera, tab, box, 0.0008)
	var now := str(papers)
	if now != _last:
		_last = now
		laid.emit(papers)


# four corners as the page counts them, for a page on `what` (x: down the page, y: away from the spine). `turned`: on the
# inside of the cover, where away from the spine is to the left
func _corners(camera: Camera3D, what: Node3D, box: Rect2, z: float, turned: bool) -> Array:
	var a := box.position
	var b := box.end
	var all: Array[Vector2]
	if what == _part.paper:
		all = [Vector2(a.x, b.y), Vector2(b.x, b.y), Vector2(b.x, a.y), Vector2(a.x, a.y)]
	elif turned:
		all = [Vector2(a.x, b.y), Vector2(a.x, a.y), Vector2(b.x, a.y), Vector2(b.x, b.y)]
	return _seen_at(camera, what, all, z)


func _upright(camera: Camera3D, what: Node3D, box: Rect2, z: float) -> Array:
	var a := box.position
	var b := box.end
	return _seen_at(camera, what, [Vector2(a.x, b.y), Vector2(b.x, b.y), Vector2(b.x, a.y), Vector2(a.x, a.y)], z)


func _seen_at(camera: Camera3D, what: Node3D, points: Array[Vector2], z: float) -> Array:
	var screen := get_viewport().get_visible_rect().size
	var all := []
	for at in points:
		var point := what.to_global(Vector3(at.x, at.y, z))
		if camera.is_position_behind(point):
			return []
		var seen := camera.unproject_position(point) / screen
		all.append_array([snappedf(seen.x, 0.00001), snappedf(seen.y, 0.00001)])
	return all
