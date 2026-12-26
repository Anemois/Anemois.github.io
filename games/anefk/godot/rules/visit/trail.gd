class_name Trail
extends FallenStar
## Lights that fall in one after another and stay as one long crooked line. A lantern drawn along it takes them up.

const BENDS: Array[Vector2] = [Vector2(0.92, 0.16), Vector2(0.76, 0.42), Vector2(0.62, 0.20), Vector2(0.46, 0.56), Vector2(0.30, 0.34), Vector2(0.12, 0.72)]

var upside := false


func fit(where: Vector2, water: Rect2) -> void:
	if from == Vector2.ZERO:
		upside = rng.randf() < 0.5
	size = where
	area = water
	from = along(0.0)
	to = along(1.0)


func corner(n: int) -> Vector2:
	var on := BENDS[clampi(n, 0, BENDS.size() - 1)]
	return area.position + area.size * (Vector2(on.x, 0.92 - on.y) if upside else on)


func along(t: float) -> Vector2:
	var far := clampf(t, 0.0, 1.0) * (BENDS.size() - 1)
	var n := mini(int(far), BENDS.size() - 2)
	return corner(n).cubic_interpolate(corner(n + 1), corner(n - 1), corner(n + 2), far - n)
