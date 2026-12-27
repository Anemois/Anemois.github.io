class_name Loud
extends Node3D
## What noise looks like: a ring on the ground as far as it carries, the small red light in a car that can still
## howl, and the lamps of one that does.

const RINGS := 14
const GLOWS := 44
const FADE: Array[float] = [0.4, 0.4, 0.5, 0.5]  # how long the ring stands at its full reach, by kind

var beacon := Vector2.ZERO  # the can worth the walk by day, or what the voice sends me to in the dark: it glows
var matters := -1  # the car tonight's plan hangs on
var now := false  # and now is the moment for it

var _rings: MultiMeshInstance3D
var _glows: MultiMeshInstance3D
var _live: Array[Array] = []  # place, kind, age


func _init() -> void:
	_rings = Shapes.multi(Shapes.ground_quad(Shapes.paint("ring")), RINGS)
	add_child(_rings)
	_glows = Shapes.multi(Shapes.upright_quad(Shapes.paint("glow"), 1, 1), GLOWS)
	add_child(_glows)


func clear() -> void:
	_live.clear()


func take(events: Array[Dictionary]) -> void:
	for e in events:
		if e.what == "ring" and _live.size() < RINGS:
			_live.append([e.at, clampi(e.kind as int, 0, Noises.BOOM), 0.0])


func draw(dt: float, world: World, effects: Effects, clock: float, day: float) -> void:
	_draw_rings(dt, clock)
	var n := 0
	if matters >= 0:
		# big enough to be seen from the other end of the street
		var beat := absf(sin(clock * (7.0 if now else 3.0)))
		n = _glow(n, matters, Vector3(0, 2.0, 0), (6.0 if now else 3.0) + 1.5 * beat, Color(1.0, 0.08, 0.04, 0.35 + 0.65 * beat + 0.4 * day))
	for car in world.noises.cars:
		if fmod(clock + car * 0.3, 1.2) < 0.5:
			n = _glow(n, car, Vector3(0.7, 1.5, 0), 1.0 + 0.4 * day, Color(1.0, 0.06, 0.04, 2.2 + 3.0 * day))
	for noise in world.noises.list:
		if noise.kind != Noises.ALARM or noise.loud <= 0.0:
			continue
		var car := _car_there(noise.at)
		if car >= 0 and fmod(clock, 0.5) < 0.28:
			for side: float in [-0.75, 0.75]:
				n = _glow(n, car, Vector3(1.95, 0.7, side), 2.6, Color(1.0, 0.85, 0.5, 1.5))
				n = _glow(n, car, Vector3(-1.95, 0.7, side), 2.4, Color(1.0, 0.45, 0.06, 1.6))
			n = _glow(n, car, Vector3(0, 1.6, 0), 5.5, Color(1.0, 0.42, 0.06, 0.55))
			if effects.flash.w < 3.0:
				effects.flash = Vector4(noise.at.x, 2.2, noise.at.y, 3.0)
	if beacon and n + 2 < GLOWS:
		var beat := 0.75 + 0.25 * sin(clock * 6.0)
		var at := Vector3(beacon.x, 0.8, beacon.y)
		var eye := get_viewport().get_camera_3d().position
		for k in 2:
			# nearer to the camera and smaller, so it looks the same: else the street cuts its lower half off
			var wide := (3.2 + 5.0 * k) * beat
			var part := wide * 0.7 / at.distance_to(eye)
			_glows.multimesh.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3.ONE * wide * (1.0 - part)), at.lerp(eye, part)))
			_glows.multimesh.set_instance_custom_data(n, Color(1.0, 0.55, 0.10, (1.5 - k * 0.8) * (1.0 - 0.45 * day)))
			n += 1
	_glows.multimesh.visible_instance_count = n


func _draw_rings(dt: float, clock: float) -> void:
	var n := 0
	if matters >= 0:
		# what it can do: the same ring its alarm sends out, small by day and wide when it is time
		var part := fmod(clock * (1.1 if now else 0.6), 1.0)
		var wide := 26.0 if now else 11.0
		var middle := Noises.car_middle(matters)
		_rings.multimesh.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3(wide, 1, wide)), Vector3(middle.x, 0.08, middle.y)))
		_rings.multimesh.set_instance_custom_data(n, Color(part * 0.95, 0.10 if now else 0.14, 0.9 * (1.0 - part), 1.0))
		n += 1
	for i in range(_live.size() - 1, -1, -1):
		if n >= RINGS:
			break
		var r := _live[i]
		r[2] += dt
		var kind: int = r[1]
		var reach := Noises.REACH[kind]
		var out: float = r[2] * Noises.SPEED
		var after := maxf(0.0, r[2] - reach / Noises.SPEED) / FADE[kind]
		if after >= 1.0:
			_live.remove_at(i)
			continue
		var wide := 2.8 if kind == Noises.SHOT else 4.5
		var at: Vector2 = r[0]
		_rings.multimesh.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3(reach * 2.04, 1, reach * 2.04)), Vector3(at.x, 0.09 + n * 0.002, at.y)))
		_rings.multimesh.set_instance_custom_data(n, Color(minf(out, reach) / reach / 1.02, wide / reach, 0.95 * (1.0 - after), 0.0 if kind == Noises.SHOT else (0.4 if kind == Noises.CRACKER else 1.0)))
		n += 1
	_rings.multimesh.visible_instance_count = n


static func _car_there(at: Vector2) -> int:
	for car in Block.CARS.size():
		if Noises.car_middle(car).distance_squared_to(at) < 1.0:
			return car
	return -1


## A light on a car; `on_it`: forwards, up, to the side.
func _glow(n: int, car: int, on_it: Vector3, size: float, color: Color) -> int:
	if n >= GLOWS:
		return n
	var middle := Noises.car_middle(car)
	var at := Vector3(middle.x, 0, middle.y) + Basis(Vector3.UP, Street.car_turn(car)) * on_it
	_glows.multimesh.set_instance_transform(n, Transform3D(Basis.from_scale(Vector3.ONE * size), at))
	_glows.multimesh.set_instance_custom_data(n, color)
	return n + 1
