class_name Street
extends Node3D
## Everything that never moves, as one mesh, and the map of the lamps' light.

const PER_METRE := 3
const OPENNESS: Array[float] = [1.0, 0.0, 0.7, 1.0]  # by what is in the cell (Block.OPEN...)
const AMBER := Color(1.0, 0.63, 0.24)
const RED := Color(1.0, 0.05, 0.10)
const NEON := Vector2(26.6, 15.5)

var paint := Shapes.paint("street")  # soaked.gd tells it which cars burn and which lamps lie

var _s := Shapes.new()


func _init() -> void:
	RenderingServer.global_shader_parameter_set("lamp_map", _lamp_map())
	_ground()
	for i in Block.BUILDINGS.size():
		_building(Block.BUILDINGS[i], i)
	for i in Block.CARS.size():
		_car(Block.CARS[i], i)
	for f in Block.FENCES:
		_fence(f)
	for b in Block.BINS:
		_s.box(Vector3(b.x + 0.5, 0, b.y + 0.5), Vector3(0.75, 0.95, 0.7), Color(0.22, 0.34, 0.30))
		_s.box(Vector3(b.x + 0.5, 0.95, b.y + 0.52), Vector3(0.82, 0.10, 0.80), Color(0.14, 0.20, 0.19))
	for i in Block.LAMPS.size():
		_lamp(Block.LAMPS[i], 200.0 + i)
	for h in Block.HYDRANTS:
		_hydrant(h)
	_neon()
	var node := MeshInstance3D.new()
	node.mesh = _s.mesh(paint)
	add_child(node)


func _ground() -> void:
	var tar := Color(0.27, 0.28, 0.32)
	var slab := Color(0.44, 0.44, 0.46)
	var dirt := Color(0.30, 0.29, 0.27)
	var white := Color(0.66, 0.65, 0.61)
	_s.flat(-14, -14, 88, 76, -0.02, tar, Shapes.ASPHALT)
	# yards and alleys
	for r: Rect2 in [Rect2(9, 6, 17, 14), Rect2(43, 9, 17, 11), Rect2(34, 7, 9, 13), Rect2(15, 28, 3, 8), Rect2(44, 28, 3, 9), Rect2(34, 37, 26, 11)]:
		_s.flat(r.position.x, r.position.y, r.size.x, r.size.y, -0.01, dirt, Shapes.ASPHALT)
	# pavements
	for r: Rect2 in [
		Rect2(0, 20, 26, 1.1), Rect2(34, 20, 26, 1.1), Rect2(0, 26.9, 26, 1.1), Rect2(34, 26.9, 26, 1.1),
		Rect2(26, 0, 1.1, 20), Rect2(32.9, 0, 1.1, 20), Rect2(26, 28, 1.1, 8), Rect2(26, 40, 1.1, 8), Rect2(32.9, 28, 1.1, 20),
	]:
		_s.box(Vector3(r.get_center().x, -0.02, r.get_center().y), Vector3(r.size.x, 0.06, r.size.y), slab, Shapes.PAVING)
	# crossings, lane marks, parking bays, manholes
	for i in 6:
		_s.flat(24.2, 21.4 + i * 0.95, 1.6, 0.5, 0.012, white, Shapes.ASPHALT)
		_s.flat(34.2, 21.4 + i * 0.95, 1.6, 0.5, 0.012, white, Shapes.ASPHALT)
		_s.flat(27.4 + i * 0.95, 18.2, 0.5, 1.6, 0.012, white, Shapes.ASPHALT)
		_s.flat(27.4 + i * 0.95, 28.2, 0.5, 1.6, 0.012, white, Shapes.ASPHALT)
	for i in 14:
		if i < 6 or i > 8:
			_s.flat(0.5 + i * 4.0, 23.93, 1.8, 0.14, 0.01, white, Shapes.ASPHALT)
		if i < 4 or (i > 7 and i < 12):
			_s.flat(29.93, 0.8 + i * 4.0, 0.14, 1.8, 0.01, white, Shapes.ASPHALT)
	for i in 7:
		_s.flat(37.4 + i * 3.0, 11.5, 0.12, 5.0, 0.01, white, Shapes.ASPHALT)
	for p: Vector2 in [Vector2(18, 25), Vector2(43, 23), Vector2(29, 33), Vector2(31, 6), Vector2(12, 38)]:
		_s.box(Vector3(p.x, 0, p.y), Vector3(0.8, 0.02, 0.8), Color(0.16, 0.16, 0.18))


