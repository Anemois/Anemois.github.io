class_name Atlas
extends RefCounted
## One texture with every small thing on the field in it, so that they all draw in one batch.
## Positions are in units (1 unit = 1 pixel at 1280x720).

const SIZE := Vector2i(512, 600)
## name: [area in the atlas, the point in it that sits on the given position]
static var parts := {}

var texture: Texture2D


static func _static_init() -> void:
	for i in 5:
		parts["plain%d" % (i + 1)] = [Rect2(i * 56, 0, 56, 72), Vector2(28, 26)]
	parts["swift"] = [Rect2(280, 0, 64, 72), Vector2(32, 28)]
	parts["frost"] = [Rect2(344, 0, 56, 72), Vector2(28, 26)]
	parts["plate"] = [Rect2(400, 0, 56, 72), Vector2(28, 26)]
	parts["airship"] = [Rect2(0, 74, 216, 112), Vector2(112, 46)]
	parts["mooring"] = [Rect2(218, 74, 72, 62), Vector2(36, 24)]
	parts["whirl"] = [Rect2(292, 74, 112, 112), Vector2(56, 56)]
	parts["glow"] = [Rect2(406, 74, 96, 96), Vector2(48, 48)]
	var at := 0
	for kind in Tuning.TOWER_ORDER:
		for look in 7:
			# look 0: no path yet, 1-3: path A, 4-6: path B
			var turned := kind != "lantern"
			parts["%s%d" % [kind, look]] = [Rect2((at % 7) * 72, 190 + (at / 7) * 80, 70, 78), Vector2(32, 39) if turned else Vector2(35, 58)]
			at += 1
	parts["ring"] = [Rect2(0, 514, 64, 64), Vector2(32, 32)]
	parts["dot"] = [Rect2(66, 514, 20, 20), Vector2(10, 10)]
	parts["scrap"] = [Rect2(88, 514, 18, 14), Vector2(9, 7)]
	parts["spark"] = [Rect2(108, 514, 24, 24), Vector2(12, 12)]
	parts["dart"] = [Rect2(134, 514, 44, 14), Vector2(34, 7)]
	parts["lance"] = [Rect2(180, 514, 84, 20), Vector2(70, 10)]
	parts["flake"] = [Rect2(266, 514, 20, 20), Vector2(10, 10)]
	parts["air"] = [Rect2(288, 514, 60, 24), Vector2(30, 12)]
	parts["coin"] = [Rect2(350, 514, 24, 24), Vector2(12, 12)]
	parts["shell"] = [Rect2(402, 514, 28, 28), Vector2(14, 14)]
	parts["puff"] = [Rect2(434, 516, 72, 72), Vector2(36, 36)]
	parts["lamp"] = [Rect2(376, 514, 24, 24), Vector2(12, 12)]


func _init(baked: Texture2D) -> void:
	texture = baked


func put(canvas: CanvasItem, part: String, at: Vector2, tint := Color.WHITE, size := Vector2.ONE, turn := 0.0) -> void:
	var entry: Array = parts[part]
	var area: Rect2 = entry[0]
	canvas.draw_set_transform(at, turn, size)
	canvas.draw_texture_rect_region(texture, Rect2(-entry[1], area.size), Rect2(area.position * Bake.KEEP, area.size * Bake.KEEP), tint)


static func tower_part(kind: String, path: int, level: int) -> String:
	return "%s%d" % [kind, 0 if path < 0 else path * 3 + level]


