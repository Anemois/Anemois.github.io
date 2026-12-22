class_name Bosses
extends RefCounted
# Draws the pair and the bell. p is where they stand, or what they hang over.


static func _at(points: Array, p: Vector2, flip := 1.0) -> PackedVector2Array:
	var out := PackedVector2Array()
	for i in range(0, points.size(), 2):
		out.append(p + Vector2(points[i] * flip, points[i + 1]))
	return out


# A tall hood of smoke with a dark moon behind it. Only the moon and the eyes show in the dark.
static func dusk(on: CanvasItem, p: Vector2, f: Twin, look: Look, time: float, rim: Color, body: Color) -> void:
	var solid := look.level
	var angry := f.state == "windup" or f.state == "strike"
	var lean := clampf(f.vel.x * 0.03, -16.0, 16.0)
	var top := p + Vector2(lean, -78 + sin(time * 3.0) * 4.0)
	var moon := (Art.COLD * 0.55).lerp(Color(0.95, 0.7, 0.45), solid)
	moon.a = 1.0
	on.draw_arc(top + Vector2(0, -2), 33.0, PI * 0.72, PI * 2.28, 30, moon, 5.0)
	on.draw_arc(top + Vector2(0, 3), 38.0, PI * 0.85, PI * 2.15, 30, Color(moon, 0.5), 2.0)
	var robe := PackedVector2Array()
	for i in 9:
		var u := i / 8.0
		# the ends of the hem stay calm, or the outline would cross itself in a lunge
		var tooth := 6.0 if i % 2 == 0 else (-3.0 if i in [1, 7] else -9.0)
		robe.append(p + Vector2(lerpf(-27, 27, u) - clampf(f.vel.x * 0.02, -7.0, 7.0), tooth + sin(time * 7.0 + i * 1.7) * 4.0 * sin(u * PI)))
	robe.append_array(_at([22, -42, 15, -76, 5, -98, -5, -97, -15, -74, -22, -40], p + Vector2(lean * 0.7, 0)))
	if solid > 0.05:
		Art.cut(on, robe, Color(body, 0.3 + 0.7 * solid), Color(rim, solid), look.side * 1.2)
		for i in 5:
			on.draw_line(p + Vector2(-11 + lean * 0.5, -20.0 - i * 10.0), p + Vector2(9 + lean * 0.5, -16.0 - i * 10.0), Color(rim, 0.4 * solid), 2.0)
	else:
		on.draw_colored_polygon(robe, Color(0.10, 0.13, 0.18, 0.5))
	if f.state == "spent" and f.lit:
		Art.disc(on, p + Vector2(0, -52), 34.0 + 5.0 * sin(time * 16.0), Color(1.0, 0.5, 0.15, 0.8))
	Figures._eyes(on, top + Vector2(0, 4) + Vector2.from_angle(f.face) * Vector2(5, 2), 6.0, 7.5 if angry else 5.0, Color.WHITE if angry else Art.COLD)


# A stone figure with a sun of mirrors. In light it shines and nothing marks it; in the dark its cracks show.
static func glare(on: CanvasItem, p: Vector2, f: Twin, look: Look, time: float, rim: Color, body: Color) -> void:
	var lit := look.level
	var step := sin(time * 6.0) * (1.0 if f.vel.length() > 5.0 else 0.0)
	var raise := minf(1.0, f.t / 0.6) if f.state == "windup" else (-1.0 if f.state == "strike" and f.t < 0.4 else 0.0)
	var stone := body.lerp(Color(0.86, 0.70, 0.48), lit * 0.75)
	var head := p + Vector2(0, -84 + absf(step) * -3.0)
	for i in 12:
		var way := Vector2.from_angle(i * TAU / 12.0 + time * (0.25 + 1.2 * lit))
		var far := 40.0 if i % 2 == 0 else 31.0
		on.draw_line(head + way * 19.0, head + way * far, (Art.COLD * 0.35).lerp(Art.GOLD, lit), 4.0)
	if lit > 0.1:
		Art.disc(on, head, 78.0, Color(1.0, 0.8, 0.45, 0.5 * lit))
	Art.cut(on, _at([-19 - step * 3, 3, -5 - step * 3, 4, -3, -20, 4, -20, 6 + step * 3, 4, 20 + step * 3, 3, 15, -42, 23, -62, 11, -72, -11, -72, -23, -62, -15, -42], p), stone, rim, look.side)
	for flip: float in [-1.0, 1.0]:
		var hand := p + Vector2(flip * (29 - raise * 10.0), -30 - maxf(raise, 0.0) * 68.0)
		if raise < 0.0:
			hand = p + Vector2.from_angle(f.strike) * 46.0 + Vector2(flip * 10, -4)
		on.draw_line(p + Vector2(flip * 20, -61), hand, rim, 11.0)
		on.draw_line(p + Vector2(flip * 20, -61) - look.side, hand - look.side, stone, 10.0)
		Art.cut(on, _at([-10, -8, 8, -10, 12, 5, -3, 11, -12, 6], hand), stone, rim, look.side)
	Art.cut(on, _at([-15, -6, -9, -17, 9, -17, 15, -6, 11, 11, 0, 17, -11, 11], head), stone, rim, look.side)
	# a blank mirror for a face
	on.draw_colored_polygon(_at([-8, -4, 0, -11, 8, -4, 5, 8, -5, 8], head), Color(0.5, 0.6, 0.7).lerp(Color(1.0, 0.96, 0.85), lit))
	if lit < 0.5:
		var glow := Art.COLD.lerp(Color.WHITE, 0.4 + 0.4 * sin(time * 9.0))
		for crack: Array in [[-10, -62, -2, -50, -8, -40, 1, -28], [10, -58, 4, -46, 9, -36], [-13, -20, -8, -10, -11, -2]]:
			on.draw_polyline(_at(crack, p), Color(glow, 0.3), 9.0)
			on.draw_polyline(_at(crack, p), glow, 3.0)


