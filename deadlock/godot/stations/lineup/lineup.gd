extends Node3D
## The line-up: the heroes stand along a pale wall, best win rate first, as high against its lines as they win. The page says
## who stands where and how high (deadlock/next/lineup.js) and has all text and the pictures; this moves them, and tells it
## with every picture where a face and a placard are. The wall has room for about a dozen, so the line itself moves along it.
## In the wall's own axes, the same as the place `lineup`: x along it, z toward the viewer. Places in the line count from its
## own beginning, in metres.

signal laid(papers: Dictionary)

## the same as in dev/deadlock/office3d/things.py: a placard (across, up, its middle under the top of the head, how far before it),
## the board's face and height, the partition's top, and how much further from the eye's height a line is painted than a head reads
const TAG := [0.335, 0.150, 0.560, 0.172]
const BOARD := 0.078
const BOARD_UP := Vector2(0.45, 2.66)
const LEDGE := Vector2(0.62, 0.775)
const BEHIND := 1.075
const EYE := 1.42
## the line stands this far off the wall; how wide one of them is; how far along the wall anyone is seen
const LINE := 0.36
const SLOT := 0.36
const HALF := 2.40
## the lamp (lights.py), for the shadows
const LAMP := Vector2(2.95, 2.45)
## a face as the page's picture shows it: across, up, how far over the head it begins
const FACE := Vector3(0.40, 0.53, 0.025)
const KINDS := 5
## at most so many in view: standing there are 13, a few more pass by while they change places. And of one kind of head
const MANY := 20
const HEADS := 14

## seconds: into another order, out of the line and back into it, one that leans out
const SORT := 0.6
const STEP := 0.3
const BACK := 0.4
const LEAN := 0.12
## how far the picked one steps forward
const FORWARD := 0.26

class Suspect:
	var id := 0
	var kind := 0
	## where along the line and how high, now, before and after a walk
	var at := Vector2.ZERO
	var from := Vector2.ZERO
	var to := Vector2.ZERO
	var out := 0.0
	var faced := false

class Crowd:
	var many := MultiMesh.new()
	var thing := MultiMeshInstance3D.new()
	var paint: ShaderMaterial
	var _where := PackedVector4Array()
	var _what := PackedVector4Array()

	## one more: where, how large, and what the shader is told of it
	func put(at: Vector3, size: float, what: Vector4) -> void:
		if _where.size() == many.instance_count:
			return
		_where.append(Vector4(at.x, at.y, at.z, size))
		_what.append(what)

	func drop() -> void:
		thing.visible = not _where.is_empty()
		if _where:
			# (whoever isn't there has no size)
			_where.resize(many.instance_count)
			_what.resize(many.instance_count)
			paint.set_shader_parameter("where", _where)
			paint.set_shader_parameter("what", _what)
		_where = PackedVector4Array()
		_what = PackedVector4Array()

var _line: Array[Suspect] = []
var _by_id := {}
var _tiers: Array[Vector2] = []
var _long := 0.0
## the place in the line that stands before the wall's middle
var _middle := 0.0
var _here := false
var _up := false
var _leaving := false
var _leaning := {}
## the one who stands forward with a file, and how far
var _ahead: Suspect
var _step := 0.0
## how far the light has closed in on one of them
var _dark := 0.0
var _sort: Tween
var _slide: Tween
var _hold: Tween
var _pace: Tween
## the folder is before the line: what the page lays down would lie over it
var covered := false:
	set(now):
		if now != covered:
			covered = now
			_stand()
var _dirty := true
var _rested := false
var _last := ""
var _eye := Transform3D()

var _paint: ShaderMaterial = load("res://stations/lineup/suspect.tres")
var _room: ShaderMaterial = load("res://look/still.tres")
var _bodies: Crowd
var _heads: Array[Crowd] = []
var _shades: Crowd
var _marks: Crowd
@onready var _hands := Node3D.new()
@onready var _place: Place = $"../Places/lineup"


func _ready() -> void:
	add_child(_hands)
	$"../Still/Suspect".hide()
	RenderingServer.frame_pre_draw.connect(_lay)
	get_viewport().size_changed.connect(func() -> void: slide(_middle, 0.0))


