class_name Alarm
extends RefCounted
# What wants the flame and what keeps me from it: a hand too short, claws that are open for it, a friend it longs for.

const SHORT := 1.7


# The hand is out for the flame: an arm with open fingers.
static func hand(on: CanvasItem, stage: Stage, hero: Hero) -> void:
	var from := stage.place(-1 - hero.id, hero.pos) + Vector2(0, -25)
	var way := from.direction_to(stage.flame_place() - Vector2(0, 6))
	var palm := from + way * (25.0 + 2.0 * sin(stage.time * 16.0))
	on.draw_line(from + way * 5.0, palm, Art.INK, 10.0)
	on.draw_line(from + way * 5.0, palm, Bonds.tint(hero).lerp(Art.INK, 0.25), 5.0)
	for i in 4:
		var finger := way.rotated((i - 1.5) * 0.42)
		on.draw_line(palm, palm + finger * 9.0, Art.INK, 5.0)
		on.draw_line(palm, palm + finger * 8.0, Art.BONE, 2.5)


# The hand of the dark, in a room that takes the flame away: fingers that rise round the brazier, close on the flame, and drag it
# off on a long arm.
static func grip(on: CanvasItem, stage: Stage) -> void:
	if stage.grip.is_empty():
		return
	var root: Vector2 = stage.grip.pos
	var age: float = stage.grip.t
	var goal := stage.flame_place() - Vector2(0, stage.world.flame.z + 6.0)
	var fade := 1.0
	var shut := clampf(age / 0.75, 0.0, 1.0)
	if stage.grip.has("gone"):
		fade = clampf(1.0 - (age - 0.6) / 0.5, 0.0, 1.0)
		# the arm that reaches as far as the flame flies
		var arm := PackedVector2Array()
		var side := root.direction_to(goal).orthogonal()
		for i in 15:
			var u := i / 14.0
			arm.append(root.lerp(goal, u) + side * sin(u * PI * 2.0 + age * 9.0) * 11.0 * sin(u * PI))
		on.draw_polyline(arm, Color(Art.COLD, 0.5 * fade), 23.0)
		on.draw_polyline(arm, Color(0.02, 0.02, 0.035, fade), 18.0)
	else:
		goal = goal.lerp(root - Vector2(0, 26), 0.5)
	for i in 6:
		var a := i * TAU / 6.0 + 0.4
		var foot := (root if not stage.grip.has("gone") else goal) + Vector2(cos(a) * 46.0, sin(a) * 27.0 + 6.0) * (1.0 if not stage.grip.has("gone") else 0.6)
		var tip := goal + Vector2(cos(a) * 15.0, sin(a) * 10.0) if stage.grip.has("gone") else foot.lerp(goal, 0.75 * shut)
		var knee := foot.lerp(tip, 0.55) + Vector2(cos(a) * 20.0, -34.0 * shut)
		var finger := PackedVector2Array([foot, foot.lerp(knee, 0.6) + Vector2(cos(a) * 7.0, 0), knee, tip])
		on.draw_polyline(finger, Color(Art.COLD, 0.75 * fade), 12.0)
		on.draw_polyline(finger, Color(0.02, 0.02, 0.035, fade), 8.0)


# Dashes that run straight at what I wanted and end at what is in between, and why.
static func short(on: CanvasItem, stage: Stage) -> void:
	if stage.short.is_empty():
		return
	var hero := stage.me()
	var from := stage.place(-1 - hero.id, hero.pos) + Vector2(0, -24)
	var way: Vector2 = (stage.short.to as Vector2) - from
	var age: float = SHORT - stage.short.left
	var fade := minf(1.0, stage.short.left * 3.0)
	var far := minf(way.length() - 34.0, 200.0) * minf(1.0, age * 7.0)
	way = way.normalized()
	var n := maxi(1, int(far / 20.0))
	for i in n:
		var u := (i + fmod(stage.time * 1.8, 1.0)) / n
		var p := from + way * (24.0 + far * u)
		on.draw_line(p - way * 5.0, p + way * 5.0, Color(Art.INK, fade), 7.0)
		on.draw_line(p - way * 5.0, p + way * 5.0, Color(Art.GOLD.lerp(Art.RUST, u), fade), 3.0)
	var tip := from + way * (far + 34.0)
	for line: Array in [[Art.INK, 8.0], [Art.RUST, 3.5]]:
		on.draw_polyline(PackedVector2Array([tip - way.rotated(0.6) * 13.0, tip, tip - way.rotated(-0.6) * 13.0]), Color(line[0], fade), line[1])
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
