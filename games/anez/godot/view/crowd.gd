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
var _lies := PackedFloat32Array()  # how far each body has fallen over, by uid: 0 stands, 1 lies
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
	_lies.resize(1024)


## `part`: how far the picture is between the last two steps, 0 to 1.
func draw(world: World, part: float) -> void:
	var h := world.horde
	var n := mini(h.count, World.MOST + 10)
	var b := _buffer
	# local names: looking an array up in the horde for every number costs more than the sums
	var uid := h.uid
	var kind := h.kind
	var xs := h.x
	var zs := h.z
	var ox := h.ox
	var oz := h.oz
	var vx := h.vx
	var vz := h.vz
	var wx := h.wx
	var wz := h.wz
	var flash := h.flash
	var blink := h.blink
	var heard := h.heard
	var led := h.led
	var burn := h.burn
	var health := h.health
	var live := world.ground.live
	var down := h.down
	var kx := h.kx
	var kz := h.kz
	for i in n:
		var u := uid[i] & 1023
		# who just heard something jumps round to it, with a pale face
		var quick := 0.14
		var high := 0.0
		var look := flash[i]
		if heard[i] > 0.0:
			if blink[i] > 0.0:
				quick = 0.45
				high = 0.42 * sin(minf(blink[i], 0.3) * PI / 0.3)
				look = 2.0
			elif look < 0.2:
				look = 1.12
		elif led[i] and look < 0.2:
			look = 1.12  # its eyes are on the way out
		if burn[i] > 0.0:
			look = 3.0 + clampf(1.1 - health[i] / Horde.HEALTH[kind[i]], 0.0, 1.0)  # blacker the less is left of it
		elif live[clampi(int(zs[i]), 0, Block.H - 1) * Block.W + clampi(int(xs[i]), 0, Block.W - 1)]:
			look = 7.0
		var lies := _lies[u]
		var fx := _face_x[u]
		var fz := _face_z[u]
		if down[i] > Horde.RISE:
			lies += (1.0 - lies) * 0.3
			fx = lerpf(fx, -kx[i], 0.06)  # falls on its back, the way it was thrown
			fz = lerpf(fz, -kz[i], 0.06)
		else:
			lies = 0.0 if lies < 0.02 else lies * 0.86
			fx = lerpf(fx, vx[i] * 0.4 + wx[i], quick)
			fz = lerpf(fz, vz[i] * 0.4 + wz[i], quick)
		_face_x[u] = fx
		_face_z[u] = fz
		_lies[u] = lies
		var far := sqrt(fx * fx + fz * fz) + 0.0001
		var seed_ := fposmod(uid[i] * 0.6180, 1.0)
		var size := (0.90 + 0.22 * seed_) * (1.65 if kind[i] == Horde.BIG else 1.0)
		fx *= size / far
		fz *= size / far
		var x := ox[i] + (xs[i] - ox[i]) * part
		var z := oz[i] + (zs[i] - oz[i]) * part
		var o := i * FLOATS
		var s := 0.0
		var c := 1.0
		if lies > 0.0:
			s = sin(lies * 1.5)
			c = cos(lies * 1.5)
			high += 0.12 * lies
		b[o] = fz
		b[o + 1] = -s * fx
		b[o + 2] = c * fx
		b[o + 3] = x
		b[o + 5] = c * size
		b[o + 6] = s * size
		b[o + 7] = high
		b[o + 8] = -fx
		b[o + 9] = -s * fz
		b[o + 10] = c * fz
		b[o + 11] = z
		b[o + 16] = seed_
		b[o + 17] = clampf(sqrt(vx[i] * vx[i] + vz[i] * vz[i]) * 0.6, 0.12, 2.0)
		b[o + 18] = look
		b[o + 19] = fposmod(uid[i] * 0.371, 1.0)
		_shade(i, x, z, size * 1.0)
	_zombies.multimesh.buffer = b
	_zombies.multimesh.visible_instance_count = n

	var k := 0
	for p in world.players:
		if world.phase == World.WON and (p.out or world.players.size() == 1):
			continue  # in the bus
		var at := p.seen(part)
		var yaw := atan2(p.aim.x, p.aim.y)
		var kick := clampf((p.gun_wait - 0.45) * 5.0, 0.0, 1.0) if p.gun == Fighter.SHOTGUN else clampf((p.gun_wait - 0.2) * 5.0, 0.0, 0.5)
		var basis_ := Basis(Vector3.UP, yaw) * Basis(Vector3.RIGHT, -0.16 * kick)
		if p.shove_wait > 1.2:
			basis_ = basis_ * Basis(Vector3.RIGHT, 0.45)
		var fallen := 0.0 if p.standing() else minf(PI * 0.5, _down[p.id] + 0.12)
		_down[p.id] = fallen
		basis_ = basis_ * Basis(Vector3.RIGHT, -fallen)
		_heroes.multimesh.set_instance_transform(k, Transform3D(basis_, Vector3(at.x, fallen * 0.14, at.y)))
		# the first number is the gun in hand, the last the colour of the coat
		_heroes.multimesh.set_instance_custom_data(k, Color(p.gun, minf(p.velocity.length() * 0.3, 1.4), clampf(p.safe, 0.0, 0.5), p.id))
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
