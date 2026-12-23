class_name Beads
extends Gesture
## The Pool's golden light bursts into beads that skip over the water like flat stones. The lantern draws them
## in, letting go catches them. After a while the rest sink.

class Bead:
	var at := Vector2.ZERO
	var speed := Vector2.ZERO
	## where it is in its leap (0 to 1), how long that takes and how high it goes
	var leap := 0.0
	var long := 0.4
	var high := 1.0
	var held := false
	## 0 to 1 while it goes down
	var sunk := 0.0
	var taken := false


const AMOUNT := 8
## they can't be caught before they have flown
const FREE := 0.75
const STAY := 7.5
const SINK := 1.4
const LONGEST := 13.0
const GRIP := 64.0
const PULL := 1.8

var beads: Array[Bead] = []
## caught, but not told yet: one after another
var queue: Array[Bead] = []
var next := 0.0


func _init(from: Vector2, inside: Rect2, seed_of := 0) -> void:
	room = inside
	total = AMOUNT
	if seed_of:
		rng.seed = seed_of
	var turn := rng.randf() * TAU
	for i in AMOUNT:
		var bead := Bead.new()
		bead.at = kept_in(from)
		bead.speed = Vector2.from_angle(turn + TAU * i / AMOUNT + rng.randf_range(-0.25, 0.25)) * rng.randf_range(330.0, 520.0)
		bead.long = rng.randf_range(0.34, 0.46)
		beads.append(bead)


func advance(delta: float, lantern: Vector2, held: bool) -> void:
	super(delta, lantern, held)
	next -= delta
	if queue and next <= 0.0:
		next = 0.085
		take(queue.pop_front().at)
	var left := 0
	for bead in beads:
		if bead.taken or bead.sunk >= 1.0:
			continue
		left += 1
		var far := bead.at.distance_to(lantern)
		bead.held = held and age > FREE and far < reach * PULL
		if bead.held:
			draw_in(bead, delta, lantern, far)
		else:
			skip(bead, delta)
			if age > STAY:
				bead.sunk += delta / SINK
	if age > LONGEST:
		let_go(lantern)
		left = 0
	over = left == 0 and queue.is_empty()


func draw_in(bead: Bead, delta: float, lantern: Vector2, far: float) -> void:
	var way := (lantern - bead.at) / maxf(far, 1.0)
	var wish := way * clampf((far - 26.0) * 6.0, -60.0, 520.0) + way.orthogonal() * 130.0
	bead.speed = bead.speed.lerp(wish, 1.0 - exp(-7.0 * delta))
	bead.at += bead.speed * delta
	bead.leap = 0.0
	bead.high = 0.0
	bead.sunk = maxf(0.0, bead.sunk - delta * 3.0)


func skip(bead: Bead, delta: float) -> void:
	bead.at += bead.speed * delta
	if bead.high > 0.12:
		bead.leap += delta / bead.long
		if bead.leap >= 1.0:
			# touches the water: slower, lower, and never quite straight on
			bead.leap = 0.0
			splashed.emit(bead.at, 0.10 + 0.35 * bead.high)
			bead.speed = bead.speed.rotated(rng.randf_range(-0.35, 0.35)) * 0.70
			bead.high *= 0.68
			bead.long = maxf(bead.long * 0.86, 0.16)
	else:
		bead.leap = 0.0
		bead.speed = bead.speed.lerp(Vector2.from_angle(age * 0.6 + bead.long * 40.0) * 12.0, 1.0 - exp(-2.5 * delta))
	if edge(bead.at) > 1.0:
		# off the rocks
		var out := (bead.at - room.get_center()) / (room.size * 0.5)
		var wall := (out / (room.size * 0.5)).normalized()
		if bead.speed.dot(wall) > 0.0:
			bead.speed = bead.speed.bounce(wall) * 0.9
			splashed.emit(bead.at, 0.25)
		bead.at = kept_in(bead.at)


func let_go(lantern: Vector2) -> void:
	if age <= FREE:
		return
	for bead in beads:
		if not bead.taken and bead.sunk < 1.0 and bead.at.distance_to(lantern) < GRIP + 14.0:
			bead.taken = true
			queue.append(bead)


func stop() -> void:
	for bead in queue:
		take(bead.at)
	queue.clear()
	super()


## How far over the water, 0 to 1.
static func height(bead: Bead) -> float:
	return sin(PI * bead.leap) * bead.high
