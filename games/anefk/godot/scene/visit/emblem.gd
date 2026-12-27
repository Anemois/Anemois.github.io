class_name Emblem
## The shapes of who comes by, one for each thing the hand does with them, worn in the shape and colour of a species. The same ones are
## used large in the water and small in the interface, so that one is known by the other.


## The species whose shape the nth part wears. dress: 1 the first of the place, 2 the second, 3 both by turns.
static func kind_of(where: int, dress: int, n: int) -> int:
	return where * Balance.PER_PLACE + (0 if dress == 1 else (1 if dress == 2 else n % 2))


static func hue(where: int, dress: int, n := 0) -> Color:
	return Looks.HUES[kind_of(where, dress, n)]


static func star(points: int, inner: float) -> PackedVector2Array:
	var line := PackedVector2Array()
	for i in points * 2:
		line.append(Vector2.from_angle(PI * i / points - PI * 0.5) * (1.0 if i % 2 == 0 else inner))
	return line


static func bell() -> PackedVector2Array:
	var line := PackedVector2Array()
	for i in 13:
		var a := PI + PI * i / 12.0
		line.append(Vector2(cos(a), sin(a) * 0.95 + 0.15))
	for i in range(1, 12):
		line.append(Vector2(1.0 - i / 6.0, 0.15 + 0.20 * absf(sin(PI * i / 4.0))))
	return line


static func ray() -> PackedVector2Array:
	return PackedVector2Array([Vector2(0, -0.72), Vector2(0.30, -0.46), Vector2(0.78, -0.12), Vector2(1.12, 0.22), Vector2(0.52, 0.20), Vector2(0.20, 0.52),
		Vector2(0, 0.60), Vector2(-0.20, 0.52), Vector2(-0.52, 0.20), Vector2(-1.12, 0.22), Vector2(-0.78, -0.12), Vector2(-0.30, -0.46)])


## One species as a plain shape. wide: half its width. beat moves what hangs from it.
static func motif(on: CanvasItem, kind: int, at: Vector2, wide: float, turn: float, color: Color, beat := 0.0) -> void:
	var move := Transform2D(turn, Vector2.ONE * wide, 0.0, at)
	var light := Color(color.lerp(Color.WHITE, 0.55), color.a * 0.8)
	match kind:
		2:
			for n in 3:
				var line := PackedVector2Array()
				for i in 6:
					line.append(move * Vector2((n - 1) * 0.52 + 0.13 * sin(i * 1.3 + beat + n), 0.2 + i * 0.24))
				on.draw_polyline(line, Color(color, color.a * 0.7), maxf(1.2, wide * 0.09), true)
			on.draw_colored_polygon(move * bell(), color)
			on.draw_arc(move * Vector2(0, 0.10), wide * 0.62, turn + PI * 1.12, turn + PI * 1.75, 10, light, maxf(1.2, wide * 0.12), true)
		3:
			on.draw_colored_polygon(move * star(5, 0.50), color)
			on.draw_colored_polygon(move * (Transform2D(0.0, Vector2.ONE * 0.52, 0.0, Vector2.ZERO) * star(5, 0.50)), light)
		4:
			var line := PackedVector2Array()
			for i in 12:
				var t := i / 11.0
				line.append(move * Vector2(-1.05 + 2.1 * t, 0.42 * sin(t * 6.6 + beat)))
			on.draw_polyline(line, color, maxf(2.0, wide * 0.34), true)
			on.draw_polyline(line, light, maxf(1.0, wide * 0.10), true)
			on.draw_circle(line[-1], wide * 0.25, color, true, -1.0, true)
		5:
			on.draw_line(move * Vector2(0, 0.5), move * Vector2(0.16 * sin(beat), 1.35), Color(color, color.a * 0.8), maxf(1.2, wide * 0.08), true)
			on.draw_colored_polygon(move * ray(), color)
			on.draw_line(move * Vector2(0, -0.45), move * Vector2(0, 0.35), light, maxf(1.0, wide * 0.10), true)
		_:
			on.draw_circle(at, wide * 0.8, color, true, -1.0, true)


## A small part of a sign: a star, a wing or a round light.
static func bead(on: CanvasItem, kind: int, at: Vector2, wide: float, color: Color) -> void:
	if kind == 3:
		on.draw_colored_polygon(Transform2D(0.2, Vector2.ONE * wide * 1.35, 0.0, at) * star(5, 0.48), color)
	elif kind == 5:
		on.draw_colored_polygon(PackedVector2Array([at + Vector2(0, -wide * 1.2), at + Vector2(wide * 1.3, 0), at + Vector2(0, wide * 1.2), at + Vector2(-wide * 1.3, 0)]), color)
	else:
		on.draw_circle(at, wide, color, true, -1.0, true)