# the figures are made on the first visit: the room's first picture doesn't wait for them
func _make() -> void:
	var made := $"../Still/Suspect"
	_bodies = _crowd((made.get_node("body") as MeshInstance3D).mesh, _paint, MANY)
	for kind in KINDS:
		_heads.append(_crowd((made.get_node("k%d" % kind) as MeshInstance3D).mesh, _paint, HEADS))
	var card := QuadMesh.new()
	card.size = Vector2(0.5, 1.4)
	card.center_offset = Vector3(0, -0.64, 0)
	var shade := ShaderMaterial.new()
	shade.shader = load("res://stations/lineup/shade.gdshader")
	_shades = _crowd(card, shade, MANY)
	# a black strip down the board where a new tier begins
	var strip := QuadMesh.new()
	strip.size = Vector2(0.018, BOARD_UP.y - BOARD_UP.x)
	_marks = _crowd(strip, shade, 8)


# `n` of one thing in one draw. Where each is goes to their own material as a list, and nothing in the MultiMesh is touched
# again, not even how many are seen: our web engine garbles it then.
func _crowd(mesh: Mesh, material: ShaderMaterial, n: int) -> Crowd:
	var crowd := Crowd.new()
	crowd.paint = material.duplicate()
	crowd.many.transform_format = MultiMesh.TRANSFORM_3D
	crowd.many.mesh = mesh
	crowd.many.instance_count = n
	for i in n:
		crowd.many.set_instance_transform(i, Transform3D())
	crowd.thing.multimesh = crowd.many
	crowd.thing.material_override = crowd.paint
	crowd.thing.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	# (they never leave this box)
	crowd.thing.custom_aabb = AABB(Vector3(-HALF, -1, 0), Vector3(2 * HALF, 4, 1.2))
	add_child(crowd.thing)
	crowd.drop()
	return crowd


# ------------------------------------------------------------ what the page says

## Who stands in the line, message `line` of bridge.gd; `walk`: from where they stand now into the new order.
func line_up(who: Array, tiers: Array, walk: bool) -> void:
	_finish(_sort)
	var known := _by_id
	_by_id = {}
	_line = []
	for one: Array in who:
		var id := int(one[0])
		var s: Suspect = known.get(id)
		if not s:
			s = Suspect.new()
			s.id = id
			s.kind = id % KINDS
			s.at = Vector2(one[1], one[2])
		s.from = s.at
		s.to = Vector2(one[1], one[2])
		_by_id[id] = s
		_line.append(s)
	_tiers.clear()
	for tier: Array in tiers:
		_tiers.append(Vector2(tier[0], tier[1]))
	_long = _tiers[-1].y if _tiers else 0.0
	if _ahead:
		_ahead = _by_id.get(_ahead.id)
	_sort = create_tween()
	_sort.tween_method(_sorted, 0.0, 1.0, SORT)
	_sort.tween_callback(func() -> void:
		_sort = null
		_stand())
	if not walk or not _here:
		_finish(_sort)
	slide(_middle, 0.0)


## The line moves until `middle` stands before the middle of the wall, as far as it goes.
func slide(middle: float, seconds: float) -> void:
	if _slide:
		_slide.kill()
	var half := _half()
	var goal := clampf(middle, half, maxf(half, _long + 0.12 - half))
	if seconds <= 0.0:
		return _slid(goal)
	_slide = create_tween()
	_slide.tween_method(_slid, _middle, goal, seconds).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC)
	_slide.tween_callback(func() -> void:
		_slide = null
		_stand())


## These lean out of the line, everyone else stands back.
func lean(ids: Array) -> void:
	_leaning = {}
	for id: float in ids:
		if _by_id.has(int(id)):
			_leaning[int(id)] = true
	if _hold:
		_hold.kill()
	_hold = create_tween()
	var before := {}
	for s in _line:
		before[s] = s.out
	_hold.tween_method(func(k: float) -> void:
		for s in _line:
			s.out = lerpf(before.get(s, 0.0), 1.0 if _leaning.has(s.id) else 0.0, k)
		_dirty = true
		_stand(), 0.0, 1.0, LEAN)


