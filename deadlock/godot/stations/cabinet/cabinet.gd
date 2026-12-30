extends Node3D
## The filing cabinet's top drawer: it slides out, and a folder for every player found stands up in it. All text is the
## page's (deadlock/next/cabinet.js): the name typed on the label card, the names on the folders' tabs. This tells it with
## every picture where they lie. Everything here is in the cabinet's own axes, the same as the place `cabinet`.

signal laid(papers: Dictionary)

## the same as in dev/deadlock/office3d/things.py: the drawer's middle, how far it slides out, the cabinet's face, a folder
const MIDDLE := 1.2125
const OUT := 0.62
const FACE := 0.33
const WIDE := 0.366
const HIGH := 0.22
const TAB := 0.057
const LEAN := 0.314
## the card on its front: how wide, how high, how far above the middle
const CARD := Vector3(0.312, 0.098, 0.036)
## where the first folder's foot stands with the drawer out, the last one's, and the widest gap
const FIRST := FACE + 0.1
const LAST := FACE + OUT - 0.022
const GAP := 0.085
## the eye is over the drawer's front: the farther back, the more a folder covers of the one behind it. So the first gap is this much
## wider than the middle one, and the last as much narrower
const WIDER := 0.16
const FOOT := MIDDLE - 0.137

## seconds: out (after a moment, in step with the eye that rises over it: any sooner and its front would fill the window), in, one folder up, between two of them
const PULL := 0.70
const AFTER := 0.12
const PUSH := 0.42
const RISE := 0.24
const NEXT := 0.022
## how far a folder that is pointed at comes up
const LIFT := 0.013

## 0 shut, 1 all the way out
var _out := 0.0
var _here := false
var _pulled := false
var _files: Array[MeshInstance3D] = []
var _none := false
var _touched := -1
var covered := false
## the folder whose place stands empty, as it is out on the desk
var _lent := -1
var _slide: Tween
var _stand: Tween
var _hold: Tween
var _last := ""
var _held: ShaderMaterial
var _light := 0.0
var _shine: Tween
var _paint: ShaderMaterial = load("res://stations/cabinet/folder.tres")
var _front: ShaderMaterial
var _room: ShaderMaterial = load("res://look/still.tres")

@onready var _still := $"../Still"
@onready var _drawer := Node3D.new()
@onready var _box: MeshInstance3D = _still.get_node("Open/box")


func _ready() -> void:
	add_child(_drawer)
	# the front was lit shut and the box behind it pulled out: from now on they move together
	_still.get_node("Front").reparent(_drawer)
	_drawer.position.z = OUT
	_box.reparent(_drawer)
	_still.get_node("Folder").hide()
	_held = _paint.duplicate()
	_front = _paint.duplicate()
	_front.set_shader_parameter("crowd", 0.0)
	_slid(0.0)
	RenderingServer.frame_pre_draw.connect(_lay)


## The page is at `place` now: at "drawer" it is out, anywhere else it is shut.
func visit(place: String, cut := false) -> void:
	_here = place == "cabinet" or place == "drawer"
	_last = ""
	_turn_on(1.0 if _here else 0.0, cut)
	var pulled := place == "drawer"
	if pulled == _pulled and not cut:
		return
	_pulled = pulled
	if _slide:
		_slide.kill()
	var goal := 1.0 if pulled else 0.0
	if cut:
		_slid(goal)
		return skip()
	_slide = create_tween()
	var move := _slide.tween_method(_slid, _out, goal, (PULL if pulled else PUSH) * maxf(0.4, absf(goal - _out)))
	move.set_ease(Tween.EASE_IN_OUT).set_trans(Tween.TRANS_SINE if pulled else Tween.TRANS_CUBIC)
	if pulled and _out == 0.0:
		move.set_delay(AFTER)


