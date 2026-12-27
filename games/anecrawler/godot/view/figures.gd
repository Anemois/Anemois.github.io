class_name Figures
extends RefCounted
# Draws the people and creatures. p is where their feet stand.


# each player's scarf: in the dark, and in the light
const SCARVES := [[Art.RUST, Color(1.0, 0.36, 0.14)], [Color(0.2, 0.42, 0.62), Color(0.35, 0.7, 0.95)],
	[Color(0.6, 0.46, 0.14), Color(1.0, 0.8, 0.3)], [Color(0.25, 0.45, 0.25), Color(0.5, 0.82, 0.42)]]


static func _moved(points: PackedVector2Array, p: Vector2, flip := false, size := 1.0) -> PackedVector2Array:
	var out := PackedVector2Array()
	for q in points:
		out.append(p + Vector2(-q.x if flip else q.x, q.y) * size)
	return out


static func hero(on: CanvasItem, p: Vector2, h: Hero, look: Look, time: float) -> void:
	var scarf: Color = SCARVES[h.id % 4][0].lerp(SCARVES[h.id % 4][1], look.level)
	var rim := look.rim().lerp(Color(1, 1, 1), 0.18)
	if h.id > 0:
		rim = rim.lerp(scarf, 0.55)
	var body := look.body()
	if not h.lit and h.warm > 0.0:
		# what the blade still gives
		rim = rim.lerp(Embers.iron(h.warm / Hero.WARM), 0.75)
	if h.hurt_t > 0.0:
		rim = Color.WHITE
	elif h.safe_t > 0.0 and h.dash_t <= 0.0 and fmod(time, 0.14) < 0.07:
		# can't be hurt again yet: pale for a blink, never gone
		body = body.lerp(Art.BONE, 0.55)
		rim = Color.WHITE
	if h.down:
		var flip := cos(h.aim) < 0.0
		# dragging itself on: an arm goes out, the body follows
		var pull := sin(time * 6.0) if h.vel.length() > 5.0 else 0.0
		var heap := PackedVector2Array([Vector2(-20 - pull * 3.0, 2), Vector2(-15 - pull * 2.0, -8), Vector2(-4, -13 - pull * 2.0), Vector2(8, -10), Vector2(18, -5), Vector2(22, 3), Vector2(6, 6), Vector2(-10, 6)])
		var turn := -1.0 if flip else 1.0
		var hand := p + Vector2(turn * (32.0 + 6.0 * pull), 2.0 - 3.0 * pull)
		on.draw_line(p + Vector2(turn * 14.0, -3.0), hand, Art.INK, 9.0)
		on.draw_line(p + Vector2(turn * 14.0, -3.0), hand, rim, 3.5)
		Art.cut(on, _moved(heap, p, flip), look.body(), rim, look.side)
		on.draw_line(p + Vector2(turn * 9.0, -9.0), p + Vector2(turn * -16.0, -5.0 + pull), scarf, 5.0)
		on.draw_line(p + Vector2(turn * -26.0, 9), p + Vector2(turn * 10.0, 12), Art.BONE * (0.4 + 0.5 * look.level), 3.0)
		return
	var speed := h.vel.length() / Hero.SPEED
	var bob := absf(sin(time * 10.0)) * 3.0 * minf(speed, 1.0)
	var sway := clampf(-h.vel.x * 0.035, -11.0, 11.0) + sin(time * 5.0) * 1.2
	var lean := clampf(h.vel.x * 0.018, -7.0, 7.0)
	var hem := sin(time * 10.0) * 2.0 * minf(speed, 1.0)
	var up := -bob
	var cloak := PackedVector2Array([
		Vector2(-12 + sway * 0.7, 1), Vector2(-7 + sway, 4 + hem), Vector2(-2 + sway * 0.8, 1), Vector2(3 + sway, 4 - hem), Vector2(8 + sway * 0.8, 1), Vector2(13 + sway * 0.5, 2),
		Vector2(11 + lean * 0.4, -15 + up), Vector2(10 + lean * 0.8, -27 + up), Vector2(7 + lean, -36 + up), Vector2(1 + lean * 1.3, -46 + up), Vector2(-6 + lean, -37 + up),
		Vector2(-10 + lean * 0.8, -27 + up), Vector2(-11 + lean * 0.4, -14 + up)])
	var behind := sin(h.aim) < -0.2
	if behind:
		_blade(on, p + Vector2(0, -17 + up), h, look)
	# the scarf keeps the hero easy to find
	var neck := p + Vector2(lean * 0.9, -29 + up)
	var tail := PackedVector2Array([neck])
	for i in range(1, 6):
		tail.append(neck + Vector2(sway * i * 0.62 - signf(cos(h.aim)) * i * 2.4, i * 2.6 - absf(sway) * i * 0.16 + sin(time * 7.0 - i) * 1.6))
	Art.cut(on, _moved(cloak, p), body, rim, look.side)
	on.draw_polyline(tail, scarf, 5.0)
	on.draw_line(p + Vector2(-9 + lean, -28 + up), p + Vector2(9 + lean, -27 + up), scarf, 5.0)
	if not behind:
		var way := Vector2.from_angle(h.aim)
		var eye := p + Vector2(lean * 1.2 + way.x * 4.0, -36 + up + way.y * 1.5)
		on.draw_rect(Rect2(eye.x - 4.4, eye.y - 1, 3, 3), Art.BONE)
		on.draw_rect(Rect2(eye.x + 1.4, eye.y - 1, 3, 3), Art.BONE)
		_blade(on, p + Vector2(0, -17 + up), h, look)


