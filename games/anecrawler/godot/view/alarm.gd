class_name Alarm
extends RefCounted
# What a flame on the floor and a hand too short look like: how long it still stands, who is about to stamp on it, what
# stands in the way.

const SHORT := 1.3


# ---- On the floor ----

# A thin ring that runs out while the flame lies there. After that it is red, and shows what is left of the flame.
static func ring(on: Ground) -> void:
	var stage := on.stage
	var flame := stage.world.flame
	if flame.loose < 0.05 or not flame.burning or flame.nest or flame.thief >= 0 or flame.state not in [Flame.LYING, Flame.HELD]:
		return
	var p := stage.flame_place()
	var left := 1.0 - flame.loose / Loose.ALONE
	if flame.state == Flame.HELD:
		# a hand mends it
		on.draw_arc(p, 17.0, -PI * 0.5, -PI * 0.5 + TAU * clampf(left, 0.0, 1.0), 28, Color(Art.GOLD, 0.7), 2.5)
	elif left > 0.0:
		Bonds.ring(on, p, 32.0, left, Art.GOLD, 4.0)
	else:
		var beat := 0.5 + 0.5 * sin(stage.time * (9.0 + 12.0 * Loose.gutter(flame)))
		Art.disc(on, p, 62.0 + 16.0 * beat, Color(Art.RUST, 0.35 + 0.3 * beat))
		Bonds.ring(on, p, 32.0 + 3.0 * beat, flame.fuel / Flame.FULL, Art.RUST.lerp(Art.HOT, beat), 4.0)


# The shadow of a raised foot closes over the flame.
static func foot(on: Ground, foe: Foe) -> void:
	var part := clampf(foe.t / Husk.LIFT, 0.0, 1.0)
	var p := on.stage.flame_place()
	on.draw_arc(p, lerpf(62.0, 20.0, part), 0.0, TAU, 36, Art.INK, 11.0)
	on.draw_arc(p, lerpf(62.0, 20.0, part), 0.0, TAU, 36, Art.RUST.lerp(Color(1.0, 0.85, 0.6), part), 5.0)


# ---- Over the figures ----

# A thread toward what I wanted, which breaks, and why.
static func short(on: CanvasItem, stage: Stage) -> void:
	if stage.short.is_empty():
		return
	var hero := stage.me()
	var from := stage.place(-1 - hero.id, hero.pos) + Vector2(0, -24)
	var way: Vector2 = (stage.short.to as Vector2) - from
	var age: float = SHORT - stage.short.left
	var fade := minf(1.0, stage.short.left * 3.0)
	var far := minf(way.length(), 230.0) * minf(1.0, age * 7.0)
	var n := 11
	for i in n:
		var u := (i + 0.5) / n
		var slack := maxf(0.0, age - 0.16)
		# the far end falls first
		var p := from + way.normalized() * far * u + Vector2(0, 420.0 * slack * slack * u * u)
		var bit := way.normalized().rotated(slack * 5.0 * u * (1.0 if i % 2 == 0 else -1.0)) * far / n * 0.36
		on.draw_line(p - bit, p + bit, Color(Art.INK, fade), 7.0)
		on.draw_line(p - bit, p + bit, Color(Art.GOLD.lerp(Art.RUST, u), fade), 3.0)
	Type.write(on, stage.short.why, from + Vector2(0, -52 - 6.0 * minf(1.0, age * 5.0)), 17, Color(Art.BONE, fade))


# A ready flame bends to the friend it wants: sparks that drift over to them.
static func longing(on: CanvasItem, stage: Stage) -> void:
	var world := stage.world
	var flame := world.flame
	if flame.yearn < Bond.RIPE or flame.state != Flame.HELD or not flame.burning or not Bond.party(world):
		return
	var from := stage.flame_place() - Vector2(0, flame.z + 14.0)
	var beat := fmod(stage.time, 0.9) / 0.9
	on.draw_arc(from, 20.0 + 26.0 * beat, 0.0, TAU, 32, Color(Art.GOLD, 0.9 * (1.0 - beat)), 4.0)
	for friend in world.here:
		if friend.id == flame.holder or friend.down:
			continue
		var to := stage.place(-1 - friend.id, friend.pos) + Vector2(0, -26)
		var far := minf(from.distance_to(to), 190.0)
		var way := from.direction_to(to)
		for i in 6:
			var u := fmod(stage.time * 0.9 + i / 6.0, 1.0)
			var p := from + way * (22.0 + far * u) + way.orthogonal() * sin(stage.time * 5.0 + i * 2.1) * 7.0 * u
			on.draw_circle(p, 5.5 * (1.0 - u) + 2.0, Color(Art.INK, 1.0 - u))
			on.draw_circle(p, 4.0 * (1.0 - u) + 1.0, Color(Art.GOLD, 1.0 - u * 0.7))
