class_name Birds
extends RefCounted
# Draws the daw, the thief of the flame: bone, black feathers and two bright eyes. p is the floor under it.

const EYE := Color(1.0, 0.86, 0.42)


static func daw(on: CanvasItem, p: Vector2, f: Foe, look: Look, time: float, rim: Color, body: Color) -> void:
	var left := cos(f.face) < 0.0
	var flip := -1.0 if left else 1.0
	var moves := f.vel.length() > 40.0
	# how high it flies, how far its wings are open (0 folded, 1 wide), where they are in their beat (-1 up, 1 down)
	var high := 34.0 + sin(time * 3.0 + f.id) * 3.0
	var wide := 0.55 if moves else 0.22
	var beat := sin(time * (13.0 if moves else 3.0) + f.id)
	var tilt := 0.0
	var gape := 0.0
	var fade := 1.0
	match f.state:
		"cry":
			var part := minf(1.0, f.t / 0.16)
			high += 16.0 * part
			wide = 0.35 + 0.75 * part
			beat = -0.75 + 0.16 * sin(time * 40.0)
			gape = 1.0
		"dive":
			high = lerpf(50.0, 20.0, minf(1.0, f.t / 0.35))
			wide = 0.75
			beat = -0.9
			tilt = 0.75 * flip
			gape = 0.4
		"carry":
			high = lerpf(26.0, 84.0, minf(1.0, f.t * 3.5))
			wide = 1.15
			beat = sin(f.t * 15.0)
			high -= beat * 5.0
			tilt = 0.22 * flip
			# the fire it holds shines on it from below
			look.side = Vector2(0, 3.5)
			rim = Color(1.0, 0.72, 0.38) if f.flash <= 0.0 else rim
		"brood":
			high = 30.0 + 2.5 * sin(time * 9.0)
			wide = 0.95
			beat = 0.75 + 0.06 * sin(time * 9.0)
			look.side = Vector2(0, 3.5)
			rim = Color(1.0, 0.72, 0.38) if f.flash <= 0.0 else rim
			gape = 0.5 + 0.5 * sin(time * 9.0)
		"reel":
			high = 20.0 + 14.0 * absf(sin(f.t * 9.0))
			wide = 0.9
			beat = sin(f.t * 34.0)
			tilt = sin(f.t * 16.0) * 0.8
		"flee":
			fade = clampf(1.0 - f.t / 0.9, 0.0, 1.0)
			high = 40.0 + 220.0 * f.t * f.t
			wide = 1.1
			beat = sin(time * 17.0)
	var at := p + Vector2(0, -high)
	var ink := Color(body, fade)
	rim = Color(rim, fade)
	_wing(on, at, -flip, wide * 0.92, beat, tilt, ink, rim, look.side)
	_legs(on, p, at, f, flip, rim)
	# tail, body and head in one cut
	var turn := Transform2D(tilt, at)
	var shape := PackedVector2Array([Vector2(-30, 5), Vector2(-25, 11), Vector2(-15, 7), Vector2(-3, 10), Vector2(8, 6), Vector2(14, -3), Vector2(13, -11), Vector2(6, -14), Vector2(-3, -9), Vector2(-14, -4), Vector2(-32, 0)])
	Art.cut(on, turn * _turned(shape, flip), ink, rim, look.side)
	# ribs show between the feathers
	var bone := (Art.BONE * 0.3).lerp(Art.BONE, maxf(look.level, 0.7 if f.state in ["carry", "brood"] else 0.0))
	bone.a = fade
	for i in 3:
		on.draw_line(turn * Vector2((-5.0 + i * 4.5) * flip, -4), turn * Vector2((-7.0 + i * 4.5) * flip, 5), bone, 1.8)
	_wing(on, at, flip, wide, beat, tilt, ink, rim, look.side)
	# a bare skull with a hooked beak, in front of the wing: the eye is what gives it away
	var skull := PackedVector2Array([Vector2(5, -8), Vector2(6, -16), Vector2(13, -19), Vector2(19, -15), Vector2(20, -10), Vector2(14, -6)])
	Art.cut(on, turn * _turned(skull, flip), Color.WHITE if f.flash > 0.05 else bone, rim, look.side * 0.5)
	on.draw_colored_polygon(turn * _turned(PackedVector2Array([Vector2(18, -15), Vector2(29, -14 - 4.0 * gape), Vector2(33, -8 - 3.0 * gape), Vector2(28, -11 - 2.0 * gape), Vector2(18, -10)]), flip), bone)
	on.draw_colored_polygon(turn * _turned(PackedVector2Array([Vector2(16, -9), Vector2(27, -9 + 6.0 * gape), Vector2(17, -6)]), flip), bone)
	_eye(on, turn * Vector2(14.0 * flip, -13), f, time, fade)


