class_name Stray
extends Stir
## A Jelly from the Kelp strays up through the crack, drifts across the pool with a string of motes behind it, and goes
## back down. A lantern that stays with it makes it string up more and more of them.

const RISE := 3.5
const SINK := 2.6
const NEAR := 112.0
const EVERY := 1.2
const GAP := 30.0
## a few come up with it, and it finds no more than this in one visit
const OWN := 2
const FINDS := 13

var hole := Vector2.ZERO
var at := Vector2.ZERO
var heading := 0.0
var beat := 0.0
var strung := 0
var found := 0
var next_mote := 0.0
var with_it := false
## how close a lantern has to stay
var beside := NEAR
## where it has been, the newest first
var trail := PackedVector2Array()


func long() -> float:
	return Stirs.ALL[Stirs.JELLY].long


func fit(where: Vector2, water: Rect2) -> void:
	super(where, water)
	hole = Rocks.hole(where)
	if trail.is_empty():
		at = hole
		trail.append(at)


## Its string is long enough to be worth letting go, or it is about to leave with somebody at its side.
func ripe() -> bool:
	return with_it and (strung >= Stirs.MOTES[Stirs.JELLY] or found >= FINDS and strung > 2 or strung > 4 and age > long() - SINK - 4.0)


## How much of it is out of the hole, 0 to 1.
func risen() -> float:
	return smoothstep(0.0, RISE, age) * smoothstep(long(), long() - SINK, age)


## A wide loop to the right, around under the moon and home.
func way(t: float) -> Vector2:
	var turn := lerpf(PI, PI + TAU, t)
	var middle := (hole + area.position + area.size * Vector2(0.86, 0.62)) * 0.5
	var arms := Vector2(absf(middle.x - hole.x), area.size.y * 0.27)
	return middle + Vector2(cos(turn), -sin(turn)) * arms + Vector2(0.0, (hole.y - middle.y) * (0.5 - 0.5 * cos(turn)))


func advance(delta: float, hand: Vector2, holding: bool) -> void:
	super(delta, hand, holding)
	beat = fposmod(beat + delta * 0.5, 1.0)
	var push := 0.05 * sin(beat * TAU)
	var t := clampf((age - RISE * 0.7 + push) / (long() - RISE * 0.7 - SINK * 0.6), 0.0, 1.0)
	var goal := way(t)
	if goal.distance_to(at) > 0.5:
		heading = lerp_angle(heading, (goal - at).angle(), 1.0 - exp(-3.0 * delta))
	at = goal
	if trail[0].distance_to(at) > 5.0:
		trail.insert(0, at)
		if trail.size() > 110:
			trail.resize(110)
	with_it = holding and at.distance_to(hand) < beside and age > RISE * 0.6
	next_mote -= delta
	var most: int = Stirs.MOTES[Stirs.JELLY]
	var leaving := age > long() - SINK
	if not leaving and next_mote <= 0.0 and strung < most and found < FINDS and age > RISE * 0.6 and (strung < OWN or with_it):
		next_mote = EVERY
		motes.rouse(on_trail(strung), 999.0, Vector2.ZERO, Motes.TOWED, strung)
		strung += 1
		found += 1
		roused.emit(on_trail(strung - 1), strung)
	var near := with_it
	for i in motes.places.size():
		if motes.ties[i] == Motes.TOWED:
			motes.homes[i] = on_trail(motes.ranks[i])
			near = near or holding and motes.places[i].distance_to(hand) < Motes.CATCH
	motes.beside = near and not leaving
	waiting = ripe()
	if leaving:
		# down there it needs no light: the string stays up here
		let_loose()
		over = age >= long()


## Where the nth mote of the string hangs.
func on_trail(n: int) -> Vector2:
	var i := int((48.0 + GAP * n) / 5.2)
	var on := trail[mini(i, trail.size() - 1)]
	return on + Vector2(0.0, sin(age * 1.7 - n * 0.6) * 4.0)


func caught(woken: int) -> void:
	if woken >= 4:
		answered = true
	if woken > 0:
		strung = 0
		for i in motes.places.size():
			if motes.ties[i] == Motes.TOWED:
				strung += 1
