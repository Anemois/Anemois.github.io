extends Node3D
## The map table. The map, the heroes and every line on it are the page's (deadlock/next/table.js): it says where the map is to be, so that is
## sharp, there before the room, and follows a hand without waiting for the engine. The room has the table under it: here the lamp narrows to
## the map while one stands there, and on a walk the page is told where the map lies. In the table's own axes, the same as the place `table`.

signal laid(papers: Dictionary)

## how high the scanned table's top is (`table` in dev/deadlock/office3d/things.py), and the map on it
const TOP := 0.786

## the map on the table: x to the right, y away from whoever stands there
var _sheet := Rect2()
var _on := 0.0
var _here := false
var _leaving := false
var _fade: Tween
var _last := ""
var _dirty := true
var _eye := Transform3D()

var _still: ShaderMaterial = load("res://look/still.tres")
@onready var _place: Place = $"../Places/table"
@onready var _camera: Camera3D = $"../Camera"
## the table's top, as something flat with its own x and y
@onready var _top := global_transform * Transform3D(Basis(Vector3.RIGHT, -PI / 2), Vector3(0, TOP, 0))


func _ready() -> void:
	_light(0.0)
	RenderingServer.frame_pre_draw.connect(_lay)


## Where the page has the map: x, y, width, height as shares of the window (message `map`).
func spread(message: Dictionary) -> void:
	var four: Variant = message.get("at")
	if not (four is Array and four.size() == 4):
		return
	var size := get_viewport().get_visible_rect().size
	var view := _place.view(size.x / maxf(1.0, size.y))
	var high: float = 2 * view.eye.distance_to(view.look) * tan(deg_to_rad(view.lens) / 2)
	var wide := high * size.x / maxf(1.0, size.y)
	var look: Vector3 = _top.affine_inverse() * view.look
	_sheet = Rect2(look.x + (four[0] - 0.5) * wide, look.y - (four[1] + four[3] - 0.5) * high, four[2] * wide, four[3] * high)
	_dirty = true
	_light(_on)


## The page goes to `place`; to be called once the camera knows its way.
func visit(place: String, cut: bool) -> void:
	var here := place == "table"
	if here == _here:
		return
	_leaving = _here or _leaving
	_here = here
	_last = ""
	_dirty = true
	if _fade:
		_fade.kill()
	if here:
		_leaving = false
	var seconds: float = _camera.seconds()
	if cut or seconds <= 0.0:
		return _light(1.0 if here else 0.0)
	_fade = create_tween()
	_fade.tween_method(_light, _on, 1.0 if here else 0.0, seconds * 0.7).set_delay(_camera.waits())


func arrived(place: String) -> void:
	if place == "table" or not _leaving:
		return
	_leaving = false
	_last = ""
	laid.emit({})


## Ends every move where it was going.
func skip() -> void:
	if _fade and _fade.is_valid():
		_fade.custom_step(9.0)


func _light(on: float) -> void:
	_on = on
	var middle := _top * Vector3(_sheet.get_center().x, _sheet.get_center().y, 0)
	_still.set_shader_parameter("sheet", Vector4(middle.x, middle.z, _sheet.size.x / 2, _sheet.size.y / 2))
	_still.set_shader_parameter("narrowed", on)


func _lay() -> void:
	if not (_here or _leaving) or _sheet.size.x == 0.0:
		return
	var camera := get_viewport().get_camera_3d()
	if not _dirty and camera.global_transform.is_equal_approx(_eye) and _last != "":
		return
	_dirty = false
	_eye = camera.global_transform
	# (nothing can be read from the table's edge, and what stands before it would lie under the page)
	var seen := (camera.global_position - _top.origin).normalized().y > 0.35
	var papers := {"at": Seen.corners(camera, _top, _sheet) if seen else [],
			"rest": _here and camera.global_transform.is_equal_approx(_camera.stand("table"))}
	var now := str(papers)
	if now != _last:
		_last = now
		laid.emit(papers)
