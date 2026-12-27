class_name Glyphs
extends RefCounted
# Small carved signs for the relics.


static func relic(on: CanvasItem, name: String, p: Vector2, r: float, color: Color) -> void:
	var w := maxf(1.6, r * 0.2)
	match name:
		Relics.RETURN:
			on.draw_arc(p, r * 0.75, -0.3, PI * 1.35, 20, color, w)
			var tip := p + Vector2.from_angle(-0.3) * r * 0.75
			on.draw_colored_polygon(PackedVector2Array([tip + Vector2(-r * 0.45, 0), tip + Vector2(r * 0.4, r * 0.05), tip + Vector2(0, -r * 0.5)]), color)
			on.draw_circle(p, r * 0.22, color)
		Relics.CATCH:
			for i in 8:
				var way := Vector2.from_angle(i * TAU / 8.0)
				on.draw_line(p + way * r * 0.45, p + way * r * (1.0 if i % 2 == 0 else 0.78), color, w)
			on.draw_circle(p, r * 0.26, color)
		Relics.EDGE:
			on.draw_line(p + Vector2(-r * 0.7, r * 0.75), p + Vector2(r * 0.55, -r * 0.65), color, w * 1.4)
			on.draw_line(p + Vector2(-r * 0.65, r * 0.1), p + Vector2(-r * 0.05, r * 0.65), color, w)
			on.draw_circle(p + Vector2(r * 0.7, -r * 0.1), r * 0.14, color)
			on.draw_circle(p + Vector2(r * 0.05, -r * 0.8), r * 0.14, color)
		Relics.ORBIT:
			on.draw_arc(p, r * 0.8, 0.0, TAU, 24, Color(color, 0.6), w * 0.7)
			on.draw_circle(p, r * 0.2, color)
			on.draw_circle(p + Vector2(r * 0.57, -r * 0.57), r * 0.3, color)
		Relics.SPIT:
			on.draw_circle(p + Vector2(r * 0.5, 0), r * 0.33, color)
			for i in 3:
				on.draw_line(p + Vector2(-r * (0.85 - absf(i - 1) * 0.25), (i - 1) * r * 0.36), p + Vector2(0, (i - 1) * r * 0.2), color, w)
		Relics.SHROUD:
			on.draw_arc(p, r * 0.72, 0.6, PI * 2 - 0.6, 24, color, w)
			on.draw_arc(p + Vector2(r * 0.42, 0), r * 0.52, 0.9, PI * 2 - 0.9, 20, color, w)
		Relics.GOLF:
			on.draw_line(p + Vector2(-r * 0.75, -r * 0.85), p + Vector2(-r * 0.05, r * 0.55), color, w * 1.3)
			on.draw_line(p + Vector2(-r * 0.05, r * 0.55), p + Vector2(r * 0.3, r * 0.45), color, w * 1.6)
			on.draw_circle(p + Vector2(r * 0.68, r * 0.35), r * 0.24, color)
			on.draw_arc(p + Vector2(r * 0.1, r * 0.35), r * 0.95, -1.2, -0.35, 8, Color(color, 0.7), w * 0.7)
		Relics.TRAIL:
			for i in 3:
				on.draw_circle(p + Vector2(r * (0.6 - i * 0.55), -r * 0.35 + i * r * 0.42), r * (0.34 - i * 0.08), color)
			on.draw_line(p + Vector2(-r * 0.9, r * 0.1), p + Vector2(r * 0.2, -r * 0.75), Color(color, 0.7), w * 0.8)
		Relics.BANK:
			on.draw_arc(p + Vector2(0, r * 0.15), r * 0.75, 0.2, PI - 0.2, 14, color, w * 1.2)
			on.draw_circle(p + Vector2(0, r * 0.1), r * 0.27, color)
			for i in 3:
				on.draw_line(p + Vector2((i - 1) * r * 0.45, -r * 0.4), p + Vector2((i - 1) * r * 0.62, -r * 0.85), color, w)
		Relics.OATH:
			on.draw_line(p + Vector2(0, -r * 0.9), p + Vector2(0, r * 0.9), color, w * 1.3)
			on.draw_line(p + Vector2(-r * 0.55, -r * 0.3), p + Vector2(r * 0.55, -r * 0.3), color, w * 1.3)
			on.draw_arc(p + Vector2(0, -r * 0.3), r * 0.5, 0.0, TAU, 18, color, w * 0.8)
		Relics.PROWL:
			for i in 2:
				var foot := p + Vector2(-r * 0.4 + i * r * 0.75, r * 0.35 - i * r * 0.7)
				on.draw_circle(foot, r * 0.27, color)
				for j in 3:
					on.draw_circle(foot + Vector2((j - 1) * r * 0.27, -r * 0.42), r * 0.11, color)
		Relics.FEAST:
			on.draw_arc(p, r * 0.8, 0.35, TAU - 0.35, 24, color, w * 1.2)
			on.draw_circle(p + Vector2(r * 0.75, 0), r * 0.2, color)
			for i in 3:
				on.draw_line(p + Vector2(-r * 0.3 + i * r * 0.33, -r * 0.72), p + Vector2(-r * 0.2 + i * r * 0.28, -r * 0.3), color, w)
		_:
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -r * 0.9), p + Vector2(r * 0.6, r * 0.2), p + Vector2(r * 0.3, r * 0.75), p + Vector2(-r * 0.3, r * 0.75), p + Vector2(-r * 0.6, r * 0.2)]), color)


