extends Node3D
## The board that is the menu: which of its two shapes hangs on the wall (Still/Wide or Still/Tall, made by
## dev/deadlock/office3d/ from deadlock/next/boardplan.js). Its leads are the page's own (deadlock/next/clues.js):
## while the camera is on its way they stay on the board, so with every picture the page is told where it lies.

## the board's four corners (Seen.corners), [] when it isn't seen
signal laid(board: Array)

var _told := []

@onready var _shapes: Array[Node3D] = [$"../Still/Wide", $"../Still/Tall"]


func _ready() -> void:
	get_viewport().size_changed.connect(_hang)
	# (once the camera has made its step of this picture)
	RenderingServer.frame_pre_draw.connect(_lay)
	_hang()


# tall windows get the standing board, as Place.view does
func _hang() -> void:
	var screen := get_viewport().get_visible_rect().size
	for i in 2:
		_shapes[i].visible = (i == 1) == (screen.x < screen.y)


func _lay() -> void:
	var wall: MeshInstance3D = (_shapes[1] if _shapes[1].visible else _shapes[0]).get_node("wall")
	var box := wall.get_aabb()
	var now := Seen.corners(get_viewport().get_camera_3d(), wall.global_transform, Rect2(box.position.x, box.position.y, box.size.x, box.size.y), box.end.z)
	if now != _told:
		_told = now
		laid.emit(now)
