class_name Alarm
extends RefCounted
# What a flame on the floor and a hand too short look like: how long it still stands, who is about to stamp on it, what
# stands in the way.

const SHORT := 1.7
# how long a change of the wick shows round the flame
const WICK := 1.7


# ---- On the floor ----

# A thin ring that runs out while the flame lies there. After that it is red, and shows what is left of the flame.
static func ring(on: Ground) -> void:
	var stage := on.stage
	var flame := stage.world.flame
	if flame.loose < 0.05 or not flame.burning or flame.nest or Rift.cradled(stage.world) or flame.thief >= 0 or flame.state not in [Flame.LYING, Flame.HELD]:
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


# The pieces of the wick round the flame: while it gutters or frets in the same hands, and for a moment after some came or went.
static func wick(on: CanvasItem, stage: Stage) -> void:
	var flame := stage.world.flame
	var lies := flame.state == Flame.LYING and flame.burning and not flame.nest and flame.thief < 0 and flame.loose > Loose.ALONE
	var frets := flame.state == Flame.HELD and flame.burning and Bond.party(stage.world) and Bond.frets(flame) > 0.0
	if not lies and not frets and stage.wick_t <= 0.0:
		return
	var p := stage.flame_place() - Vector2(0, flame.z * 0.6)
	var fade := 1.0 if lies or frets else minf(1.0, stage.wick_t * 2.0)
	var new := stage.wick_t / WICK
	var n := roundi(Flame.FULL / Wick.PIECE)
	var left := flame.wick / Wick.PIECE
	for i in n:
		var from := -PI * 0.5 + (i + 0.12) * TAU / n
		var to := from + 0.76 * TAU / n
		var r := 45.0
		var part := clampf(left - i, 0.0, 1.0)
		on.draw_arc(p, r, from, to, 5, Color(Art.INK, 0.95 * fade), 10.0)
		on.draw_arc(p, r, from, to, 5, Color(0.23, 0.17, 0.16, fade), 5.5)
		if part > 0.0:
			var tint := Art.EMBER
			if i == ceili(left) - 1 and flame.wick > Wick.LEAST and (frets or lies and Wick.bare(stage.world)):
				# the next to go
				tint = Art.RUST.lerp(Color(1.0, 0.95, 0.8), 0.5 + 0.5 * sin(stage.time * 22.0))
			elif stage.wick_t > 0.0 and stage.wick_n > 0.0 and i >= floori(left - stage.wick_n / Wick.PIECE):
				tint = Art.GOLD.lerp(Color.WHITE, new)
				r += 9.0 * new
			on.draw_arc(p, r, from, lerpf(from, to, part), 5, Color(tint, fade), 6.0)
		elif stage.wick_t > 0.0 and stage.wick_n < 0.0 and i < roundi(left - stage.wick_n / Wick.PIECE):
			# falls away, glowing no more
			on.draw_arc(p, r + 34.0 * (1.0 - new), from, to, 5, Color(Art.HOT.lerp(Art.INK, minf(1.0, 2.0 - 2.0 * new)), new), 7.0 * new)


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
	Type.write(on, stage.short.why, from + Vector2(0, -52 - 6.0 * minf(1.0, age * 5.0)), 26, Color(Art.BONE, fade))


# Where my throw would come down, claws are already open for it: dashes from the thief to there.
static func claws(on: CanvasItem, stage: Stage) -> void:
	var daw := stage.world.foe_by(stage.thief) if stage.thief >= 0 else null
	if daw == null:
		return
	var from := stage.place(daw.id, daw.pos) + Vector2(0, -30)
	var to := stage.thief_at
	var n := clampi(int(from.distance_to(to) / 22.0), 2, 12)
	for i in n:
		var u := fmod((i + fmod(stage.time * 2.5, 1.0)) / n, 1.0)
		var p := from.lerp(to, u) - Vector2(0, 34.0 * sin(u * PI))
		on.draw_circle(p, 4.5, Color(Art.INK, 0.9))
		on.draw_circle(p, 2.8, Color(Birds.EYE, 0.4 + 0.6 * u))
	var beat := 0.5 + 0.5 * sin(stage.time * 10.0)
	for i in 3:
		var way := Vector2.from_angle(-PI * 0.5 + i * TAU / 3.0)
		var side := way.orthogonal()
		var hook := PackedVector2Array([to + way * (30.0 + 5.0 * beat) + side * 9.0, to + way * (27.0 + 5.0 * beat), to + way * (17.0 + 5.0 * beat) - side * 3.0, to + way * (9.0 + 5.0 * beat) - side * 2.0])
		on.draw_polyline(hook, Art.INK, 9.0)
		on.draw_polyline(hook, Birds.EYE, 4.5)


# A ready flame bends to the friend it wants: sparks that drift over to them.
static func longing(on: CanvasItem, stage: Stage) -> void:
	var world := stage.world
	var flame := world.flame
	if flame.yearn < Bond.RIPE or flame.state != Flame.HELD or not flame.burning or not Bond.party(world):
		return
	var from := stage.flame_place() - Vector2(0, flame.z + 14.0)
	var beat := fmod(stage.time, 0.9) / 0.9
	on.draw_arc(from, 20.0 + 26.0 * beat, 0.0, TAU, 32, Color(Art.GOLD.lerp(Art.HOT, Bond.frets(flame)), 0.9 * (1.0 - beat)), 4.0)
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