# The sign of a floor: pillars, waves, wind, a burning stalk.
static func place(on: CanvasItem, name: String, p: Vector2, r: float, color: Color) -> void:
	var w := maxf(1.6, r * 0.17)
	match name:
		Place.HALLS:
			for x: float in [-0.55, 0.0, 0.55]:
				on.draw_line(p + Vector2(x * r, -r * 0.45), p + Vector2(x * r, r * 0.6), color, w * 1.3)
			on.draw_line(p + Vector2(-r * 0.9, r * 0.72), p + Vector2(r * 0.9, r * 0.72), color, w)
			on.draw_polyline(PackedVector2Array([p + Vector2(-r * 0.9, -r * 0.5), p + Vector2(0, -r), p + Vector2(r * 0.9, -r * 0.5), p + Vector2(-r * 0.9, -r * 0.5)]), color, w)
		Place.CISTERN:
			for y: float in [-0.5, 0.05, 0.6]:
				var line := PackedVector2Array()
				for i in 13:
					line.append(p + Vector2(-r * 0.9 + i * r * 0.15, y * r + sin(i * 1.05 + y * 4.0) * r * 0.17))
				on.draw_polyline(line, color, w)
		Place.BELLOWS:
			for i in 3:
				var y := (i - 1) * r * 0.5
				var x := r * (0.35 - absf(i - 1) * 0.25)
				on.draw_line(p + Vector2(-r * 0.9, y), p + Vector2(x, y), color, w)
				on.draw_arc(p + Vector2(x, y - r * 0.22), r * 0.22, -PI * 0.9, PI * 0.5, 12, color, w)
		_:
			for i in 5:
				var x := (i - 2) * r * 0.22
				on.draw_line(p + Vector2(x * 0.4, r * 0.85), p + Vector2(x * 2.2, -r * (0.2 + 0.18 * (i % 2))), color, w)
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -r), p + Vector2(r * 0.3, -r * 0.45), p + Vector2(0, -r * 0.1), p + Vector2(-r * 0.3, -r * 0.45)]), color)


