class_name Pearl
## A pearl, drawn the same way on the sand, on the floor of the pool and on the reef.

const BODY := Color("d9d2dc")
const HEART := Color("fffaf0")


static func draw(on: CanvasItem, at: Vector2, wide: float, seen := 1.0, glow := 0.35) -> void:
	if glow > 0.0:
		on.draw_texture_rect(Textures.glow, Rect2(at - Vector2.ONE * wide * 3.0, Vector2.ONE * wide * 6.0), false, Color(1.0, 0.95, 0.86, glow * seen))
	on.draw_circle(at, wide, Color(Color("8f8aa6"), seen), true, -1.0, true)
	# rose on one side, sea green on the other, and light that gathers above
	on.draw_circle(at + Vector2(-0.10, -0.08) * wide, wide * 0.88, Color(Color("cfc6d6"), seen), true, -1.0, true)
	on.draw_circle(at + Vector2(0.16, 0.18) * wide, wide * 0.60, Color(Color("c4dcd8"), seen * 0.55), true, -1.0, true)
	on.draw_circle(at + Vector2(-0.16, -0.16) * wide, wide * 0.62, Color(BODY.lerp(HEART, 0.5), seen), true, -1.0, true)
	on.draw_circle(at + Vector2(-0.26, -0.28) * wide, wide * 0.30, Color(HEART, seen), true, -1.0, true)