# From the hilt to the point, for the glow on it (embers.gd).
static func edge(p: Vector2, h: Hero, time: float) -> PackedVector2Array:
	var bob := absf(sin(time * 10.0)) * 3.0 * minf(h.vel.length() / Hero.SPEED, 1.0)
	var hand := p + Vector2(0, -17 - bob)
	var way := Vector2.from_angle(h.aim - 1.9 if h.swing == 0 else swing_angle(h))
	return PackedVector2Array([hand + way * 12.0, hand + way * (9.0 + (58.0 if h.swing > 1 else 40.0))])


static func _blade(on: CanvasItem, hand: Vector2, h: Hero, look: Look) -> void:
	var heavy := h.swing > 1
	var angle := h.aim - 1.9 if h.swing == 0 else swing_angle(h)
	var way := Vector2.from_angle(angle)
	var side := way.orthogonal()
	var size := 58.0 if heavy else 40.0
	var from := hand + way * 9.0
	var tip := hand + way * (9.0 + size)
	var shape := PackedVector2Array([from - side * 2.6, from + way * size * 0.8 - side * 3.4, tip, from + way * size * 0.8 + side * 2.2, from + side * 2.6])
	var steel := (Art.BONE * 0.55).lerp(Art.BONE, look.level)
	steel.a = 1.0
	if h.warm <= 0.0:
		steel = Color(0.27, 0.32, 0.38)
	elif not h.lit:
		steel = Embers.iron(h.warm / Hero.WARM).lerp(Color.WHITE, 0.25 * h.warm / Hero.WARM)
	else:
		steel = steel.lerp(Art.GOLD, 0.4)
	if h.edge_t > 0.0 or h.hot_t > 0.0:
		steel = Art.GOLD if h.hot_t <= 0.0 else Color(1.0, 0.95, 0.8)
		var glow := 13.0 if h.hot_t <= 0.0 else 20.0 + 3.0 * sin(look.side.x + h.hot_t * 30.0)
		for i in 4:
			Art.disc(on, from + way * size * (i / 3.0), glow, Color(1.0, 0.45, 0.12, 0.75))
	on.draw_colored_polygon(Transform2D(0.0, Vector2(1.5, 2.0)) * shape, Art.INK)
	on.draw_colored_polygon(shape, steel)
	on.draw_line(from - side * 6.0, from + side * 6.0, Art.RUST, 3.0)


