class_name Feasts
extends Node2D
# What the feeds look like: the dishes by the bowls, ice, burning pitch, lightning, and the moment of feeding.

const BOLT := 0.45

var stage: Stage
# lightning that has just struck: {from, to, t}
var bolts: Array[Dictionary] = []
# the moment of feeding: {pos, feed, t}
var meal := {}
var _shed := 0.0


func _init(owner_stage: Stage) -> void:
	stage = owner_stage
	material = Art.flat


func advance(dt: float) -> void:
	var world := stage.world
	Hues.follow(world.flame, dt)
	Hues.paint(stage.floor_view.material as ShaderMaterial)
	for bolt in bolts:
		bolt.t += dt
	bolts = bolts.filter(func(bolt: Dictionary) -> bool: return bolt.t < BOLT)
	if not meal.is_empty():
		meal.t += dt
		if meal.t > 1.6:
			meal = {}
	_shed_feeds(world, dt)
	queue_redraw()


# What falls from the flame besides its sparks.
func _shed_feeds(world: World, dt: float) -> void:
	var flame := world.flame
	if not flame.burning or flame.fed.is_empty():
		return
	_shed += dt * 9.0
	var at := stage.flame_place() - Vector2(0, flame.z + 14.0)
	while _shed > 1.0:
		_shed -= 1.0
		match flame.fed[randi() % flame.fed.size()]:
			Feeds.RIME:
				stage.sparks.add(Sparks.SHARD, at + Vector2(randf_range(-16, 16), randf_range(-10, 6)), Vector2(randf_range(-14, 14), randf_range(16, 46)), 0.9, 2.6, Color(0.85, 0.96, 1.0, 0.9))
			Feeds.PITCH:
				stage.sparks.add(Sparks.SMOKE, at + Vector2(randf_range(-6, 6), -14), Vector2(randf_range(-12, 12), -70), 1.0, 13.0, Color(0.02, 0.012, 0.015, 0.8))
				stage.sparks.add(Sparks.SHARD, at + Vector2(randf_range(-8, 8), 6), Vector2(0, 90), 0.35, 4.0, Feeds.COLORS[Feeds.PITCH])
			Feeds.THUNDER:
				if randf() < 0.5:
					var way := Vector2.from_angle(randf() * TAU)
					bolts.append({"from": at, "to": at + way * randf_range(18, 40), "t": BOLT * 0.4, "thin": true})


