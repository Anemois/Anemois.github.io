class_name Horde
extends RefCounted
## All zombies, as plain arrays: one entry per body in each. Bodies follow the flow field, are pushed
## apart by the crowd's density and by their neighbours, and hit whatever they want when it is close.

enum {WALKER, RUNNER, BIG}

const RADIUS := 0.3
const APART := 0.62  # how close two bodies get before they push
const FASTEST := 4.5  # a player without a can is a little faster
const HEALTH: Array[float] = [60.0, 42.0, 420.0]

var count := 0
var x := PackedFloat32Array()
var z := PackedFloat32Array()
var ox := PackedFloat32Array()  # position one step ago, for drawing in between
var oz := PackedFloat32Array()
var vx := PackedFloat32Array()
var vz := PackedFloat32Array()
var kx := PackedFloat32Array()  # knockback
var kz := PackedFloat32Array()
var wx := PackedFloat32Array()  # where it wants to go (unit vector)
var wz := PackedFloat32Array()
var health := PackedFloat32Array()
var speed := PackedFloat32Array()
var bite := PackedFloat32Array()  # time to its next hit
var stun := PackedFloat32Array()
var flash := PackedFloat32Array()  # 1 when just hurt
var kind := PackedInt32Array()
var uid := PackedInt32Array()
var crowd := PackedInt32Array()  # bodies per cell

var _cell := PackedInt32Array()
var _head := PackedInt32Array()  # first body in a cell, then _more: the next one
var _more := PackedInt32Array()
var _tick := 0
var _made := 0


func _init() -> void:
	crowd.resize(Block.W * Block.H)
	_head.resize(Block.W * Block.H)


func add(at: Vector2, what: int, pace: float) -> void:
	x.append(at.x)
	z.append(at.y)
	ox.append(at.x)
	oz.append(at.y)
	for a: PackedFloat32Array in [vx, vz, kx, kz, wx, wz, bite, stun, flash]:
		a.append(0.0)
	health.append(HEALTH[what])
	speed.append(pace)
	kind.append(what)
	uid.append(_made & 0xffff)
	_cell.append(0)
	_more.append(-1)
	_made += 1
	count += 1


func remove(i: int) -> void:
	count -= 1
	for a: PackedFloat32Array in [x, z, ox, oz, vx, vz, kx, kz, wx, wz, health, speed, bite, stun, flash]:
		a[i] = a[count]
		a.resize(count)
	for b: PackedInt32Array in [kind, uid, _cell, _more]:
		b[i] = b[count]
		b.resize(count)


func push(i: int, way: Vector2, power: float, stunned: float) -> void:
	if kind[i] == BIG:
		power *= 0.3
		stunned *= 0.3
	kx[i] += way.x * power
	kz[i] += way.y * power
	stun[i] = maxf(stun[i], stunned)


