class_name Rifts
extends RefCounted
# What is to be seen of a room with a rift: the two plates, the light that runs from them to the lip and over the gap, and
# whoever falls into it. The chasm itself is drawn by the floor's shader.

const FALL := 1.15
# from the middle of the chasm to its edge between the plates
const LIP := 126.0


# How far the camera leans towards the chasm, so that whoever stands on one plate sees the friend on the other.
static func lean(world: World, p: Vector2) -> Vector2:
	var room := world.dungeon.room_at(p)
	if room == null or room.plates.is_empty() or room.lit:
		return Vector2.ZERO
	return Vector2((room.center().x - p.x) * 0.5, 0.0)


# Under the figures.
static func under(on: Ground) -> void:
	var world := on.stage.world
	for room in world.dungeon.rooms:
		if room.plates.is_empty() or not room.seen or not on.stage.cam_near(room.center()):
			continue
		var turn := 1.0 - room.turning / Rift.WARN if room.turning > 0.0 else 0.0
		var warm := Rift.warmth(world, room) if not room.lit else 0.0
		var guard := Rift.watcher(world, room) if not room.lit else null
		for i in 2:
			var is_sun := i == room.sun
			var level := 1.0 if room.lit else (warm if is_sun else float(guard != null))
			_plate(on, room.plates[i], is_sun, level, turn, room.lit)
		if not room.lit:
			_threads(on, room, warm, guard != null)
			if room.kindle > 0.0:
				_bridge(on, world, room, warm > 0.0 and guard != null)
	_fallen(on)


static func _tint(is_sun: bool) -> Color:
	return Art.EMBER if is_sun else Art.COLD


# level: how well it has what it wants. turn: 0 at rest, 1 when it has become the other.
static func _plate(on: Ground, p: Vector2, is_sun: bool, level: float, turn: float, done: bool) -> void:
	var time := on.stage.time
	if turn > 0.5:
		is_sun = not is_sun
	var tint := Art.EMBER if done else _tint(is_sun)
	# it calls for what it lacks
	var call := 0.0 if level > 0.0 or turn > 0.0 else 0.5 + 0.5 * sin(time * 4.2)
	var r := Rift.PLATE
	on.draw_circle(p, r + 5.0, Art.INK)
	on.draw_circle(p, r, Color(0.10, 0.075, 0.07) if is_sun or done else Color(0.055, 0.075, 0.10))
	if level > 0.0:
		Art.disc(on, p, r * 2.5, Color(tint, 0.34 * level + 0.04 * sin(time * 6.0)))
		on.draw_circle(p, r - 7.0, Color(tint, 0.26 * level))
	# a cut rim: short strokes, like the stones round it
	for i in 28:
		var way := Vector2.from_angle(i * TAU / 28.0 + (turn * PI if turn > 0.0 else 0.0))
		var long := 7.0 if i % 2 == 0 else 4.0
		on.draw_line(p + way * (r - long), p + way * r, Color(tint, 0.35 + 0.6 * maxf(level, call * 0.6)), 2.5)
	on.draw_arc(p, r + 1.5, 0.0, TAU, 48, Color(tint, 0.5 + 0.5 * maxf(level, call)), 3.0)
	if call > 0.0:
		var part := fmod(time * 0.67, 1.0)
		on.draw_arc(p, r + 4.0 + 26.0 * part, 0.0, TAU, 48, Color(tint, 0.55 * (1.0 - part)), 2.5)
	# the sign turns over like a coin
	var wide := absf(cos(turn * PI)) if turn > 0.0 else 1.0
	on.draw_set_transform(p, 0.0, Vector2(maxf(0.05, wide), 1.0))
	var ink := Color(tint, 1.0).lerp(Color.WHITE, 0.25 * level)
	if not done:
		ink.a = 0.62 + 0.38 * maxf(level, call)
	if is_sun or done:
		_sun(on, ink)
	else:
		_moon(on, ink)
	on.draw_set_transform(Vector2.ZERO)


# A flame in a bowl, with rays.
static func _sun(on: Ground, ink: Color) -> void:
	on.draw_colored_polygon(PackedVector2Array([Vector2(0, -25), Vector2(7, -13), Vector2(11, -3), Vector2(8, 6), Vector2(0, 10), Vector2(-8, 6), Vector2(-11, -3), Vector2(-5, -10)]), ink)
	on.draw_colored_polygon(PackedVector2Array([Vector2(1, -9), Vector2(5, 0), Vector2(0, 6), Vector2(-5, 0)]), Color(0.10, 0.07, 0.06, ink.a))
	on.draw_arc(Vector2(0, 8), 15.0, 0.25, PI - 0.25, 14, ink, 4.0)
	for i in 5:
		var way := Vector2.from_angle(-PI * 0.5 + (i - 2) * 0.62)
		if i != 2:
			on.draw_line(way * 26.0, way * 33.0, ink, 3.0)


# A crescent over an open hand.
static func _moon(on: Ground, ink: Color) -> void:
	var points := PackedVector2Array()
	for i in 15:
		points.append(Vector2(0, -16) + Vector2.from_angle(PI * 0.5 + PI * i / 14.0 * 1.25 - 0.4) * 15.0)
	for i in range(14, -1, -1):
		points.append(Vector2(6, -18) + Vector2.from_angle(PI * 0.5 + PI * i / 14.0 * 1.25 - 0.4) * 11.0)
	on.draw_colored_polygon(points, ink)
	# four fingers, a thumb, the palm
	for i in 4:
		var x := -9.0 + i * 6.0
		on.draw_line(Vector2(x, 16), Vector2(x * 1.25, 5.0 + 2.0 * absf(i - 1.4)), ink, 4.0)
	on.draw_line(Vector2(9, 23), Vector2(18, 13), ink, 4.0)
	on.draw_colored_polygon(PackedVector2Array([Vector2(-11, 15), Vector2(11, 15), Vector2(10, 26), Vector2(4, 31), Vector2(-5, 31), Vector2(-10, 26)]), ink)


