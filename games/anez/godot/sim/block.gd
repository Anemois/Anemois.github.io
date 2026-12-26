class_name Block
extends RefCounted
## The city block: where the walls, cars, lamps and entrances are. One grid cell is one metre.
## x runs to the right, z runs down the screen (towards the camera).

const W := 60
const H := 48

const OPEN := 0
const WALL := 1  # stops bodies and pellets
const LOW := 2  # stops bodies only: cars, fences, bins
const BOARDS := 3  # a barricade the players built

# x, z, width, depth, height. The ones at the front of a street are low, or they would hide it.
const BUILDINGS: Array[Array] = [
	[0, 0, 9, 20, 7.5], [9, 0, 17, 6, 9.0], [12, 11, 14, 9, 5.2],
	[34, 0, 9, 7, 7.0], [43, 0, 17, 9, 9.5],
	[0, 28, 15, 8, 2.9], [18, 28, 8, 8, 3.1], [0, 40, 26, 8, 3.4],
	[34, 28, 10, 9, 3.2], [47, 28, 13, 9, 2.8], [34, 40, 14, 8, 3.4],
]

# x, z, width, depth
const CARS: Array[Array] = [
	[14, 21, 4, 2], [6, 25, 4, 2], [40, 26, 4, 2], [50, 20, 4, 2],
	[27, 7, 2, 4], [32, 12, 2, 4], [32, 32, 2, 4], [26, 41, 2, 4],
	[38, 12, 2, 4], [42, 12, 2, 4], [50, 12, 2, 4], [53, 41, 2, 4], [6, 38, 4, 2],
]

const FENCES: Array[Array] = [
	[37, 19, 9, 1], [48, 19, 7, 1], [34, 8, 1, 4], [48, 47, 12, 1], [9, 6, 6, 1],
]

const BINS: Array[Vector2i] = [
	Vector2i(12, 10), Vector2i(20, 6), Vector2i(17, 35), Vector2i(26, 19), Vector2i(34, 29), Vector2i(44, 37),
	Vector2i(56, 38), Vector2i(3, 36), Vector2i(47, 9), Vector2i(25, 28),
]

const LAMPS: Array[Vector2] = [
	Vector2(25.4, 20.6), Vector2(34.6, 27.4), Vector2(8.5, 27.5), Vector2(19.5, 20.5), Vector2(45.5, 27.5),
	Vector2(55.5, 20.5), Vector2(26.4, 9.5), Vector2(33.6, 38.5), Vector2(12.5, 36.5), Vector2(41.0, 9.8), Vector2(18.0, 8.4),
	Vector2(51.0, 39.0), Vector2(25.5, 27.3), Vector2(34.6, 19.4), Vector2(26.5, 34.5), Vector2(33.4, 4.5),
]

# where the horde comes in: name, area it appears in
const GATES: Array[Rect2] = [
	Rect2(1.2, 21, 2, 6),  # 0 west, main street
	Rect2(27, 1.2, 6, 2),  # 1 north, avenue
	Rect2(56.8, 21, 2, 6),  # 2 east, main street
	Rect2(1.2, 37.2, 2, 2.4),  # 3 west, side street
	Rect2(27, 44.8, 6, 2),  # 4 south, avenue. The bus comes here
	Rect2(55.5, 39, 3, 5),  # 5 east, the yard behind the last houses: only for the last run
]

const GENERATOR := Vector2(30, 24)
const BELL := Vector2(35.5, 20.5)
const BUS := Vector2(30, 43.4)

# cans of petrol: a small one or two lie near, the big ones far out
const CANS_NEAR: Array[Vector2] = [
	Vector2(22.5, 23.5), Vector2(31.5, 17), Vector2(37, 25), Vector2(27.5, 32.5), Vector2(38.5, 21.5), Vector2(21, 27.3),
]
const CANS_FAR: Array[Vector2] = [
	Vector2(10.5, 12), Vector2(5.5, 22.5), Vector2(28.5, 5), Vector2(47, 16), Vector2(57.5, 24), Vector2(45.5, 34.5), Vector2(10, 37.5),
	Vector2(50.5, 41.5), Vector2(55.5, 11.5), Vector2(18.5, 8.5),
]

const BARRELS: Array[Vector2] = [
	Vector2(11.5, 24.5), Vector2(21.5, 26.5), Vector2(30.5, 11.5), Vector2(29.5, 16.5), Vector2(38.5, 22.5), Vector2(47.5, 23.5),
	Vector2(30.5, 34.5), Vector2(17.5, 38.5),
]

# each beside a lamp and a barrel: whoever sees all three has a plan
const HYDRANTS: Array[Vector2] = [
	Vector2(21.5, 20.5), Vector2(26.5, 12.5), Vector2(47.5, 27.5), Vector2(15.5, 36.5), Vector2(33.5, 36.5),
]

const CRATES: Array[Vector2] = [
	Vector2(16, 8.5), Vector2(23, 9), Vector2(36.5, 15), Vector2(57, 15), Vector2(46.5, 14), Vector2(10.5, 16),
	Vector2(22, 38), Vector2(14, 38), Vector2(16.5, 31), Vector2(40, 38.5), Vector2(51, 44), Vector2(45.5, 32), Vector2(57, 39),
]


static func grid() -> PackedByteArray:
	var out := PackedByteArray()
	out.resize(W * H)
	for b in BUILDINGS:
		_fill(out, b, WALL)
	for c in CARS + FENCES:
		_fill(out, c, LOW)
	for b in BINS:
		out[b.y * W + b.x] = LOW
	_fill(out, [29, 23, 2, 2], LOW)
	for x in W:
		out[x] = WALL
		out[(H - 1) * W + x] = WALL
	for z in H:
		out[z * W] = WALL
		out[z * W + W - 1] = WALL
	return out


static func _fill(out: PackedByteArray, r: Array, what: int) -> void:
	var x0: int = r[0]
	var z0: int = r[1]
	for z in range(z0, z0 + int(r[3])):
		for x in range(x0, x0 + int(r[2])):
			out[z * W + x] = what


static func cell_of(p: Vector2) -> int:
	return clampi(int(p.y), 0, H - 1) * W + clampi(int(p.x), 0, W - 1)


static func centre(cell: int) -> Vector2:
	return Vector2(cell % W + 0.5, floori(float(cell) / W) + 0.5)
