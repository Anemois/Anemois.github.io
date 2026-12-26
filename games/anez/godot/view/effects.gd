class_name Effects
extends Node3D
## What a fight leaves behind and throws around: flying bodies, corpses, blood, splinters, casings, flashes.
## Only for the eye: none of it changes the game.

const CORPSES := 360
const BITS := 420
const STAINS := 320
const GLOWS := 48
const GRAVITY := 19.0


class Flyer:
	var slot := 0
	var at := Vector3.ZERO
	var speed := Vector3.ZERO
	var turn := Vector3.ZERO  # axis
	var angle := 0.0
	var yaw := 0.0
	var size := 1.0
	var seed_ := 0.0
	var bled := false
	var burnt := false


var sweep := -9.0  # lamps north of this line are off for good
var me := 0  # only my own gun shakes the picture hard
var shake := 0.0
var kick := Vector2.ZERO  # my gun pushes the picture the way it was fired, and it comes back
var freeze := 0.0  # the hit-stop the last events asked for
var flash := Vector4.ZERO
var boom := Vector4.ZERO

var _corpses: MultiMeshInstance3D
var _bits: MultiMeshInstance3D
var _stains: MultiMeshInstance3D
var _glows: MultiMeshInstance3D
var _lines := ImmediateMesh.new()
var _flyers: Array[Flyer] = []
var _corpse_at := 0
var _stain_at := 0
var _bit_at := 0
var _bit_pos := PackedVector3Array()
var _bit_speed := PackedVector3Array()
var _bit_life := PackedFloat32Array()
var _bit_size := PackedFloat32Array()
var _shots: Array[Array] = []  # from, ends, age
var _balls: Array[Array] = []  # position, size, colour, age, lasting


func _init() -> void:
	_corpses = Shapes.multi(Shapes.zombie().mesh(Shapes.paint("body")), CORPSES)
	add_child(_corpses)
	var cube := Shapes.new()
	cube.box(Vector3(0, -0.5, 0), Vector3.ONE, Color.WHITE)
	_bits = Shapes.multi(cube.mesh(Shapes.paint("street")), BITS)
	add_child(_bits)
	_stains = Shapes.multi(Shapes.ground_quad(Shapes.paint("stain")), STAINS)
	add_child(_stains)
	_glows = Shapes.multi(Shapes.upright_quad(Shapes.paint("glow"), 1, 1), GLOWS)
	add_child(_glows)
	var beams := MeshInstance3D.new()
	beams.mesh = _lines
	var hot := Shapes.paint("ghost")
	hot.set_shader_parameter("tint", Vector4(1.0, 0.8, 0.45, 0.7))
	beams.material_override = hot
	add_child(beams)
	for a: PackedVector3Array in [_bit_pos, _bit_speed]:
		a.resize(BITS)
	_bit_life.resize(BITS)
	_bit_size.resize(BITS)
	clear()


func clear() -> void:
	var none := Transform3D(Basis.from_scale(Vector3.ONE * 0.001), Vector3(0, -9, 0))
	for i in CORPSES:
		_corpses.multimesh.set_instance_transform(i, none)
	for i in STAINS:
		_stains.multimesh.set_instance_transform(i, none)
	for i in BITS:
		_bits.multimesh.set_instance_transform(i, none)
		_bits.multimesh.set_instance_color(i, Color.WHITE)
		_bit_life[i] = 0.0
	_flyers.clear()


func bit(at: Vector3, speed: Vector3, color: Color, size: float, life: float) -> void:
	_bit_at = (_bit_at + 1) % BITS
	_bit_pos[_bit_at] = at
	_bit_speed[_bit_at] = speed
	_bit_life[_bit_at] = life
	_bit_size[_bit_at] = size
	_bits.multimesh.set_instance_color(_bit_at, color)


