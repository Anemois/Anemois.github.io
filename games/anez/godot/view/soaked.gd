class_name Soaked
extends Node3D
## What lies on the street and burns in it: petrol, fire, water and current out of World.ground, as one small picture (a pixel per
## metre) for the ground, a blurred one that every shader takes as light, and the flames over it. Also tells the street which cars
## burn and which lamps lie.

const CELLS := Block.W * Block.H
const TICK := 0.05  # seconds between two looks at the ground
const PATCH := 4  # metres: only patches with something in them are drawn
const PATCHES := (Block.W / PATCH) * (Block.H / PATCH)
const FLAMES := 900
const HALOS := 90
const FLOATS := 20  # per instance, as in crowd.gd
const TIPS := 0.5  # seconds a lamp takes to fall
const FAINT := 84  # of 255: the current a pool shows by day
const FLAME := 0.0
const SMOKE := 1.0
const SPARK := 2.0
const DROP := 3.0

static var lamp_heads: Dictionary = {}  # lamp -> where its light is now, for the glows in effects.gd

var street: ShaderMaterial
var effects: Effects

var _seen := PackedByteArray()  # what is on the picture now, four numbers a cell, always running after the truth
var _picture: ImageTexture
var _light: ImageTexture
var _sheet: MultiMeshInstance3D
var _flames: MultiMeshInstance3D
var _halos: MultiMeshInstance3D
var _paint := Shapes.paint("soaked")
var _buffer := PackedFloat32Array()
var _n := 0
var _halo := 0
var _burning := PackedInt32Array()  # cells
var _busy := true  # something is still changing
var _before: Array = []
var _wait := 0.0
var _age := 0.0
var _tipped := PackedFloat32Array()  # per lamp, 0 stands, 1 lies
var _way := PackedFloat32Array()
var _scorched: Dictionary = {}
var _hot := PackedFloat32Array()  # per car: how long it has burnt or smouldered


func _init() -> void:
	_seen.resize(CELLS * 4)
	_buffer.resize(FLAMES * FLOATS)
	_picture = ImageTexture.create_from_image(Image.create_from_data(Block.W, Block.H, false, Image.FORMAT_RGBA8, _seen))
	_light = ImageTexture.create_from_image(_blurred(_seen))
	RenderingServer.global_shader_parameter_set("fire_map", _light)
	_paint.set_shader_parameter("soaked", _picture)
	_paint.render_priority = -1  # under blood, shadows and chevrons
	_sheet = Shapes.multi(Shapes.ground_quad(_paint), PATCHES)
	add_child(_sheet)
	var flame := Shapes.paint("flame")
	flame.render_priority = 1
	_flames = Shapes.multi(Shapes.upright_quad(flame, 1, 1), FLAMES)
	add_child(_flames)
	var soft := Shapes.paint("glow")
	soft.render_priority = 2
	_halos = Shapes.multi(Shapes.upright_quad(soft, 1, 1), HALOS)
	add_child(_halos)
	_tipped.resize(Block.LAMPS.size())
	_way.resize(Block.LAMPS.size())
	_hot.resize(Block.CARS.size())


func clear() -> void:
	_seen.fill(0)
	_scorched = {}
	_tipped.fill(0.0)
	_hot.fill(0.0)
	lamp_heads = {}
	_before = []
	_busy = true


func draw(dt: float, world: World, part: float, clock: float, night: float) -> void:
	_age += dt
	_wait -= dt
	var g := world.ground
	if _wait <= 0.0:
		_wait = TICK
		_look(g, world.horde)
	_street(dt, g)
	_n = 0
	_halo = 0
	_burn(world, part, clock, night)
	for h in g.open:
		_jet(Block.HYDRANTS[h])
	if _age < 0.5:  # drawn once at the very start, so that no shader has to be made ready in the middle of a fight
		for what in 4:
			_rise(30.0, 0.0, 24.0, 0.01, float(what), 0.5, 0.01)
		_sheet.multimesh.set_instance_transform(0, Transform3D(Basis.IDENTITY, Vector3(30, 0.043, 24)))
		_sheet.multimesh.visible_instance_count = 1
		_glow(Vector3(30, 0, 24), 0.01, Color(0, 0, 0, 0))
	if _n:
		_flames.multimesh.buffer = _buffer
	_flames.multimesh.visible_instance_count = _n
	_halos.multimesh.visible_instance_count = _halo


# --- the two pictures ---

