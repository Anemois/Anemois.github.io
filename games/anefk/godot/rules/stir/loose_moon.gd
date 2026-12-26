class_name LooseMoon
extends Stir
## The moon's light comes loose on the water. A lantern that circles around it winds it off, mote by mote, into a tail.

const NEAR := 34.0
const FAR := 200.0
## the angle that brings one mote
const STEP := 0.72

var moon := Vector2.ZERO
var turned := 0.0
var wound := 0
var before := INF


func fit(where: Vector2, water: Rect2) -> void:
	super(where, water)
	moon = where * Vector2(0.665, 0.335)


func most() -> int:
	return Stirs.MOTES[Stirs.MOON] + extra


## How much of its light is still on it, 1 to 0.
func left() -> float:
	return 1.0 - float(wound) / most()


func advance(delta: float, hand: Vector2, holding: bool) -> void:
	super(delta, hand, holding)
	var far := hand.distance_to(moon)
	if holding and far > NEAR and far < FAR and age > 1.0:
		var angle := (hand - moon).angle()
		if before != INF:
			# either way round, but back and forth brings nothing
			turned += clampf(angle_difference(before, angle), -0.6, 0.6)
		before = angle
		if absf(turned) >= STEP and wound < most():
			turned -= STEP * signf(turned)
			var at := moon + Vector2.from_angle(angle) * 60.0
			motes.rouse(at, 25.0, (hand - at) * 2.0, Motes.TAIL, wound)
			wound += 1
			roused.emit(at, wound)
			if wound % 4 == 0:
				splashed.emit(at, 0.6)
	else:
		before = INF
		turned = 0.0
	waiting = left() <= 0.0
	if not holding and (left() <= 0.0 or age > Stirs.ALL[Stirs.MOON].long):
		over = true


func caught(woken: int) -> void:
	if woken >= 4:
		answered = true