# What the flame can eat.
# What the flame can eat, as it is carved on doors and in the sockets under the bar.
static func feed(on: CanvasItem, name: String, p: Vector2, r: float, color: Color) -> void:
	var w := maxf(1.5, r * 0.2)
	match name:
		Feeds.RIME:
			# three crossed splinters of ice
			for i in 3:
				var way := Vector2.UP.rotated(i * PI / 3.0) * r
				on.draw_line(p - way, p + way, color, w)
				for flip: float in [-1.0, 1.0]:
					var tip := p + way * flip * 0.95
					var knot := p + way * flip * 0.5
					on.draw_polyline(PackedVector2Array([tip + (knot - tip).rotated(0.75), knot, tip + (knot - tip).rotated(-0.75)]), color, w * 0.8)
		Feeds.PITCH:
			# a heavy drop, a smaller one under it
			var drop := PackedVector2Array([p + Vector2(0, -r)])
			for i in 11:
				var a := -0.25 * PI + i * 1.5 * PI / 10.0
				drop.append(p + Vector2(cos(a) * r * 0.62, -r * 0.02 + sin(a) * r * 0.55))
			on.draw_colored_polygon(drop, color)
			on.draw_circle(p + Vector2(0, r * 0.86), r * 0.17, color)
			on.draw_arc(p + Vector2(0, -r * 0.02), r * 0.32, 0.3, 1.5, 8, Color(Art.INK, color.a), w * 0.7)
		Feeds.THUNDER:
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(r * 0.25, -r), p + Vector2(-r * 0.62, r * 0.16), p + Vector2(-r * 0.06, r * 0.1), p + Vector2(-r * 0.3, r),
				p + Vector2(r * 0.62, -r * 0.22), p + Vector2(r * 0.06, -r * 0.16)]), color)


static func prize(on: CanvasItem, name: String, p: Vector2, r: float, color: Color) -> void:
	match name:
		"heart":
			relic(on, Relics.BLOOD, p, r, color)
		"oil":
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(-r * 0.2, -r * 0.35), p + Vector2(r * 0.2, -r * 0.35), p + Vector2(r * 0.7, r * 0.2), p + Vector2(r * 0.5, r * 0.8), p + Vector2(-r * 0.5, r * 0.8), p + Vector2(-r * 0.7, r * 0.2)]), color)
			on.draw_line(p + Vector2(0, -r * 0.4), p + Vector2(0, -r * 0.95), color, r * 0.3)
		_:
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -r * 0.9), p + Vector2(r * 0.65, 0), p + Vector2(0, r * 0.9), p + Vector2(-r * 0.65, 0)]), color)
			on.draw_circle(p, r * 0.26, Art.INK)