func _building(b: Array, i: int) -> void:
	var colours: Array[Color] = [Color(0.46, 0.36, 0.38), Color(0.38, 0.42, 0.50), Color(0.52, 0.44, 0.38), Color(0.36, 0.38, 0.42), Color(0.42, 0.34, 0.44)]
	var wall := colours[i % 5]
	var w: float = b[2]
	var d: float = b[3]
	var h: float = b[4]
	var mid := Vector3(b[0] + w * 0.5, 0, b[1] + d * 0.5)
	var roof := Color(0.33, 0.33, 0.39)
	_s.box(mid, Vector3(w, h, d), wall, Shapes.WALL, i * 3.7, Shapes.ROOF, roof)
	# a rim, a stair house, vents and a water tank on the roof
	for side: float in [-1.0, 1.0]:
		_s.box(mid + Vector3(0, h, side * (d * 0.5 - 0.12)), Vector3(w, 0.35, 0.24), wall.darkened(0.15), Shapes.ROOF)
		_s.box(mid + Vector3(side * (w * 0.5 - 0.12), h, 0), Vector3(0.24, 0.35, d), wall.darkened(0.15), Shapes.ROOF)
	_s.box(mid + Vector3(w * 0.22, h, -d * 0.18), Vector3(2.2, 1.5, 1.8), wall.darkened(0.25), Shapes.ROOF)
	for k in 3:
		var at := mid + Vector3(-w * 0.3 + k * 1.7, h, d * (0.22 - 0.13 * k))
		_s.box(at, Vector3(0.9, 0.6, 0.7), Color(0.42, 0.44, 0.46), Shapes.ROOF)
	_s.box(mid + Vector3(w * 0.05, h, d * 0.24), Vector3(2.4, 0.25, 1.3), Color(0.30, 0.30, 0.34), Shapes.ROOF)
	_s.box(mid + Vector3(w * 0.05, h + 0.25, d * 0.24), Vector3(2.1, 0.05, 1.0), Color(0.72, 0.52, 0.25) if i % 2 else Color(0.25, 0.36, 0.42), Shapes.LAMP)
	if i % 3 == 0:
		_s.box(mid + Vector3(-w * 0.25, h, -d * 0.25), Vector3(1.5, 1.9, 1.5), Color(0.40, 0.27, 0.20), Shapes.ROOF)
	# striped awnings on the side facing a street
	var awn := Color(0.62, 0.20, 0.18) if i % 2 else Color(0.20, 0.42, 0.42)
	for k in int(w / 1.2) - 1:
		if (k / 3) % 2 == 0:
			var from := _s.size()
			_s.box(Vector3.ZERO, Vector3(1.2, 0.08, 1.0), awn if k % 2 else Color(0.78, 0.74, 0.66))
			_s.turned(from, Transform3D(Basis(Vector3.RIGHT, 0.45), Vector3(b[0] + 1.2 + k * 1.2, 2.15, b[1] + d + 0.45)))


## Which way a car faces: none stands quite straight.
static func car_turn(i: int) -> float:
	var c := Block.CARS[i]
	return (0.0 if int(c[2]) > int(c[3]) else PI * 0.5) + (0.05 if i % 2 else -0.07) + (PI if i % 3 == 0 else 0.0)


func _car(c: Array, i: int) -> void:
	var colours: Array[Color] = [Color(0.45, 0.16, 0.15), Color(0.26, 0.36, 0.46), Color(0.55, 0.54, 0.50), Color(0.20, 0.30, 0.26), Color(0.48, 0.38, 0.20)]
	var colour := colours[i % 5]
	var me := 100.0 + i
	var from := _s.size()
	_s.box(Vector3(0, 0.28, 0), Vector3(3.7, 0.55, 1.65), colour, 0.0, me)
	_s.box(Vector3(-0.2, 0.83, 0), Vector3(2.0, 0.50, 1.45), Color(0.10, 0.13, 0.17), 0.0, me)
	_s.box(Vector3(-0.2, 1.33, 0), Vector3(1.8, 0.07, 1.40), colour.lightened(0.08), 0.0, me)
	for x: float in [-1.15, 1.15]:
		_s.box(Vector3(x, 0.0, 0), Vector3(0.62, 0.55, 1.72), Color(0.07, 0.07, 0.08), 0.0, me)
	for z: float in [-0.55, 0.55]:
		_s.box(Vector3(1.85, 0.5, z), Vector3(0.06, 0.16, 0.3), Color(0.75, 0.74, 0.62), 0.0, me)
		_s.box(Vector3(-1.85, 0.5, z), Vector3(0.06, 0.16, 0.3), Color(0.55, 0.07, 0.06), 0.0, me)
	_s.turned(from, Transform3D(Basis(Vector3.UP, car_turn(i)), Vector3(c[0] + c[2] * 0.5, 0, c[1] + c[3] * 0.5)))


func _fence(f: Array) -> void:
	var along := int(f[2]) >= int(f[3])
	var n: int = f[2] if along else f[3]
	for i in n * 2 + 1:
		var at := Vector3(f[0] + i * 0.5, 0, f[1] + 0.5) if along else Vector3(f[0] + 0.5, 0, f[1] + i * 0.5)
		_s.box(at, Vector3(0.07, 1.25, 0.07), Color(0.42, 0.45, 0.47))
	for y: float in [0.35, 1.1]:
		_s.box(Vector3(f[0] + f[2] * 0.5, y, f[1] + f[3] * 0.5), Vector3(n if along else 0.05, 0.07, 0.05 if along else float(n)), Color(0.42, 0.45, 0.47))