## The whole of a visitor as a sign. wide: half its width. kinds and hues: what its parts wear by turns.
static func shape(on: CanvasItem, way: Visits.Way, kinds: Array[int], hues: Array[Color], at: Vector2, wide: float, alpha: float, beat := 0.0) -> void:
	var tone := func(n: int) -> Color: return Color(hues[n % hues.size()], alpha)
	var fit := func(n: int) -> int: return kinds[n % kinds.size()]
	match way:
		Visits.Way.STAY:
			motif(on, fit.call(0), at - Vector2(0, wide * 0.15), wide * 0.86, 0.0, tone.call(0), beat)
			if kinds.size() > 1:
				bead(on, fit.call(1), at + Vector2(wide * 0.72, wide * 0.62), wide * 0.24, tone.call(1))
		Visits.Way.DRAW:
			var line := PackedVector2Array()
			for one: Vector2 in [Vector2(-0.95, 0.55), Vector2(-0.45, -0.25), Vector2(0.05, 0.30), Vector2(0.45, -0.50), Vector2(0.98, -0.15)]:
				line.append(at + one * wide)
			on.draw_polyline(line, Color(hues[0], alpha * 0.75), maxf(1.4, wide * 0.09), true)
			for n in line.size():
				bead(on, fit.call(n), line[n], wide * (0.27 if n % 2 else 0.20), tone.call(n))
		Visits.Way.HOLD:
			for n in 3:
				var spot: Vector2 = at + [Vector2(-0.58, 0.22), Vector2(0.0, 0.52), Vector2(0.58, 0.10)][n] * wide
				on.draw_line(at + Vector2(0, -wide * 0.95), spot, Color(hues[0], alpha * 0.7), maxf(1.4, wide * 0.09), true)
				on.draw_circle(spot, wide * 0.37, tone.call(n), true, -1.0, true)
				bead(on, fit.call(n), spot, wide * 0.15, Color(Color.WHITE, alpha * 0.85))
		Visits.Way.TAP:
			for n in 4:
				var spot: Vector2 = at + [Vector2(-0.38, 0.30), Vector2(0.45, -0.05), Vector2(-0.22, -0.62), Vector2(0.38, 0.74)][n] * wide
				var big: float = [0.46, 0.40, 0.26, 0.22][n] * wide
				on.draw_circle(spot, big, Color(hues[n % hues.size()], alpha * 0.30), true, -1.0, true)
				on.draw_arc(spot, big, 0.0, TAU, 20, tone.call(n), maxf(1.3, wide * 0.08), true)
				if n < 2:
					bead(on, fit.call(n), spot, wide * 0.17, tone.call(n))
		Visits.Way.CIRCLE:
			on.draw_arc(at, wide * 0.76, 0.0, TAU, 32, Color(hues[0], alpha * 0.40), maxf(1.0, wide * 0.05), true)
			for n in 8:
				bead(on, fit.call(n), at + Vector2.from_angle(TAU * n / 8.0 + beat * 0.3) * wide * 0.76, wide * (0.22 if n % 2 else 0.15), tone.call(n))


## The sign of who this is, dressed.
static func visitor(on: CanvasItem, where: int, call: int, dress: int, at: Vector2, wide: float, alpha: float, beat := 0.0) -> void:
	var home := Visits.home(where, call)
	var kinds: Array[int] = []
	var hues: Array[Color] = []
	for n in 2 if dress == 3 else 1:
		kinds.append(kind_of(home, dress, n))
		hues.append(hue(home, dress, n).lerp(Color.WHITE, 0.12))
	shape(on, Visits.info(where, call).way, kinds, hues, at, wide, alpha, beat)


## The same for what wakes in the Pool.
static func stir(on: CanvasItem, which: int, at: Vector2, wide: float, alpha: float, beat := 0.0) -> void:
	const WAYS: Array[int] = [Visits.Way.HOLD, Visits.Way.TAP, Visits.Way.DRAW, Visits.Way.CIRCLE, Visits.Way.STAY]
	var kinds: Array[int] = [2 if which == Stirs.JELLY else (3 if which == Stirs.STAR else -1)]
	var hues: Array[Color] = [StirsShow.HUES[which]]
	shape(on, WAYS[which], kinds, hues, at, wide, alpha, beat)


## A sign in its round window, with how near it is drawn around it. lit: this is the one that is coming.
static func window(on: CanvasItem, where: int, call: int, dress: int, at: Vector2, wide: float, near: float, lit: float, alpha: float, met := true) -> void:
	var tone := hue(Visits.home(where, call), dress).lerp(Color.WHITE, 0.2)
	if lit > 0.0:
		on.draw_texture_rect(Textures.glow, Rect2(at - Vector2.ONE * wide * 2.1, Vector2.ONE * wide * 4.2), false, Color(tone, 0.55 * lit * alpha))
	on.draw_circle(at, wide, Color(Color(0.02, 0.06, 0.08).lerp(tone, 0.10 * lit), 0.88 * alpha), true, -1.0, true)
	visitor(on, where, call, dress, at, wide * 0.62, alpha * (1.0 if met or lit > 0.5 else 0.62), Time.get_ticks_msec() * 0.002)
	on.draw_arc(at, wide, 0.0, TAU, 36, Color(tone, (0.25 + 0.25 * lit) * alpha), 1.4, true)
	if near > 0.0:
		on.draw_arc(at, wide, -PI * 0.5, -PI * 0.5 + TAU * minf(near, 1.0), 36, Color(tone, alpha), 3.0, true)