# Where the blade points during a swing: pulled back first, then very fast.
static func swing_angle(h: Hero) -> float:
	var now := h.shape()
	var half: float = minf(now[3], 3.1)
	var hit: float = now[0]
	var side := float(h.swing_side)
	if h.swing_t < hit - 0.045:
		return h.swing_dir - side * (half + 0.45 * sin(h.swing_t / hit * PI * 0.5))
	var part := clampf((h.swing_t - hit + 0.045) / 0.13, 0.0, 1.0)
	part = 1.0 - pow(1.0 - part, 2.2)
	return h.swing_dir + side * lerpf(-half - 0.3, half * (1.0 if h.swing < 3 else 1.05), part)


static func swoosh(on: CanvasItem, p: Vector2, h: Hero) -> void:
	var now := h.shape()
	var since: float = h.swing_t - now[0] + 0.045
	if h.swing == 0 or since < 0.0 or since > 0.24:
		return
	var half: float = minf(now[3], 3.1)
	var from := h.swing_dir - h.swing_side * (half + 0.2)
	var to := swing_angle(h)
	var fade := 1.0 - clampf((since - 0.1) / 0.14, 0.0, 1.0)
	var tint := Color(1.0, 0.6, 0.25) if h.swing == 1 or h.edge_t > 0.0 or h.hot_t > 0.0 else Art.BONE
	if h.warm <= 0.0:
		tint = Color(0.32, 0.42, 0.52)
		fade *= 0.55
	elif not h.lit:
		tint = Embers.iron(h.warm / Hero.WARM)
	var out := PackedVector2Array()
	var inner := PackedVector2Array()
	var colors := PackedColorArray()
	var back := PackedColorArray()
	var reach: float = now[2]
	if h.hot_t > 0.0:
		tint = Color(1.0, 0.78, 0.4)
		reach += 14.0
	for i in 15:
		var u := i / 14.0
		var way := Vector2.from_angle(lerpf(from, to, u))
		out.append(p + way * reach)
		inner.append(p + way * reach * lerpf(0.97, 0.62, u))
		colors.append(Color(tint, u * u * fade * 0.95))
		back.append(Color(tint, u * u * fade * 0.12))
	for i in 14:
		on.draw_polygon(PackedVector2Array([out[i], out[i + 1], inner[i + 1], inner[i]]), PackedColorArray([colors[i], colors[i + 1], back[i + 1], back[i]]))


static func foe(on: CanvasItem, p: Vector2, f: Foe, look: Look, time: float) -> void:
	var hit := struck(f, look)
	var rim := look.rim().lerp(Color(1.0, 0.92, 0.78), minf(1.0, hit * 2.2))
	var body := look.body().lerp(Color(1.0, 0.9, 0.76), hit)
	match f.kind:
		"husk":
			_husk(on, p, f, look, time, rim, body)
		"shade":
			_shade(on, p, f, look, time, rim, body)
		"warden":
			_warden(on, p, f, look, time, rim, body)
		"snuffer":
			_snuffer(on, p, f, look, time, rim)
		"daw":
			Birds.daw(on, p, f, look, time, rim, body)
		"dusk":
			Bosses.dusk(on, p, f as Twin, look, time, rim, body)
		"glare":
			Bosses.glare(on, p, f as Twin, look, time, rim, body)
		"bell":
			Bosses.bell(on, p, f as Bell, look, time, rim, body)
		_:
			_drinker(on, p, f as Drinker, look, time, rim, body)


# How pale a blow makes it, 0 to 1: short, and in the dark little more than its rim, or a crowd is one white patch.
static func struck(f: Foe, look: Look) -> float:
	return clampf((f.flash - 0.03) / 0.09, 0.0, 1.0) * lerpf(0.16, 0.5, look.level)


static func _eyes(on: CanvasItem, p: Vector2, gap: float, size: float, color: Color) -> void:
	Art.disc(on, p, gap + size * 4.0, Color(color, 0.35))
	on.draw_rect(Rect2(p.x - gap - size, p.y - size * 0.5, size * 1.6, size), color)
	on.draw_rect(Rect2(p.x + gap - size * 0.6, p.y - size * 0.5, size * 1.6, size), color)


