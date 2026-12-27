class_name Nest
## The picture of a clutch: where its eggs and its threads lie. Every leader leaves its own shape, and a longer time
## means more of them, wider ones, over more of the water. No drawing here, so that a test can look at it.

enum {EGG, STAR, PURSE}

## the first one lies left of the middle; the others follow all around (in halves of the water's size)
const SPOTS: Array[Vector2] = [
	Vector2(-0.36, 0.16), Vector2(0.50, -0.30), Vector2(-0.62, -0.42), Vector2(0.30, 0.62), Vector2(-0.10, -0.66),
	Vector2(-0.74, 0.34), Vector2(0.80, 0.16), Vector2(-0.18, 0.74), Vector2(0.30, -0.74), Vector2(0.62, 0.52), Vector2(-0.42, -0.80),
]


class Egg:
	var at := Vector2.ZERO
	var wide := 10.0
	var turn := 0.0
	## 0 the leader's colour, 1 its second one
	var mix := 0.0


class Strand:
	var line := PackedVector2Array()
	var wide := 8.0
	var strength := 0.3


var kind := -1
var shape := EGG
var eggs: Array[Egg] = []
var strands: Array[Strand] = []
## the middle of each piece and how far it goes
var pieces: Array[Vector3] = []
var rng := RandomNumberGenerator.new()


## How far a clutch has spread: a tenth after ten minutes, half after an hour, all of the water after eight.
static func spread(seconds: float) -> float:
	return minf(log(1.0 + seconds / 600.0) / log(49.0), 1.2)


static func amount(seconds: float) -> int:
	return mini(1 + int(8.0 * pow(spread(seconds), 1.7)), SPOTS.size())


func _init(of: int, seconds: float, area: Rect2, hole: Vector2) -> void:
	kind = of
	shape = {3: STAR, 5: PURSE}.get(of, EGG)
	rng.seed = of + 20
	var grown := spread(seconds)
	var wanted := amount(seconds)
	for n in SPOTS.size():
		if pieces.size() == wanted:
			break
		var at := area.get_center() + SPOTS[n] * area.size * 0.5
		# later ones began later
		var size := maxf(0.25, grown * (1.0 - 0.055 * pieces.size()))
		var far := reach(size)
		# the way down stays free
		var off := at - hole
		if off.length() < far + 62.0:
			at = hole + off.normalized() * (far + 62.0)
		at = at.clamp(area.position + Vector2.ONE * far * 0.7, area.end - Vector2.ONE * far * 0.7)
		pieces.append(Vector3(at.x, at.y, far))
		piece(at, far, size, pieces.size() - 1)


## How far one piece goes.
func reach(size: float) -> float:
	match kind:
		0: return 22.0 + 74.0 * size
		1: return 24.0 + 84.0 * size
		2: return 30.0 + 98.0 * size
		3: return 42.0 + 92.0 * size
		4: return 30.0 + 88.0 * size
		5: return 34.0 + 50.0 * size
	return 34.0 + 84.0 * size


func piece(at: Vector2, far: float, size: float, n: int) -> void:
	match kind:
		0: hoard(at, far)
		1: rosette(at, far, size, n)
		2: curtain(at, far)
		3: figure(at, far, size)
		4: knot(at, far, n)
		5: purse(at, far)
		_: drift(at, far)


func egg(at: Vector2, wide: float, mix := 0.0, turn := 0.0) -> void:
	var one := Egg.new()
	one.at = at
	one.wide = wide
	one.mix = mix
	one.turn = turn
	eggs.append(one)


func thread(line: PackedVector2Array, wide: float, strength: float) -> void:
	var one := Strand.new()
	one.line = line
	one.wide = wide
	one.strength = strength
	strands.append(one)


## Glims: amber drops heaped up, the big ones in the middle.
func hoard(at: Vector2, far: float) -> void:
	const STEP := 11.5
	var most := int(far * far / (STEP * STEP))
	for i in range(most - 1, -1, -1):
		var out := sqrt(float(i) / most)
		var spot := at + Vector2.from_angle(i * 2.39996) * STEP * sqrt(i + 0.3)
		egg(spot + Vector2(0.0, -10.0 * (1.0 - out)), lerpf(17.0, 8.5, out) * rng.randf_range(0.85, 1.15), rng.randf() * 0.5, rng.randf() * TAU)


## Frills: a frilled band that winds outwards, as sea slugs lay it.
func rosette(at: Vector2, far: float, size: float, n: int) -> void:
	var turns := 1.6 + 2.6 * size
	var line := PackedVector2Array()
	var side := 1.0 if n % 2 == 0 else -1.0
	var steps := int(turns * 96.0)
	for i in steps + 1:
		var t := float(i) / steps
		var turn := t * turns * TAU
		var out := lerpf(5.0, far * 0.93, pow(t, 0.85)) + (1.5 + 4.5 * t) * sin(turn * 8.3)
		line.append(at + Vector2.from_angle(side * turn + n * 1.9) * out)
	thread(line, 13.0, 0.30)
	thread(line, 5.0, 0.62)
	along(line, 15.0, 4.6, 0.75)