static func _turned(points: PackedVector2Array, flip: float) -> PackedVector2Array:
	return Transform2D(Vector2(flip, 0), Vector2(0, 1), Vector2.ZERO) * points


# A bright round eye that blinks: in the dark there is little else to see of it.
static func _eye(on: CanvasItem, p: Vector2, f: Foe, time: float, fade: float) -> void:
	var keen := f.state in ["cry", "dive"]
	if not keen and fmod(time + f.id * 1.7, 3.1) < 0.12:
		return
	Art.disc(on, p, 24.0 if keen else 15.0, Color(EYE, (0.75 if keen else 0.45) * fade))
	on.draw_circle(p, 4.4 if keen else 3.2, Color(Color.WHITE if keen else EYE, fade))
	on.draw_circle(p, 1.4, Color(Art.INK, fade))


# Four long feathers on an arm of bone. beat: -1 raised, 1 pressed down.
static func _wing(on: CanvasItem, at: Vector2, flip: float, wide: float, beat: float, tilt: float, body: Color, rim: Color, side: Vector2) -> void:
	var turn := Transform2D(tilt, at + Vector2(-3, -5))
	var elbow := Vector2(20.0 * flip * (0.5 + 0.5 * wide), -4.0 + 13.0 * beat * wide)
	var tip := elbow + Vector2(32.0 * flip * wide, (6.0 if wide < 0.4 else 0.0) + 22.0 * beat * wide)
	var shape := PackedVector2Array([Vector2(0, -3), elbow + Vector2(0, -4), tip])
	for i in 4:
		var u := 1.0 - (i + 0.5) / 4.0
		var root := (elbow if u > 0.5 else Vector2.ZERO).lerp(tip if u > 0.5 else elbow, (u - 0.5) * 2.0 if u > 0.5 else u * 2.0)
		shape.append(root + Vector2(-3.0 * flip, 7.0 + 5.0 * wide))
		shape.append(root + Vector2(-9.0 * flip, 15.0 + 11.0 * wide - 7.0 * beat * wide - i * 2.0))
	shape.append(Vector2(-2.0 * flip, 8))
	# beaten quickly, the feathers can cross each other: then only the arm is drawn. Ask about the points as they will be
	# drawn, because far from the origin they are rounded.
	var feathers := turn * shape
	if not Geometry2D.triangulate_polygon(feathers).is_empty() and not Geometry2D.triangulate_polygon(Transform2D(0.0, side) * feathers).is_empty():
		Art.cut(on, feathers, body, rim, side)
	on.draw_polyline(turn * PackedVector2Array([Vector2(0, -3), elbow + Vector2(0, -4), tip]), rim, 2.6)


# Tucked away, stretched out in a dive, or clenched round the flame's iron bowl.
static func _legs(on: CanvasItem, p: Vector2, at: Vector2, f: Foe, flip: float, rim: Color) -> void:
	var claw := Color(Art.BONE * 0.8, rim.a)
	for turn: float in [-1.0, 1.0]:
		var hip := at + Vector2(turn * 5.0, 6)
		var foot := hip + Vector2(turn * 2.0 - 3.0 * flip, 9)
		match f.state:
			"carry":
				foot = p + Vector2(turn * 11.0, -Daw.HIGH * minf(1.0, f.t * 4.0) - 2.0)
			"brood":
				foot = p + Vector2(turn * 11.0, -8)
			"dive":
				foot = hip + Vector2(turn * 4.0 + 12.0 * flip, 15)
		on.draw_polyline(PackedVector2Array([hip, (hip + foot) * 0.5 + Vector2(turn * 7.0, 0), foot]), claw, 2.6)
		for i in 3:
			on.draw_line(foot, foot + Vector2((i - 1) * 4.0 - turn * 2.0, 5), claw, 2.0)
