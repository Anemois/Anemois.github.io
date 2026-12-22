class_name Route
extends RefCounted
## The air current the balloons follow: a smooth curve whose middle the wind pushes aside.
## Kept as points a fixed distance apart, so "where is a balloon at distance d" is one lookup.

const GAP := 8.0

## x, y, and how far the wind moves this point (0: fixed).
const MAP: Array[Vector3] = [
	Vector3(-60, 300, 0), Vector3(130, 265, 0.35), Vector3(300, 215, 1.0), Vector3(440, 385, 0.55),
	Vector3(590, 480, 1.0), Vector3(735, 340, 0.45), Vector3(870, 225, 1.0), Vector3(985, 330, 0.5),
	Vector3(1122, 372, 0),
]

var points := PackedVector2Array()
var normals := PackedVector2Array()
var length := 0.0


func _init(wind := Vector2.ZERO) -> void:
	build(wind)


func build(wind: Vector2) -> void:
	var force := wind.length()
	var shift := wind.normalized() * (45.0 * minf(1.0, force / 0.3) + 65.0 * force)
	var knots: Array[Vector2] = []
	for knot in MAP:
		knots.append(Vector2(knot.x, knot.y) + shift * knot.z)
	var curve := Curve2D.new()
	curve.bake_interval = GAP
	for i in knots.size():
		# handles as long as their own side allows: round bends, never a crease
		var before := knots[maxi(i - 1, 0)]
		var after := knots[mini(i + 1, knots.size() - 1)]
		var way := (after - before).normalized() * 0.38
		curve.add_point(knots[i], -way * knots[i].distance_to(before), way * knots[i].distance_to(after))
	length = curve.get_baked_length()
	var count := int(length / GAP) + 2
	points.resize(count)
	normals.resize(count)
	for i in count:
		points[i] = curve.sample_baked(minf(i * GAP, length))
	for i in count:
		var along := points[mini(i + 1, count - 1)] - points[maxi(i - 1, 0)]
		normals[i] = along.normalized().orthogonal()


## The place at distance d, moved sideways by lane.
func at(d: float, lane := 0.0) -> Vector2:
	var spot := clampf(d / GAP, 0.0, points.size() - 1.001)
	var i := int(spot)
	return points[i].lerp(points[i + 1], spot - i) + normals[i] * lane
