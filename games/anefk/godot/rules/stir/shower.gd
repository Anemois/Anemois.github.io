class_name Shower
extends Stir
## A shower of rain. Each heavy drop wakes three motes where it falls, and they sink again within seconds: many quick
## catches here and there bring far more than a long hold in one place.

const EVERY := 1.25
const START := 1.5
const LIVES := 2.8

var fallen := 0
var next_drop := START
var got := 0
var last := Vector2.ZERO


func rings() -> int:
	return Stirs.RINGS + extra


func advance(delta: float, hand: Vector2, holding: bool) -> void:
	super(delta, hand, holding)
	next_drop -= delta
	if next_drop <= 0.0 and fallen < rings():
		next_drop = EVERY
		fallen += 1
		drop(hand)
	if fallen >= rings() and next_drop < -1.5:
		over = true


## Far from the last one and from the hand.
func pick(hand: Vector2) -> Vector2:
	var at := area.get_center()
	for tries in 20:
		at = area.get_center() + Vector2.from_angle(rng.randf() * TAU) * area.size * 0.46 * sqrt(rng.randf())
		if at.distance_to(last) > 210.0 and at.distance_to(hand) > 170.0:
			break
	return at


func drop(hand: Vector2) -> void:
	land(pick(hand))


func land(at: Vector2) -> void:
	last = at
	for n in 3:
		motes.rouse(at + Vector2.from_angle(TAU * n / 3.0 + age) * 17.0, LIVES, Vector2.from_angle(TAU * n / 3.0 + age) * 16.0)
	splashed.emit(at, 0.75)
	roused.emit(at, fallen)


func caught(woken: int) -> void:
	got += woken
	if got >= 6:
		answered = true