static func _husk(on: CanvasItem, p: Vector2, f: Foe, look: Look, time: float, rim: Color, body: Color) -> void:
	var left := cos(f.face) < 0.0
	var pace := 13.0 if not f.lit else 5.0
	var step := sin(time * pace + f.id) * (1.0 if f.vel.length() > 5.0 else 0.15)
	var windup := f.state == "windup"
	var lean := 9.0 if not f.lit else 4.0
	if windup:
		lean = -4.0
	elif f.state == "strike" and f.t < 0.2:
		lean = 15.0
	var shape := PackedVector2Array([
		Vector2(-9 - step * 4, 1), Vector2(-4 - step * 4, 1), Vector2(-1, -12), Vector2(3 + step * 4, 1), Vector2(9 + step * 4, 1),
		Vector2(8, -16), Vector2(11 + lean * 0.7, -30), Vector2(5 + lean, -38), Vector2(-7 + lean * 0.7, -38), Vector2(-13 + lean * 0.3, -28), Vector2(-9, -14)])
	Art.cut(on, _moved(shape, p, left), body, rim, look.side)
	var flip := -1.0 if left else 1.0
	# arms: over the eyes in the light, stretched out in the dark, back before a blow
	var shoulder := p + Vector2(lean * 0.6 * flip, -31)
	var way := Vector2.from_angle(f.strike if windup or f.state == "strike" else f.face)
	var head := p + Vector2((lean + 4.0) * flip, -41 + absf(step) * 1.5)
	var skull := PackedVector2Array([Vector2(-7, -5), Vector2(-2, -10), Vector2(5, -9), Vector2(9, -3), Vector2(7, 3), Vector2(3, 7), Vector2(-3, 5)])
	var bone := (Art.BONE * 0.16).lerp(Art.BONE, look.level * 0.95)
	bone.a = 1.0
	var claws: Array[Vector2] = []
	if windup:
		claws = [shoulder - way * 16.0 + Vector2(0, -20), shoulder - way * 6.0 + Vector2(0, -28)]
	elif f.state == "strike" and f.t < 0.22:
		claws = [shoulder + way * 34.0 + Vector2(0, 8), shoulder + way * 28.0 + Vector2(0, 16)]
	elif f.lit:
		claws = [head + Vector2(6 * flip, -3), shoulder + Vector2(4 * flip, 22)]
	else:
		claws = [shoulder + way * 21.0 + Vector2(0, 3 + step * 4), shoulder + way * 17.0 + Vector2(0, 12 - step * 4)]
	on.draw_line(shoulder, claws[1], rim * 0.8, 5.0)
	Art.cut(on, _moved(skull, head, left), bone.lerp(Color.WHITE, struck(f, look)), rim, look.side * 0.6)
	if f.lit:
		on.draw_rect(Rect2(head.x + 2.0 * flip - 1.5, head.y - 3, 3, 4), Art.INK)
		on.draw_rect(Rect2(head.x + 6.0 * flip - 1.5, head.y - 3, 3, 4), Art.INK)
	else:
		_eyes(on, head + Vector2(3.5 * flip, -2), 3.0, 3.0, Art.RUST.lerp(Color(1, 0.75, 0.5), 0.9 if windup else 0.25))
	on.draw_line(shoulder, claws[0], body, 6.0)
	on.draw_line(shoulder + look.side * 0.7, claws[0] + look.side * 0.7, rim, 2.0)
	for claw in claws:
		for i in 3:
			on.draw_line(claw, claw + way.rotated((i - 1) * 0.5) * 8.0, bone, 2.0)


