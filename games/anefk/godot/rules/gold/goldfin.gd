class_name Goldfin
extends Gesture
## The Kelp's golden light is a fish. Touched, it darts about with sudden turns: keep it in the lantern while
## holding and a ring around it fills. It gets tired, so everybody can catch it in the end.

const PIECES := 8
## seconds of light it takes, and when it swims off
const FILL := 2.6
const LAST := 12.0
const LEAP := 0.9

var at := Vector2.ZERO
var heading := 0.0
var wish := 0.0
var pace := 460.0
var turn_in := 0.35
var fill := 0.0
var lit := false
## seconds since it was caught, or since it gave up
var leap := -1.0
var leaving := 0.0
var trail := PackedVector2Array()


func _init(from: Vector2, inside: Rect2, facing := 0.0, seed_of := 0) -> void:
	room = inside
	total = PIECES
	if seed_of:
		rng.seed = seed_of
	at = kept_in(from)
	heading = facing
	wish = facing + rng.randf_range(-0.8, 0.8)


## The lantern holds it from this far.
func net() -> float:
	return 104.0 + 0.35 * (reach - Balance.REACH)


func advance(delta: float, lantern: Vector2, held: bool) -> void:
	super(delta, lantern, held)
	if leap >= 0.0:
		leap += delta
		at = kept_in(at + Vector2.from_angle(heading) * 60.0 * delta)
		over = leap >= LEAP
		return
	var tired := smoothstep(3.5, 8.5, age)
	turn_in -= delta
	lit = held and at.distance_to(lantern) < net()
	if turn_in <= 0.0:
		turn_in = rng.randf_range(0.5, 1.0) * (1.0 + tired)
		pace = lerpf(470.0, 130.0, tired)
		wish = heading + rng.randf_range(0.8, 2.3) * (1.0 if rng.randf() < 0.5 else -1.0)
		if lit and rng.randf() < 0.5:
			wish = (at - lantern).angle() + rng.randf_range(-0.7, 0.7)
	var out := edge(at)
	if out > 0.78:
		wish = lerp_angle(wish, (room.get_center() - at).angle(), clampf((out - 0.78) * 4.0, 0.0, 1.0))
	heading = rotate_toward(heading, wish, 8.0 * delta)
	pace = lerpf(pace, lerpf(200.0, 60.0, tired), 1.0 - exp(-2.4 * delta))
	at = kept_in(at + Vector2.from_angle(heading) * pace * delta)
	trail.append(at)
	if trail.size() > 26:
		trail.remove_at(0)
	if lit:
		fill = minf(fill + delta / FILL, 1.0)
	while caught < int(fill * PIECES + 1e-6):
		take(at)
	if all():
		leap = 0.0
	elif age > LAST:
		leaving += delta
		over = leaving >= 1.0