## These have their picture on the page.
func face(ids: Array) -> void:
	for id: float in ids:
		if _by_id.has(int(id)):
			_by_id[int(id)].faced = true
	_stand()


## Whether the page shows the pictures now: without them everyone has a head again.
func show_faces(up: bool) -> void:
	_up = up
	_stand()


## The page is at `place` now.
func visit(place: String) -> void:
	_leaving = _here or _leaving
	_here = place == "lineup"
	_last = ""
	if _here:
		_leaving = false
		# (what stands forward without a file on the desk goes back into the line)
		_stand()


func arrived(place: String) -> void:
	if place == "lineup" or not _leaving:
		return
	_leaving = false
	_last = ""
	laid.emit({})


## Suspect `id` steps forward with their file: the node it lies at, which moves with them; null if nobody by that number
## stands there. `at_once`: they stand there already. -1: whoever has none any more steps back.
func lend(id: int, at_once := false) -> Node3D:
	if id < 0:
		covered = false
		if _ahead:
			_go(0.0, BACK)
		return null
	var s: Suspect = _by_id.get(id)
	if not s:
		return null
	if _ahead != s:
		_step = 0.0
	_ahead = s
	if absf(s.at.x - _middle) > _half() - SLOT / 2:
		slide(s.at.x, 0.0)
	_go(1.0, 0.0 if at_once else STEP)
	return _hands


## Ends every move where it was going.
func skip() -> void:
	for move: Tween in [_sort, _slide, _hold, _pace]:
		_finish(move)


# ------------------------------------------------------------ how they move

func _finish(move: Tween) -> void:
	if move and move.is_valid():
		move.custom_step(9.0)


func _sorted(t: float) -> void:
	var k := smoothstep(0.0, 1.0, t)
	for s in _line:
		s.at = s.from.lerp(s.to, k)
	_stand()


func _slid(middle: float) -> void:
	_middle = middle
	_stand()


func _go(goal: float, seconds: float) -> void:
	if _pace:
		_pace.kill()
	if seconds <= 0.0:
		return _paced(goal)
	_pace = create_tween()
	_pace.tween_method(_paced, _step, goal, seconds).set_ease(Tween.EASE_IN_OUT).set_trans(Tween.TRANS_SINE)
	_pace.tween_callback(func() -> void:
		_pace = null
		_stand())


func _paced(step: float) -> void:
	_step = step
	_dark = step
	_stand()
	if step == 0.0:
		_ahead = null


## Half of what a window shows across at the line, and half of what there is of the line.
func _wide() -> float:
	var screen := get_viewport().get_visible_rect().size
	return maxf(_place.hold.x, _place.hold.y * screen.x / maxf(1.0, screen.y)) / 2


func _half() -> float:
	return minf(HALF, _wide())


func _where(s: Suspect) -> Vector3:
	var x := s.at.x - _middle
	var way := s.to.x - s.from.x
	var t := 0.0 if is_zero_approx(way) else clampf((s.at.x - s.from.x) / way, 0.0, 1.0)
	# whoever climbs walks past before the others, whoever falls behind them, in steps
	var past := sin(PI * t)
	var z := LINE + past * signf(-way) * minf(absf(way) * 0.3, 0.12 if way < 0.0 else 0.09) + 0.05 * s.out
	var y := s.at.y - absf(sin(PI * 3 * t)) * past * 0.012
	if s == _ahead:
		z += FORWARD * smoothstep(0.0, 1.0, _step)
	return Vector3(x, y, z)