static func _shade(on: CanvasItem, p: Vector2, f: Foe, look: Look, time: float, rim: Color, body: Color) -> void:
	var solid := look.level
	var hover := sin(time * 4.0 + f.id) * 3.0
	var drift := (-f.vel * 0.05).limit_length(9.0)
	var top := p + Vector2(0, -44 + hover)
	var shape := PackedVector2Array()
	for i in 7:
		var u := i / 6.0
		shape.append(top + Vector2(lerpf(-13, 13, u), 40 + (6 if i % 2 == 0 else -7) + sin(time * 9.0 + i * 1.7) * 3.0) + drift)
	shape.append_array([top + Vector2(12, 18) + drift * 0.6, top + Vector2(9, 4), top + Vector2(3, -7), top + Vector2(-4, -8), top + Vector2(-10, 3), top + Vector2(-13, 18) + drift * 0.6])
	if solid > 0.05:
		Art.cut(on, shape, Color(body, 0.35 + 0.65 * solid), Color(rim, solid), look.side)
		for i in 3:
			var y := 12.0 + i * 8.0
			on.draw_line(top + Vector2(-6, y) + drift * 0.3, top + Vector2(5, y + 3) + drift * 0.3, Color(rim, 0.35 * solid), 1.5)
	else:
		on.draw_colored_polygon(shape, Color(0.10, 0.13, 0.18, 0.28))
	var angry := f.state == "windup" or f.state == "strike"
	var eye := top + Vector2.from_angle(f.face) * Vector2(4, 2) + Vector2(0, 4)
	if f.state != "spent" or fmod(time, 0.3) < 0.15:
		_eyes(on, eye, 4.5, 6.0 if angry else 3.6, Color.WHITE if angry else Art.COLD)


static func _warden(on: CanvasItem, p: Vector2, f: Foe, look: Look, time: float, rim: Color, body: Color) -> void:
	var stone := f.state == "stone" or (not f.awake or f.state == "peer") and f.lit
	var step := 0.0 if stone or f.vel == Vector2.ZERO else sin(time * 5.0 + f.id)
	var raise := 0.0
	if f.state == "windup":
		raise = minf(1.0, f.t / 0.55)
	elif f.state == "strike":
		raise = -1.0 if f.t < 0.5 else 0.0
	var fill := body.lerp(Color(0.40, 0.32, 0.25), look.level) if stone else body
	var legs := PackedVector2Array([Vector2(-19 - step * 3, 3), Vector2(-6 - step * 3, 4), Vector2(-3, -14), Vector2(4, -14), Vector2(7 + step * 3, 4), Vector2(20 + step * 3, 3), Vector2(17, -26), Vector2(-16, -26)])
	var chest := PackedVector2Array([Vector2(-18, -22), Vector2(18, -23), Vector2(27, -47), Vector2(17, -58), Vector2(-15, -59), Vector2(-27, -46)])
	var head := PackedVector2Array([Vector2(-9, -56), Vector2(9, -56), Vector2(11, -68), Vector2(3, -75), Vector2(-8, -72)])
	var bob := Vector2(0, absf(step) * -3.0)
	Art.cut(on, _moved(legs, p), fill, rim, look.side)
	for flip: float in [-1.0, 1.0]:
		var hand := p + Vector2(flip * (27 - raise * 9.0), -18 - raise * 62.0) + bob
		if raise < 0.0:
			hand = p + Vector2.from_angle(f.strike) * 40.0 + Vector2(flip * 12, -2)
		on.draw_line(p + Vector2(flip * 23, -46) + bob, hand, rim, 15.0)
		on.draw_line(p + Vector2(flip * 23, -46) + bob - look.side, hand - look.side, fill, 14.0)
		var fist := PackedVector2Array([Vector2(-12, -9), Vector2(9, -12), Vector2(13, 6), Vector2(-3, 12), Vector2(-13, 7)])
		on.draw_colored_polygon(_moved(fist, hand, false, 1.16), Art.INK)
		Art.cut(on, _moved(fist, hand), fill, rim, look.side)
	on.draw_colored_polygon(_moved(chest, p + bob + Vector2(0, 3), false, 1.05), Art.INK)
	Art.cut(on, _moved(chest, p + bob), fill, rim, look.side)
	on.draw_colored_polygon(_moved(head, p + bob + Vector2(0, 5), false, 1.04), Art.INK)
	Art.cut(on, _moved(head, p + bob), fill, rim, look.side)
	if stone and look.level > 0.1:
		# carved strokes on the side away from the light
		var flip := -1.0 if look.side.x > 0.0 else 1.0
		for i in 6:
			var y := -52.0 + i * 5.5
			var x := (25.0 - absf(i - 1.0) * 1.8) * flip
			on.draw_line(p + Vector2(x, y), p + Vector2(x - (17.0 - (i % 3) * 4.0) * flip, y + 3.0), Art.INK, 2.4)
			if i < 4:
				on.draw_line(p + Vector2(17.0 * flip, y + 32.0), p + Vector2(6.0 * flip, y + 34.0), Art.INK, 2.0)
	# cracks: black in stone, glowing when it walks. More of them the more it is broken.
	var glow := Art.INK if stone else Art.COLD.lerp(Color.WHITE, maxf(raise, 0.0))
	var hurt := 1.0 - float(f.hp) / f.max_hp
	var cracks := [[-12, -52, -4, -42, -9, -34, -2, -27], [13, -50, 6, -40, 12, -32], [2, -58, 5, -48, 0, -40], [-20, -44, -14, -38, -17, -30], [18, -28, 11, -24, 9, -12]]
	for i in 2 + int(ceilf(hurt * 3.0)):
		var line := PackedVector2Array()
		for j in range(0, cracks[i].size(), 2):
			line.append(p + bob + Vector2(cracks[i][j], cracks[i][j + 1]))
		if not stone:
			on.draw_polyline(line, Color(glow, 0.25), 8.0)
		on.draw_polyline(line, glow, 2.0 + hurt * 2.0)
	if stone:
		on.draw_line(p + Vector2(-5, -65), p + Vector2(6, -65), Art.INK, 3.0)
	else:
		_eyes(on, p + bob + Vector2(Vector2.from_angle(f.face).x * 3.0, -65), 4.0, 3.5, glow)