## What stands in the drawer: `n` folders, or with `none` the card that says nobody was found. In a shut drawer they stand
## there at once and come out with it; in an open one the old ones go down and the new ones come up.
func file(n: int, none := false) -> void:
	touch(-1)
	if _stand:
		_stand.kill()
	_stand = null
	var rise := _out > 0.0
	if rise and not _files.is_empty():
		_stand = create_tween().set_parallel()
		for one in _files:
			_stand.tween_method(_up.bind(one), one.get_meta("up"), 0.0, RISE * 0.6)
		_stand.chain().tween_callback(_put.bind(n, none, true))
	else:
		_put(n, none, rise)


## Folder `i` where it stands now, taken out of the row; null if there is none. -1: all of them stand there again.
func lend(i: int) -> Node3D:
	if i >= _files.size() or (i >= 0 and (_none or not _files[i].visible and _out > 0.0)):
		return null
	if _lent >= 0 and _lent < _files.size():
		_files[_lent].visible = _out > 0.0
	_lent = i
	if i < 0:
		return null
	_files[i].visible = false
	return _files[i]


## Holds one folder a little out of the row; none at -1.
func touch(i: int) -> void:
	if i == _touched or i >= _files.size():
		return
	if _hold:
		_hold.kill()
	_let_go()
	_touched = i
	if i < 0:
		return
	_files[i].material_override = _held
	_held.set_shader_parameter("crowd", 0.0 if i == _files.size() - 1 else 1.0)
	_hold = create_tween()
	_hold.tween_method(_lift, 0.0, 1.0, 0.12).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_QUAD)


## The search failed: the drawer catches on its lock.
func jam() -> void:
	if _slide:
		_slide.kill()
	_pulled = false
	_slide = create_tween()
	if _out > 0.0:
		_slide.tween_method(_slid, _out, 0.0, PUSH * 0.6)
	for tug: float in [0.022, 0.015]:
		_slide.tween_method(_slid, 0.0, tug, 0.07)
		_slide.tween_method(_slid, tug, 0.0, 0.08)


# the lamp over the cabinet is on for whoever stands here
func _turn_on(goal: float, cut: bool) -> void:
	if _shine:
		_shine.kill()
	if goal == _light:
		return
	_shine = create_tween()
	_shine.tween_method(_shone, _light, goal, 0.7)
	if cut:
		_shine.custom_step(9.0)


func _shone(k: float) -> void:
	_light = k
	var at := to_global(Vector3(0, MIDDLE + 0.10, FACE + 0.12))
	_room.set_shader_parameter("beam", Vector4(at.x, at.y, at.z, k))


## Ends every move where it was going.
func skip() -> void:
	for move: Tween in [_slide, _stand, _hold, _shine]:
		if move and move.is_valid():
			move.custom_step(9.0)


func _slid(out: float) -> void:
	_out = out
	_drawer.position.z = out * OUT
	_box.visible = out > 0.0
	for i in _files.size():
		_files[i].visible = out > 0.0 and i != _lent
	if out == 0.0 and not _pulled and _slide:
		_empty()


func _empty() -> void:
	for one in _files:
		one.queue_free()
	_files.clear()
	_touched = -1
	_lent = -1


func _put(n: int, none: bool, rise: bool) -> void:
	_empty()
	_none = none
	var count := 1 if none else n
	var gap := minf(GAP, (LAST - FIRST) / maxf(1, count - 1))
	_stand = create_tween().set_parallel() if rise and count else null
	for i in count:
		var one := MeshInstance3D.new()
		one.mesh = (_still.get_node("Folder/" + ("slip" if none else "one")) as MeshInstance3D).mesh
		one.material_override = _own(i, count)
		one.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
		# (the box was modelled pulled out, the drawer's own middle is where it is shut)
		var far := float(i) / maxf(1.0, count - 1)
		one.set_meta("z", FIRST + (0.0 if count > 1 else 0.2 if none else 0.09) + (far + WIDER * far * (1.0 - far)) * gap * (count - 1) - OUT)
		one.visible = _out > 0.0
		_drawer.add_child(one)
		_files.append(one)
		_up(0.0 if rise else 1.0, one)
		if rise:
			_stand.tween_method(_up.bind(one), 0.0, 1.0, RISE).set_delay(i * NEXT).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)