func _look(g: Ground, horde: Horde) -> void:
	var now := [g.petrol, g.water, g.live, g.fire, g.wired]
	var bodies := horde.burn.count(0.0) < horde.count
	if not _busy and not bodies and g.hot.is_empty() and now == _before:
		return
	_before = [g.petrol.duplicate(), g.water.duplicate(), g.live.duplicate(), g.fire.duplicate(), g.wired.duplicate()]
	_busy = false
	_burning.clear()
	var petrol := g.petrol
	var water := g.water
	var live := g.live
	var fire := g.fire
	var light := PackedByteArray()
	light.resize(CELLS * 4)
	var patches := {}
	for c in CELLS:
		var o := c * 4
		var p := 255 if petrol[c] else 0
		var f := int(minf(fire[c] * 0.5, 1.0) * 255.0) if fire[c] > 0.0 else 0
		var w := 255 if water[c] else 0
		var a := 255 if live[c] else 0
		var ready := FAINT if a == 0 and g.wired[c] else a  # by day it only shows that it will be live
		if not (p | f | w | ready) and not (_seen[o] | _seen[o + 1] | _seen[o + 2] | _seen[o + 3]):
			continue
		if f:
			_burning.append(c)
			light[o] = f
			if not _scorched.has(c):
				_scorched[c] = true
				if effects and c % 2 == 0:
					effects.stain(Block.centre(c), randf_range(1.8, 2.6), 2.0, 0.7)
		light[o + 1] = a
		# it flows into its place and dries away
		var np := _seen[o] + clampi(p - _seen[o], -26, 52)
		var nf := _seen[o + 1] + clampi(f - _seen[o + 1], -40, 90)
		var nw := _seen[o + 2] + clampi(w - _seen[o + 2], -20, 24)
		_busy = _busy or np != p or nf != f or nw != w or _seen[o + 3] != ready
		_seen[o] = np
		_seen[o + 1] = nf
		_seen[o + 2] = nw
		_seen[o + 3] = ready
		var x := c % Block.W
		var z := c / Block.W
		for k: Vector2i in [Vector2i(-1, -1), Vector2i(1, -1), Vector2i(-1, 1), Vector2i(1, 1)]:
			patches[clampi(z + k.y, 0, Block.H - 1) / PATCH * (Block.W / PATCH) + clampi(x + k.x, 0, Block.W - 1) / PATCH] = true
	for i in horde.count if bodies else 0:
		if horde.burn[i] > 0.0:
			var o := (clampi(int(horde.z[i]), 0, Block.H - 1) * Block.W + clampi(int(horde.x[i]), 0, Block.W - 1)) * 4
			light[o] = mini(light[o] + 130, 255)
	for car: int in g.hot:
		for x in int(Block.CARS[car][2]):
			for z in int(Block.CARS[car][3]):
				light[((int(Block.CARS[car][1]) + z) * Block.W + int(Block.CARS[car][0]) + x) * 4] = 255
	_picture.update(Image.create_from_data(Block.W, Block.H, false, Image.FORMAT_RGBA8, _seen))
	_light.update(_blurred(light))
	var n := 0
	for k: int in patches:
		var wide := Block.W / PATCH
		_sheet.multimesh.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3(PATCH, 1, PATCH)), Vector3((k % wide + 0.5) * PATCH, 0.043, (k / wide + 0.5) * PATCH)))
		n += 1
	_sheet.multimesh.visible_instance_count = n


## The same picture three times, more and more out of focus. All of it in the engine, which is quick.
static func _blurred(bytes: PackedByteArray) -> Image:
	var image := Image.create_from_data(Block.W, Block.H, false, Image.FORMAT_RGBA8, bytes)
	image.convert(Image.FORMAT_RGBAF)  # the engine blurs whole floats only, half ones come out as rubbish
	var out := Image.create_empty(Block.W, Block.H * 3, false, Image.FORMAT_RGBAF)
	for k in 3:
		if k < 2:
			image.shrink_x2()
		else:
			image.resize(8, 6, Image.INTERPOLATE_BILINEAR)
		var back: Image = image.duplicate()
		back.resize(Block.W, Block.H, Image.INTERPOLATE_CUBIC)
		out.blit_rect(back, Rect2i(0, 0, Block.W, Block.H), Vector2i(0, k * Block.H))
	out.convert(Image.FORMAT_RGBAH)  # and these are what a browser can draw smoothly
	return out


# --- cars and lamps ---

func _street(dt: float, g: Ground) -> void:
	var hot := 0
	var wrecks := 0
	for car: int in g.hot:
		hot |= 1 << car
	for car in g.wrecks:
		wrecks |= 1 << car
	street.set_shader_parameter("hot", hot)
	street.set_shader_parameter("wrecks", wrecks)
	var falls := false
	for i in _tipped.size():
		var down: bool = g.lamps.has(i)
		if down == (_tipped[i] >= 1.0) and (down or _tipped[i] == 0.0):
			continue
		falls = true
		if down:
			var way: Vector2 = g.lamps[i]
			_way[i] = way.angle()
			_tipped[i] = minf(1.0, maxf(_tipped[i], 0.02) + dt / TIPS)
			var tilt := _tilt(i)
			var foot := Block.LAMPS[i]
			lamp_heads[i] = Vector3(foot.x + way.x * 3.9 * sin(tilt), 0.3 + 3.5 * cos(tilt), foot.y + way.y * 3.9 * sin(tilt))
		else:
			_tipped[i] = 0.0
			lamp_heads.erase(i)
	if falls:
		var fell: Array[Vector4] = []
		for i in _tipped.size():
			fell.append(Vector4(Block.LAMPS[i].x, Block.LAMPS[i].y, _way[i], _tilt(i)))
		street.set_shader_parameter("fell", fell)


## Slowly at first, as whatever falls over.
func _tilt(i: int) -> float:
	return _tipped[i] * _tipped[i] * PI * 0.5