static func _snuffer(on: CanvasItem, p: Vector2, f: Foe, look: Look, time: float, rim: Color) -> void:
	var beat := absf(sin(time * 19.0 + f.id)) * (0.6 if f.state == "drink" else 1.0)
	var at := p + Vector2(0, -26 + sin(time * 5.0 + f.id) * 4.0)
	var pale := (Art.COLD * 0.42).lerp(Color(0.88, 0.85, 0.78), look.level)
	pale.a = 1.0
	for flip: float in [-1.0, 1.0]:
		var wing := PackedVector2Array([at, at + Vector2(flip * 9, -13 * beat - 3), at + Vector2(flip * 22, -17 * beat + 3), at + Vector2(flip * 17, 4 + 5 * (1 - beat)), at + Vector2(flip * 7, 9)])
		on.draw_colored_polygon(wing, pale.lerp(Color.WHITE, struck(f, look)))
		on.draw_circle(at + Vector2(flip * 13, -7 * beat + 1), 3.0, Art.INK)
	on.draw_line(at + Vector2(0, -7), at + Vector2(0, 10), Art.INK, 6.0)
	on.draw_line(at + Vector2(0, -7) + look.side * 0.5, at + Vector2(0, 8), rim * 0.8, 1.5)
	if f.state == "drink":
		Art.disc(on, at + Vector2(0, 6), 14.0 + sin(time * 20.0) * 3.0, Color(Art.EMBER, 0.9))
	_eyes(on, at + Vector2(0, -7), 2.0, 2.4, Art.COLD)


