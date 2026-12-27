class_name Bonds
extends RefCounted
# What goes on between friends, made visible: who lies where and for how long, whom a throw is meant for, who calls.

const FALLEN_RING := 36.0


static func tint(hero: Hero) -> Color:
	return Figures.SCARVES[hero.id % 4][1]


# A ring with an inked edge, from the top round to part.
static func ring(on: CanvasItem, p: Vector2, r: float, part: float, color: Color, wide: float) -> void:
	on.draw_arc(p, r, 0.0, TAU, 44, Color(Art.INK, 0.9), wide + 5.0)
	on.draw_arc(p, r, 0.0, TAU, 44, Color(color, 0.22), wide * 0.5)
	if part > 0.005:
		on.draw_arc(p, r, -PI * 0.5, -PI * 0.5 + TAU * minf(part, 1.0), 44, color, wide)


# ---- On the floor ----

static func under(on: Ground) -> void:
	var stage := on.stage
	var world := stage.world
	for hero in world.here:
		if hero.down:
			_fallen(on, stage, stage.place(-1 - hero.id, hero.pos), hero)
	var me := stage.me()
	if stage.lock >= 0 and stage.lock < world.heroes.size():
		_lane(on, stage, me, world.heroes[stage.lock])


static func _fallen(on: Ground, stage: Stage, p: Vector2, hero: Hero) -> void:
	if not Bond.party(stage.world):
		# what is left of the time to try something, and in it how far the flame has come
		var ends := 0.5 + 0.5 * sin(stage.time * (4.0 + 12.0 * hero.chill))
		Art.disc(on, p, 70.0 + 10.0 * ends, Color(Art.RUST, 0.12 + 0.12 * ends * hero.chill))
		# thin, or it would hide who stands over them
		ring(on, p, FALLEN_RING, 1.0 - hero.chill, Color(Art.EMBER.lerp(Art.COLD, ends if hero.chill > 0.6 else 0.0), 0.75), 2.5)
		if hero.rise > 0.0:
			on.draw_arc(p, FALLEN_RING - 6.0, -PI * 0.5, -PI * 0.5 + TAU * hero.rise, 36, Art.GOLD, 4.0)
		return
	var color := tint(hero)
	var left := 1.0 - hero.chill
	var cold := not stage.world.is_lit(hero.pos)
	var beat := 0.5 + 0.5 * sin(stage.time * (3.0 + 9.0 * hero.chill))
	Art.disc(on, p, 96.0 + 14.0 * beat, Color(color, 0.30 + 0.12 * beat))
	if cold and hero.chill > 0.65:
		color = color.lerp(Art.COLD, beat)
	ring(on, p, FALLEN_RING, left, color, 6.0)
	# the dark gnaws at the end of what is left
	var end := p + Vector2.from_angle(-PI * 0.5 + TAU * left) * FALLEN_RING
	if cold and hero.max_hp > Bond.LEAST:
		on.draw_circle(end, 7.0, Art.INK)
		on.draw_circle(end, 4.0 + 1.5 * beat, Art.COLD)
	if hero.rise > 0.0:
		on.draw_arc(p, FALLEN_RING - 11.0, 0.0, TAU, 36, Color(Art.INK, 0.8), 10.0)
		on.draw_arc(p, FALLEN_RING - 11.0, -PI * 0.5, -PI * 0.5 + TAU * hero.rise, 36, Art.GOLD, 7.0)
		Art.disc(on, p, 70.0, Color(1.0, 0.5, 0.15, 0.5 * hero.rise))
	var friend := Bond.lifter(stage.world, hero)
	if friend != null:
		var from := stage.flame_place()
		for i in 5:
			var u := fmod(stage.time * 1.7 + i * 0.2, 1.0)
			on.draw_circle(from.lerp(p, u) - Vector2(0, 26.0 * sin(u * PI)), 5.0 * (1.0 - 0.5 * u), Art.GOLD)


# The way the flame will take, which burns whoever stands there, and the ring that closes around who catches it.
static func _lane(on: Ground, stage: Stage, me: Hero, friend: Hero) -> void:
	var a := stage.place(-1 - me.id, me.pos)
	var b := stage.place(-1 - friend.id, friend.pos)
	var color := tint(friend)
	var way := a.direction_to(b)
	var side := way.orthogonal() * 22.0
	var shut := 1.0 - pow(1.0 - clampf(stage.lock_t / 0.16, 0.0, 1.0), 2.0)
	var ready := Bond.ripe(stage.world, me)
	var dim := Color(1.0, 0.42, 0.1, 0.0)
	var warm := Color(1.0, 0.42, 0.1, 0.3 * shut)
	var from := a + way * 26.0
	var to := b - way * 42.0
	if from.distance_to(to) > 20.0 and (to - from).dot(way) > 0.0:
		on.draw_polygon(PackedVector2Array([from - side * 0.4, from + side * 0.4, to + side, to - side]), PackedColorArray([dim, dim, warm, warm]))
		var steps := maxi(1, int(from.distance_to(to) / 34.0))
		for i in steps:
			var u := (i + fmod(stage.time * 2.4, 1.0)) / steps
			var p := from.lerp(to, u)
			var wing := side * 0.42
			var stroke := PackedVector2Array([p - way * 8.0 - wing, p, p - way * 8.0 + wing])
			on.draw_polyline(stroke, Color(Art.INK, 0.7 * shut), 7.0)
			on.draw_polyline(stroke, Color(Art.EMBER, shut * (0.35 + 0.6 * u)), 3.0)
	var r := lerpf(96.0, 40.0, shut)
	var turn := stage.time * 0.7 + (1.0 - shut) * 2.0
	Art.disc(on, b, r * 1.9, Color(color, 0.3 * shut))
	for i in 3:
		var at := turn + i * TAU / 3.0
		on.draw_arc(b, r, at, at + 1.55, 16, Color(Art.INK, 0.95), 12.0)
		on.draw_arc(b, r, at + 0.05, at + 1.5, 16, color, 6.0)
		if ready:
			# teeth that point outward: this catch will burst
			var out := Vector2.from_angle(at + 0.77)
			var wing := out.orthogonal() * 8.0
			on.draw_colored_polygon(PackedVector2Array([b + out * (r + 21.0), b + out * (r + 3.0) + wing, b + out * (r + 3.0) - wing]), Art.INK)
			on.draw_colored_polygon(PackedVector2Array([b + out * (r + 16.0), b + out * (r + 4.0) + wing * 0.6, b + out * (r + 4.0) - wing * 0.6]), Art.GOLD)