func _lamp(l: Vector2, me: float) -> void:
	var post := Color(0.17, 0.19, 0.20)
	_s.box(Vector3(l.x, 0, l.y), Vector3(0.3, 0.3, 0.3), post, 0.0, me)
	_s.box(Vector3(l.x, 0, l.y), Vector3(0.12, 4.0, 0.12), post, 0.0, me)
	_s.box(Vector3(l.x, 4.0, l.y), Vector3(0.75, 0.12, 0.40), post, 0.0, me)
	_s.box(Vector3(l.x, 3.9, l.y), Vector3(0.62, 0.10, 0.32), Color(1.0, 0.82, 0.5), Shapes.LAMP, me)


## Blue, like nothing else that stands in the street: here is water.
func _hydrant(h: Vector2) -> void:
	var blue := Color(0.04, 0.42, 1.0)
	var at := Vector3(h.x, 0.04, h.y)
	_s.drum(at, 0.34, 0.10, blue.darkened(0.4))
	_s.drum(at, 0.23, 0.78, blue)
	_s.drum(at + Vector3(0, 0.30, 0), 0.25, 0.12, Color(0.94, 0.97, 1.0))
	_s.drum(at + Vector3(0, 0.78, 0), 0.30, 0.09, blue.lightened(0.15), Shapes.GLOWING)
	_s.drum(at + Vector3(0, 0.87, 0), 0.17, 0.14, Color(0.94, 0.97, 1.0))
	for x: float in [-0.30, 0.30]:
		_s.box(at + Vector3(x, 0.46, 0), Vector3(0.20, 0.20, 0.20), Color(0.94, 0.97, 1.0))


## HOTEL, in red tubes on a board standing out from the corner house.
func _neon() -> void:
	_s.box(Vector3(26.25, 2.3, NEON.y), Vector3(0.25, 0.85, 4.0), Color(0.09, 0.08, 0.10))
	var from := _s.size()
	var letters := ["101111101", "111101111", "111010010", "111110111", "100100111"]  # H O T E L, three by three
	for n in 5:
		for k in 9:
			if letters[n][k] == "1":
				_s.box(Vector3(-1.62 + n * 0.72 + (k % 3) * 0.19, 0.55 - floori(k / 3.0) * 0.2, 0), Vector3(0.17, 0.15, 0.06), Color(1.0, 0.16, 0.20), Shapes.NEON)
	# stands on the roof's edge, facing the camera
	_s.turned(from, Transform3D(Basis.from_scale(Vector3(1.9, 1.9, 1.0)), Vector3(22.6, 5.7, 19.9)))
	_s.box(Vector3(22.6, 5.5, 19.7), Vector3(7.2, 1.75, 0.15), Color(0.10, 0.09, 0.12), Shapes.ROOF)


## Light on the ground as seen from above, with the shadows of the houses. Alpha: how open the spot is.
static func _lamp_map() -> ImageTexture:
	var grid := Block.grid()
	var w := Block.W * PER_METRE
	var h := Block.H * PER_METRE
	var light := PackedVector3Array()
	light.resize(w * h)
	var lamps: Array[Array] = []
	for l in Block.LAMPS:
		lamps.append([l, AMBER, 10.5])
	lamps.append([NEON, RED, 6.5])
	lamps.append([Vector2(22.6, 20.8), RED, 6.0])
	for l in lamps:
		var at: Vector2 = l[0]
		var colour := Vector3((l[1] as Color).r, (l[1] as Color).g, (l[1] as Color).b)
		var far: float = l[2]
		for y in range(maxi(0, int((at.y - far) * PER_METRE)), mini(h, int((at.y + far) * PER_METRE))):
			for x in range(maxi(0, int((at.x - far) * PER_METRE)), mini(w, int((at.x + far) * PER_METRE))):
				var p := Vector2(x + 0.5, y + 0.5) / PER_METRE
				var d := p.distance_to(at)
				if d >= far:
					continue
				var seen := 1.0
				var steps := int(d * 1.6)
				for k in range(1, steps):
					var q := at.lerp(p, float(k) / steps)
					if grid[int(q.y) * Block.W + int(q.x)] == Block.WALL:
						seen = 0.0
						break
				var power := 1.0 - d / far
				light[y * w + x] += colour * (power * power * seen * 1.35)
	var image := Image.create_empty(w, h, false, Image.FORMAT_RGBA8)
	for y in h:
		for x in w:
			var cx := x / PER_METRE
			var cz := y / PER_METRE
			# how open the sky is: 0 inside a house. The street shader also cuts the roofs by it, so a car counts
			# as mostly open or the roof in front of it would stay
			var open := 0.0
			for k: int in [-1, 0, 1]:
				open += OPENNESS[grid[cz * Block.W + clampi(cx + k, 0, Block.W - 1)]]
				open += OPENNESS[grid[clampi(cz + k, 0, Block.H - 1) * Block.W + cx]]
			var v := light[y * w + x] * 0.5
			image.set_pixel(x, y, Color(minf(v.x, 1), minf(v.y, 1), minf(v.z, 1), open / 6.0))
	return ImageTexture.create_from_image(image)
