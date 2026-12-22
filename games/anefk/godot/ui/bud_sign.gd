class_name BudSign
## The small moving sign in every bud of the reef. ink: its colour, time: seconds.


static func draw(on: CanvasItem, id: String, at: Vector2, ink: Color, time: float) -> void:
	match id:
		"moonpull":
			# the moon, and water that leans towards it
			Moon.paint(on, at + Vector2(0, -6), 7.5, 1.0, ink)
			for i in 2:
				var points := PackedVector2Array()
				for k in 13:
					var t := k / 12.0
					var swell := (0.7 + 0.3 * sin(time * 1.6)) * 7.0 * exp(-pow((t - 0.5) * 4.0, 2.0))
					points.append(at + Vector2(-15.0 + 30.0 * t, 12.0 + i * 5.0 - swell * (1.0 - i * 0.5)))
				on.draw_polyline(points, Color(ink, ink.a * (0.9 - i * 0.35)), 1.8, true)
		"undertow":
			# one ring that runs through motes
			var t := fposmod(time * 0.45, 1.0)
			on.draw_arc(at, 3.0 + 15.0 * t, 0.0, TAU, 32, Color(ink, ink.a * (1.0 - t)), 2.0, true)
			on.draw_circle(at, 2.6, ink, true, -1.0, true)
			for i in 6:
				var far := 8.0 + 2.6 * (i % 4)
				on.draw_circle(at + Vector2.from_angle(i * 1.25) * far, 2.9 if absf(far - 3.0 - 15.0 * t) < 3.0 else 1.7, ink, true, -1.0, true)
		"afterglow":
			# a creature that shines on
			var beat := 0.5 + 0.5 * sin(time * 2.2)
			on.draw_circle(at, 5.0 + beat, ink, true, -1.0, true)
			for i in 10:
				var way := Vector2.from_angle(i * TAU / 10.0 + time * 0.15)
				on.draw_line(at + way * 9.0, at + way * (13.0 + 4.0 * beat * (1.0 if i % 2 else 0.5)), Color(ink, ink.a * 0.8), 1.8, true)
		"buoy":
			var bob := Vector2(0, sin(time * 1.5) * 1.6)
			on.draw_arc(at + bob, 6.5, 0.0, TAU, 28, ink, 1.8, true)
			on.draw_circle(at + bob, 2.8, ink, true, -1.0, true)
			for i in 7:
				on.draw_circle(at + bob + Vector2.from_angle(i * 2.4 + time * 0.6) * (10.0 + 1.0 * i), 1.6, ink, true, -1.0, true)
		"budding":
			# one becomes two
			var apart := 7.0 * smoothstep(-0.4, 0.7, sin(time * 1.1))
			for side: float in [-1.0, 1.0]:
				on.draw_circle(at + Vector2(side * apart, 0), 6.0, Color(ink, ink.a * 0.75), true, -1.0, true)
				on.draw_circle(at + Vector2(side * apart, 0), 2.2, ink, true, -1.0, true)
		"swarm":
			for i in 9:
				var a := i * 2.4 + time * 0.9
				var spot := at + Vector2.from_angle(a) * (3.5 + 1.5 * i)
				var way := Vector2.from_angle(a + PI * 0.5) * 3.2
				on.draw_line(spot - way, spot + way * 0.6, Color(ink, ink.a * (0.6 + 0.4 * sin(time * 3.0 + i))), 2.6, true)
		"shells":
			# a snail's house
			var points := PackedVector2Array()
			for i in 34:
				var t := i / 33.0
				points.append(at + Vector2.from_angle(t * 13.5 + 0.06 * sin(time)) * (1.0 + 14.0 * t * t * 0.6 + 6.0 * t))
			on.draw_polyline(points, ink, 2.0, true)
		"openfloor":
			# a hole with light coming up
			var points := PackedVector2Array()
			for i in 17:
				var a := i * TAU / 16.0
				points.append(at + Vector2(cos(a) * 15.0, sin(a) * 9.0 + 4.0) * (1.0 + 0.09 * sin(a * 5.0)))
			on.draw_polyline(points, ink, 1.8, true)
			for i in 3:
				var t := fposmod(time * 0.4 + i / 3.0, 1.0)
				on.draw_circle(at + Vector2(-5.0 + 5.0 * i, 5.0 - 19.0 * t), 1.6 + t, Color(ink, ink.a * sin(PI * t)), true, -1.0, true)
		"loose":
			# the three of them, chasing each other
			for i in 3:
				var points := PackedVector2Array()
				for k in 9:
					points.append(at + Vector2.from_angle(time * 0.7 + i * TAU / 3.0 + k * 0.19) * (14.0 - k * 0.5))
				on.draw_polyline(points, Color(ink, ink.a * (0.7 + 0.15 * i)), 2.2, true)
				on.draw_circle(points[0], 2.8, ink, true, -1.0, true)
			on.draw_circle(at, 3.0, ink, true, -1.0, true)
		"guest":
			# a broad back with a row of lights
			var points := PackedVector2Array()
			for i in 25:
				var a := i * TAU / 24.0
				points.append(at + Vector2(cos(a) * 17.0, sin(a) * (8.0 + 3.0 * cos(a))))
			on.draw_polyline(points, Color(ink, ink.a * 0.75), 1.8, true)
			for i in 5:
				var beat := 0.35 + 0.65 * maxf(0.0, sin(time * 2.0 - i * 0.9))
				on.draw_circle(at + Vector2(-11.0 + 5.5 * i, 0.0), 1.2 + 1.2 * beat, Color(ink, ink.a * beat), true, -1.0, true)