# the foremost one stands in the open
func _own(i: int, count: int) -> ShaderMaterial:
	return _front if i == count - 1 else _paint


# how far a folder has come up through the drawer's floor
func _up(k: float, one: MeshInstance3D, lift := 0.0) -> void:
	one.set_meta("up", k)
	var lean := Basis(Vector3.RIGHT, -LEAN)
	one.transform = Transform3D(lean, Vector3(0, FOOT - (1.0 - k) * 0.30, one.get_meta("z")) + lean.y * lift)


func _lift(k: float) -> void:
	_held.set_shader_parameter("held", k)
	_up(1.0, _files[_touched], k * LIFT)


func _let_go() -> void:
	if _touched >= 0 and _touched < _files.size():
		_files[_touched].material_override = _own(_touched, _files.size())
		_up(1.0, _files[_touched])
	_touched = -1


# ------------------------------------------------------------ for the page: where its papers lie

func _lay() -> void:
	if not _here:
		return
	# a folder is carried past before it, and what the page lays down would lie over that
	if covered:
		if _last != "covered":
			_last = "covered"
			laid.emit({"card": [], "pull": [], "files": [], "slip": []})
		return
	var camera := get_viewport().get_camera_3d()
	var files := []
	for i in _files.size():
		files.append([] if _none or i == _lent or not _seen(camera, i) else _corners(camera, _files[i], 0, HIGH + TAB / 2, WIDE - 0.012, TAB, 0.002))
	var papers := {
		"card": _corners(camera, _drawer, 0, MIDDLE + CARD.z, CARD.x, CARD.y, FACE + 0.0235),
		"pull": _corners(camera, _drawer, 0, MIDDLE - 0.043, 0.36, 0.06, FACE + 0.05),
		"files": files,
		"slip": _corners(camera, _files[0], 0, 0.125, 0.34, 0.25, 0.002) if _none and _files and _seen(camera, 0) else [],
	}
	var now := str(papers)
	if now != _last:
		_last = now
		laid.emit(papers)


# four corners of a flat thing on `what`, as shares of the screen; none if one of them is behind the eye
func _corners(camera: Camera3D, what: Node3D, x: float, y: float, w: float, h: float, z: float) -> Array:
	var screen := get_viewport().get_visible_rect().size
	var all := []
	for at: Vector2 in [Vector2(-1, 1), Vector2(1, 1), Vector2(1, -1), Vector2(-1, -1)]:
		var point := what.to_global(Vector3(x + at.x * w / 2, y + at.y * h / 2, z))
		if camera.is_position_behind(point):
			return []
		var seen := camera.unproject_position(point) / screen
		all.append_array([snappedf(seen.x, 0.00001), snappedf(seen.y, 0.00001)])
	return all


# whether nothing covers folder i's tab: neither the cabinet, nor the drawer's front, nor the folders before it
func _seen(camera: Camera3D, i: int) -> bool:
	var one := _files[i]
	var top := 0.25 if _none else HIGH + TAB
	# (a folder held up covers a little of the one behind it, and that is fine)
	var spare := 0.4 if _touched >= 0 else 0.12
	var low := one.to_global(Vector3(0, 0.06 if _none else HIGH + TAB * spare, 0))
	if to_local(one.to_global(Vector3(0, top, 0))).z < FACE or camera.is_position_behind(low):
		return false
	var line := camera.unproject_position(low).y
	var before: Array[Vector3] = [_drawer.to_global(Vector3(0, MIDDLE + 0.156, FACE))]
	if i + 1 < _files.size():
		before.append(_files[i + 1].to_global(Vector3(0, HIGH + TAB, 0)))
	return before.all(func(edge: Vector3) -> bool: return camera.is_position_behind(edge) or camera.unproject_position(edge).y >= line)