## Jellies: strings of lights that hang from a bent rope.
func curtain(at: Vector2, far: float) -> void:
	var rope := PackedVector2Array()
	var strings := int(far * 2.0 / 17.0)
	for i in strings + 1:
		var t := float(i) / strings * 2.0 - 1.0
		var top := at + Vector2(t * far, -far * 0.62 - 13.0 * (1.0 - t * t))
		rope.append(top)
		var long := far * (0.65 + 0.75 * (1.0 - t * t)) * (0.78 + 0.22 * sin(i * 2.4))
		var line := PackedVector2Array()
		for k in 9:
			line.append(top + Vector2(5.0 * sin(k * 0.8 + i), long * k / 8.0))
		thread(line, 2.0, 0.42)
		along(line, 19.0, 5.6, 0.25)
		egg(line[-1] + Vector2(0.0, 5.0), 10.5, 0.9)
	thread(rope, 4.0, 0.5)


## Stars: a constellation, each star bound to the one before it.
func figure(at: Vector2, far: float, size: float) -> void:
	var most := 5 + int(6.0 * size)
	var line := PackedVector2Array()
	for i in most:
		var out := far * (0.30 + 0.66 * fposmod(i * 0.618 + 0.3, 1.0))
		var spot := at + Vector2.from_angle(i * TAU / most * 2.0 + rng.randf_range(-0.3, 0.3)) * Vector2(out, out * 0.86)
		line.append(spot)
		egg(spot, rng.randf_range(13.0, 22.0), rng.randf(), rng.randf() * TAU)
	line.append(line[0])
	thread(line, 1.6, 0.55)


## Ribbons: loops of light, no two next to each other alike.
func knot(at: Vector2, far: float, n: int) -> void:
	var line := PackedVector2Array()
	for i in 121:
		var t := TAU * i / 120.0
		var spot := Vector2(sin(t) + 2.0 * sin(2.0 * t), cos(t) - 2.0 * cos(2.0 * t)) / 3.0
		if n % 3 == 1:
			spot = Vector2(sin(2.0 * t) * 0.72, cos(3.0 * t) * 0.95)
		elif n % 3 == 2:
			spot = Vector2.from_angle(t * 2.0) * (0.62 + 0.36 * cos(5.0 * t))
		line.append(at + (spot * far).rotated(n * 0.9 - 0.3))
	thread(line, 9.0, 0.24)
	thread(line, 3.0, 0.75)
	along(line, 34.0, 7.0, 0.8)


## Rays: one big purse with somebody in it.
func purse(at: Vector2, far: float) -> void:
	var turn := rng.randf_range(-0.7, 0.7)
	thread(PackedVector2Array([at + Vector2(-far * 1.5, far * 0.4).rotated(turn), at + Vector2(-far, far * 0.62).rotated(turn), at + Vector2(-far * 0.62, far * 0.40).rotated(turn)]), 2.0, 0.35)
	egg(at, far, rng.randf() * 0.6, turn)


## Nobody led: what drifted together, loose, in both colours.
func drift(at: Vector2, far: float) -> void:
	var way := rng.randf_range(-0.5, 0.5)
	for i in int(far * 0.27):
		var t := rng.randf_range(-1.0, 1.0)
		egg(at + (Vector2(t * far, 0.42 * far * sin(t * 2.6) + rng.randfn(0.0, far * 0.15))).rotated(way), rng.randf_range(5.0, 10.0), float(i % 2), rng.randf() * TAU)


## Eggs on a line, every so many pixels.
func along(line: PackedVector2Array, every: float, wide: float, mix: float) -> void:
	var left := every * 0.5
	for i in line.size() - 1:
		var long := line[i].distance_to(line[i + 1])
		while left <= long:
			egg(line[i].lerp(line[i + 1], left / long), wide, mix, rng.randf() * TAU)
			left += every
		left -= long


## The part of the water it lies on, 0 to 1, by small squares.
func covers(area: Rect2) -> float:
	var hit := {}
	for one in eggs:
		for x in range(int((one.at.x - one.wide) / 40.0), int((one.at.x + one.wide) / 40.0) + 1):
			for y in range(int((one.at.y - one.wide) / 40.0), int((one.at.y + one.wide) / 40.0) + 1):
				hit[Vector2i(x, y)] = true
	for one in strands:
		for i in one.line.size() - 1:
			for k in 6:
				hit[Vector2i((one.line[i].lerp(one.line[i + 1], k / 6.0) / 40.0).floor())] = true
	return hit.size() * 1600.0 / area.get_area()
