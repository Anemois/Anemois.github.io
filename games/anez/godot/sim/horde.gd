class_name Horde
extends RefCounted
## All zombies, as plain arrays: one entry per body in each. Bodies follow the flow field, are pushed
## apart by the crowd's density and by their neighbours, and hit whatever they want when it is close.

enum {WALKER, RUNNER, BIG}

const RADIUS := 0.3
const APART := 0.62  # how close two bodies get before they push
const SIGHT := 6.5  # while the generator hums they only notice a player this near
const CLOSE := 3.2
const RISE := 0.35  # the last part of lying down: it is getting up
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
var down := PackedFloat32Array()  # seconds until it is back on its feet: it lies in the street, in nobody's way
var burn := PackedFloat32Array()  # seconds it still burns
var passed := PackedInt32Array()  # how many bodies its fire has come through
var flash := PackedFloat32Array()  # 1 when just hurt
var blink := PackedFloat32Array()  # just heard something: stands and looks there this long
var heard := PackedFloat32Array()  # how long it still cares for the noise
var ear := PackedInt32Array()  # which noise: its number, doubled, and 1 more when even a chase is forgotten for it
var sees := PackedInt32Array()  # 1 when it is after a player
var kind := PackedInt32Array()
var uid := PackedInt32Array()
var led := PackedInt32Array()  # 1 for those an alarm has led away: they only want out of town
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
	for a: PackedFloat32Array in [vx, vz, kx, kz, wx, wz, bite, stun, down, burn, flash, blink, heard]:
		a.append(0.0)
	ear.append(0)
	led.append(0)
	passed.append(0)
	sees.append(0)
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
	for a: PackedFloat32Array in [x, z, ox, oz, vx, vz, kx, kz, wx, wz, health, speed, bite, stun, down, burn, flash, blink, heard]:
		a[i] = a[count]
		a.resize(count)
	for b: PackedInt32Array in [kind, uid, _cell, _more, ear, sees, led, passed]:
		b[i] = b[count]
		b.resize(count)


func push(i: int, way: Vector2, power: float, stunned: float) -> void:
	if kind[i] == BIG:
		power *= 0.3
		stunned *= 0.3
	kx[i] += way.x * power
	kz[i] += way.y * power
	stun[i] = maxf(stun[i], stunned)


## Off its feet for so many seconds. The big ones only stagger.
func knock(i: int, way: Vector2, power: float, seconds: float) -> void:
	push(i, way, power, seconds)
	if kind[i] != BIG:
		down[i] = maxf(down[i], seconds)


## The bodies on their feet in a cell, one after the other: -1 after the last.
func first_in(cell: int) -> int:
	return _head[cell]


func next_in(i: int) -> int:
	return _more[i]


## The ring of a noise passes over those between two distances from it. Returns how many turned.
func hear(noise: Noises.Heard, from: float, to: float) -> int:
	var strong := noise.kind != Noises.SHOT
	var id := noise.id * 2 + int(strong)
	var n := 0
	var ax := noise.at.x
	var az := noise.at.y
	var inner := from * from if from > 0.0 else -1.0
	var outer := to * to
	for i in count:
		if led[i]:
			continue
		var dx := ax - x[i]
		var dz := az - z[i]
		var d2 := dx * dx + dz * dz
		if d2 > outer or d2 <= inner:
			continue
		if not strong and (sees[i] or (heard[i] > 0.0 and ear[i] & 1)):
			continue
		var d := sqrt(d2) + 0.001
		if heard[i] <= 0.0 or ear[i] != id:
			blink[i] = 0.22 + 0.2 * fposmod(uid[i] * 0.618, 1.0)
			wx[i] = dx / d
			wz[i] = dz / d
			ear[i] = id
			n += 1
		heard[i] = minf(d * 1.4 / speed[i] + Noises.STAY, Noises.KEEP)
	return n


## It is silent: those on their way or there lose interest, nearly together.
func forget(noise: Noises.Heard) -> void:
	for i in count:
		if ear[i] >> 1 == noise.id:
			heard[i] = minf(heard[i], Noises.STAY + fposmod(uid[i] * 0.618, 1.0))


func step(dt: float, world: World) -> void:
	var W := Block.W
	var grid := world.grid
	_tick += 1
	crowd.fill(0)
	_head.fill(-1)
	for i in count:
		var c := int(z[i]) * W + int(x[i])
		_cell[i] = c
		if down[i] > 0.0:
			continue
		_more[i] = _head[c]
		_head[c] = i
		crowd[c] += 1

	var rush := 1.0 + 0.95 * world.rush  # in the dark they run, not in the light of a fire
	var bright := world.ground.bright
	var fade := exp(-5.0 * dt)
	var turn := minf(1.0, 7.0 * dt)
	for i in count:
		var c := _cell[i]
		var px := x[i]
		var pz := z[i]
		ox[i] = px
		oz[i] = pz
		if down[i] > 0.0:
			down[i] -= dt
			_slide(i, px, pz, dt, fade, grid)
			continue
		if (i + _tick) % 4 == 0:
			_think(i, c, dt * 4.0, world)

		# the crowd's pressure: away from packed cells, slower inside them
		var here := crowd[c]
		var sx := 0.0
		var sz := 0.0
		if stun[i] > 0.0:
			stun[i] -= dt
		elif blink[i] > 0.0:
			blink[i] -= dt
		else:
			var pace := minf(speed[i] * (rush if not bright[c] else 1.0), FASTEST) / (1.0 + 0.16 * maxi(0, here - 2))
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