# ---- Over the figures ----

static func over(on: Actors) -> void:
	var stage := on.stage
	var world := stage.world
	for hero in world.here:
		if hero.call_t > 0.0:
			_call(on, stage, stage.place(-1 - hero.id, hero.pos) + Vector2(0, -44 if hero.down else -74), hero)
	for hero in world.here:
		if hero.reach_t > 0.0 and not hero.down:
			Alarm.hand(on, stage, hero)
	Alarm.grip(on, stage)
	Alarm.claws(on, stage)
	Alarm.longing(on, stage)
	Alarm.short(on, stage)
	for foe in world.foes:
		if stage.turned.has(foe.id):
			_turned(on, stage.place(foe.id, foe.pos) + Vector2(0, -62.0 - foe.radius * 0.6), stage.turned[foe.id][0], stage.turned[foe.id][1])


# A flame in a bubble of the caller's colour: give it to me.
static func _call(on: CanvasItem, stage: Stage, p: Vector2, hero: Hero) -> void:
	var age := Bond.CALL_TIME - hero.call_t
	var fade := minf(1.0, hero.call_t * 4.0)
	var pop := 1.0 + 0.35 * exp(-age * 12.0) * cos(age * 26.0)
	var color := Color(tint(hero), fade)
	var wave := fmod(age, 0.5) / 0.5
	on.draw_arc(p, 20.0 + 26.0 * wave, 0.0, TAU, 32, Color(color, fade * (1.0 - wave)), 4.0)
	var tip := PackedVector2Array([p + Vector2(-8, 14) * pop, p + Vector2(8, 14) * pop, p + Vector2(0, 29) * pop])
	on.draw_colored_polygon(Transform2D(0.0, Vector2(0, 3)) * tip, Color(Art.INK, fade))
	on.draw_circle(p, 21.0 * pop, Color(Art.INK, fade))
	on.draw_circle(p, 17.5 * pop, color)
	on.draw_colored_polygon(tip, color)
	on.draw_circle(p, 13.5 * pop, Color(Art.INK, fade))
	if fade > 0.5:
		Art.fire(on, p + Vector2(0, 8), 17.0 * pop, stage.time)


# A foe that has just turned to the new bearer.
static func _turned(on: CanvasItem, p: Vector2, left: float, color: Color) -> void:
	var up := Vector2(0, -8.0 * exp(-(Stage.TURNED - left) * 9.0))
	var a := minf(1.0, left * 5.0)
	var mark := PackedVector2Array([Vector2(-5, -20), Vector2(5, -20), Vector2(2.5, -3), Vector2(-2.5, -3)])
	on.draw_colored_polygon(Transform2D(0.0, Vector2(1.6, 1.4), 0.0, p + up + Vector2(0, 4)) * mark, Color(Art.INK, a))
	on.draw_circle(p + up + Vector2(0, 3), 6.0, Color(Art.INK, a))
	on.draw_colored_polygon(Transform2D(0.0, p + up) * mark, Color(color, a))
	on.draw_circle(p + up + Vector2(0, 3), 3.2, Color(color, a))


# Three small tongues that stand around a held flame once a catch would burst.
static func ripe(on: CanvasItem, p: Vector2, size: float, time: float, age: float) -> void:
	var pop := 1.0 + 1.2 * exp(-age * 7.0)
	for i in 3:
		var way := Vector2.from_angle(-PI * 0.5 + (i - 1) * 0.85 + 0.08 * sin(time * 5.0 + i))
		var at := p + Vector2(0, -size * 0.5) + way * (size * 0.95 + 6.0) * pop
		var wing := way.orthogonal() * 3.6
		var spark := PackedVector2Array([at + way * 9.0, at + wing, at - way * 5.0, at - wing])
		on.draw_colored_polygon(Transform2D(0.0, Vector2(1, 1.5)) * spark, Art.INK)
		on.draw_colored_polygon(spark, Art.GOLD)
