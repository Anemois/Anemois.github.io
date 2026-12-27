class_name Lamp
extends Node2D
# The living flame as seen: its light with real shadows, its fire, and the sparks it loses.

const HEAT := Color(1.0, 0.62, 0.3)

var stage: Stage
var light := PointLight2D.new()
var braziers: Array[PointLight2D] = []
# small lights without shadows, for candles, coals and burning brush
var glows: Array[PointLight2D] = []
var _size := 0.0
var _kick := 0.0
var _lean := 0.0
var _last := Vector2.ZERO
var _drip := 0.0
# seconds since the flame began to long for other hands
var _longs := 0.0
# where the flame just was, for the ribbon of fire behind a throw
var _trail := PackedVector2Array()


func _init(owner_stage: Stage) -> void:
	stage = owner_stage
	material = Art.flat
	for i in 3:
		var one := light if i == 0 else PointLight2D.new()
		one.texture = Art.falloff
		one.color = Color.RED if i == 0 else Color.WHITE
		one.shadow_enabled = true
		one.shadow_filter = Light2D.SHADOW_FILTER_PCF5
		one.shadow_filter_smooth = 2.5
		one.shadow_color = Color.BLACK
		one.height = 30.0
		one.enabled = false
		add_child(one)
		if i > 0:
			braziers.append(one)
	for i in 5:
		var one := PointLight2D.new()
		one.texture = Art.falloff
		one.height = 30.0
		one.enabled = false
		add_child(one)
		glows.append(one)


# Makes the light jump, for a landing or a burst.
func kick(amount: float) -> void:
	_kick = maxf(_kick, amount)


# For a moment the light is as wide as this, whatever the flame is by now.
func flash(reach: float) -> void:
	_size = maxf(_size, reach)


func advance(dt: float) -> void:
	var world := stage.world
	var flame := world.flame
	var p := stage.flame_place()
	var speed := (p - _last) / maxf(dt, 0.001)
	_last = p
	_lean = lerpf(_lean, clampf(-speed.x * 0.0016, -0.9, 0.9), minf(1.0, dt * 10.0))
	_kick = move_toward(_kick, 0.0, dt * 3.2)
	# the dark comes quickly but not at once, and what a landing has shown fades slower
	var now := flame.radius()
	_size = lerpf(_size, now, minf(1.0, dt * (15.0 if now > _size else (4.5 if flame.state == Flame.LYING else 9.0))))
	light.enabled = _size > 4.0
	light.position = p + Vector2(0, -2)
	var t := stage.time
	var flicker := sin(t * 11.0) * 0.5 + sin(t * 17.3 + 1.0) * 0.3 + sin(t * 29.1) * 0.2
	light.texture_scale = maxf(0.05, _size * (1.0 + 0.012 * flicker + 0.12 * _kick) / 128.0)
	light.energy = 1.0 + 0.05 * flicker + 0.9 * _kick
	_near_braziers(world, flicker)
	_small_lights(world, flicker)
	_longs = _longs + dt if flame.yearn >= Bond.RIPE else 0.0
	_shed(flame, p, speed, dt)
	if _races(flame):
		_trail.append(p - Vector2(0, flame.z))
		if _trail.size() > 12:
			_trail.remove_at(0)
	elif not _trail.is_empty():
		_trail.remove_at(0)
	queue_redraw()


# Only the two closest burning braziers get a real light.
func _near_braziers(world: World, flicker: float) -> void:
	var middle := stage.camera.position
	var lit: Array = world.dungeon.rooms.filter(func(room: Room) -> bool: return room.lit and room.brazier.distance_to(middle) < 950.0)
	lit.sort_custom(func(a: Room, b: Room) -> bool: return a.brazier.distance_squared_to(middle) < b.brazier.distance_squared_to(middle))
	for i in braziers.size():
		var one := braziers[i]
		one.enabled = i < lit.size()
		if one.enabled:
			if one.position != lit[i].brazier + Vector2(0, 1):
				one.position = lit[i].brazier + Vector2(0, 1)
				one.texture_scale = 0.2
			one.texture_scale = lerpf(one.texture_scale, 430.0 / 128.0, 0.08)
			one.energy = 0.62 + 0.03 * flicker


