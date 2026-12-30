extends Node3D
## The line-up: every hero stands on a plinth, best win rate first, each plinth as high as they win: a bar chart to walk along. The page
## says who stands where and how high (deadlock/next/lineup.js) and has the heroes' own pictures and all text; this moves the plinths, and tells
## it with every picture where a hero, their shadow and their label are. The wall has room for about a dozen, so the line itself moves along it.
## In the wall's own axes, the same as the place `lineup`: x along it, z toward the viewer. Places in the line count from its
## own beginning, in metres.

signal laid(papers: Dictionary)

## the same as in dev/deadlock/office3d/lineup.py: the wall's face, what of it was photographed (x, y), the lamps; a plinth's front
const FACE := 0.08
const WALL := [-2.45, 2.45, 0.20, 3.10]
const LAMPS: Array[float] = [-2.04, -1.02, 0.0, 1.02, 2.04]
const BULB := [2.11, 0.25]
const HOOK := 1.12 * 0.46
const FRONT := 0.48
const SHEET := Vector2i(2048, 1624)
## the same as in lineup.js: how high 50% is, and a point of win rate; how wide one of them is
const EVEN := 1.32
const POINT := 0.04
const SLOT := 0.40
## what is free for the scale before the first of them
const SCALE := 0.14
## how far along the wall anyone is seen
const HALF := 2.40
## a picture on its plinth: across, up, how far off the wall; how its shadow falls: aside, down, how much larger
const HERO := Vector3(0.40, 0.543, 0.33)
const THROWN := Vector3(0.05, -0.07, 1.10)
## a label: across, up, how far under the plinth's top
const TAG := Vector3(0.384, 0.200, 0.054)
## at most so many in view: standing there are 13, a few more pass by while they change places
const MANY := 20

## seconds: into another order, out of the line and back into it, one that is pointed at
const SORT := 0.6
const STEP := 0.3
const BACK := 0.4
const LEAN := 0.12
## how far the picked one comes forward
const FORWARD := 0.26

class Suspect:
	var id := 0
	## where along the line and how high, now, before and after a walk
	var at := Vector2.ZERO
	var from := Vector2.ZERO
	var to := Vector2.ZERO
	var out := 0.0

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
var _behind := 1.1
var _eyes := 1.5
var _dirty := true
var _rested := false
var _last := ""
var _eye := Transform3D()

## the wall's and the lamps' paint; nothing stands here before its picture has come
var _paints: Array[ShaderMaterial] = []
var _plinths: Crowd
var _shades: Crowd
@onready var _hands := Node3D.new()
@onready var _place: Place = $"../Places/lineup"
@onready var _camera: Camera3D = $"../Camera"


func _ready() -> void:
	add_child(_hands)
	RenderingServer.frame_pre_draw.connect(_lay)
	get_viewport().size_changed.connect(func() -> void:
		_measure()
		slide(_middle, 0.0))


## The wall's picture is here: message `dress`. It is fetched on the way here, so the room's first picture doesn't wait for it.
func dress() -> void:
	if _plinths:
		return
	var picture := Image.create_from_data(SHEET.x, SHEET.y, false, Image.FORMAT_L8, Look.grey("lineup"))
	picture.generate_mipmaps()
	var sheet := ImageTexture.create_from_image(picture)
	var made: Node3D = (load("res://stations/lineup/set.glb") as PackedScene).instantiate()

	var wall := QuadMesh.new()
	wall.size = Vector2(WALL[1] - WALL[0], WALL[3] - WALL[2])
	_hang(wall, Vector3((WALL[0] + WALL[1]) / 2, (WALL[2] + WALL[3]) / 2, FACE), sheet, true)
	_hang(_row((made.find_child("lamp") as MeshInstance3D).mesh), Vector3(0, BULB[0] + HOOK, BULB[1]), sheet, false)
	# it is a slab before the office's own wall
	var slab := BoxMesh.new()
	slab.size = Vector3(wall.size.x + 0.02, wall.size.y + 0.02, FACE - 0.012)
	var dark := StandardMaterial3D.new()
	dark.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
	dark.albedo_color = Color(0.045, 0.045, 0.045)
	var behind := MeshInstance3D.new()
	behind.mesh = slab
	behind.material_override = dark
	behind.position = Vector3(0, (WALL[2] + WALL[3]) / 2, FACE / 2)
	add_child(behind)

	var stone := ShaderMaterial.new()
	stone.shader = load("res://stations/lineup/plinth.gdshader")
	stone.set_shader_parameter("sheet", sheet)
	_plinths = _crowd((made.find_child("plinth") as MeshInstance3D).mesh, stone, MANY)
	var card := QuadMesh.new()
	card.size = Vector2(0.6, 1.4)
	card.center_offset = Vector3(0, -0.64, 0)
	var shade := ShaderMaterial.new()
	shade.shader = load("res://stations/lineup/shade.gdshader")
	_shades = _crowd(card, shade, MANY)
	made.free()
	_measure()
	_stand()


# all lamps as one thing
func _row(lamp: Mesh) -> Mesh:
	var one := lamp.surface_get_arrays(0)
	var points := PackedVector3Array()
	var places := PackedVector2Array()
	var corners := PackedInt32Array()
	for x in LAMPS:
		var before := points.size()
		points.append_array(Transform3D(Basis(), Vector3(x, 0, 0)) * (one[Mesh.ARRAY_VERTEX] as PackedVector3Array))
		places.append_array(one[Mesh.ARRAY_TEX_UV])
		for i: int in one[Mesh.ARRAY_INDEX]:
			corners.append(before + i)
	var all := []
	all.resize(Mesh.ARRAY_MAX)
	all[Mesh.ARRAY_VERTEX] = points
	all[Mesh.ARRAY_TEX_UV] = places
	all[Mesh.ARRAY_INDEX] = corners
	var row := ArrayMesh.new()
	row.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, all)
	return row


