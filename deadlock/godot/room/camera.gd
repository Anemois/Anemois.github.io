extends Camera3D
## The camera and the places it stands at: the Marker3D nodes under ../Places, by name.

signal arrived(place: String)

const SECONDS := 0.9
const HOME := "board"

var _move: Tween
var _place := HOME

@onready var _places: Node3D = $"../Places"


func _ready() -> void:
	global_transform = _marker(HOME).global_transform


## Walks to a place, or stands there at once with `cut`. A place not built yet is the board.
func go(place: String, cut := false) -> void:
	if _move:
		_move.kill()
	_place = place
	var there := _marker(place).global_transform
	if cut or there.is_equal_approx(global_transform):
		global_transform = there
		return _arrive()
	_move = create_tween().set_trans(Tween.TRANS_CUBIC).set_ease(Tween.EASE_IN_OUT)
	_move.tween_property(self, "global_transform", there, SECONDS)
	_move.tween_callback(_arrive)


## Ends the walk where it was going.
func skip() -> void:
	if _move and _move.is_running():
		go(_place, true)


func _marker(place: String) -> Marker3D:
	for marker: Marker3D in _places.get_children():
		if marker.name == place:
			return marker
	return _places.get_node(HOME)


func _arrive() -> void:
	_move = null
	arrived.emit(_place)
