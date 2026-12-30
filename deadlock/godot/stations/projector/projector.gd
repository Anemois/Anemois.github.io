extends Node3D
## The match projector. It throws a bright picture on the bare wall, and in that light the page has the matches (deadlock/next/reels.js):
## the page says where the picture is to be, so its text is flat and sharp and there before the room; here the lamps of the room go down, the light goes
## on, and on a walk the page is told where the picture lies. When a match is picked the light closes in on it while the reels turn.
## In the wall's own axes, the same as the place `projector`: x along it, z toward the viewer.

signal laid(papers: Dictionary)

const SHEET := Vector2i(1024, 768)
## as modelled in dev/deadlock/office3d/projector.py: where it stands in the widest window, and its lens
const STANDS := 0.74
const LENS := Vector3(0.68, 1.037, 1.066)
const DEEP := 1.25
## half of what it takes along the wall, and how far it stays from the window's edge
const HALF := 0.135
## seconds: the light closes in on a match, opens again, and how fast the reels turn (rounds a second)
const CLOSE := 0.26
const OPEN := 0.32
const TURNS := 1.3
## how far the light reaches beyond the walk's end before the room is dark again
const FOLDER := Vector3(0, 0.62, 1.15)

## the picture's middle and half size on the wall: all of it, and as it is lit now
var _all := Rect2()
var _lit := Rect2()
var _on := 0.0
var _here := false
var _leaving := false
var _side := false
var _sheet_seen := false
var _fade: Tween
var _frame: Tween
var _spin: Tween
var _last := ""
var _dirty := true
var _eye := Transform3D()
## the folder is before the picture: what the page has there would lie over it
var covered := false:
	set(now):
		if now != covered:
			covered = now
			_dirty = true

var _wall: ShaderMaterial = load("res://look/still.tres")
var _beam := MeshInstance3D.new()
var _machine: Node3D
var _reels: Array[Node3D] = []
@onready var _hands := Node3D.new()
@onready var _place: Place = $"../Places/projector"
@onready var _camera: Camera3D = $"../Camera"


func _ready() -> void:
	add_child(_hands)
	var cone := ArrayMesh.new()
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	# four sides from the lens to the picture's edges; the shader puts them there
	var points := PackedVector3Array()
	var round_: Array[Vector2] = [Vector2(-1, 1), Vector2(1, 1), Vector2(1, -1), Vector2(-1, -1)]
	for i in 4:
		var a := round_[i]
		var b := round_[(i + 1) % 4]
		points.append_array([Vector3(a.x, a.y, 0), Vector3(a.x, a.y, 1), Vector3(b.x, b.y, 1)])
	arrays[Mesh.ARRAY_VERTEX] = points
	cone.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arrays)
	_beam.mesh = cone
	_beam.custom_aabb = AABB(Vector3(-2.4, 0, 0), Vector3(4.8, 3.2, 1.6))
	_beam.material_override = ShaderMaterial.new()
	_beam.material_override.shader = load("res://stations/projector/beam.gdshader")
	_beam.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	add_child(_beam)
	_light(0.0)
	RenderingServer.frame_pre_draw.connect(_lay)


## Its picture is here: message `dress`.
func dress() -> void:
	if _machine:
		return
	var picture := Image.create_from_data(SHEET.x, SHEET.y, false, Image.FORMAT_L8, Look.grey("projector"))
	picture.generate_mipmaps()
	var paint := ShaderMaterial.new()
	paint.shader = load("res://stations/projector/machine.gdshader")
	paint.set_shader_parameter("sheet", ImageTexture.create_from_image(picture))
	_machine = (load("res://stations/projector/projector.glb") as PackedScene).instantiate()
	for part: MeshInstance3D in _machine.find_children("*", "MeshInstance3D", true, false):
		part.material_override = paint
		part.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	_reels = [_machine.find_child("feed"), _machine.find_child("takeup")]
	add_child(_machine)
	_stand()


## Where the page has its picture: x, y, width, height as shares of the window (message `screen`); `side`: with space beside it for the machine.
func screen(message: Dictionary) -> void:
	var was := _all
	_all = _on_wall(message.get("at"))
	_side = message.get("side", false) == true
	if _lit == was or not _frame:
		_stop(_frame)
		_lit = _all
	_stand()


## A match is picked: message `thread`; `at`: where it is, none for one that isn't in the picture. The reels turn until the camera has left.
func thread(message: Dictionary) -> void:
	var one: Variant = message.get("at")
	var goal := _on_wall(one) if one is Array else Rect2(_all.get_center() - Vector2(_all.size.x / 2, 0.01), Vector2(_all.size.x, 0.02))
	_close(goal, CLOSE)
	if _reels:
		_stop(_spin)
		_spin = create_tween()
		_spin.tween_method(_turned, 0.0, 1.0, 1.5).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_SINE)