## Draws the atlas itself (once, at startup).
class Painter extends Node2D:

	func _draw() -> void:
		for i in 5:
			_at("plain%d" % (i + 1))
			_balloon(i + 1)
		_at("frost")
		_frost()
		_at("plate")
		_plate()
		_at("swift")
		_swift()
		_at("airship")
		_airship()
		_at("mooring")
		_mooring()
		_at("whirl")
		_whirl()
		for look in 7:
			var path := -1 if look == 0 else (look - 1) / 3
			var level := 0 if look == 0 else (look - 1) % 3 + 1
			_at("needler%d" % look)
			_needler(path, level)
			_at("bellows%d" % look)
			_bellows(path, level)
			_at("lantern%d" % look)
			_lantern(path, level)
			_at("mortar%d" % look)
			_mortar(path, level)
		_effects()


	func _at(part: String) -> void:
		var entry: Array = Atlas.parts[part]
		draw_set_transform(entry[0].position + entry[1])


	# ------------------------------------------------ helpers

	func _shape(points: PackedVector2Array, fill: Color, edge := Look.INK, width := 1.6) -> void:
		draw_colored_polygon(points, fill)
		if width > 0.0:
			var closed := points.duplicate()
			closed.append(points[0])
			closed.append(points[1])
			draw_polyline(closed, edge, width)


	func _oval(center: Vector2, radius: Vector2, steps := 40) -> PackedVector2Array:
		var points := PackedVector2Array()
		for i in steps:
			points.append(center + Vector2.from_angle(TAU * i / steps) * radius)
		return points


	## An oval shaded from light (upper left) to dark (lower right).
	func _ball(center: Vector2, radius: Vector2, color: Color, edge := Look.INK, width := 1.6) -> void:
		var points := _oval(center, radius)
		var colors := PackedColorArray()
		for p in points:
			var lit := ((p - center) / radius).dot(Vector2(-0.5, -0.8)) * 0.5
			colors.append(color.lightened(lit * 0.6) if lit > 0 else color.darkened(-lit * 0.9))
		draw_polygon(points, colors)
		if width > 0.0:
			points.append(points[0])
			points.append(points[1])
			draw_polyline(points, edge, width)


	func _box(area: Rect2, color: Color, width := 1.4) -> void:
		draw_rect(area.grow(width * 0.7), Look.INK)
		var a := area.position
		var b := area.end
		draw_polygon([a, Vector2(b.x, a.y), b, Vector2(a.x, b.y)],
			[color.lightened(0.18), color.lightened(0.1), color.darkened(0.25), color.darkened(0.15)])


	# ------------------------------------------------ balloons

	## Half the width of the envelope at height y: a circle that runs out into a neck.
	func _half(y: float) -> float:
		return sqrt(maxf(0.0, 361.0 - y * y)) if y < 10.0 else 16.16 - 0.62 * (y - 10.0)


	func _envelope(grow := 0.0) -> PackedVector2Array:
		var right := PackedVector2Array()
		var left := PackedVector2Array()
		for i in 33:
			var y := lerpf(-19.0, 25.0, i / 32.0)
			right.append(Vector2(_half(y) + grow, y))
			left.append(Vector2(-_half(y) - grow, y))
		left.reverse()
		right.append_array(left)
		return right


	func _balloon(layer: int) -> void:
		var base := Tuning.LAYER_COLOR[layer]
		var second: Color = [Color(), Color("f7a969"), Color("ffe9bf"), Color("ffd9b0"), Color("d9f0dc"), Color("e58fb4")][layer]
		# ropes, basket and the burner's light
		draw_line(Vector2(-5, 25), Vector2(-4, 34), Look.INK, 1.3)
		draw_line(Vector2(5, 25), Vector2(4, 34), Look.INK, 1.3)
		_box(Rect2(-5, 33.5, 10, 7), Look.WOOD_LIGHT)
		draw_colored_polygon(_envelope(1.7), Look.INK)
		const GORES := 6
		const PARTS := 5
		const ROWS := 30
		for gore in GORES:
			# patterns: stripes, or a band around the middle
			for part in PARTS:
				var u1 := sin(((gore * PARTS + part) / float(GORES * PARTS) - 0.5) * PI)
				var u2 := sin(((gore * PARTS + part + 1) / float(GORES * PARTS) - 0.5) * PI)
				for row in ROWS:
					var y1 := lerpf(-18.9, 25.0, row / float(ROWS))
					var y2 := lerpf(-18.9, 25.0, (row + 1) / float(ROWS))
					var striped := gore % 2 == 0
					if layer == 1:
						striped = row >= 11 and row <= 14
					elif layer == 3:
						striped = row >= 9 and row <= 16 and (gore + (1 if row > 12 else 0)) % 2 == 0
					elif layer == 5:
						striped = gore % 2 == 0 and row > 3 and row < 22
					var color := second if striped else base
					draw_primitive(
						[Vector2(u1 * _half(y1), y1), Vector2(u2 * _half(y1), y1), Vector2(u2 * _half(y2), y2), Vector2(u1 * _half(y2), y2)],
						[_lit(color, u1, y1), _lit(color, u2, y1), _lit(color, u2, y2), _lit(color, u1, y2)], [])
		for gore in range(1, GORES):
			var seam := PackedVector2Array()
			var u := sin((gore / float(GORES) - 0.5) * PI)
			for i in 20:
				var y := lerpf(-18.9, 25.0, i / 19.0)
				seam.append(Vector2(u * _half(y), y))
			draw_polyline(seam, Color(Look.INK, 0.28), 0.7)
		# the shine
		draw_colored_polygon(_oval(Vector2(-8, -9.5), Vector2(3.4, 5.2)), Color(1, 1, 1, 0.5))
		draw_colored_polygon(_oval(Vector2(0, 26), Vector2(4.5, 1.8)), Color("ffd27a"))


	func _lit(color: Color, u: float, y: float) -> Color:
		var normal := Vector3(u, clampf(y / 21.0, -1, 0.75), sqrt(maxf(0.0, 1.0 - u * u)) * 0.8).normalized()
		var light := normal.dot(Vector3(-0.5, -0.62, 0.6))
		var warm := maxf(0.0, normal.dot(Vector3(0.75, 0.6, 0.1))) * 0.35
		var result := color.lightened(light * 0.22) if light > 0.4 else color.darkened((0.4 - light) * 0.55)
		return result.lerp(Color("ff9a6b"), warm)


	func _frost() -> void:
		draw_colored_polygon(_envelope(2.4), Color(Look.ICE, 0.5))
		for spike: Array in [[-10, 12, 9], [-3, 18, 13], [5, 17, 10], [11, 11, 8]]:
			draw_colored_polygon([Vector2(spike[0] - 3, spike[1]), Vector2(spike[0] + 3, spike[1]), Vector2(spike[0], spike[1] + spike[2])], Color("effcff"))
		for spot: Vector2 in [Vector2(-7, -8), Vector2(6, -2), Vector2(-2, 6)]:
			for i in 3:
				var way := Vector2.from_angle(PI * i / 3.0) * 4.5
				draw_line(spot - way, spot + way, Color(1, 1, 1, 0.9), 1.1)


	func _plate() -> void:
		# riveted bands around the envelope
		for band: Array in [[-13.0, -4.0], [0.0, 10.0]]:
			var points := PackedVector2Array()
			for i in 9:
				var y := lerpf(band[0], band[1], i / 8.0)
				points.append(Vector2(_half(y) + 2.2, y + 2))
			for i in 13:
				var x := lerpf(1, -1, i / 12.0)
				points.append(Vector2(x * (_half(band[1]) + 2.2), band[1] + 2 + 3.2 * sqrt(maxf(0, 1 - x * x))))
			for i in 9:
				var y := lerpf(band[1], band[0], i / 8.0)
				points.append(Vector2(-_half(y) - 2.2, y + 2))
			for i in 13:
				var x := lerpf(-1, 1, i / 12.0)
				points.append(Vector2(x * (_half(band[0]) + 2.2), band[0] + 2 + 3.2 * sqrt(maxf(0, 1 - x * x))))
			var colors := PackedColorArray()
			for p in points:
				colors.append(Color("8f93ad").lightened(clampf((-p.x - p.y) / 60.0 + 0.2, 0, 0.6)).darkened(clampf((p.x + p.y) / 70.0, 0, 0.4)))
			draw_polygon(points, colors)
			points.append(points[0])
			draw_polyline(points, Look.INK, 1.5)
			for i in 5:
				var x := (i - 2) * 0.42
				var y: float = (band[0] + band[1]) / 2 + 2
				draw_circle(Vector2(sin(x * 1.3) * _half(y) * 1.05, y + 3.0 * cos(x * 1.3)), 1.3, Look.INK)
				draw_circle(Vector2(sin(x * 1.3) * _half(y) * 1.05 - 0.3, y - 0.4 + 3.0 * cos(x * 1.3)), 0.8, Color("e8eaf8"))


	## A small paper lantern with streamers, pale so that it can be tinted with its layer's colour.
	func _swift() -> void:
		for i in 2:
			var streamer := PackedVector2Array()
			for k in 12:
				streamer.append(Vector2(-4 - k * 2.2, -17 + i * 3.5 + k * 0.5 * i + sin(k * 0.75 + i * 1.4) * 2.4))
			draw_polyline(streamer, Look.INK, 4.4)
			draw_polyline(streamer, Color("ffd9c9") if i else Color("fff3e6"), 2.4)
		draw_line(Vector2(0, 16), Vector2(0, 27), Look.INK, 2.4)
		_shape([Vector2(-2.5, 25), Vector2(2.5, 25), Vector2(4.5, 38), Vector2(-4.5, 38)], Color("ffd9c9"), Look.INK, 1.2)
		_ball(Vector2.ZERO, Vector2(15, 15.5), Color("fff3e6"))
		for i in range(-2, 3):
			var y := i * 5.4
			var half := 14.6 * sqrt(1.0 - pow(y / 15.5, 2))
			var rib := PackedVector2Array()
			for k in 15:
				var a := PI * k / 14.0
				rib.append(Vector2(cos(a) * half, y + sin(a) * 2.2))
			draw_polyline(rib, Color(Look.INK, 0.38), 1.0)
		draw_colored_polygon(_oval(Vector2(-5.5, -6), Vector2(3.0, 4.4)), Color(1, 1, 1, 0.8))
		_box(Rect2(-7, -18, 14, 4), Look.BRASS)
		_box(Rect2(-7, 14, 14, 4), Look.BRASS)


	func _airship() -> void:
		for side: float in [-1.0, 1.0]:
			_shape([Vector2(-62, side * 10), Vector2(-104, side * 40), Vector2(-108, side * 12), Vector2(-88, 0)], Color("c04f6c"))
		# gondola with lit windows
		for x: float in [-26.0, 26.0]:
			draw_line(Vector2(x, 28), Vector2(x * 0.8, 46), Look.INK, 2)
		_shape([Vector2(-34, 44), Vector2(36, 44), Vector2(27, 60), Vector2(-24, 60)], Look.WOOD)
		for i in 4:
			draw_circle(Vector2(-18 + i * 13, 51), 3.4, Look.INK)
			draw_circle(Vector2(-18 + i * 13, 51), 2.5, Color("ffd98a"))
		draw_colored_polygon(_oval(Vector2.ZERO, Vector2(98, 37), 80), Look.INK)
		const BANDS := 8
		for band in BANDS:
			for part in 5:
				var v1 := sin(((band * 5 + part) / 40.0 - 0.5) * PI)
				var v2 := sin(((band * 5 + part + 1) / 40.0 - 0.5) * PI)
				for i in 48:
					var x1 := -96.0 + 4.0 * i
					var x2 := x1 + 4.0
					var h1 := 35.0 * sqrt(maxf(0, 1 - pow(x1 / 96.0, 2)))
					var h2 := 35.0 * sqrt(maxf(0, 1 - pow(x2 / 96.0, 2)))
					var color := Color("5d3b86") if band % 2 else Color("f1a27c")
					if i < 5 or i > 42:
						color = Color("e3a857")
					var colors := PackedColorArray()
					for corner: Vector2 in [Vector2(x1, v1), Vector2(x2, v1), Vector2(x2, v2), Vector2(x1, v2)]:
						var light: float = -corner.y * 0.7 - corner.x / 96.0 * 0.3
						colors.append(color.lightened(light * 0.4) if light > 0 else color.darkened(-light * 0.6))
					draw_primitive([Vector2(x1, v1 * h1), Vector2(x2, v1 * h2), Vector2(x2, v2 * h2), Vector2(x1, v2 * h1)], colors, [])
		draw_colored_polygon(_oval(Vector2(-24, -20), Vector2(40, 5)), Color(1, 1, 1, 0.35))
		_shape([Vector2(-70, -3), Vector2(-112, -4), Vector2(-112, 4), Vector2(-70, 3)], Color("c04f6c"))


	# ------------------------------------------------ towers

	## The little floating island every tower stands on.
	func _mooring() -> void:
		_shape([Vector2(-25, 2), Vector2(25, 2), Vector2(17, 13), Vector2(8, 18), Vector2(2, 31), Vector2(-5, 19), Vector2(-17, 14)], Color("4d3560"))
		draw_colored_polygon([Vector2(-25, 2), Vector2(4, 2), Vector2(-1, 29), Vector2(-5, 19), Vector2(-17, 14)], Color("65477a"))
		_ball(Vector2(0, 0), Vector2(27, 11), Color("b98264"))
		draw_arc(Vector2(0, 0), 20.0, 0, TAU, 40, Color(Look.INK, 0.0))
		var inner := _oval(Vector2(0, -0.6), Vector2(20, 7.6))
		inner.append(inner[0])
		draw_polyline(inner, Color(Look.INK, 0.35), 1.0)


	## Points right; it is turned to its aim.
	func _needler(path: int, level: int) -> void:
		var thick := 3.4 + (0.9 * level if path == 0 else 0.0)
		var wide := 19.0 + (3.0 * level if path == 0 else 0.0)
		var metal := Look.BRASS if path != 0 else Color("cfd8ee")
		if path == 1 and level == 3:
			# a ring of barrels
			for i in 8:
				var way := Vector2.from_angle(TAU * i / 8)
				draw_line(way * 6, way * 27, Look.INK, 7)
				draw_line(way * 6, way * 26, Look.WOOD_LIGHT, 4)
				draw_line(way * 22, way * 27, Look.BRASS, 5)
			_ball(Vector2.ZERO, Vector2(15, 15), Look.ROSE)
			_ball(Vector2.ZERO, Vector2(7, 7), Look.BRASS)
			return
		if path == 1 and level == 2:
			# a flywheel that winds up
			_ball(Vector2(-6, 0), Vector2(14, 14), Look.ROSE)
			for i in 6:
				draw_circle(Vector2(-6, 0) + Vector2.from_angle(TAU * i / 6.0) * 10.5, 2.0, Look.CREAM)
		var stocks := 1 if path != 1 else level + 1
		for i in stocks:
			var turn := (i - (stocks - 1) / 2.0) * 0.36
			var way := Vector2.from_angle(turn)
			draw_line(way * -15, way * (26 if path != 0 else 30), Look.INK, 8.5)
			draw_line(way * -14, way * (25 if path != 0 else 29), Look.WOOD_LIGHT if i % 2 == 0 else Look.WOOD, 5.5)
		var bow := PackedVector2Array()
		for i in 21:
			var a := lerpf(-1.0, 1.0, i / 20.0)
			bow.append(Vector2(14.0 - 11.0 * a * a, a * wide))
		draw_line(bow[0], Vector2(-8, 0), Look.CREAM, 1.3)
		draw_line(bow[20], Vector2(-8, 0), Look.CREAM, 1.3)
		draw_polyline(bow, Look.INK, thick + 3.0)
		draw_polyline(bow, metal, thick)
		for end: Vector2 in [bow[0], bow[20]]:
			draw_circle(end, thick * 0.5 + 2.2, Look.INK)
			draw_circle(end, thick * 0.5 + 0.9, Look.ROSE if path == 1 else Look.CREAM)
		if path == 0 and level >= 2:
			# a second, shorter bow behind the first
			var second := PackedVector2Array()
			for i in 21:
				var a := lerpf(-1.0, 1.0, i / 20.0)
				second.append(Vector2(-3.0 - 9.0 * a * a, a * wide * 0.72))
			draw_polyline(second, Look.INK, 6.0)
			draw_polyline(second, Look.STORM, 3.2)
		if path == 0:
			var tip := 34.0 + level
			_shape([Vector2(tip, 0), Vector2(20, -4 - level), Vector2(24, 0), Vector2(20, 4 + level)], Color("eef3ff"))
			if level == 3:
				# barbs, and a reel for the rope
				for side: float in [-1.0, 1.0]:
					_shape([Vector2(31, side * 3), Vector2(18, side * 13), Vector2(24, side * 3)], Look.ROSE, Look.INK, 1.2)
				_ball(Vector2(-17, 0), Vector2(8, 11), Look.ROSE)
				draw_line(Vector2(-19, -8), Vector2(-19, 8), Look.CREAM, 1.6)
				draw_line(Vector2(-15, -8), Vector2(-15, 8), Look.CREAM, 1.6)
		_ball(Vector2(-4, 0), Vector2(6, 6), Look.BRASS if path != 0 else Color("9fb0dd"))


	## Points right. Drawn wider and thinner while it breathes.
	func _bellows(path: int, level: int) -> void:
		var skin := Color("c65f5a")
		var trim := Look.BRASS
		if path == 0:
			skin = Color("5e9fc4")
			trim = Color("dff6ff")
		elif path == 1:
			skin = Color("7f57b5")
			trim = Color("f0b3d0")
		var big := 1.0 + 0.09 * level
		draw_line(Vector2(-18, -4) * big, Vector2(-31, -8), Look.INK, 6)
		draw_line(Vector2(-18, -4) * big, Vector2(-30, -7.6), Look.WOOD_LIGHT, 3.2)
		draw_line(Vector2(-18, 4) * big, Vector2(-31, 8), Look.INK, 6)
		draw_line(Vector2(-18, 4) * big, Vector2(-30, 7.6), Look.WOOD_LIGHT, 3.2)
		# folds, widest at the back
		for i in 5:
			var x := (-15.0 + i * 5.6) * big
			var tall := (20.0 - i * 2.7) * big
			_ball(Vector2(x, 0), Vector2(5.4 * big, tall), skin if i % 2 == 0 else skin.lightened(0.25))
		_shape([Vector2(9, -7 * big), Vector2(22, -4), Vector2(29, -6.5 - level), Vector2(31, 0), Vector2(29, 6.5 + level), Vector2(22, 4), Vector2(9, 7 * big)], trim)
		if path == 0 and level >= 2:
			# frost creeps over the folds; at the end it blows to every side
			for i in (3 if level == 2 else 7):
				var way := Vector2.from_angle(PI + (i - (1.0 if level == 2 else 3.0)) * (0.75 if level == 2 else 0.62))
				var root := Vector2(-6, 0) + way * 15.0 * big
				_shape([root + way.orthogonal() * 3.6, root + way * 9.0, root - way.orthogonal() * 3.6], Color("effcff"), Look.INK, 1.1)
		if path == 0:
			for i in level + 1:
				var y := (i - level / 2.0) * 9.0
				_shape([Vector2(2, y - 3), Vector2(14 + 2 * level, y * 1.7), Vector2(2, y + 3)], Look.ICE, Look.INK, 1.1)
		elif path == 1:
			var spiral := PackedVector2Array()
			for i in 40:
				spiral.append(Vector2(-4, 0) + Vector2.from_angle(i * 0.09 * (3 + level)) * (1.5 + i * 0.24 * big))
			draw_polyline(spiral, Color("ffe3f1"), 2.0)
			if level >= 2:
				# beads on a string: what it holds hangs together
				draw_arc(Vector2(-6, 0), 17.0, PI * 0.55, PI * 1.45, 20, Look.CREAM, 1.6)
				for i in 5:
					_ball(Vector2(-6, 0) + Vector2.from_angle(PI * (0.55 + 0.225 * i)) * 17.0, Vector2(3.4, 3.4), Look.ROSE, Look.INK, 1.0)
			if level == 3:
				for side: float in [-1.0, 1.0]:
					_shape([Vector2(27, side * 6), Vector2(12, side * 24), Vector2(17, side * 10)], trim, Look.INK, 1.2)


	## Points right: a short fat barrel with a band per level.
	func _mortar(path: int, level: int) -> void:
		var skin := Color("4d5a8c")
		var trim := Look.BRASS
		if path == 0:
			skin = Color("b8486a")
		elif path == 1:
			skin = Color("d9773f")
			trim = Color("ffe0a0")
		var wide := 11.0 + level * 1.3
		var long := 20.0 + level * 1.5
		_ball(Vector2(-10, 0), Vector2(wide + 1, wide + 1), skin.darkened(0.15))
		_shape([Vector2(-12, -wide), Vector2(long, -wide - 2), Vector2(long, wide + 2), Vector2(-12, wide)], skin)
		draw_colored_polygon([Vector2(-12, -wide + 2), Vector2(long, -wide), Vector2(long, -wide + 5), Vector2(-12, -wide + 6)], skin.lightened(0.35))
		for i in level + 1:
			_box(Rect2(-9 + i * 7.5, -wide - 2, 3, wide * 2 + 4), trim, 1.1)
		_ball(Vector2(long, 0), Vector2(5, wide + 4), trim)
		draw_colored_polygon(_oval(Vector2(long + 0.6, 0), Vector2(3.2, wide + 0.5)), Look.INK)
		if path == 1:
			draw_colored_polygon(_oval(Vector2(long + 0.8, 0), Vector2(2.2, wide - 2)), Color("ffb347"))
			for i in (level - 1) * 2 + 1 if level >= 2 else 0:
				# flames at the mouth
				var y := (i - (level - 1.0)) * (5.0 if level == 3 else 7.0)
				_shape([Vector2(long + 1, y - 3.5), Vector2(long + 9 - absf(y) * 0.3, y), Vector2(long + 1, y + 3.5)], Look.ACCENT, Color("c4502c"), 1.1)
		_ball(Vector2(-10, 0), Vector2(4.5, 4.5), trim)
		if path == 0 and level >= 2:
			# fins, and at the end a battery of small rockets on its back
			for side: float in [-1.0, 1.0]:
				_shape([Vector2(-8, side * wide), Vector2(-20, side * (wide + 9)), Vector2(4, side * (wide + 2))], trim)
		if path == 0 and level == 3:
			for i in 3:
				var y := (i - 1) * 8.0
				_shape([Vector2(-6, y - 2.6), Vector2(11, y - 2.6), Vector2(16, y), Vector2(11, y + 2.6), Vector2(-6, y + 2.6)], Look.CREAM if i % 2 else Look.ACCENT, Look.INK, 1.1)


	## Stands upright, never turns.
	func _lantern(path: int, level: int) -> void:
		var light := Color("dbe6ff") if path != 1 else Color("ffe3a0")
		var frame := Color("56608f") if path != 1 else Look.BRASS
		var tall := 0.0 if path != 1 else 3.0 * level
		_box(Rect2(-3, -16 - tall, 6, 18 + tall), Look.WOOD)
		_ball(Vector2(0, 1), Vector2(11, 4.5), Look.WOOD_LIGHT)
		var y := -30.0 - tall
		if path == 0:
			# prongs that catch the storm
			for i in level + 1:
				var side := (i - level / 2.0) * 0.5
				var root := Vector2(0, y - 6)
				var tip := root + Vector2(sin(side) * 27, -cos(side) * (18 if absf(side) > 0.1 else 20))
				draw_line(root, tip, Look.INK, 4.2)
				draw_line(root, tip, Look.STORM, 2.2)
				draw_circle(tip, 3.0, Look.INK)
				draw_circle(tip, 2.0, Color.WHITE)
		if path == 0 and level >= 2:
			# the coils that hold an arc
			for side: float in [-1.0, 1.0]:
				_box(Rect2(side * 17 - 3, y - 2, 6, 14), Look.BRASS)
				_ball(Vector2(side * 17, y - 5), Vector2(4.6, 4.6) * (1.0 if level == 2 else 1.3), Look.STORM)
		if path == 1:
			for i in level:
				for side: float in [-1.0, 1.0]:
					_shape([Vector2(side * 12, y - 3 + i * 5), Vector2(side * (19 + 2 * level), y - 9 + i * 8), Vector2(side * 12, y + 3 + i * 5)], Look.ROSE, Look.INK, 1.1)
		_shape([Vector2(-10, y + 11), Vector2(-14, y - 6), Vector2(14, y - 6), Vector2(10, y + 11)], frame)
		_ball(Vector2(0, y + 2), Vector2(9.2, 8), light, light.darkened(0.3), 1.0)
		draw_circle(Vector2(0, y + 2), 4.2, Color.WHITE)
		draw_line(Vector2(0, y - 6), Vector2(0, y + 11), Color(frame.darkened(0.2), 0.85), 1.6)
		_shape([Vector2(-17, y - 6), Vector2(0, y - 17), Vector2(17, y - 6)], Look.ROSE if path == 1 else Color("3f4a7c"))
		_ball(Vector2(0, y - 17), Vector2(2.8, 2.8), Look.BRASS)
		if path == 1 and level >= 2:
			# one gem for each gift
			for i in 3:
				_ball(Vector2((i - 1) * 8.0, y - 7), Vector2(3.0, 3.0), [Look.ICE, Color("ff9a45"), Color("cfd6ee")][i], Look.INK, 1.0)
		_box(Rect2(-11, y + 10, 22, 3.4), frame.lightened(0.15))


	# ------------------------------------------------ effects (white, tinted when drawn)

	func _whirl() -> void:
		for arm in 3:
			var points := PackedVector2Array()
			for i in 48:
				points.append(Vector2.from_angle(TAU * arm / 3 + i * 0.09) * (6.0 + i * 1.0))
			for i in 47:
				var part := i / 47.0
				draw_line(points[i], points[i + 1], Color(1, 1, 1, sin(part * PI) * 0.8), 1.0 + 5.0 * sin(part * PI))


	func _effects() -> void:
		_at("glow")
		for i in 60:
			# many thin discs on top of each other make a soft falloff
			draw_circle(Vector2.ZERO, 47.0 * (1.0 - i / 60.0), Color(1, 1, 1, 0.004 + 0.045 * pow(i / 60.0, 1.6)), true)
		_at("ring")
		draw_arc(Vector2.ZERO, 28, 0, TAU, 64, Color.WHITE, 1.5)
		_at("dot")
		draw_circle(Vector2.ZERO, 7, Color.WHITE)
		_at("scrap")
		draw_colored_polygon([Vector2(-7, -3), Vector2(-1, -5), Vector2(7, -3), Vector2(5, 4), Vector2(-3, 3)], Color.WHITE)
		_at("spark")
		draw_colored_polygon([Vector2(0, -11), Vector2(2.4, -2.4), Vector2(11, 0), Vector2(2.4, 2.4), Vector2(0, 11), Vector2(-2.4, 2.4), Vector2(-11, 0), Vector2(-2.4, -2.4)], Color.WHITE)
		_at("dart")
		draw_line(Vector2(-30, 0), Vector2(2, 0), Look.INK, 5)
		draw_line(Vector2(-29, 0), Vector2(2, 0), Look.CREAM, 2.6)
		_shape([Vector2(8, 0), Vector2(-3, -4.2), Vector2(-3, 4.2)], Color("fff6e2"), Look.INK, 1.2)
		_shape([Vector2(-24, 0), Vector2(-32, -5), Vector2(-28, 0), Vector2(-32, 5)], Look.ROSE, Look.INK, 1.0)
		_at("lance")
		draw_line(Vector2(-60, 0), Vector2(0, 0), Look.INK, 7)
		draw_line(Vector2(-59, 0), Vector2(0, 0), Color("dfe8ff"), 4.2)
		_shape([Vector2(13, 0), Vector2(-7, -8), Vector2(-2, 0), Vector2(-7, 8)], Color.WHITE, Look.INK, 1.4)
		_shape([Vector2(-48, 0), Vector2(-66, -8), Vector2(-58, 0), Vector2(-66, 8)], Look.STORM, Look.INK, 1.2)
		_at("flake")
		for i in 3:
			var way := Vector2.from_angle(PI * i / 3.0 + 0.3) * 8.5
			draw_line(-way, way, Color.WHITE, 1.8)
		_at("air")
		for i in 3:
			var points := PackedVector2Array()
			for k in 14:
				points.append(Vector2(-26 + k * 3.8, (i - 1) * 7.0 + sin(k * 0.55 + i) * 2.0))
			for k in 13:
				draw_line(points[k], points[k + 1], Color(1, 1, 1, sin(k / 13.0 * PI)), 2.4)
		_at("coin")
		_ball(Vector2.ZERO, Vector2(9.5, 9.5), Look.ACCENT, Color("8a5420"), 1.8)
		draw_arc(Vector2.ZERO, 5.6, 0, TAU, 32, Color("b87424"), 1.3)
		_at("shell")
		_ball(Vector2.ZERO, Vector2(8, 8), Look.ROSE)
		draw_arc(Vector2.ZERO, 5, -0.6, 0.9, 12, Look.ACCENT, 2.2)
		_at("puff")
		# a ball of smoke: soft at its edge, lighter where the sky shines on it
		for i in 20:
			draw_circle(Vector2.ZERO, 35.0 - i * 0.7, Color(0.72, 0.72, 0.72, 0.05 + i * 0.012), true)
		for i in 16:
			draw_circle(Vector2(-3, -8), 21.0 - i * 1.1, Color(1, 1, 1, 0.05), true)
		_at("lamp")
		# a tiny lighthouse
		for side: float in [-1.0, 1.0]:
			draw_line(Vector2(side * 5, -6), Vector2(side * 11, -9), Color("ffe39c"), 2.0)
			draw_line(Vector2(side * 5, -3.4), Vector2(side * 11, -1.5), Color("ffe39c"), 2.0)
		_shape([Vector2(-3, -2), Vector2(3, -2), Vector2(5.5, 10.5), Vector2(-5.5, 10.5)], Color("fff0da"), Look.INK, 1.2)
		draw_colored_polygon([Vector2(-3.7, 1.8), Vector2(3.7, 1.8), Vector2(4.5, 6), Vector2(-4.5, 6)], Look.ROSE)
		_shape([Vector2(-3, -7), Vector2(3, -7), Vector2(3, -2), Vector2(-3, -2)], Color("ffe08a"), Look.INK, 1.2)
		_shape([Vector2(-4.5, -7), Vector2(0, -11.4), Vector2(4.5, -7)], Look.ROSE, Look.INK, 1.0)