# Who takes lives: the same eyes that look out of the dark, in a bare outline.
static func foe(on: CanvasItem, name: String, p: Vector2, r: float, color: Color) -> void:
	var w := maxf(1.6, r * 0.17)
	match name:
		"husk":
			on.draw_polyline(PackedVector2Array([p + Vector2(-r * 0.75, r * 0.1), p + Vector2(-r * 0.55, -r * 0.75), p + Vector2(r * 0.1, -r), p + Vector2(r * 0.7, -r * 0.6), p + Vector2(r * 0.75, r * 0.15), p + Vector2(r * 0.4, r * 0.8), p + Vector2(-r * 0.35, r * 0.85), p + Vector2(-r * 0.75, r * 0.1)]), color, w)
			for flip: float in [-1.0, 1.0]:
				on.draw_colored_polygon(PackedVector2Array([p + Vector2(flip * r * 0.1, r * 0.12), p + Vector2(flip * r * 0.55, -r * 0.3), p + Vector2(flip * r * 0.5, r * 0.15)]), color)
			for i in 3:
				on.draw_line(p + Vector2((i - 1) * r * 0.25, r * 0.4), p + Vector2((i - 1) * r * 0.25, r * 0.7), color, w * 0.8)
		"shade":
			on.draw_polyline(PackedVector2Array([p + Vector2(-r * 0.75, r), p + Vector2(-r * 0.6, -r * 0.4), p + Vector2(0, -r), p + Vector2(r * 0.6, -r * 0.4), p + Vector2(r * 0.75, r), p + Vector2(r * 0.3, r * 0.6), p + Vector2(0, r), p + Vector2(-r * 0.3, r * 0.6), p + Vector2(-r * 0.75, r)]), color, w)
			for flip: float in [-1.0, 1.0]:
				var at := p + Vector2(flip * r * 0.26, -r * 0.15)
				on.draw_colored_polygon(PackedVector2Array([at + Vector2(0, -r * 0.38), at + Vector2(r * 0.14, 0), at + Vector2(0, r * 0.38), at + Vector2(-r * 0.14, 0)]), color)
		"warden":
			# a fist of stone
			on.draw_polyline(PackedVector2Array([p + Vector2(-r * 0.85, -r * 0.45), p + Vector2(r * 0.6, -r * 0.75), p + Vector2(r * 0.9, r * 0.3), p + Vector2(r * 0.3, r * 0.85), p + Vector2(-r * 0.8, r * 0.6), p + Vector2(-r * 0.85, -r * 0.45)]), color, w * 1.3)
			for i in 3:
				on.draw_line(p + Vector2(r * (-0.45 + i * 0.4), -r * (0.5 + 0.08 * i)), p + Vector2(r * (-0.4 + i * 0.4), -r * 0.02), color, w)
		"ring":
			for i in 3:
				on.draw_arc(p, r * (0.35 + 0.32 * i), 0.0, TAU, 24, Color(color, color.a * (1.0 - 0.25 * i)), w)
		"cold":
			for i in 3:
				var way := Vector2.from_angle(PI * 0.5 + i * PI / 3.0) * r
				on.draw_line(p - way, p + way, color, w)
				for flip: float in [-1.0, 1.0]:
					for turn: float in [-0.5, 0.5]:
						on.draw_line(p + way * flip * 0.55, p + way * flip * 0.55 + (way * flip * 0.38).rotated(turn), color, w * 0.8)
		"fire":
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -r), p + Vector2(r * 0.55, -r * 0.1), p + Vector2(r * 0.5, r * 0.6), p + Vector2(0, r * 0.95), p + Vector2(-r * 0.5, r * 0.6), p + Vector2(-r * 0.55, 0), p + Vector2(-r * 0.2, -r * 0.2)]), color)
		"dusk":
			on.draw_circle(p, r * 0.75, color)
		"glare":
			on.draw_arc(p, r * 0.7, 0.0, TAU, 24, color, w * 1.6)
		"bell", "drinker":
			boss(on, name, p, r, color)
		_:
			on.draw_line(p + Vector2(-r, -r) * 0.6, p + Vector2(r, r) * 0.6, color, w)
			on.draw_line(p + Vector2(r, -r) * 0.6, p + Vector2(-r, r) * 0.6, color, w)


# Each boss by its face.
static func boss(on: CanvasItem, name: String, p: Vector2, r: float, color: Color) -> void:
	match name:
		"pair":
			on.draw_circle(p + Vector2(-r * 0.45, 0), r * 0.42, color)
			on.draw_arc(p + Vector2(r * 0.5, 0), r * 0.4, 0.0, TAU, 18, color, r * 0.16)
		"bell":
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(-r * 0.25, -r * 0.8), p + Vector2(r * 0.25, -r * 0.8), p + Vector2(r * 0.45, r * 0.1), p + Vector2(r * 0.8, r * 0.5), p + Vector2(-r * 0.8, r * 0.5), p + Vector2(-r * 0.45, r * 0.1)]), color)
			on.draw_circle(p + Vector2(0, r * 0.75), r * 0.18, color)
		_:
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -r), p + Vector2(r * 0.65, -r * 0.1), p + Vector2(r * 0.5, r * 0.8), p + Vector2(-r * 0.5, r * 0.8), p + Vector2(-r * 0.65, -r * 0.1)]), color)
			on.draw_circle(p + Vector2(0, r * 0.25), r * 0.25, Art.INK)
