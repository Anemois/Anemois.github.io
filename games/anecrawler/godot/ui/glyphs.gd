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
		_:
			on.draw_colored_polygon(PackedVector2Array([p + Vector2(0, -r * 0.9), p + Vector2(r * 0.6, r * 0.2), p + Vector2(r * 0.3, r * 0.75), p + Vector2(-r * 0.3, r * 0.75), p + Vector2(-r * 0.6, r * 0.2)]), color)