static func _drinker(on: CanvasItem, p: Vector2, f: Drinker, look: Look, time: float, rim: Color, body: Color) -> void:
	var sway := sin(time * 2.2) * 3.0
	var solid := look.level
	var open := f.open()
	var spread := 0.0
	var tilt := 0.0
	match f.state:
		"windup":
			spread = minf(1.0, f.t / 0.4)
		"gather":
			spread = -minf(1.0, f.t / 0.6)
		"aim":
			tilt = -8.0 * signf(cos(f.strike))
		"charge":
			tilt = 22.0 * signf(cos(f.strike))
		"reel":
			tilt = sin(time * 9.0) * 5.0
	var drift := -f.vel * 0.03
	var robe := PackedVector2Array()
	for i in 9:
		var u := i / 8.0
		robe.append(p + Vector2(lerpf(-36, 36, u), (7 if i % 2 == 0 else -5) + sin(time * 6.0 + i * 1.3) * 3.0) + drift)
	var t := Vector2(tilt, 0)
	robe.append_array([p + Vector2(27, -34) + t * 0.4, p + Vector2(30, -72) + t * 0.8, p + Vector2(17 + sway, -92) + t, p + Vector2(4 + sway, -118) + t * 1.2,
		p + Vector2(-13 + sway, -96) + t, p + Vector2(-30, -73) + t * 0.8, p + Vector2(-28, -34) + t * 0.4])
	var veil := maxf(solid, 0.22)
	Art.cut(on, robe, Color(body, 0.3 + 0.7 * solid), Color(rim, veil), look.side * 1.3)
	var chest := p + Vector2(0, -58) + t * 0.6
	var bone := (Art.COLD * 0.3).lerp(Art.BONE, solid)
	bone.a = veil
	# the heart, and the ribs that close over it
	if open:
		var pump := 0.8 + 0.2 * sin(time * 14.0)
		Art.disc(on, chest, 46.0 * pump, Color(1.0, 0.4, 0.1, 0.9))
		on.draw_circle(chest, 9.0 * pump, Art.GOLD)
	for i in 4:
		var y := -17.0 + i * 11.0
		for flip: float in [-1.0, 1.0]:
			var gap := 17.0 if open else 2.0
			on.draw_polyline(PackedVector2Array([chest + Vector2(flip * (24 + (5 if open else 0)), y - 7), chest + Vector2(flip * (20 + gap * 0.4), y + 2), chest + Vector2(flip * gap, y + 5)]), bone, 4.5)
	# arms like scythes
	var way := Vector2.from_angle(f.strike if f.state != "chase" else f.face)
	for flip: float in [-1.0, 1.0]:
		var shoulder := p + Vector2(flip * 27, -74) + t * 0.8
		var hand := shoulder + Vector2(flip * (15 + 34 * absf(spread)), 42 - 74 * maxf(spread, 0.0) - 30 * maxf(-spread, 0.0) + sin(time * 2.5 + flip) * 4.0)
		if f.state == "strike" and f.t < 0.25:
			hand = shoulder + way * 58.0 + Vector2(flip * 10, 24)
		var elbow := (shoulder + hand) * 0.5 + Vector2(flip * 13, -6)
		on.draw_polyline(PackedVector2Array([shoulder, elbow, hand]) , Color(rim, veil), 9.0)
		on.draw_polyline(PackedVector2Array([shoulder - look.side, elbow - look.side, hand - look.side]), Color(body, veil), 8.0)
		for i in 3:
			var claw := (hand - elbow).normalized().rotated((i - 1) * 0.45)
			on.draw_line(hand, hand + claw * 19.0, bone, 3.5)
	# hood and maw
	var head := p + Vector2(sway, -97) + t
	var gape := 1.0 if f.state == "drink" else (0.55 if f.state in ["windup", "aim", "gather", "charge"] else 0.2)
	on.draw_colored_polygon(PackedVector2Array([head + Vector2(-9, -5), head + Vector2(9, -5), head + Vector2(8, 5 + 10 * gape), head + Vector2(0, 10 + 13 * gape), head + Vector2(-8, 5 + 10 * gape)]),
		Color(1.0, 0.42, 0.1) if f.state == "drink" else Color(0, 0, 0, veil))
	for i in 4:
		var x := -6.0 + i * 4.0
		on.draw_line(head + Vector2(x, 0), head + Vector2(x, 4 + 3 * gape), Color(Art.BONE, 0.9), 2.0)
		on.draw_line(head + Vector2(x * 0.8, 8 + 11 * gape), head + Vector2(x * 0.8, 5 + 9 * gape), Color(Art.BONE, 0.9), 2.0)
	_eyes(on, head + Vector2(0, -8), 6.0, 5.0, Color(1.0, 0.45, 0.2) if solid > 0.3 else Art.COLD)