func hear(e: Dictionary) -> void:
	var p := Vector2(e.x, e.y)
	var up := p + Vector2(0, -20)
	var sparks := stage.sparks
	var ice: Color = Feeds.COLORS[Feeds.RIME]
	match e.name:
		"dish":
			sparks.spray(Sparks.SMOKE, p, 7, 0.0, PI, 90.0, 0.8, 14.0, Color(0.5, 0.45, 0.4, 0.35))
			sparks.spray(Sparks.EMBER, up, 12, -PI * 0.5, 1.2, 170.0, 0.9, 4.0, Feeds.COLORS[e.feed] * 0.8)
		"dust":
			sparks.spray(Sparks.SMOKE, p, 8, 0.0, PI, 80.0, 0.9, 15.0, Color(0.4, 0.37, 0.34, 0.5))
			sparks.spray(Sparks.FLAKE, up, 9, -PI * 0.5, 1.4, 130.0, 1.1, 4.0, Feeds.COLORS[e.feed])
		"fed":
			var tint: Color = Feeds.COLORS[e.feed]
			meal = {"pos": p, "feed": e.feed, "t": 0.0}
			Hues.all = 1.5
			stage.lamp.kick(2.6)
			stage.shake(9.0)
			stage._punch = 0.085
			for i in 46:
				sparks.add(Sparks.MOTE, up, Vector2.from_angle(randf() * TAU) * randf_range(120, 520), 2.0, randf_range(3.0, 6.5), tint * 0.9)
			sparks.spray(Sparks.SHARD, up, 24, 0.0, PI, 760.0, 0.6, 5.0, tint.lerp(Color.WHITE, 0.4))
		"ice":
			stage.lamp.kick(1.0)
			stage.shake(6.0)
			sparks.spray(Sparks.SHARD, p, 44, 0.0, PI, e.r * 7.5, 0.55, 5.0, ice.lerp(Color.WHITE, 0.4))
			sparks.spray(Sparks.SMOKE, p, 12, 0.0, PI, e.r * 2.4, 0.9, 24.0, Color(0.6, 0.78, 0.9, 0.4))
			stage.ground.mark(p, e.r * 0.8, Color(0.55, 0.8, 0.95, 0.35))
		"frozen":
			sparks.spray(Sparks.SHARD, up, 8, -PI * 0.5, PI, 170.0, 0.4, 3.5, Color.WHITE)
		"thaw":
			sparks.spray(Sparks.SHARD, up, 7, -PI * 0.5, PI, 150.0, 0.4, 3.0, ice)
		"shatter":
			stage.shake(9.0)
			stage._punch = 0.03
			sparks.spray(Sparks.SHARD, up, 34, 0.0, PI, 780.0, 0.6, 7.5, ice.lerp(Color.WHITE, 0.55))
			sparks.spray(Sparks.SMOKE, up, 6, 0.0, PI, 170.0, 0.7, 20.0, Color(0.7, 0.86, 0.95, 0.4))
		"pool":
			stage.lamp.kick(0.6)
			sparks.spray(Sparks.SMOKE, p, 8, -PI * 0.5, 1.2, 160.0, 1.3, 24.0, Color(0.02, 0.012, 0.015, 0.85))
			sparks.spray(Sparks.EMBER, p, 18, 0.0, PI, e.r * 5.0, 0.7, 5.0, Feeds.COLORS[Feeds.PITCH])
		"leap", "arc":
			var to := Vector2(e.tx, e.ty) - Vector2(0, 20)
			bolts.append({"from": up, "to": to, "t": 0.0, "thin": e.name == "arc"})
			if e.name == "leap":
				stage.lamp.kick(1.0)
				stage.shake(5.0)
				stage.embers.waves.append({"pos": to, "r": 62.0, "t": 0.0, "opens": false})
			sparks.spray(Sparks.SHARD, to, 9 if e.name == "leap" else 4, 0.0, PI, 420.0, 0.35, 4.0, Feeds.COLORS[Feeds.THUNDER].lerp(Color.WHITE, 0.4))
		"jolt":
			sparks.spray(Sparks.SHARD, up, 9, 0.0, PI, 420.0, 0.35, 4.0, Feeds.COLORS[Feeds.THUNDER].lerp(Color.WHITE, 0.4))


func _draw() -> void:
	var world := stage.world
	if world == null:
		return
	for bolt in bolts:
		var left: float = 1.0 - bolt.t / BOLT
		_bolt(self, bolt.from, bolt.to, left, 2.0 if bolt.thin else 6.0, int(bolt.t * 30.0))
	_foretell(world)
	_lies_there(world)
	if not world.rope.is_empty():
		var a := stage.place(-1 - int(world.rope.a), world.heroes[world.rope.a].pos) + Vector2(0, -20)
		var b := stage.place(-1 - int(world.rope.b), world.heroes[world.rope.b].pos) + Vector2(0, -20)
		var strong := clampf(world.rope.left * 3.0, 0.25, 1.0)
		for i in 2:
			_bolt(self, a, b, strong, 5.0 - i * 2.5, int(stage.time * 24.0) + i * 7)
	if not meal.is_empty():
		var tint: Color = Feeds.COLORS[meal.feed]
		var u: float = meal.t / 1.6
		var p: Vector2 = meal.pos
		draw_arc(p, 30.0 + 620.0 * sqrt(u), 0.0, TAU, 72, Color(tint, 0.7 * (1.0 - u)), 9.0 * (1.0 - u) + 1.0)
		Art.disc(self, p + Vector2(0, -20), 210.0, Color(tint, 0.75 * maxf(0.0, 1.0 - u * 1.8)))
		# the flame drinks it
		if u < 0.5:
			var home := stage.flame_place() - Vector2(0, world.flame.z + 12.0)
			var points := PackedVector2Array()
			for i in 13:
				var v := i / 12.0
				points.append((p + Vector2(0, -34)).lerp(home, v) + Vector2(sin(stage.time * 16.0 - v * 9.0) * 9.0, -26.0) * sin(v * PI))
			draw_polyline(points, Color(tint, 0.5 * (1.0 - u * 2.0)), 18.0)
			draw_polyline(points, Color(tint.lerp(Color.WHITE, 0.6), 1.0 - u * 2.0), 6.0)


