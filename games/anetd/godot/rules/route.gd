class_name Route
extends RefCounted
## The air current the balloons follow: a smooth curve whose middle the wind pushes aside.
## Balloons race where it runs with the wind and crawl where it runs against it.
## Kept as points a fixed distance apart, so "where is a balloon at distance d" is one lookup.

const GAP := 8.0

## How much a gale speeds balloons up along the stretches that run with it, and slows them against it.
## The whole trip always takes as long as in calm air: a wind moves the slow stretch, it is not harder by itself.
const CARRY := 1.3

## x, y, and how far the wind moves this point (0: fixed).
const MAP: Array[Vector3] = [
	Vector3(-60, 300, 0), Vector3(130, 265, 0.5), Vector3(300, 215, 1.0), Vector3(440, 385, 0.9),
	Vector3(590, 480, 1.0), Vector3(735, 340, 0.9), Vector3(870, 225, 1.0), Vector3(985, 330, 0.6),
	Vector3(1122, 372, 0),
]

var points := PackedVector2Array()
var normals := PackedVector2Array()
## How fast the air moves at each point: 1 is a balloon's own pace.
var flow := PackedFloat32Array()
## The trip up to each point, counted in pixels of calm air: what a balloon covers by its own pace.
var clock := PackedFloat32Array()
var length := 0.0
## The pennant Headwind: where the route runs against the wind it takes balloons much longer.
var headwind := false


func _init(wind := Vector2.ZERO) -> void:
	build(wind)


func build(wind: Vector2) -> void:
	var force := wind.length()
	var shift := wind.normalized() * (50.0 * minf(1.0, force / 0.3) + 60.0 * force) * Vector2(1.3, 1.0)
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
	flow.resize(count)
	clock.resize(count)
	for i in count:
		points[i] = curve.sample_baked(minf(i * GAP, length))
	var sum := 0.0
	for i in count:
		var along := (points[mini(i + 1, count - 1)] - points[maxi(i - 1, 0)]).normalized()
		normals[i] = along.orthogonal()
		flow[i] = exp(CARRY * wind.dot(along))
		sum += GAP / flow[i]
	var even := sum / (count * GAP)
	sum = 0.0
	for i in count:
		flow[i] *= even
		if headwind:
			var along := (points[mini(i + 1, count - 1)] - points[maxi(i - 1, 0)]).normalized()
			flow[i] *= lerpf(1.0, Pennants.HEADWIND, clampf(-wind.dot(along) / 0.35, 0.0, 1.0))
		clock[i] = sum
		sum += GAP / flow[i]


## The place at distance d, moved sideways by lane.
func at(d: float, lane := 0.0) -> Vector2:
	var spot := clampf(d / GAP, 0.0, points.size() - 1.001)
	var i := int(spot)
	return points[i].lerp(points[i + 1], spot - i) + normals[i] * lane


## The trip up to distance d, in pixels of calm air.
func trip(d: float) -> float:
	var spot := clampf(d / GAP, 0.0, points.size() - 1.001)
	var i := int(spot)
	return lerpf(clock[i], clock[i + 1], spot - i)


## How far along a balloon is when it has gone this much further by its own pace.
func ahead(d: float, by: float) -> float:
	return after(trip(d) + by)


## The distance at which the trip has taken this much calm air.
func after(air: float) -> float:
	var i := clampi(clock.bsearch(air) - 1, 0, clock.size() - 2)
	return minf((i + (air - clock[i]) / (clock[i + 1] - clock[i])) * GAP, length)


## How much of the trip lies in a circle, in pixels of calm air: divided by a balloon's pace it is the time in there.
func air_in(center: Vector2, radius: float, stride := 1) -> float:
	var most := radius * radius
	var sum := 0.0
	for i in range(0, points.size(), stride):
		if points[i].distance_squared_to(center) < most:
			sum += GAP * stride / flow[i]
	return sum
