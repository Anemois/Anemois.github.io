class_name Constellation
extends Gesture
## The Dark's golden light is a star that scatters into a figure. Hold and draw from star to star, in any
## order: what the lantern passes lights up. With all of them lit the whole figure shines and floats away.

const FIGURES: Array[Dictionary] = [
	{"name": "The Fish", "points": [[-1.0, 0.0], [-0.35, -0.55], [0.35, -0.35], [0.35, 0.40], [-0.35, 0.55], [1.0, -0.62], [1.0, 0.66]],
		"lines": [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [2, 5], [5, 6], [6, 3]]},
	{"name": "The Jelly", "points": [[-0.85, -0.10], [-0.45, -0.85], [0.45, -0.85], [0.85, -0.10], [-0.50, 0.85], [0.05, 0.55], [0.55, 0.95]],
		"lines": [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [0, 5], [3, 5], [3, 6]]},
	{"name": "The Turtle", "points": [[0.0, -0.95], [0.62, -0.35], [0.45, 0.50], [-0.45, 0.50], [-0.62, -0.35], [-1.0, 0.95], [1.0, 0.95]],
		"lines": [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [3, 5], [2, 6], [1, 4]]},
	{"name": "The Ray", "points": [[0.0, -0.85], [-1.0, -0.10], [1.0, -0.10], [-0.35, 0.30], [0.35, 0.30], [0.10, 1.0]],
		"lines": [[0, 1], [0, 2], [1, 3], [2, 4], [3, 4], [3, 5], [4, 5]]},
	{"name": "The Whale", "points": [[-1.0, 0.15], [-0.55, -0.60], [0.15, -0.45], [0.62, 0.10], [-0.30, 0.65], [1.0, -0.55], [0.98, 0.62]],
		"lines": [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [3, 5], [3, 6]]},
	{"name": "The Crescent", "points": [[0.55, -0.95], [-0.25, -0.75], [-0.75, 0.0], [-0.30, 0.75], [0.50, 0.95], [0.08, 0.02]],
		"lines": [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0]]},
]
const SCATTER := 1.0
const STAY := 11.0
const TOUCH := 46.0
## how long the finished figure shines, and when it starts to float away
const SHINE := 3.4
const RISE := 1.9

var figure := {}
var from := Vector2.ZERO
var goals := PackedVector2Array()
var lit: Array[bool] = []
## the pairs that were joined by hand, and where this stroke has got to
var drawn: Array[Vector2i] = []
var last := -1
var strokes := 0
var before := Vector2.INF
## seconds since the last star was lit, and since time ran out
var done := -1.0
var leaving := 0.0


func _init(start: Vector2, inside: Rect2, which: int) -> void:
	figure = FIGURES[which % FIGURES.size()]
	total = figure.points.size()
	# right of the words at the top left
	room = inside.intersection(Rect2(320.0, 0.0, 1e5, 1e5))
	from = start
	var wide := Vector2(minf(room.size.x * 0.34, 235.0), minf(room.size.y * 0.42, 185.0))
	var middle := start.clamp(room.position + wide, room.end - wide)
	for point: Array in figure.points:
		goals.append(middle + Vector2(point[0], point[1]) * wide)
		lit.append(false)


func star(i: int) -> Vector2:
	var t := clampf(age / SCATTER - 0.04 * i, 0.0, 1.0)
	return from.lerp(goals[i], 1.0 - pow(1.0 - t, 3.0))


func advance(delta: float, lantern: Vector2, held: bool) -> void:
	super(delta, lantern, held)
	if done >= 0.0:
		done += delta
		over = done >= SHINE
		return
	if not held or age < SCATTER:
		last = -1
		before = Vector2.INF
	else:
		if not before.is_finite():
			before = lantern
			strokes += 1
		reach_stars(lantern)
		before = lantern
	if all():
		done = 0.0
	elif age > STAY:
		leaving += delta
		over = leaving >= 1.0


## Everything between where the lantern was and where it is now, in the order it was passed.
func reach_stars(lantern: Vector2) -> void:
	var found: Array[int] = []
	for i in total:
		if not lit[i] and Geometry2D.get_closest_point_to_segment(goals[i], before, lantern).distance_to(goals[i]) < TOUCH:
			found.append(i)
	found.sort_custom(func(a: int, b: int) -> bool: return goals[a].distance_squared_to(before) < goals[b].distance_squared_to(before))
	for i in found:
		lit[i] = true
		if last >= 0:
			drawn.append(Vector2i(last, i))
		last = i
		take(goals[i])