func spray(at: Vector3, way: Vector3, wild: float, color: Color, size: float, n: int, life := 0.9) -> void:
	for i in n:
		var off := Vector3(randf_range(-1, 1), randf_range(-0.3, 1.2), randf_range(-1, 1)) * wild
		bit(at, way * randf_range(0.5, 1.3) + off, color, size * randf_range(0.6, 1.4), life * randf_range(0.6, 1.3))


func stain(at: Vector2, size: float, what := 0.0, strength := 0.85) -> void:
	_stain_at = (_stain_at + 1) % STAINS
	var turn := Basis(Vector3.UP, randf() * TAU) * Basis.from_scale(Vector3(size, 1, size * randf_range(0.7, 1.2)))
	_stains.multimesh.set_instance_transform(_stain_at, Transform3D(turn, Vector3(at.x, 0.045 + (_stain_at % 40) * 0.0006, at.y)))
	_stains.multimesh.set_instance_custom_data(_stain_at, Color(randf(), what, strength, 0))


func ball(at: Vector3, size: float, color: Color, life: float) -> void:
	if _balls.size() < 20:
		_balls.append([at, size, color, 0.0, life])


func throw_body(at: Vector2, way: Vector2, power: float, uid: int, big: bool, burnt := false) -> void:
	var f := Flyer.new()
	_corpse_at = (_corpse_at + 1) % CORPSES
	f.slot = _corpse_at
	for other in _flyers:
		if other.slot == f.slot:
			_flyers.erase(other)
			break
	f.at = Vector3(at.x, 0.15, at.y)
	var wild := randf_range(0.7, 1.25)
	f.speed = Vector3(way.x * power * wild, (1.5 + power * 0.42) * wild, way.y * power * wild)
	f.yaw = atan2(-way.x, -way.y) + randf_range(-0.6, 0.6)
	f.seed_ = fposmod(uid * 0.6180, 1.0)
	f.size = (0.90 + 0.22 * f.seed_) * (1.65 if big else 1.0)
	f.burnt = burnt
	_corpses.multimesh.set_instance_custom_data(f.slot, Color(f.seed_, -1.0, 5.0 if burnt else 0.6, fposmod(uid * 0.371, 1.0)))
	_flyers.append(f)


