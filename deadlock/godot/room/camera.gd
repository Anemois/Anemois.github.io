extends Camera3D
## The eye, and its walks between the places (the Place nodes under ../Places, by name). A walk goes through the
## spots where a person would stand, and the eyes turn a little ahead of the feet. It can be turned round or ended
## at any moment.

signal arrived(place: String)

const HOME := "board"
## seconds: for a step, for a metre, at most
const STEP := 0.7
const METRE := 0.09
const LONGEST := 1.2

var _move: Tween
var _seconds := 0.0
## how long it still stood before the walk under way
var _wait := 0.0
var _place := HOME

@onready var _places: Node3D = $"../Places"


func _ready() -> void:
	_stand_at(_view(HOME))
	get_viewport().size_changed.connect(_on_size_changed)


## Walks to a place, or stands there at once with `cut`; `wait`: stays this long first, to see something begin. A place not
## built yet is the board.
func go(place: String, cut := false, wait := 0.0) -> void:
	var from := _place
	var resting := _move == null
	if _move:
		_move.kill()
	_place = place
	var there := _view(place)
	if cut or there.eye.is_equal_approx(global_position):
		return _arrive()

	var path := Curve3D.new()
	path.bake_interval = 0.05
	var stops: Array[Vector3] = [global_position]
	# from one look at the same thing to another nobody steps back
	if from == place or not _spot(from).is_equal_approx(_spot(place)):
		if resting:
			_pass(stops, _spot(from), global_position)
		_pass(stops, _spot(place), there.eye)
	stops.append(there.eye)
	for i in stops.size():
		var bend := Vector3.ZERO
		if i > 0 and i < stops.size() - 1:
			bend = (stops[i + 1] - stops[i - 1]).normalized() * minf(stops[i].distance_to(stops[i - 1]), stops[i].distance_to(stops[i + 1])) / 3
		path.add_point(stops[i], -bend, bend)

	var before := {"turn": rotation, "lens": fov}
	_seconds = minf(LONGEST, STEP + path.get_baked_length() * METRE)
	_wait = wait
	_move = create_tween()
	if wait > 0.0:
		_move.tween_interval(wait)
	_move.tween_method(_walk.bind(path, before, there), 0.0, 1.0, _seconds)
	_move.tween_callback(_arrive)


## The place it stands at is looked at another way now.
func settle() -> void:
	if not _move:
		_stand_at(_view(_place))


## The eye as it will stand at a place.
func stand(place: String) -> Transform3D:
	var view := _view(place)
	return Transform3D(Basis.from_euler(view.turn), view.eye)


## How long the walk under way takes, 0 without one.
func seconds() -> float:
	return _seconds if _move else 0.0


func waits() -> float:
	return _wait if _move else 0.0


## Ends the walk where it was going.
func skip() -> void:
	if _move:
		go(_place, true)


func _walk(t: float, path: Curve3D, before: Dictionary, there: Dictionary) -> void:
	var k := ease(t, -2.6)
	var steps := maxf(1.0, roundf(path.get_baked_length() / 0.75))
	global_position = path.sample_baked(path.get_baked_length() * k, true)
	# the walker's own up and down, gone at both ends
	global_position.y += sin(PI * t) * absf(sin(PI * steps * k)) * 0.018
	fov = lerpf(before.lens, there.lens, k)
	# (by angles, not from point to point: the point between two walls may lie right before the eye)
	var turned := ease(minf(1.0, t * 1.35), -1.8)
	var last: Vector3 = there.turn
	if there.watched:
		var to: Vector3 = there.look - global_position
		# (only as far as it lies ahead: whoever comes over it from behind looks straight down)
		var ahead := maxf(0.0, -to.x * sin(last.y) - to.z * cos(last.y))
		last.x = maxf(last.x, atan2(to.y, ahead))
	# from one thing one bends over to another: the head comes up on the way
	var rise := maxf(0.0, -0.45 - (before.turn.x + last.x) / 2) * sin(PI * turned)
	rotation = Vector3(lerpf(before.turn.x, last.x, turned) + rise, lerp_angle(before.turn.y, last.y, turned), 0)


# adds the spot where one stands before `eye`, unless it is nearly there
func _pass(stops: Array[Vector3], spot: Vector3, eye: Vector3) -> void:
	if spot != Vector3.INF and spot.distance_to(eye) > 0.3 and spot.distance_to(stops[-1]) > 0.3:
		stops.append(spot)


# where a person stands before `place`; nowhere (INF) if the place doesn't say
func _spot(place: String) -> Vector3:
	var at := _at(place)
	return at.to_global(at.stand) if at.stand != Vector3.ZERO else Vector3.INF


func _stand_at(view: Dictionary) -> void:
	global_position = view.eye
	fov = view.lens
	rotation = view.turn


func _at(place: String) -> Place:
	return _places.get_node_or_null(NodePath(place)) as Place if _places.has_node(NodePath(place)) else _places.get_node(HOME) as Place


func _view(place: String) -> Dictionary:
	var screen := get_viewport().get_visible_rect().size
	var view := _at(place).view(screen.x / maxf(1.0, screen.y))
	# up and down, and round: the horizon stays level
	var way: Vector3 = (view.look - view.eye).normalized()
	view.watched = _at(place).watched
	view.turn = Vector3(asin(way.y), atan2(-way.x, -way.z), 0)
	return view


func _arrive() -> void:
	_move = null
	_stand_at(_view(_place))
	arrived.emit(_place)


# another shape of window: what has to be seen still has to fit
func _on_size_changed() -> void:
	if _move:
		return skip()
	settle()