# Before the throw: a thin flickering line through all whom it would leap to, and where it would come to lie.
func _foretell(world: World) -> void:
	if stage.landing.is_empty():
		return
	var foes := Feeds.chain_from(world, stage.landing.pos, stage.landing.power)
	if foes.is_empty():
		return
	var tint: Color = Feeds.COLORS[Feeds.THUNDER]
	var from: Vector2 = stage.landing.pos
	var up := Vector2(0, -20)
	for i in foes.size():
		var to := stage.place(foes[i].id, foes[i].pos)
		_bolt(self, from + (up if i > 0 else Vector2.ZERO), to + up, 0.62 + 0.25 * sin(stage.time * 23.0 + i * 2.0), 2.0, int(stage.time * 14.0) + i * 5)
		draw_circle(to + up, 7.0, Color(Art.INK, 0.8))
		draw_circle(to + up, 4.5, tint.lerp(Color.WHITE, 0.5))
		from = to
	rest(self, from, stage.time)


# While it still leaps, the last of them is marked: that is where to run.
func _lies_there(world: World) -> void:
	if world.flame.state != Flame.LEAPING or world.flame.chain.is_empty():
		return
	var last := world.foe_by(world.flame.chain[-1])
	if last != null:
		rest(self, stage.place(last.id, last.pos), stage.time)


# A jagged line that is new again in every frame it is asked for with another seed.
static func _bolt(on: CanvasItem, from: Vector2, to: Vector2, alpha: float, wide: float, roll: int) -> void:
	var n := maxi(3, int(from.distance_to(to) / 26.0))
	var side := from.direction_to(to).orthogonal()
	var points := PackedVector2Array([from])
	for i in range(1, n):
		var off := fposmod(sin((i + roll * 13) * 78.233) * 43758.5453, 1.0) - 0.5
		points.append(from.lerp(to, float(i) / n) + side * off * minf(34.0, from.distance_to(to) * 0.3))
	points.append(to)
	var tint: Color = Feeds.COLORS[Feeds.THUNDER]
	on.draw_polyline(points, Color(tint, 0.28 * alpha), wide * 4.5)
	on.draw_polyline(points, Color(tint, 0.9 * alpha), wide * 1.5)
	on.draw_polyline(points, Color(1.0, 0.97, 1.0, alpha), maxf(1.2, wide * 0.55))


# ---- For other layers ----

# What a fed flame would do where I aim: how far its ice or its pool reaches. False: it only bursts. Lightning is drawn over
# the figures, see _foretell.
static func promise(on: Ground, world: World, p: Vector2, power: float) -> bool:
	if not Feeds.chain_from(world, p, power).is_empty():
		on.draw_arc(p, 11.0, 0.0, TAU, 20, Color(Feeds.COLORS[Feeds.THUNDER], 0.9), 2.5)
	elif Feeds.depth(world, Feeds.RIME) > 0:
		on.promise(p, Cast.reach(power), power, Feeds.COLORS[Feeds.RIME])
	elif Feeds.depth(world, Feeds.PITCH) > 0:
		on.promise(p, lerpf(Feeds.POOL[0], Feeds.POOL[1], power), power, Feeds.COLORS[Feeds.PITCH].lerp(Art.EMBER, 0.3))
	else:
		return false
	return true