func _small_lights(world: World, flicker: float) -> void:
	# [place, reach, strength]
	var list: Array[Array] = []
	if not world.hot.is_empty():
		var sum := Vector2.ZERO
		for tile: int in world.hot:
			sum += Dungeon.middle(tile)
		list.append([sum / world.hot.size(), 170.0 + 9.0 * minf(16.0, world.hot.size()), 1.0])
	for candle in world.candles:
		if candle.left > 0.0:
			list.append([candle.pos, 150.0, minf(0.8, candle.left)])
	for i in world.coals.size():
		var coal := world.coals[i]
		if not coal.get("glows", i % 3 == 0):
			continue
		list.append([coal.pos, coal.reach * 1.5, minf(0.8, coal.left)])
	list = list.filter(func(one: Array) -> bool: return stage.cam_near(one[0]))
	for i in glows.size():
		glows[i].enabled = i < list.size()
		if glows[i].enabled:
			glows[i].position = list[i][0]
			glows[i].texture_scale = list[i][1] / 128.0
			glows[i].energy = list[i][2] * (1.0 + 0.08 * flicker)


func _shed(flame: Flame, p: Vector2, speed: Vector2, dt: float) -> void:
	if not flame.burning:
		return
	var at := p - Vector2(0, flame.z + 12.0)
	stage.sparks.home = at
	var moving := _races(flame)
	_drip += dt * (95.0 if moving else 7.0)
	while _drip > 1.0:
		_drip -= 1.0
		if moving:
			stage.sparks.add(Sparks.EMBER, at + Vector2(randf_range(-6, 6), randf_range(-6, 6)), speed * 0.12 + Vector2(randf_range(-50, 50), randf_range(-40, 40)), randf_range(0.3, 0.75), randf_range(3.0, 7.0), Hues.spark(Art.EMBER))
		else:
			stage.sparks.add(Sparks.EMBER, at + Vector2(randf_range(-5, 5), 0), Vector2(randf_range(-22, 22), randf_range(-60, -20)), randf_range(0.5, 1.2), randf_range(1.5, 3.5), Hues.spark(Art.EMBER))


# Through the air, thrown or in a daw's claws.
func _races(flame: Flame) -> bool:
	return flame.state in [Flame.FLYING, Flame.RETURNING, Flame.LEAPING, Flame.JUMPING] or flame.thief >= 0 and flame.z > 12.0


func _draw() -> void:
	for i in range(1, _trail.size()):
		var u := float(i) / _trail.size()
		draw_line(_trail[i - 1], _trail[i], Hues.glow(Color(1.0, 0.3, 0.06, u * 0.5)), 26.0 * u)
		draw_line(_trail[i - 1], _trail[i], Hues.glow(Color(1.0, 0.72, 0.3, u * 0.9), 1.0), 11.0 * u)
	if stage.world != null and stage.world.flame.state != Flame.LYING:
		draw_flame(self)


func draw_flame(on: CanvasItem) -> void:
	var flame := stage.world.flame
	var p := stage.flame_place() - Vector2(0, flame.z)
	var turn := 0.0
	if flame.state == Flame.FLYING:
		turn = stage.time * 22.0
		Art.disc(on, stage.flame_place(), 16.0, Color(0, 0, 0, 0.6))
	elif flame.thief >= 0:
		turn = _lean * 0.5
	elif flame.lies_open():
		# on its side
		turn = 0.6
	var part := flame.fuel / Flame.FULL
	var size := (15.0 + 15.0 * part) * (0.62 if flame.lies_open() else 1.0) + 14.0 * _kick
	if flame.burning:
		Art.disc(on, p + Vector2(0, -size * 0.5), 44.0 + 40.0 * part + 60.0 * _kick, Hues.glow(Color(1.0, 0.47, 0.13, 0.42 + 0.3 * _kick)))
	# the little iron bowl it lives in
	var bowl := PackedVector2Array([Vector2(-10, -5), Vector2(10, -5), Vector2(6, 5), Vector2(-6, 5)])
	on.draw_colored_polygon(Transform2D(turn, p + Vector2(0, 3)) * bowl, Art.RUST * 0.8)
	on.draw_colored_polygon(Transform2D(turn, p + Vector2(0, 4)) * bowl, Art.INK)
	if flame.burning:
		if flame.state in [Flame.FLYING, Flame.RETURNING, Flame.LEAPING, Flame.JUMPING]:
			for i in 3:
				var a := turn + i * TAU / 3.0
				Art.disc(on, p + Vector2.from_angle(a) * 8.0, 20.0, Hues.glow(Color(1.0, 0.62, 0.22, 0.8)))
			Art.disc(on, p, 17.0, Color(1.0, 0.95, 0.8))
		Art.fire(on, p + Vector2(0, -1), size * (1.0 + 0.12 * Hues.on), stage.time, _lean, Hues.fire())
		if flame.state == Flame.HELD and flame.yearn >= Bond.RIPE and Bond.party(stage.world):
			Bonds.ripe(on, p, size, stage.time, _longs)
	else:
		Art.disc(on, p + Vector2(0, -4), 7.0, Color(0.9, 0.25, 0.08, 0.5 + 0.3 * sin(stage.time * 3.0)))
