class_name Pods
extends Stir
## Four of them have grown full of light. A lantern held over one for a moment opens it.

const SPOTS: Array[Vector2] = [Vector2(0.24, 0.30), Vector2(0.78, 0.30), Vector2(0.68, 0.78), Vector2(0.30, 0.78)]
const NEAR := 88.0
const HOLD := 0.8
const LONG := 45.0
const MOTES := 7

## how far each one has opened under the lantern; from 1 on it is open, and counts on in seconds
var warm: Array[float] = [0.0, 0.0, 0.0, 0.0]


func spot(n: int) -> Vector2:
	return area.position + area.size * SPOTS[n]


func opened() -> int:
	return warm.filter(func(one: float) -> bool: return one >= 1.0).size()


func advance(delta: float, hand: Vector2, holding: bool) -> void:
	super(delta, hand, holding)
	for n in SPOTS.size():
		if warm[n] >= 1.0:
			warm[n] += delta
		elif holding and age > 1.2 and hand.distance_to(spot(n)) < NEAR:
			warm[n] += delta / HOLD
			if warm[n] >= 1.0:
				open(n)
		else:
			warm[n] = maxf(0.0, warm[n] - delta)
	if opened() == SPOTS.size() and warm.min() > 2.5 or age > LONG:
		over = true


func open(n: int) -> void:
	var here := spot(n)
	@warning_ignore("integer_division")
	var many := MOTES + extra / 2
	for i in many:
		var way := Vector2.from_angle(TAU * i / many + rng.randf_range(-0.2, 0.2))
		motes.rouse(here + way * 22.0, 30.0, way * rng.randf_range(200.0, 340.0))
	answered = opened() >= 2
	splashed.emit(here, 1.3)
	burst.emit(here)