# --- the flames ---

func _burn(world: World, part: float, clock: float, night: float) -> void:
	var g := world.ground
	for c in _burning:
		var left := g.fire[c]
		if left <= 0.0:
			continue
		var x := float(c % Block.W)
		var z := float(c / Block.W)
		# it dies down in the last two seconds
		var strong := clampf(left * 0.5, 0.0, 1.0)
		var first := clampf((g.fire[c] if g.fire[c] < 1.0 else 1.0) * 2.0, 0.0, 1.0)
		for k in 3:
			var seed_ := fposmod(c * 0.618 + k * 0.377, 1.0)
			var off := fposmod(c * 0.755 + k * 0.569, 1.0)
			_rise(x + 0.1 + 0.8 * seed_, 0.0, z + (k + 0.15 + 0.7 * off) / 3.0, (0.85 + 1.0 * off) * (0.35 + 0.65 * strong), FLAME, first, seed_)
		_rise(x + 0.5, 0.2, z + 0.5, 1.0, SPARK, strong, fposmod(c * 0.413, 1.0))
		if c % 2:
			_rise(x + 0.5, 0.2, z + 0.5, 1.3, SMOKE, strong, fposmod(c * 0.287, 1.0))
			_glow(Vector3(x + 0.5, 0.7, z + 0.5), 4.0, Color(1.0, 0.30, 0.05, 0.44 * strong * (0.35 + 0.65 * night)))
	var h := world.horde
	for i in h.count:
		if h.burn[i] <= 0.0:
			continue
		var x := h.ox[i] + (h.x[i] - h.ox[i]) * part
		var z := h.oz[i] + (h.z[i] - h.oz[i]) * part
		var seed_ := fposmod(h.uid[i] * 0.618, 1.0)
		var big := 1.65 if h.kind[i] == Horde.BIG else 1.0
		_rise(x, 0.55 * big, z + 0.12, 1.35 * big, FLAME, 1.0, seed_)
		_rise(x + 0.14, 0.25 * big, z + 0.2, 0.95 * big, FLAME, 1.0, fposmod(seed_ + 0.37, 1.0))
		if h.uid[i] % 3 == 0:
			_rise(x, 1.0, z, 1.0, SPARK, 1.0, seed_)
			_glow(Vector3(x, 1.2, z), 2.4, Color(1.0, 0.32, 0.06, 0.30 * (0.35 + 0.65 * night)))
	for car in Block.CARS.size():
		var is_hot: bool = g.hot.has(car)
		if not is_hot and not car in g.wrecks:
			_hot[car] = 0.0
			continue
		_hot[car] += get_process_delta_time()
		var middle := Noises.car_middle(car)
		var turn := Vector2.from_angle(-Street.car_turn(car))
		var strong := clampf(_hot[car] * 1.5, 0.3, 1.0) if is_hot else 0.0
		for k in 9:
			var seed_ := fposmod(car * 0.31 + k * 0.618, 1.0)
			var spot := middle + turn * (k - 4) * 0.42 + turn.orthogonal() * (seed_ - 0.5) * 1.3
			if is_hot:
				_rise(spot.x, 0.45 + 0.5 * float(absi(k - 4) < 3), spot.y, (1.1 + 1.1 * seed_) * strong, FLAME, 1.0, seed_)
			if k % 3 == 0:
				_rise(spot.x, 1.0, spot.y, 2.2 if is_hot else 1.5, SMOKE, 1.0 if is_hot else 0.6, seed_)
				if is_hot:
					_rise(spot.x, 1.0, spot.y, 1.5, SPARK, 1.0, seed_)
		if is_hot:
			_glow(Vector3(middle.x, 1.2, middle.y), 5.5 + 0.6 * sin(clock * 17.0), Color(1.0, 0.32, 0.05, 0.7))


func _jet(at: Vector2) -> void:
	for k in 80:
		_rise(at.x, 0.0, at.y, 1.2 + 0.7 * fposmod(k * 0.37, 1.0), DROP, 1.0, fposmod(k * 0.618 + 0.05, 1.0))


func _rise(x: float, y: float, z: float, size: float, what: float, strong: float, seed_: float) -> void:
	if _n >= FLAMES:
		return
	var o := _n * FLOATS
	_buffer[o] = size
	_buffer[o + 1] = 0.0
	_buffer[o + 3] = x
	_buffer[o + 5] = size
	_buffer[o + 7] = y
	_buffer[o + 10] = size
	_buffer[o + 11] = z
	_buffer[o + 12] = 1.0
	_buffer[o + 13] = 1.0
	_buffer[o + 14] = 1.0
	_buffer[o + 15] = 1.0
	_buffer[o + 16] = seed_
	_buffer[o + 17] = what
	_buffer[o + 18] = strong
	_n += 1


func _glow(at: Vector3, size: float, colour: Color) -> void:
	if _halo >= HALOS:
		return
	_halos.multimesh.set_instance_transform(_halo, Transform3D(Basis.from_scale(Vector3.ONE * size), at))
	_halos.multimesh.set_instance_custom_data(_halo, colour)
	_halo += 1