## Turns what happened in the last steps into pictures.
func take(events: Array[Dictionary], world: World) -> void:
	for e in events:
		var at: Vector2 = e.get("at", Vector2.ZERO)
		var way: Vector2 = e.get("way", Vector2.ZERO)
		var high := Vector3(at.x, 1.0, at.y)
		var way3 := Vector3(way.x, 0, way.y)
		match e.what:
			"shot":
				var mouth := high + way3 * 0.75
				var many := mini(e.kills as int, 14)
				flash = Vector4(mouth.x + way.x, 1.7, mouth.z + way.y, 7.0 + 0.4 * many)
				shake = maxf(shake, 0.36 + 0.032 * many if e.who == me else 0.12)
				if e.who == me:
					kick = way * (0.5 + 0.05 * many)
					if many >= 3:
						freeze = maxf(freeze, 0.04 + 0.006 * many)
				_shots.append([mouth, e.ends, 0.0])
				ball(mouth, 1.7, Color(1.0, 0.75, 0.35, 1.9), 0.11)
				ball(mouth + way3 * 1.5, 1.1, Color(1.0, 0.6, 0.22, 1.4), 0.08)
				spray(mouth, way3 * 10.0, 3.0, Color(1.0, 0.75, 0.3), 0.055, 10, 0.24)
				if many >= 6:
					spray(Vector3(at.x, 0.3, at.y) + way3 * 5.0, way3 * 6.0, 3.0, Color(0.34, 0.03, 0.04), 0.10, 14, 0.8)
				var side := Vector3(-way.y, 0, way.x)
				bit(high, side * 2.4 + Vector3(0, 3.2, 0), Color(0.75, 0.12, 0.08), 0.11, 9.0)
				for end: Vector2 in e.ends:
					if randf() < 0.5:
						spray(Vector3(end.x, 0.6, end.y), Vector3.ZERO, 2.0, Color(0.7, 0.65, 0.55), 0.05, 1, 0.4)
			"nail":
				var mouth := high + way3 * 0.6
				flash = Vector4(mouth.x, 1.4, mouth.z, maxf(flash.w, 1.2))
				shake = maxf(shake, 0.10 if e.who == me else 0.0)
				var end := at + way * (e.long as float)
				_shots.append([mouth, PackedVector2Array([end]), 0.0])
				ball(mouth, 0.5, Color(0.7, 0.95, 1.0, 1.2), 0.06)
				spray(Vector3(end.x, 0.9, end.y), -way3 * 2.5, 1.2, Color(0.85, 0.95, 1.0), 0.045, 4 if not e.on else 2, 0.25)
			"alarm":
				spray(high, Vector3(0, 3, 0), 3.0, Color(0.8, 0.9, 1.0), 0.06, 14, 0.6)
			"hit":
				spray(high, way3 * 4.0, 1.4, Color(0.42, 0.03, 0.04), 0.07, 3)
				if randf() < 0.4:
					stain(at + way * randf_range(0.4, 1.4), randf_range(0.4, 0.9))
			"kill":
				var burnt: bool = e.get("how", 0) == 2  # World.DEEDS
				throw_body(at, way, e.power, e.uid, e.kind == Horde.BIG, burnt)
				if burnt:
					spray(high, Vector3(0, 2.5, 0), 1.2, Color(1.0, 0.45, 0.10), 0.05, 4, 0.7)
				else:
					spray(high, way3 * 5.0, 2.0, Color(0.42, 0.03, 0.04), 0.085, 6)
					stain(at + way * randf_range(0.3, 1.0), randf_range(0.9, 1.7))
			"shove":
				shake = maxf(shake, 0.16 if e.who == me else 0.0)
				if e.hits >= 3 and e.who == me:
					freeze = maxf(freeze, 0.04)
				spray(Vector3(at.x, 0.2, at.y) + way3, way3 * 5.0, 1.8, Color(0.5, 0.5, 0.5), 0.05, 8, 0.4)
			"plough":
				shake = maxf(shake, 0.3 + 0.08 * mini(e.kills as int, 8) if e.kills else 0.0)
				if e.kills:
					spray(high, Vector3(0, 3, -5), 4.0, Color(0.42, 0.03, 0.04), 0.1, 12)
			"boom" when e.get("big", false):  # a car: wider and longer than a barrel
				boom = Vector4(at.x, 2.6, at.y, 30.0)
				shake = 1.0
				freeze = maxf(freeze, 0.12)
				ball(high, 12.5, Color(1.0, 0.42, 0.10, 2.4), 0.6)
				ball(high + Vector3(0, 2.0, 0), 6.5, Color(1.0, 0.82, 0.5, 2.4), 0.28)
				for k in 5:
					ball(high + Vector3(randf_range(-3, 3), randf_range(0, 2.4), randf_range(-3, 3)), randf_range(3.0, 5.0), Color(1.0, 0.36, 0.08, 1.4), randf_range(0.4, 0.8))
				spray(high, Vector3(0, 8, 0), 12.0, Color(1.0, 0.5, 0.12), 0.15, 60, 1.2)
				spray(high, Vector3(0, 6, 0), 8.0, Color(0.08, 0.08, 0.09), 0.30, 30, 2.4)
				stain(at, 10.0, 2.0, 0.95)
			"boom":
				boom = Vector4(at.x, 2.0, at.y, 16.0)
				shake = 1.0
				freeze = maxf(freeze, 0.09)
				ball(high, 7.5, Color(1.0, 0.45, 0.12, 2.2), 0.45)
				ball(high + Vector3(0, 1.4, 0), 4.0, Color(1.0, 0.8, 0.45, 2.0), 0.22)
				spray(high, Vector3(0, 6, 0), 9.0, Color(1.0, 0.5, 0.12), 0.13, 36, 0.9)
				spray(high, Vector3(0, 4, 0), 6.0, Color(0.12, 0.11, 0.11), 0.2, 18, 1.4)
				stain(at, 6.0, 2.0, 0.9)
			"spill":
				spray(Vector3(at.x, 0.4, at.y), Vector3(0, 0.6, 0), 0.9, Color(0.20, 0.10, 0.22), 0.05, 4, 0.35)
			"fire":
				boom = Vector4(at.x, 1.4, at.y, maxf(boom.w, 6.0))
				ball(high, 3.4, Color(1.0, 0.45, 0.10, 1.5), 0.35)
				spray(high, Vector3(0, 3.5, 0), 2.6, Color(1.0, 0.55, 0.14), 0.06, 14, 0.8)
			"hot":
				ball(high, 5.0, Color(1.0, 0.40, 0.08, 1.4), 0.4)
				spray(high, Vector3(0, 4, 0), 3.5, Color(1.0, 0.55, 0.14), 0.07, 18, 0.9)
			"doused":
				for k in 3:
					ball(high + Vector3(randf_range(-1, 1), 0.4 * k, randf_range(-1, 1)), 2.2, Color(0.55, 0.62, 0.70, 0.35), 0.9)
			"hydrant":
				shake = maxf(shake, 0.35)
				spray(high, Vector3(0, 8, 0), 3.0, Color(0.62, 0.82, 1.0), 0.09, 34, 1.0)
			"lamp":
				shake = maxf(shake, 0.3)
				spray(Vector3(at.x, 0.4, at.y), way3 * 3.0, 1.6, Color(0.5, 0.5, 0.5), 0.07, 8, 0.6)
			"shock":
				flash = Vector4(at.x, 1.2, at.y, maxf(flash.w, 1.4))
				ball(high, 3.2, Color(0.35, 0.65, 1.0, 1.0), 0.16)
				spray(high, Vector3(0, 2.4, 0), 3.4, Color(0.65, 0.85, 1.0), 0.05, 5 + mini(e.get("count", 1) as int, 12), 0.5)
			"crack":
				if randf() < 0.35:
					spray(high, -way3 * 1.5, 1.6, Color(0.62, 0.44, 0.24), 0.08, 2)
			"broken":
				spray(high, way3 * 4.0, 3.0, Color(0.62, 0.44, 0.24), 0.17, 26, 3.0)
				shake = maxf(shake, 0.25)
			"built", "taken":
				shake = maxf(shake, 0.16)
				spray(Vector3(at.x, 0.3, at.y), Vector3.ZERO, 2.4, Color(0.6, 0.5, 0.35), 0.08, 14, 0.5)
			"braced":
				shake = maxf(shake, 0.45)
				ball(high, 4.5, Color(1.0, 0.92, 0.7, 1.2), 0.35)
			"clang":
				spray(Vector3(at.x, 1.0, at.y), Vector3.ZERO, 3.0, Color(1.0, 0.8, 0.4), 0.05, 3, 0.4)
			"poured":
				ball(Vector3(Block.GENERATOR.x, 1.2, Block.GENERATOR.y), 3.4, Color(1.0, 0.65, 0.2, 1.3), 0.4)
				spray(Vector3(Block.GENERATOR.x, 1.3, Block.GENERATOR.y), Vector3(0, 3, 0), 3.0, Color(1.0, 0.7, 0.2), 0.07, 16, 0.7)
			"hammer":
				spray(high, Vector3(0, 1.5, 0), 2.0, Color(0.85, 0.66, 0.40), 0.07, 4, 0.5)
			"power", "dry":
				if not e.get("on", false):
					ball(Vector3(Block.GENERATOR.x, 1.0, Block.GENERATOR.y), 3.0, Color(0.6, 0.8, 1.0, 1.6), 0.3)
					spray(Vector3(Block.GENERATOR.x, 1.0, Block.GENERATOR.y), Vector3(0, 3, 0), 5.0, Color(1.0, 0.85, 0.4), 0.06, 30, 0.8)
			"hurt":
				shake = maxf(shake, 0.2 if e.who == me else 0.0)
				spray(high, way3 * 2.0, 1.2, Color(0.5, 0.03, 0.04), 0.07, 3)
			"fall":
				stain(at, 2.2)
				freeze = 0.25
			"down":
				stain(at, 2.2)
				shake = maxf(shake, 0.5 if e.who == me else 0.2)
			"up", "joined":
				ball(high, 3.2, Color(1.0, 0.95, 0.75, 1.0), 0.35)
				spray(Vector3(at.x, 0.3, at.y), Vector3(0, 2, 0), 4.0, Color(0.9, 0.9, 0.8), 0.06, 16, 0.5)
			"burn":
				ball(high, 1.1, Color(1.0, 0.5, 0.15, 1.2), 0.5)
				throw_body(at, Vector2.from_angle(randf() * TAU), 0.6, randi() % 1000, false)
				spray(high, Vector3(0, 1.6, 0), 0.8, Color(1.0, 0.55, 0.15), 0.06, 6, 0.8)