## The page goes to `place`; to be called once the camera knows its way.
func visit(place: String, cut: bool) -> void:
	var here := place == "projector"
	if here == _here:
		return
	_leaving = _here or _leaving
	_here = here
	_last = ""
	_dirty = true
	_stop(_fade)
	var seconds: float = _camera.seconds()
	var wait: float = _camera.waits()
	if here:
		_leaving = false
		_close(_all, OPEN, seconds * 0.55)
	if cut or seconds <= 0.0:
		return _light(1.0 if here else 0.0)
	_fade = create_tween()
	# the lamps are down before one stands there; and up again only once the picture is out of sight
	_fade.tween_method(_light, _on, 1.0 if here else 0.0, seconds * 0.6).set_delay(wait + (0.0 if here else seconds * 0.25))


func arrived(place: String) -> void:
	if place == "projector" or not _leaving:
		return
	_leaving = false
	_last = ""
	laid.emit({})


## Where the folder of a picked match comes from, or goes back to: up before the picture's lower edge.
func lend(on: bool) -> Node3D:
	if not on:
		covered = false
		return null
	var x := clampf(_all.get_center().x * 0.6, -0.5, 0.5)
	_hands.transform = Transform3D(Basis(Vector3.RIGHT, -0.5).scaled(Vector3.ONE * 0.9), Vector3(x, 0, 0) + FOLDER)
	return _hands


## Ends every move where it was going.
func skip() -> void:
	for move: Tween in [_fade, _frame, _spin]:
		if move and move.is_valid():
			move.custom_step(9.0)


# ------------------------------------------------------------ how it moves

func _stop(move: Tween) -> void:
	if move:
		move.kill()


func _close(goal: Rect2, seconds: float, wait := 0.0) -> void:
	_stop(_frame)
	var from := _lit
	_frame = create_tween()
	_frame.tween_method(func(k: float) -> void:
		_lit = Rect2(from.position.lerp(goal.position, k), from.size.lerp(goal.size, k))
		_paint(), 0.0, 1.0, seconds).set_ease(Tween.EASE_OUT).set_trans(Tween.TRANS_CUBIC).set_delay(wait)
	_frame.tween_callback(func() -> void: _frame = null)


func _turned(k: float) -> void:
	# (their axles lie along the machine's own side)
	for reel in _reels:
		reel.basis = Basis(Vector3(cos(0.5), 0, -sin(0.5)), -TAU * TURNS * k)


func _light(on: float) -> void:
	_on = on
	# (without the machine its light comes from behind whoever looks)
	_beam.visible = on > 0.0 and _side
	_paint()


func _paint() -> void:
	var middle := _lit.get_center()
	# (the wall's own x runs against the room's z)
	_wall.set_shader_parameter("picture", Vector4(global_position.z - middle.x, middle.y, _lit.size.x / 2, _lit.size.y / 2))
	_wall.set_shader_parameter("shown", _on)
	var paint: ShaderMaterial = _beam.material_override
	paint.set_shader_parameter("picture", Vector4(middle.x, middle.y, _lit.size.x / 2, _lit.size.y / 2))
	paint.set_shader_parameter("lens", LENS + Vector3(_machine.position.x if _machine else 0.0, 0, 0))
	paint.set_shader_parameter("shown", _on)


# the machine at the window's right edge, however wide it is; out of the way where the picture takes the whole window
func _stand() -> void:
	_dirty = true
	if _machine:
		var at := _view()
		var half: float = at.half * at.aspect * (at.far - DEEP) / at.far
		_machine.visible = _side
		_machine.position.x = minf(half - HALF - 0.02, 1.35) - STANDS
	_beam.visible = _side and _on > 0.0
	_paint()


# ------------------------------------------------------------ the page's window and the wall

# half of what the window shows up and down at the wall once one stands there, and how far off the eye is
func _view() -> Dictionary:
	var size := get_viewport().get_visible_rect().size
	var aspect := size.x / maxf(1.0, size.y)
	var view := _place.view(aspect)
	var far: float = view.eye.distance_to(view.look)
	return {"aspect": aspect, "far": far, "half": far * tan(deg_to_rad(view.lens) / 2), "look": to_local(view.look)}


func _on_wall(four: Variant) -> Rect2:
	if not (four is Array and four.size() == 4):
		return _all
	var at := _view()
	var high: float = at.half * 2
	var wide: float = high * at.aspect
	var size := Vector2(four[2] * wide, four[3] * high)
	return Rect2(at.look.x + (four[0] - 0.5) * wide, at.look.y - (four[1] - 0.5) * high - size.y, size.x, size.y)


func _lay() -> void:
	if not (_here or _leaving) or _all.size.x == 0.0:
		return
	var camera := get_viewport().get_camera_3d()
	if not _dirty and camera.global_transform.is_equal_approx(_eye) and _last != "":
		return
	_dirty = false
	_eye = camera.global_transform
	# (nothing can be read from far to the side)
	var seen: bool = not covered and -camera.global_basis.z.dot(-global_basis.z) > 0.6
	var papers := {"at": Seen.corners(camera, global_transform, _all) if seen else [],
			"rest": _here and camera.global_transform.is_equal_approx(_camera.stand("projector"))}
	var now := str(papers)
	if now != _last:
		_last = now
		laid.emit(papers)
