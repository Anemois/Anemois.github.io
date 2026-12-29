extends Node3D
## The item shelf, and in the same way the wanted wall (next/ladder.js: stones, heroes and names), the pros' report (next/report.js) and the patch notes (next/notes.js). Shelves, stones and items are the page's (deadlock/next/shelf.js): it says where they are to be, so they are sharp, there before the
## room, and slide under a hand without waking the engine. The room has the wall behind them and its lamp; here the page is told on a walk where they
## are to be seen, and an item's folder comes from where the item stands. In the shelf's own axes, the same as its place.

signal laid(papers: Dictionary)

## the place it stands at, and how far before the wall the shelves' fronts are
@export var place := "shelf"
@export var deep := 0.3

## all of them: x to the right, y up
var _all := Rect2()
var _here := false
var _leaving := false
var _last := ""
var _dirty := true
var _eye := Transform3D()
## the folder is before them: what the page has there would lie over it
var covered := false:
	set(now):
		if now != covered:
			covered = now
			_dirty = true

@onready var _hands := Node3D.new()
@onready var _place: Place = get_node("../Places/" + place)
@onready var _camera: Camera3D = $"../Camera"


func _ready() -> void:
	add_child(_hands)
	RenderingServer.frame_pre_draw.connect(_lay)


## Where the page has the shelves: x, y, width, height as shares of the window (message `rack`, `wall`, `report` or `notes`).
func spread(message: Dictionary) -> void:
	_all = _before(message.get("at"))
	_dirty = true


## The page goes to the place `to`; to be called once the camera knows its way.
func visit(to: String) -> void:
	var here := to == place
	if here == _here:
		return
	_leaving = not here
	_here = here
	_last = ""
	_dirty = true


func arrived(at: String) -> void:
	if at == place or not _leaving:
		return
	_leaving = false
	_last = ""
	laid.emit({})


## Where the folder of a picked item comes from, or goes back to: `at` as in `spread`, else before the middle of the shelves.
func lend(on: bool, at: Variant = null) -> Node3D:
	if not on:
		covered = false
		return null
	var middle := _before(at).get_center() if at is Array else _all.get_center()
	_hands.transform = Transform3D(Basis(Vector3.RIGHT, -0.12).scaled(Vector3.ONE * 0.8), Vector3(middle.x, middle.y - 0.08, deep + 0.03))
	return _hands


func _before(four: Variant) -> Rect2:
	if not (four is Array and four.size() == 4):
		return _all
	var size := get_viewport().get_visible_rect().size
	var view := _place.view(size.x / maxf(1.0, size.y))
	var look := to_local(view.look)
	var high: float = 2 * view.eye.distance_to(view.look) * tan(deg_to_rad(view.lens) / 2)
	var wide := high * size.x / maxf(1.0, size.y)
	return Rect2(look.x + (four[0] - 0.5) * wide, look.y - (four[1] + four[3] - 0.5) * high, four[2] * wide, four[3] * high)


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
	var papers := {"at": Seen.corners(camera, global_transform, _all, deep) if seen else [],
			"rest": _here and camera.global_transform.is_equal_approx(_camera.stand(place))}
	var now := str(papers)
	if now != _last:
		_last = now
		laid.emit(papers)