func draw(dt: float, world: World, lamps: float, night: float) -> void:
	flash.w = maxf(0.0, flash.w - dt * 38.0)
	boom.w *= exp(-dt * 6.0)
	shake = maxf(0.0, shake - dt * 1.9)
	kick *= exp(-dt * 11.0)

	for i in range(_flyers.size() - 1, -1, -1):
		var f := _flyers[i]
		f.speed.y -= GRAVITY * dt
		var to := f.at + f.speed * dt
		# walls stop them
		if world.grid[Block.cell_of(Vector2(to.x, to.z))] == Block.WALL:
			f.speed.x *= -0.2
			f.speed.z *= -0.2
			to = f.at
		f.at = to
		f.angle = minf(f.angle + dt * 7.0, PI * 0.5)
		var landed := f.at.y < 0.16 and f.speed.y < 0.0
		if landed:
			f.at.y = 0.16
			f.speed.y *= -0.25
			f.speed.x *= 0.5
			f.speed.z *= 0.5
			if not f.bled:
				f.bled = true
				stain(Vector2(f.at.x, f.at.z), randf_range(1.0, 1.9))
		var body := Basis(Vector3.UP, f.yaw) * Basis(Vector3.RIGHT, -f.angle) * Basis.from_scale(Vector3.ONE * f.size)
		_corpses.multimesh.set_instance_transform(f.slot, Transform3D(body, f.at))
		if landed and f.angle >= 1.5 and f.speed.length_squared() < 0.6:
			_corpses.multimesh.set_instance_custom_data(f.slot, Color(f.seed_, -1.0, 5.0 if f.burnt else 0.0, f.seed_))
			_flyers.remove_at(i)

	for i in BITS:
		if _bit_life[i] <= 0.0:
			continue
		_bit_life[i] -= dt
		var p := _bit_pos[i]
		var v := _bit_speed[i]
		v.y -= GRAVITY * 0.7 * dt
		p += v * dt
		if p.y < 0.05:
			p.y = 0.05
			v = Vector3(v.x * 0.5, -v.y * 0.3, v.z * 0.5)
		_bit_pos[i] = p
		_bit_speed[i] = v
		var size := _bit_size[i] * clampf(_bit_life[i] * 6.0, 0.001, 1.0)
		_bits.multimesh.set_instance_transform(i, Transform3D(Basis.from_euler(p * 3.0) * Basis.from_scale(Vector3(size, size, size * 1.8)), p))

	_draw_glows(dt, world, lamps, night)
	_draw_shots(dt)