# puts everyone in view where they are now
func _stand() -> void:
	_dirty = true
	if not _bodies:
		if _line.is_empty():
			return
		_make()
	var all := 0
	var bare := _bare()
	for s in _line:
		var at := _where(s)
		if absf(at.x) > HALF - 0.05 or all == MANY:
			continue
		for crowd: Crowd in [_bodies, _heads[s.kind]]:
			crowd.put(at, 1.0 + 0.03 * s.out, Vector4(1.0 if s.faced and bare else 0.0, 0.75 + fmod(s.id * 0.37, 0.6), s.out, 0))
		# thrown on by the lamp, which hangs over the middle: outward and down
		var far := (LAMP.y - BOARD) / (LAMP.y - at.z)
		_shades.put(Vector3(at.x * far + 0.05, LAMP.x - (LAMP.x - at.y) * far, BOARD + 0.004), far, Vector4(s.kind, 0.62, 0, 0))
		all += 1
	for i in range(1, _tiers.size()):
		var x := ((_tiers[i - 1].y + _tiers[i].x) / 2 - _middle) * BEHIND
		if absf(x) < HALF:
			_marks.put(Vector3(x, (BOARD_UP.x + BOARD_UP.y) / 2, BOARD + 0.0025), 1.0, Vector4(9, 0.92, 0, 0))
	for crowd: Crowd in _heads:
		crowd.drop()
	for crowd: Crowd in [_bodies, _shades, _marks]:
		crowd.drop()

	var light := Vector4.ZERO
	if _ahead:
		var at := _where(_ahead)
		var there := to_global(at)
		light = Vector4(there.z, at.y - 0.35, 1.0, _dark)
		# the file comes up from behind the partition into both hands
		var up := smoothstep(0.0, 0.8, _step)
		_hands.transform = Transform3D(Basis(Vector3.RIGHT, -0.16).scaled(Vector3.ONE * 0.86), at + Vector3(0, -0.66 - 0.45 * (1.0 - up), 0.20))
	_bodies.paint.set_shader_parameter("stage", light)
	for crowd in _heads:
		crowd.paint.set_shader_parameter("stage", light)
	_room.set_shader_parameter("stage", light)


# ------------------------------------------------------------ for the page: where faces and placards are

func _told() -> bool:
	return (_here or _leaving) and not covered


# whose picture is there has no head of their own
func _bare() -> bool:
	return _told() and _up


func _lay() -> void:
	if not (_here or _leaving):
		return
	var camera := get_viewport().get_camera_3d()
	var rest := not _moves() and not _leaving
	if not _dirty and rest == _rested and camera.global_transform.is_equal_approx(_eye) and _last != "":
		return
	_dirty = false
	_rested = rest
	_eye = camera.global_transform
	var papers := {"who": [], "signs": [], "ruler": [], "rest": rest, "at": snappedf(_middle, 0.0001), "half": snappedf(_half(), 0.0001), "wide": snappedf(_wide(), 0.0001)}
	# (nothing can be read from far to the side)
	if _told() and -camera.global_basis.z.dot(-global_basis.z) > 0.6:
		for s in _line:
			var at := _where(s)
			if absf(at.x) > HALF - 0.05:
				continue
			var where := global_transform * Transform3D(Basis.from_scale(Vector3.ONE * (1.0 + 0.03 * s.out)), at)
			var tag := Seen.corners(camera, where, Rect2(-TAG[0] / 2, -TAG[2] - TAG[1] / 2, TAG[0], TAG[1]), TAG[3] + 0.0035)
			if tag:
				papers.who.append([s.id, Seen.corners(camera, where, Rect2(-FACE.x / 2, FACE.z - FACE.y, FACE.x, FACE.y), 0.10), tag])
		var edge := _half() * BEHIND
		var low := EYE + (1.35 - EYE) * BEHIND
		var high := EYE + (2.01 - EYE) * BEHIND
		papers.ruler = Seen.corners(camera, global_transform, Rect2(-edge, low, 0.16, high - low), BOARD)
		for tier in _tiers:
			# a tier's letter stays over the part of it that is in view
			var from := maxf((tier.x - _middle) * BEHIND, -edge + 0.03)
			var to := (tier.y - _middle) * BEHIND
			papers.signs.append(Seen.corners(camera, global_transform, Rect2(from, 2.20, 0.9, 0.26), BOARD) if to - from > 0.22 and from < edge - 0.2 else [])
		var ledge := to_global(Vector3(0, LEDGE.x, LEDGE.y))
		papers.foot = snappedf(camera.unproject_position(ledge).y / get_viewport().get_visible_rect().size.y, 0.0001)
	var now := str(papers)
	if now != _last:
		_last = now
		laid.emit(papers)


# (each of them ends with one more picture, in which it is gone: so the page hears that the line rests)
func _moves() -> bool:
	return [_sort, _slide, _pace].any(func(t: Tween) -> bool: return t != null and t.is_valid() and t.is_running())