# Here the flame will lie, and somebody will have to come for it: four hooks that close on the place.
static func rest(on: CanvasItem, p: Vector2, time: float) -> void:
	var r := 33.0 + 5.0 * sin(time * 6.0)
	Art.disc(on, p, 58.0, Color(Art.EMBER, 0.35))
	for i in 4:
		var way := Vector2.from_angle(PI * 0.25 + i * PI * 0.5)
		var side := way.orthogonal() * 9.0
		var hook := PackedVector2Array([p + way * r + side, p + way * (r - 9.0), p + way * r - side])
		on.draw_polyline(hook, Art.INK, 7.0)
		on.draw_polyline(hook, Art.GOLD, 3.5)


# A strange thing on a small stone dish. near: the flame could eat it now.
static func dish(on: CanvasItem, p: Vector2, feed: String, near: bool, time: float) -> void:
	var tint: Color = Feeds.COLORS[feed]
	Art.disc(on, p + Vector2(0, -30), 74.0 if near else 54.0, Color(tint, 0.5 if near else 0.3))
	Art.cut(on, PackedVector2Array([p + Vector2(-7, 6), p + Vector2(7, 6), p + Vector2(5, -10), p + Vector2(-5, -10)]), Color(0.14, 0.11, 0.1), tint, Vector2(0, -1.5))
	Art.cut(on, PackedVector2Array([p + Vector2(-21, -15), p + Vector2(21, -15), p + Vector2(12, -6), p + Vector2(-12, -6)]), Color(0.16, 0.13, 0.12), tint, Vector2(0, -2.5))
	var c := p + Vector2(0, -36 + sin(time * 2.2 + p.x) * 3.0)
	match feed:
		Feeds.RIME:
			# a cluster of ice that no warmth has reached
			for one: Array in [[-9.0, 15.0, -0.5], [9.0, 14.0, 0.5], [0.0, 23.0, 0.0]]:
				var way := Vector2.UP.rotated(one[2])
				var side := way.orthogonal() * 5.0
				var foot := c + Vector2(one[0] * 0.5, 12)
				on.draw_colored_polygon(PackedVector2Array([foot - side, foot - side + way * one[1], foot + way * (one[1] + 11.0), foot + side + way * one[1], foot + side]), tint.lerp(Color.WHITE, 0.25))
				on.draw_line(foot + way * (one[1] + 9.0), foot, Color.WHITE, 1.5)
		Feeds.PITCH:
			# a black heart that drips and glows in its cracks
			var beat := 1.0 + 0.09 * sin(time * 5.0)
			var heart := PackedVector2Array()
			for i in 14:
				var a := i * TAU / 14.0
				heart.append(c + Vector2(cos(a) * 15.0, sin(a) * 14.0 - 3.0 * absf(cos(a))) * beat)
			on.draw_colored_polygon(Transform2D(0.0, Vector2(0, -2)) * heart, tint)
			on.draw_colored_polygon(heart, Color(0.05, 0.03, 0.035))
			on.draw_polyline(PackedVector2Array([c + Vector2(-9, -6), c + Vector2(-2, 0), c + Vector2(-5, 7)]), tint, 2.5)
			on.draw_polyline(PackedVector2Array([c + Vector2(8, -7), c + Vector2(4, 1), c + Vector2(9, 6)]), tint, 2.5)
			on.draw_line(c + Vector2(2, 12), c + Vector2(2, 14.0 + 12.0 * fmod(time, 1.0)), tint, 3.0)
		_:
			# a caught bolt that turns on itself
			on.draw_circle(c, 14.0, Color(0.09, 0.05, 0.13))
			on.draw_arc(c, 14.0, 0.0, TAU, 28, tint, 2.5)
			for i in 3:
				var a := time * 3.0 + i * TAU / 3.0 + sin(time * 13.0 + i) * 0.3
				var way := Vector2.from_angle(a)
				on.draw_polyline(PackedVector2Array([c, c + way.rotated(0.5) * 8.0, c + way.rotated(-0.2) * 13.0, c + way.rotated(0.25) * 21.0]), Color.WHITE.lerp(tint, 0.3), 2.0)