## Thrown or lying: it only slides until something solid stops it.
func _slide(i: int, px: float, pz: float, dt: float, fade: float, grid: PackedByteArray) -> void:
	vx[i] = 0.0
	vz[i] = 0.0
	flash[i] *= 0.8
	var nx := px + clampf(kx[i] * dt, -0.65, 0.65)
	var nz := pz + clampf(kz[i] * dt, -0.65, 0.65)
	kx[i] *= fade
	kz[i] *= fade
	if grid[int(pz) * Block.W + int(nx + (RADIUS if nx > px else -RADIUS))] == 0:
		x[i] = nx
	if grid[int(nz + (RADIUS if nz > pz else -RADIUS)) * Block.W + int(x[i])] == 0:
		z[i] = nz


## Looks where to go and hits what is in reach. Each body does this every fourth step.
func _think(i: int, c: int, dt: float, world: World) -> void:
	var at := Vector2(x[i], z[i])
	bite[i] -= dt
	if blink[i] > 0.0:
		return
	heard[i] -= dt
	if led[i]:
		_leave(i, c, at, world)
		return
	if world.phase == World.DAY:
		var wants := world.strays.way(i, at, world)
		if wants != Vector2.INF:
			wx[i] = wants.x
			wz[i] = wants.y
			return
	var called := heard[i] > 0.0
	var strong := 4.0 if kind[i] == BIG else 1.0
	var way := Vector2.ZERO

	var prey: Fighter = null
	var near := CLOSE if world.hunting else SIGHT
	if called and ear[i] & 1:
		near = 1.5
		if world.kind == Kinds.HERD and world.phase == World.NIGHT and _follows(at, world):
			led[i] = 1
	for p in world.players:
		if p.alive:
			# they leave those on the ground for later while somebody stands
			var d := at.distance_to(p.pos) + (1.9 if p.down else 0.0)
			if d < near and (world.hunting or world.sees(at, p.pos)):
				near = d
				prey = p
	sees[i] = int(prey != null or world.hunting)
	if prey:
		way = at.direction_to(prey.pos)
		near -= 1.9 if prey.down else 0.0
		if near < 1.0 + 0.2 * (strong - 1.0):
			if bite[i] <= 0.0 and stun[i] <= 0.0:
				bite[i] = 1.0
				world.bite_player(prey, 4.5 * strong, way)
		else:
			# somebody right behind a barricade doesn't keep them from tearing it down
			var ahead := Block.cell_of(at + way * 0.8)
			if world.grid[ahead] == Block.BOARDS and bite[i] <= 0.0 and stun[i] <= 0.0:
				bite[i] = 0.8
				world.hurt_boards(ahead, 5.0 * strong, way)
	else:
		var field := world.echo if called and world.echo.next[c] >= 0 else world.flow
		var to := field.next[c]
		if to >= 0:
			if world.grid[to] == Block.BOARDS:
				way = at.direction_to(Block.centre(to))
				if bite[i] <= 0.0 and stun[i] <= 0.0:
					bite[i] = 0.8
					world.hurt_boards(to, 5.0 * strong, way)
			else:
				# aim one cell further, so the way bends smoothly
				var after := field.next[to]
				if after >= 0 and world.grid[after] == Block.OPEN:
					way = at.direction_to((Block.centre(to) + Block.centre(after)) * 0.5)
				else:
					way = at.direction_to(Block.centre(to))
			if to == c:
				way = Vector2.ZERO
				if called:
					way = _at_noise(i, at, world)
	if not called and world.lit() and at.distance_squared_to(Block.GENERATOR) < 3.6:
		if bite[i] <= 0.0 and stun[i] <= 0.0:
			bite[i] = 1.0
			world.hurt_generator(World.GENERATOR_BITE * strong)
	# they stagger: nobody walks a straight line
	var sway := sin(_tick * 0.05 + uid[i] * 1.7) * 0.35
	wx[i] = way.x - way.y * sway
	wz[i] = way.y + way.x * sway


## Close to a howling car far from the hum: this one won't come back.
func _follows(at: Vector2, world: World) -> bool:
	for n in world.noises.list:
		if n.kind == Noises.ALARM and n.loud > 0.0 and n.at.distance_squared_to(at) < Kinds.LED_NEAR * Kinds.LED_NEAR:
			return n.at.distance_to(Block.GENERATOR) > Kinds.LED_FAR
	return false


## Led away: out of town by the nearest entrance. Only who stands right in the way is bitten.
func _leave(i: int, c: int, at: Vector2, world: World) -> void:
	sees[i] = 0
	var to := world.leaving.way.next[c]
	if to < 0:
		return
	var way := at.direction_to(Block.centre(to))
	if world.grid[to] == Block.BOARDS and bite[i] <= 0.0:
		bite[i] = 0.8
		world.hurt_boards(to, 5.0, way)
	for p in world.players:
		if p.alive and bite[i] <= 0.0 and at.distance_to(p.pos) < 1.0:
			bite[i] = 1.0
			world.bite_player(p, 4.5, at.direction_to(p.pos))
	var sway := sin(_tick * 0.05 + uid[i] * 1.7) * 0.35
	wx[i] = way.x - way.y * sway
	wz[i] = way.y + way.x * sway


## Where the noise is: they beat a howling car, or mill about where nothing is any more.
func _at_noise(i: int, at: Vector2, world: World) -> Vector2:
	var noise := world.noises.near(at)
	if noise and noise.kind == Noises.ALARM and noise.loud > 0.0:
		if bite[i] <= 0.0 and stun[i] <= 0.0:
			bite[i] = 1.0
			noise.loud = maxf(noise.loud - Noises.BEATEN, 0.01)
			if uid[i] % 5 == 0:
				world.events.append({"what": "clang", "at": noise.at})
		return at.direction_to(noise.at)
	return Vector2.from_angle(sin(_tick * 0.017 + uid[i] * 2.4) * PI) * 0.4