# It hangs on chains out of the dark, over the ring of cracks it has beaten into the floor.
static func bell(on: CanvasItem, p: Vector2, f: Bell, look: Look, time: float, rim: Color, body: Color) -> void:
	var open := f.state == "open"
	var swing := sin(time * 1.6) * 3.0
	if f.state == "toll":
		swing = sin(f.t * 13.0) * 16.0
	elif f.state == "slam":
		swing = 0.0
	var lift := -30.0
	if f.state == "slam":
		lift = -30.0 - 46.0 * minf(1.0, f.t / 0.7)
	elif f.state == "strike":
		lift = -4.0
	elif open:
		lift = -14.0
	var at := p + Vector2(swing, lift)
	for flip: float in [-1.0, 1.0]:
		for i in 9:
			on.draw_arc(at + Vector2(flip * 12.0 - swing * i * 0.10, -104.0 - i * 15.0), 5.5, 0.0, TAU, 8, Color(rim * 0.8, 1.0 - i * 0.11), 2.5)
	var iron := body.lerp(Color(0.20, 0.24, 0.28), 0.6)
	var edge := rim.lerp(Art.COLD, 0.25)
	var part := 13.0 + 2.0 * sin(time * 15.0) if open else 0.0
	if open:
		Art.disc(on, at + Vector2(0, -46), 82.0, Color(1.0, 0.45, 0.12, 0.95))
		on.draw_colored_polygon(_at([0, -78, 11, -52, 6, -22, -6, -22, -11, -52], at), Art.GOLD)
	for flip: float in [-1.0, 1.0]:
		var half := at + Vector2(part * flip, 0)
		Art.cut(on, _at([0, -102, 14, -98, 24, -80, 28, -48, 38, -20, 47, -6, 45, 3, 0, 5, 5, -20, -3, -44, 4, -70], half, flip), iron if f.flash <= 0.05 else Color.WHITE, edge, look.side * 1.3)
		on.draw_polyline(_at([4, -14, 36, -18], half, flip), edge * 0.8, 3.0)
		on.draw_polyline(_at([4, -80, 23, -80], half, flip), edge * 0.7, 2.5)
		for i in 4:
			on.draw_line(half + Vector2(flip * (24.0 + i * 2.5), -66.0 + i * 11.0), half + Vector2(flip * (11.0 + i * 3), -63.0 + i * 11.0), Color(edge, 0.55), 2.0)
	if not open:
		Figures._eyes(on, at + Vector2(0, -52), 11.0, 6.0, Art.COLD)
		on.draw_circle(at + Vector2(-swing * 0.8, 9), 8.0, Art.INK)
		on.draw_arc(at + Vector2(-swing * 0.8, 9), 8.0, 0.0, TAU, 14, edge, 2.0)


# A candle on an iron stand, taller than a hero.
static func candle(on: CanvasItem, p: Vector2, left: float, full: float, how: Look, time: float) -> void:
	var rim := how.rim()
	var body := how.body(Color(0.34, 0.2, 0.13))
	Art.cut(on, _at([-12, 6, 12, 6, 3, -4, 3, -26, 11, -31, -11, -31, -3, -26, -3, -4], p), body, rim, how.side)
	var tall := 10.0 + 15.0 * (left / full if left > 0.0 else 1.0)
	var wax := (Art.BONE * 0.3).lerp(Art.BONE, how.level)
	wax.a = 1.0
	on.draw_rect(Rect2(p.x - 6, p.y - 31 - tall, 12, tall), wax)
	on.draw_rect(Rect2(p.x + 2, p.y - 31 - tall, 4, tall), wax * Color(0.6, 0.55, 0.5))
	if left > 0.0:
		var weak := 1.0 if left > 4.0 else 0.65 + 0.35 * sin(time * 16.0)
		Art.disc(on, p + Vector2(0, -40 - tall), 58.0 * weak, Color(1.0, 0.52, 0.16, 0.55))
		Art.fire(on, p + Vector2(0, -30 - tall), 20.0 * weak, time + p.x)
	else:
		on.draw_line(p + Vector2(0, -31 - tall), p + Vector2(1, -36 - tall), Art.INK, 2.5)