# The ice around a frozen foe. It cracks before it lets go.
static func ice(on: CanvasItem, p: Vector2, foe: Foe, time: float) -> void:
	var tint: Color = Feeds.COLORS[Feeds.RIME]
	if foe.state != "frozen":
		if foe.numb > 0.0:
			for i in 7:
				var a := i * TAU / 7.0 + foe.id
				var q := p + Vector2(cos(a) * foe.radius * 1.2, sin(a) * foe.radius * 0.5)
				on.draw_colored_polygon(PackedVector2Array([q + Vector2(-6, 3), q + Vector2(cos(a) * 5.0, -24.0), q + Vector2(6, 3)]), Color(tint, 0.75))
		return
	var ends := clampf((foe.t - Feeds.ICE + 0.6) / 0.6, 0.0, 1.0)
	var q := p + Vector2(sin(time * 60.0) * 1.6 * ends, 0)
	var w := foe.radius + 11.0
	var h := 62.0 if not foe.flies else 54.0
	var block := PackedVector2Array([q + Vector2(-w, 5), q + Vector2(-w * 1.12, -h * 0.35), q + Vector2(-w * 0.72, -h * 0.86), q + Vector2(-w * 0.1, -h * 1.06), q + Vector2(w * 0.62, -h * 0.9),
		q + Vector2(w * 1.1, -h * 0.42), q + Vector2(w * 0.95, 5), q + Vector2(0, 10)])
	Art.disc(on, q + Vector2(0, -h * 0.45), h, Color(tint, 0.35))
	on.draw_colored_polygon(block, Color(0.62, 0.86, 1.0, 0.5))
	on.draw_colored_polygon(PackedVector2Array([block[1], block[2], block[3], q + Vector2(-w * 0.25, -h * 0.4), q + Vector2(-w * 0.45, 4)]), Color(0.92, 0.99, 1.0, 0.38))
	on.draw_polyline(PackedVector2Array([block[3], q + Vector2(-w * 0.25, -h * 0.4), q + Vector2(-w * 0.45, 4)]), Color(1, 1, 1, 0.75), 1.5)
	block.append(block[0])
	on.draw_polyline(block, Color(0.93, 0.99, 1.0), 3.0)
	if ends > 0.0:
		on.draw_polyline(PackedVector2Array([q + Vector2(w * 0.5, -h * 0.85), q + Vector2(w * 0.1, -h * 0.6), q + Vector2(w * 0.55, -h * 0.35), q + Vector2(w * 0.2, 2)]), Color(0.08, 0.2, 0.3, ends), 2.5)


# Burning pitch on the floor: black and wet, with fire along it.
static func pitch(on: CanvasItem, coal: Dictionary, time: float) -> void:
	var tint: Color = Feeds.COLORS[Feeds.PITCH]
	var part := minf(1.0, coal.left * 1.6)
	var wide := Blaze.wide(coal)
	var waits: bool = coal.left > coal.get("wait", INF)
	Art.disc(on, coal.pos, wide * 2.0, Color(tint, 0.42 * part))
	on.draw_set_transform(coal.pos, coal.pos.x, Vector2.ONE * wide / 25.0)
	on.draw_texture(Art.splat, Vector2(-32, -32), Color(0.02, 0.01, 0.012, 0.9 * part))
	on.draw_set_transform(Vector2.ZERO)
	if wide > 30.0:
		on.draw_arc(coal.pos, wide, 0.0, TAU, 40, Color(tint, 0.55 * part), 3.0)
	var fire: Array[Color] = [tint * 0.7, tint, Color(1.0, 0.62, 0.25), Color(1.0, 0.9, 0.6)]
	fire[0].a = 1.0
	var n := 1 if wide < 30.0 else int(wide / 9.0)
	for i in n:
		var a := i * 2.4
		var q: Vector2 = coal.pos + Vector2.from_angle(a) * wide * 0.85 * sqrt(float(i) / n)
		Art.fire(on, q + Vector2(0, 5), (8.0 if waits else 24.0) * part + 3.0 * sin(time * 9.0 + i), time + q.x, 0.0, fire)