func _hang(mesh: Mesh, at: Vector3, sheet: Texture2D, wall: bool) -> void:
	var paint := ShaderMaterial.new()
	paint.shader = load("res://stations/lineup/set.gdshader")
	paint.set_shader_parameter("sheet", sheet)
	paint.set_shader_parameter("wall", wall)
	_paints.append(paint)
	var thing := MeshInstance3D.new()
	thing.mesh = mesh
	thing.material_override = paint
	thing.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	thing.position = at
	add_child(thing)


# a line on the wall is further off than the plinth it measures: painted so much further from the eye's height, they agree
func _measure() -> void:
	if not _plinths:
		return
	var eye := to_local(_camera.stand("lineup").origin)
	_behind = (eye.z - FACE) / (eye.z - FRONT)
	_eyes = eye.y
	for paint: ShaderMaterial in _paints + [_plinths.paint]:
		paint.set_shader_parameter("rates", Vector4(EVEN, POINT, _eyes, _behind))


# how high on the wall a height of the plinths is painted
func _painted(y: float) -> float:
	return _eyes + (y - _eyes) * _behind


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


# the middle of a plinth's top
func _where(s: Suspect) -> Vector3:
	var way := s.to.x - s.from.x
	var t := 0.0 if is_zero_approx(way) else clampf((s.at.x - s.from.x) / way, 0.0, 1.0)
	# whoever climbs goes past before the others
	var past := sin(PI * t) * (minf(1.0, -way / SLOT) if way < 0.0 else 0.0)
	var z := 0.36 * past + 0.04 * s.out
	if s == _ahead:
		z += FORWARD * smoothstep(0.0, 1.0, _step)
	return Vector3(s.at.x - _middle, s.at.y, z)


# puts everyone in view where they are now
func _stand() -> void:
	_dirty = true
	if not _plinths:
		return
	for i in _line.size():
		var s := _line[i]
		var at := _where(s)
		if absf(at.x) > HALF - 0.05:
			continue
		_plinths.put(at, 1.0, Vector4(s.out, s.id % 2, 0, 0))
		_shades.put(Vector3(at.x * _behind + 0.02, _painted(at.y) - 0.03, FACE + 0.003), 1.0, Vector4.ZERO)
	for crowd: Crowd in [_plinths, _shades]:
		crowd.drop()

	var light := Vector4.ZERO
	if _ahead:
		var at := _where(_ahead)
		light = Vector4(at.x, at.y + 0.1, 1.0, _dark)
		# the file comes up before the plinth, under the hero
		var up := smoothstep(0.0, 0.8, _step)
		_hands.transform = Transform3D(Basis(Vector3.RIGHT, -0.16).scaled(Vector3.ONE * 0.86), at + Vector3(0, -0.40 - 0.45 * (1.0 - up), FRONT + 0.08))
	for paint: ShaderMaterial in _paints + [_plinths.paint]:
		paint.set_shader_parameter("stage", light)
	if _line:
		_paints[0].set_shader_parameter("crown", Vector3((_line[0].at.x - _middle) * _behind, _painted(_line[0].at.y + 0.34), 0.75))


# ------------------------------------------------------------ for the page: where faces and placards are

func _told() -> bool:
	return (_here or _leaving) and not covered and _plinths != null


func _lay() -> void:
	if not (_here or _leaving) or not _plinths:
		return
	var camera := get_viewport().get_camera_3d()
	var rest := not _moves() and not _leaving
	if not _dirty and rest == _rested and camera.global_transform.is_equal_approx(_eye) and _last != "":
		return
	_dirty = false
	_rested = rest
	_eye = camera.global_transform
	var papers := {"who": [], "ruler": [], "rest": rest, "sorts": _sort != null, "at": snappedf(_middle, 0.0001), "half": snappedf(_half(), 0.0001), "wide": snappedf(_wide(), 0.0001)}
	# (nothing can be read from far to the side)
	if _told() and -camera.global_basis.z.dot(-global_basis.z) > 0.6:
		var edge := minf(HALF - 0.05, _wide() + SLOT)
		for s in _line:
			var at := _where(s)
			if absf(at.x) > edge:
				continue
			var where := global_transform * Transform3D(Basis(), at)
			var hero := Seen.corners(camera, where, Rect2(-HERO.x / 2, 0, HERO.x, HERO.y), HERO.z)
			if hero:
				var thrown := Rect2((at.x + THROWN.x) * _behind - HERO.x * THROWN.z / 2, _painted(at.y + THROWN.y), HERO.x * THROWN.z, HERO.y * THROWN.z)
				papers.who.append([s.id, hero, Seen.corners(camera, where, Rect2(-TAG.x / 2, -TAG.z - TAG.y, TAG.x, TAG.y), FRONT + 0.001),
						Seen.corners(camera, global_transform, thrown, FACE + 0.004), snappedf(at.z, 0.01)])
		# the scale stands where the line begins: 44 to 58%
		papers.ruler = Seen.corners(camera, global_transform, Rect2(-_middle * _behind, _painted(EVEN - 6 * POINT), SCALE, 14 * POINT * _behind), FACE)
	var now := str(papers)
	if now != _last:
		_last = now
		laid.emit(papers)


# (each of them ends with one more picture, in which it is gone: so the page hears that the line rests)
func _moves() -> bool:
	return [_sort, _slide, _pace].any(func(t: Tween) -> bool: return t != null and t.is_valid() and t.is_running())