func step(dt: float, world: World) -> void:
	var W := Block.W
	var grid := world.grid
	_tick += 1
	crowd.fill(0)
	_head.fill(-1)
	for i in count:
		var c := int(z[i]) * W + int(x[i])
		_cell[i] = c
		_more[i] = _head[c]
		_head[c] = i
		crowd[c] += 1

	var rush := 1.0 + 0.95 * world.rush  # in the dark they run
	var fade := exp(-5.0 * dt)
	var turn := minf(1.0, 7.0 * dt)
	for i in count:
		var c := _cell[i]
		var px := x[i]
		var pz := z[i]
		ox[i] = px
		oz[i] = pz
		if (i + _tick) % 4 == 0:
			_think(i, c, dt * 4.0, world)

		# the crowd's pressure: away from packed cells, slower inside them
		var here := crowd[c]
		var sx := 0.0
		var sz := 0.0
		if stun[i] > 0.0:
			stun[i] -= dt
		else:
			var pace := minf(speed[i] * rush, FASTEST) / (1.0 + 0.16 * maxi(0, here - 2))
			sx = wx[i] * pace
			sz = wz[i] * pace
		if here > 1:
			if grid[c - 1] == 0 and grid[c + 1] == 0:
				sx += (crowd[c - 1] - crowd[c + 1]) * 0.22
			if grid[c - W] == 0 and grid[c + W] == 0:
				sz += (crowd[c - W] - crowd[c + W]) * 0.22
		vx[i] += (sx - vx[i]) * turn
		vz[i] += (sz - vz[i]) * turn

		# neighbours: half of the bodies each step
		if (i + _tick) & 1 == 0:
			var side := 1 if px - int(px) > 0.5 else -1
			var row := W if pz - int(pz) > 0.5 else -W
			for n in 4:
				var o := _head[c + (side if n & 1 else 0) + (row if n & 2 else 0)]
				while o >= 0:
					if o != i:
						var dx := px - x[o]
						var dz := pz - z[o]
						var d2 := dx * dx + dz * dz
						if d2 < APART * APART:
							var d := sqrt(d2) + 0.001
							var force := (APART - d) * 0.42 / d
							dx *= force
							dz *= force
							px += dx
							pz += dz
							# a thrown body takes the one behind it along
							var hard := kx[i] * kx[i] + kz[i] * kz[i]
							if hard > 9.0 and kx[o] * kx[o] + kz[o] * kz[o] < hard * 0.4:
								kx[o] += kx[i] * 0.45
								kz[o] += kz[i] * 0.45
								stun[o] = maxf(stun[o], 0.25)
								kx[i] *= 0.7
								kz[i] *= 0.7
					o = _more[o]

		# never further than the wall it is next to is thick, or a blast throws it through
		var nx := clampf(px + (vx[i] + kx[i]) * dt, x[i] - 0.65, x[i] + 0.65)
		var nz := clampf(pz + (vz[i] + kz[i]) * dt, z[i] - 0.65, z[i] + 0.65)
		kx[i] *= fade
		kz[i] *= fade
		flash[i] *= 0.8
		var old_x := x[i]
		var old_z := z[i]
		if grid[int(old_z) * W + int(nx + (RADIUS if nx > old_x else -RADIUS))] != 0:
			nx = old_x
			kx[i] *= -0.3
		if grid[int(nz + (RADIUS if nz > old_z else -RADIUS)) * W + int(nx)] != 0:
			nz = old_z
			kz[i] *= -0.3
		x[i] = nx
		z[i] = nz


## Looks where to go and hits what is in reach. Each body does this every fourth step.
func _think(i: int, c: int, dt: float, world: World) -> void:
	var at := Vector2(x[i], z[i])
	bite[i] -= dt
	var strong := 4.0 if kind[i] == BIG else 1.0
	var way := Vector2.ZERO

	var prey: Fighter = null
	var near := 3.2
	for p in world.players:
		if p.alive:
			# they leave those on the ground for later while somebody stands
			var d := at.distance_to(p.pos) + (1.9 if p.down else 0.0)
			if d < near:
				near = d
				prey = p
	if prey:
		way = at.direction_to(prey.pos)
		near -= 1.9 if prey.down else 0.0
		if near < 1.0 + 0.2 * (strong - 1.0):
			if bite[i] <= 0.0 and stun[i] <= 0.0:
				bite[i] = 1.0
				world.hurt_player(prey, 4.5 * strong, way)
		else:
			# somebody right behind a barricade doesn't keep them from tearing it down
			var ahead := Block.cell_of(at + way * 0.8)
			if world.grid[ahead] == Block.BOARDS and bite[i] <= 0.0 and stun[i] <= 0.0:
				bite[i] = 0.8
				world.hurt_boards(ahead, 5.0 * strong, way)
	else:
		var to := world.flow.next[c]
		if to >= 0:
			if world.grid[to] == Block.BOARDS:
				way = at.direction_to(Block.centre(to))
				if bite[i] <= 0.0 and stun[i] <= 0.0:
					bite[i] = 0.8
					world.hurt_boards(to, 5.0 * strong, way)
			else:
				# aim one cell further, so the way bends smoothly
				var after := world.flow.next[to]
				if after >= 0 and world.grid[after] == Block.OPEN:
					way = at.direction_to((Block.centre(to) + Block.centre(after)) * 0.5)
				else:
					way = at.direction_to(Block.centre(to))
			if to == c:
				way = Vector2.ZERO
	if world.lit() and at.distance_squared_to(Block.GENERATOR) < 3.6 and not world.lure_near(at):
		if bite[i] <= 0.0 and stun[i] <= 0.0:
			bite[i] = 1.0
			world.hurt_generator(1.0 * strong)
	# they stagger: nobody walks a straight line
	var sway := sin(_tick * 0.05 + uid[i] * 1.7) * 0.35
	wx[i] = way.x - way.y * sway
	wz[i] = way.y + way.x * sway