func _draw_glows(dt: float, world: World, lamps: float, night: float) -> void:
	var n := 0
	for i in Block.LAMPS.size():
		var l := Block.LAMPS[i]
		var strong := 0.8 * lamps * night * float(l.y > sweep)
		var head := Vector3(l.x, 3.8, l.y)
		if Soaked.lamp_heads.has(i):  # it lies in the street, and spits while there is light
			head = Soaked.lamp_heads[i]
			strong *= randf_range(0.7, 1.25)
			if strong > 0.05 and dt > 0.0 and randf() < dt * 9.0:
				spray(head, Vector3(0, 2.6, 0), 2.6, Color(0.75, 0.90, 1.0), 0.05, 5, 0.45)
				ball(head, 1.3, Color(0.5, 0.75, 1.0, 1.4), 0.09)
		_glow(n, head, 1.9, Color(1.0, 0.58, 0.2, strong))
		n += 1
	for c in world.cans:  # to be found in the dark
		_glow(n, Vector3(c.x, 0.6, c.y), 1.5, Color(1.0, 0.42, 0.10, 0.75 * night))
		n += 1
	_glow(n, Vector3(22.6, 6.2, 20.0), 5.5, Color(1.0, 0.05, 0.1, 0.22 * lamps * night * float(sweep < 20.0)))
	n += 1
	for i in range(_balls.size() - 1, -1, -1):
		var b := _balls[i]
		b[3] += dt
		var t: float = b[3] / b[4]
		if t >= 1.0:
			_balls.remove_at(i)
			continue
		var c: Color = b[2]
		c.a *= 1.0 - t
		_glow(n, b[0], b[1] * (0.6 + 0.5 * sqrt(t)), c)
		n += 1
	for l in world.lures:
		var part := clampf(l.age / World.LURE_FLIGHT, 0.0, 1.0)
		var at := l.from.lerp(l.at, part)
		var high := 0.3 + sin(part * PI) * 2.5
		if part >= 1.0 and randf() < 0.5:
			spray(Vector3(at.x, 0.2, at.y), Vector3(0, 2, 0), 2.6, Color(1.0, 0.8, 0.5), 0.05, 2, 0.35)
			flash = Vector4(at.x, 0.8, at.y, maxf(flash.w, 1.3))
		_glow(n, Vector3(at.x, high, at.y), randf_range(0.7, 1.6) if part >= 1.0 else 0.5, Color(1.0, 0.7, 0.4, 1.3))
		n += 1
	if world.bus_in > 0.0:
		for side: float in [-0.9, 0.9]:
			_glow(n, bus_at(world) + Vector3(side, 0.9, -3.9), 1.6, Color(1.0, 0.92, 0.7, 1.4))
			n += 1
	_glows.multimesh.visible_instance_count = mini(n, GLOWS)


static func bus_at(world: World) -> Vector3:
	return Vector3(Block.BUS.x, 0, World.bus_front(world.bus_in) + 3.9)


func _glow(i: int, at: Vector3, size: float, color: Color) -> void:
	if i < GLOWS:
		_glows.multimesh.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * size), at))
		_glows.multimesh.set_instance_custom_data(i, color)


func _draw_shots(dt: float) -> void:
	_lines.clear_surfaces()
	for i in range(_shots.size() - 1, -1, -1):
		_shots[i][2] += dt
		if _shots[i][2] > 0.07:
			_shots.remove_at(i)
	if _shots.is_empty():
		return
	_lines.surface_begin(Mesh.PRIMITIVE_TRIANGLES)
	for s in _shots:
		var from: Vector3 = s[0]
		for end: Vector2 in s[1]:
			var to := Vector3(end.x, 0.8, end.y)
			var side := (to - from).cross(Vector3.UP).normalized() * 0.022
			_lines.surface_add_vertex(from.lerp(to, 0.08))
			_lines.surface_add_vertex(to + side)
			_lines.surface_add_vertex(to - side)
	_lines.surface_end()
