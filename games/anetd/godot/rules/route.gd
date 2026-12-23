class_name Route
extends RefCounted
## The air current the balloons follow: a smooth curve whose middle the wind pushes aside.
## Balloons race where it runs with the wind and crawl where it runs against it.
## Kept as points a fixed distance apart, so "where is a balloon at distance d" is one lookup.

const GAP := 8.0

## How much a gale speeds balloons up along the stretches that run with it, and slows them against it.
## The whole trip always takes as long as in calm air (AIR): a wind moves the slow stretch, it is not harder by itself.
const CARRY := 1.3

## The knots of the river in calm air. The last one, the harbour, never moves.
const CALM: Array[Vector2] = [
	Vector2(-60, 300), Vector2(130, 265), Vector2(300, 215), Vector2(440, 385),
	Vector2(590, 480), Vector2(735, 340), Vector2(870, 225), Vector2(985, 330), Vector2(1122, 372),
]
## Where a strong wind takes it, one river for each of the 8 ways it can blow to, from right by down to left and up.
## They lie further apart than a tower reaches, so that no place is good in all of them (test/judge.gd, "spots").
const RIVERS: Array[Array] = [
	# right: a snake
	[Vector2(-60, 330), Vector2(110, 170), Vector2(235, 370), Vector2(360, 570), Vector2(485, 370), Vector2(610, 170), Vector2(735, 370), Vector2(860, 570)],
	# right and down: from the top left to the bottom right
	[Vector2(-60, 200), Vector2(90, 165), Vector2(230, 180), Vector2(370, 290), Vector2(510, 450), Vector2(650, 565), Vector2(800, 585), Vector2(960, 540)],
	# down: along the lower edge
	[Vector2(-60, 520), Vector2(90, 560), Vector2(230, 590), Vector2(370, 560), Vector2(510, 590), Vector2(650, 560), Vector2(800, 590), Vector2(960, 545)],
	# left and down: over a hill
	[Vector2(-60, 540), Vector2(90, 580), Vector2(230, 520), Vector2(340, 300), Vector2(470, 165), Vector2(620, 300), Vector2(750, 520), Vector2(920, 580)],
	# left: the snake the other way up
	[Vector2(-60, 400), Vector2(110, 570), Vector2(235, 370), Vector2(360, 170), Vector2(485, 370), Vector2(610, 570), Vector2(735, 370), Vector2(860, 170)],
	# left and up: through a valley
	[Vector2(-60, 200), Vector2(90, 160), Vector2(230, 220), Vector2(340, 440), Vector2(470, 575), Vector2(620, 440), Vector2(750, 220), Vector2(920, 160)],
	# up: along the upper edge
	[Vector2(-60, 220), Vector2(90, 180), Vector2(230, 150), Vector2(370, 180), Vector2(510, 150), Vector2(650, 180), Vector2(800, 150), Vector2(960, 195)],
	# right and up: from the bottom left to the top right
	[Vector2(-60, 540), Vector2(90, 575), Vector2(230, 560), Vector2(370, 450), Vector2(510, 290), Vector2(650, 175), Vector2(800, 155), Vector2(960, 200)],
]
## Every river takes this long, in pixels of calm air: a longer one runs faster.
const AIR := 1650.0
## The last stretch, where the harbour pulls balloons in: how long it is and how much faster it runs.
const PULL := 200.0
const PULLED := 1.0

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
	var knots := _knots(wind)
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
		flow[i] = exp(CARRY * wind.dot(along)) * (1.0 + PULLED * smoothstep(length - PULL, length, i * GAP))
		sum += clampf(length - i * GAP, 0.0, GAP) / flow[i]
	var even := sum / AIR
	sum = 0.0
	for i in count:
		flow[i] *= even
		if headwind:
			var along := (points[mini(i + 1, count - 1)] - points[maxi(i - 1, 0)]).normalized()
			flow[i] *= lerpf(1.0, Pennants.HEADWIND, clampf(-wind.dot(along) / 0.35, 0.0, 1.0))
		clock[i] = sum
		sum += GAP / flow[i]


## Between the calm river and the two rivers next to this wind's direction. A light wind only takes it half the way.
func _knots(wind: Vector2) -> Array[Vector2]:
	var force := wind.length()
	var part := 0.85 * smoothstep(0.1, 0.6, force) + 0.15 * force
	var way := fposmod(wind.angle() * 8.0 / TAU, 8.0)
	var one: Array = RIVERS[int(way) % 8]
	var other: Array = RIVERS[(int(way) + 1) % 8]
	var knots: Array[Vector2] = []
	for i in one.size():
		knots.append(CALM[i].lerp(one[i].lerp(other[i], way - floorf(way)), part))
	knots.append(CALM[-1])
	return knots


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
