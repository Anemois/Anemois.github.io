class_name GreatOne
extends Stray
## Somebody very large drifts through from one side to the other. A lantern that stays with it makes it string up motes.

## how far its way bends
var bow := 0.0


func fit(where: Vector2, water: Rect2) -> void:
	size = where
	area = water
	if trail.is_empty():
		bow = rng.randf_range(0.20, 0.28)
		beside = 150.0
		at = way(0.0)
		trail.append(at)
	hole = way(0.0)


## Out of the haze on the left, down and up in a wide bow, out on the right.
func way(t: float) -> Vector2:
	return area.position + area.size * Vector2(lerpf(0.04, 1.10, t), 0.48 + bow * sin(t * TAU * 0.92))


func risen() -> float:
	return smoothstep(0.0, RISE * 0.7, age) * smoothstep(long(), long() - SINK, age)