# From each plate a groove runs to the lip. It fills while the plate is held.
static func _threads(on: Ground, room: Room, warm: float, watched: bool) -> void:
	var time := on.stage.time
	for i in 2:
		var is_sun := i == room.sun
		var held := warm > 0.0 if is_sun else watched
		var tint := _tint(is_sun)
		var side := 1.0 if i == 0 else -1.0
		var from := room.plates[i] + Vector2(side * (Rift.PLATE + 6.0), 0)
		var to := Vector2(room.center().x - side * LIP, from.y)
		on.draw_line(from, to, Color(Art.INK, 0.9), 8.0)
		on.draw_line(from, to, Color(tint, 0.75 if held else 0.16), 3.0)
		if held:
			for j in 3:
				var u := fmod(time * (1.6 if is_sun and warm == 1.0 or not is_sun else 0.8) + j / 3.0, 1.0)
				on.draw_circle(from.lerp(to, u), 4.0, Color(tint, 1.0 - 0.5 * u))


# Over the gap the two lights grow towards each other. They meet when this part is done.
static func _bridge(on: Ground, world: World, room: Room, burns: bool) -> void:
	var time := on.stage.time
	var part := clampf(room.kindle * Rift.parts(world) - room.turns, 0.0, 1.0)
	if room.turning > 0.0:
		part = 1.0
	var middle := Vector2(room.center().x, room.plates[0].y)
	for i in 2:
		var side := -1.0 if i == 0 else 1.0
		var tint := _tint(i == room.sun)
		var points := PackedVector2Array()
		var long := LIP * part
		for j in 9:
			var u := j / 8.0
			var sway := sin(time * 7.0 + u * 5.0 + i * 2.0) * 5.0 * sin(u * PI) * (1.0 if burns else 0.35)
			points.append(middle + Vector2(side * (LIP - long * u), sway - 9.0 * sin(u * PI)))
		on.draw_polyline(points, Color(tint, 0.22), 17.0)
		on.draw_polyline(points, Color(tint, 0.95 if burns or room.turning > 0.0 else 0.5), 5.0)
		Art.disc(on, points[8], 26.0, Color(tint, 0.7 if burns else 0.3))
	# what is done already, as beads on the far wall
	for i in Rift.parts(world):
		var p := middle + Vector2((i - (Rift.parts(world) - 1) * 0.5) * 20.0, 34.0)
		var full := room.turns > i
		on.draw_circle(p, 6.0, Art.INK)
		on.draw_circle(p, 4.0, Art.GOLD if full else Color(Art.DIM, 0.6))


# ---- Falling ----

# {foe, pos, vel, t}: shrinking and tumbling into the dark.
static func _fallen(on: Ground) -> void:
	for one: Dictionary in on.stage.falling:
		var u: float = one.t / FALL
		var size := lerpf(1.0, 0.16, 1.0 - pow(1.0 - u, 1.8))
		var fade := clampf(1.6 - 1.7 * u, 0.0, 1.0)
		on.draw_set_transform(one.pos + Vector2(0, 46.0 * u * u), one.spin * u, Vector2.ONE * size)
		Figures.foe(on, Vector2(0, 14), one.foe, one.look, on.stage.time)
		on.draw_set_transform(Vector2.ZERO)
		# the dark closes over it
		Art.disc(on, one.pos + Vector2(0, 46.0 * u * u), 58.0 * size, Color(0.012, 0.012, 0.02, 1.0 - fade))


static func fall(stage: Stage, e: Dictionary) -> void:
	var foe := World.make(e.kind)
	foe.pos = Vector2(e.x, e.y)
	foe.awake = true
	foe.state = "reel"
	foe.face = e.angle
	foe.lit = true
	var look := Look.new()
	look.level = 0.7
	stage.falling.append({"foe": foe, "pos": foe.pos, "vel": Vector2.from_angle(e.angle) * clampf(e.speed, 200.0, 420.0), "t": 0.0, "look": look,
		"spin": (1.0 if cos(e.angle) >= 0.0 else -1.0) * randf_range(3.5, 5.5)})


static func advance(stage: Stage, dt: float) -> void:
	for one: Dictionary in stage.falling:
		one.t += dt
		one.pos += one.vel * dt
		one.vel *= exp(-3.4 * dt)
		one.look.level = maxf(0.0, one.look.level - dt * 0.8)
	stage.falling = stage.falling.filter(func(one: Dictionary) -> bool: return one.t < FALL)
	var flame := stage.world.flame
	# the flame rains embers into the gap as it crosses
	if flame.state == Flame.FLYING and flame.burning and stage.world.dungeon.over_rift(flame.pos):
		for i in 3:
			stage.sparks.add(Sparks.EMBER, stage.flame_place() + Vector2(randf_range(-9, 9), randf_range(-14, 6)), Vector2(randf_range(-26, 26), randf_range(50, 170)),
				randf_range(0.7, 1.4), randf_range(2.5, 6.0), Art.HOT)
