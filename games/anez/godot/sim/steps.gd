class_name Steps
extends RefCounted
## How far it is to walk between two places, around the houses. The fields are kept, because things lie in few places.

const MOST := 48

static var _streets := Block.grid()  # without barricades: players climb over those
static var _like: Flow
static var _known: Dictionary[int, PackedInt32Array] = {}


static func between(from: Vector2, to: Vector2) -> float:
	var goal := _open(to)
	if not _known.has(goal):
		if _known.size() >= MOST:
			_known.clear()
		var nobody := PackedInt32Array()
		nobody.resize(_streets.size())
		_like = Flow.new(_streets, _like)
		_like.begin(PackedInt32Array([goal, 0]))
		_like.work(1 << 20, _streets, nobody)
		_known[goal] = _like.dist
	var far := _known[goal][_open(from)]
	return maxf(from.distance_to(to), far / 10.0) if far < Flow.FAR else from.distance_to(to) * 1.3


## The nearest cell there one can stand on.
static func _open(at: Vector2) -> int:
	var cell := Block.cell_of(at)
	if _streets[cell] == Block.OPEN:
		return cell
	var near := INF
	for x in range(-3, 4):
		for z in range(-3, 4):
			var spot := at + Vector2(x, z)
			var there := Block.cell_of(spot)
			if _streets[there] == Block.OPEN and spot.distance_squared_to(at) < near:
				near = spot.distance_squared_to(at)
				cell = there
	return cell
