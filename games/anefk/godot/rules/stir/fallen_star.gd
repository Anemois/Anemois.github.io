class_name FallenStar
extends Stir
## A falling star, mirrored in the water. Its line of light stays: a lantern drawn along it takes it up bit by bit, and
## the light follows like the tail of a comet until the hand lets go.

const FALL := 1.3
const NEAR := 58.0

var from := Vector2.ZERO
var bend := Vector2.ZERO
var to := Vector2.ZERO
var laid := 0
var reeled := 0


func fit(where: Vector2, water: Rect2) -> void:
	super(where, water)
	if from != Vector2.ZERO:
		return
	# from the sky at the upper right down past the moon, or the other way round
	from = area.position + area.size * Vector2(0.90, 0.20)
	to = area.position + area.size * Vector2(0.17, 0.76)
	if rng.randf() < 0.4:
		from = area.position + area.size * Vector2(0.24, 0.14)
		to = area.position + area.size * Vector2(0.84, 0.80)
	bend = (from + to) * 0.5 + Vector2(rng.randf_range(-40.0, 40.0), area.size.y * rng.randf_range(0.16, 0.26) * (1.0 if rng.randf() < 0.5 else -1.0))


## On its way, 0 to 1.
func along(t: float) -> Vector2:
	return from.lerp(bend, t).lerp(bend.lerp(to, t), t)


func most() -> int:
	return Stirs.MOTES[Stirs.STAR] + extra


func advance(delta: float, hand: Vector2, holding: bool) -> void:
	super(delta, hand, holding)
	while laid < most() and age >= FALL * (0.25 + 0.75 * laid / most()):
		motes.rouse(along((laid + 0.5) / most()), 999.0, Vector2.ZERO, Motes.LINE, laid)
		laid += 1
		if laid == most():
			splashed.emit(to, 1.6)
			burst.emit(to)
	var left := 0
	for i in motes.places.size():
		if motes.ties[i] != Motes.LINE:
			continue
		var t := (motes.ranks[i] + 0.5) / most()
		motes.homes[i] = along(t) + Vector2(0.0, sin(age * 0.8 + t * 5.0) * 6.0)
		if holding and age > FALL and motes.places[i].distance_to(hand) < NEAR:
			motes.ties[i] = Motes.TAIL
			motes.ranks[i] = reeled
			reeled += 1
			roused.emit(motes.places[i], reeled)
			continue
		left += 1
	waiting = left == 0 and age > FALL and reeled > 0
	# whoever holds all of it still has to let go
	if age > FALL + 0.5 and not holding and (left == 0 or age > Stirs.ALL[Stirs.STAR].long):
		over = true


func caught(woken: int) -> void:
	if woken >= 4:
		answered = true
