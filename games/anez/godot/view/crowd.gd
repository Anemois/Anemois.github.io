class_name Crowd
extends Node3D
## Draws the living: zombies and players, each as one MultiMesh whose buffer is written in one go.

const FLOATS := 20  # per instance: a 3x4 matrix, a colour (always white) and four custom numbers

var _zombies: MultiMeshInstance3D
var _heroes: MultiMeshInstance3D
var _shadows: MultiMeshInstance3D
var _buffer := PackedFloat32Array()
var _dark := PackedFloat32Array()
var _face_x := PackedFloat32Array()  # smoothed facing, by uid
var _face_z := PackedFloat32Array()
var _down := PackedFloat32Array([0, 0, 0, 0])  # how far each player has fallen over


func _init() -> void:
	var paint := Shapes.paint("body")
	_zombies = Shapes.multi(Shapes.zombie().mesh(paint), World.MOST + 10)
	add_child(_zombies)
	var coat := Shapes.paint("body")
	coat.set_shader_parameter("player", 1.0)
	_heroes = Shapes.multi(Shapes.hero().mesh(coat), 4)
	add_child(_heroes)
	_shadows = Shapes.multi(Shapes.ground_quad(Shapes.paint("stain")), World.MOST + 14)
	add_child(_shadows)
	_buffer.resize((World.MOST + 10) * FLOATS)
	_dark.resize((World.MOST + 14) * FLOATS)
	for a: PackedFloat32Array in [_buffer, _dark]:
		for i in range(0, a.size(), FLOATS):
			for k in range(12, 16):
				a[i + k] = 1.0
	_face_x.resize(1024)
	_face_z.resize(1024)


## `part`: how far the picture is between the last two steps, 0 to 1.
func draw(world: World, part: float) -> void:
	var h := world.horde
	var n := mini(h.count, World.MOST + 10)
	var b := _buffer
	for i in n:
		var u := h.uid[i] & 1023
		var fx := lerpf(_face_x[u], h.vx[i] * 0.4 + h.wx[i], 0.14)
		var fz := lerpf(_face_z[u], h.vz[i] * 0.4 + h.wz[i], 0.14)
		_face_x[u] = fx
		_face_z[u] = fz
		var far := sqrt(fx * fx + fz * fz) + 0.0001
		var seed_ := fposmod(h.uid[i] * 0.6180, 1.0)
		var size := (0.90 + 0.22 * seed_) * (1.65 if h.kind[i] == Horde.BIG else 1.0)
		fx *= size / far
		fz *= size / far
		var x := h.ox[i] + (h.x[i] - h.ox[i]) * part
		var z := h.oz[i] + (h.z[i] - h.oz[i]) * part
		var o := i * FLOATS
		b[o] = fz
		b[o + 2] = fx
		b[o + 3] = x
		b[o + 5] = size
		b[o + 8] = -fx
		b[o + 10] = fz
		b[o + 11] = z
		b[o + 16] = seed_
		b[o + 17] = clampf(sqrt(h.vx[i] * h.vx[i] + h.vz[i] * h.vz[i]) * 0.6, 0.12, 2.0)
		b[o + 18] = h.flash[i]
		b[o + 19] = fposmod(h.uid[i] * 0.371, 1.0)
		_shade(i, x, z, size * 1.0)
	_zombies.multimesh.buffer = b
	_zombies.multimesh.visible_instance_count = n

	var k := 0
	for p in world.players:
		if world.phase == World.WON:
			break  # they are in the bus
		var at := p.before.lerp(p.pos, part)
		var yaw := atan2(p.aim.x, p.aim.y)
		var kick := clampf((p.gun_wait - 0.45) * 5.0, 0.0, 1.0)
		var basis_ := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, -0.16 * kick)
		if p.shove_wait > 1.2:
			basis_ = basis_ * Basis(Vector3.RIGHT, 0.45)
		_down[k] = 0.0 if p.alive else minf(PI * 0.5, _down[k] + 0.12)
		basis_ = basis_ * Basis(Vector3.RIGHT, -_down[k])
		_heroes.multimesh.set_instance_transform(k, Transform3D(basis_, Vector3(at.x, _down[k] * 0.14, at.y)))
		_heroes.multimesh.set_instance_custom_data(k, Color(0, minf(p.velocity.length() * 0.3, 1.4), 0, 0))
		_shade(n + k, at.x, at.y, 1.2)
		k += 1
	_heroes.multimesh.visible_instance_count = k
	_shadows.multimesh.buffer = _dark
	_shadows.multimesh.visible_instance_count = n + k


func _shade(i: int, x: float, z: float, size: float) -> void:
	var o := i * FLOATS
	_dark[o] = size
	_dark[o + 3] = x
	_dark[o + 5] = 1.0
	_dark[o + 7] = 0.04
	_dark[o + 10] = size
	_dark[o + 11] = z
	_dark[o + 17] = 1.0
	_dark[o + 18] = 0.55
