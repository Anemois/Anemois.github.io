class_name Roof
extends Habit
## Glims under the bells of Jellies: a loose cluster of sparks in each bell, which swells with its pulse and shines out of it.

const WARM := Color("ffc56e")
## the most sparks under one bell
const MOST := 6


class Seat:
	var host: Creatures.Creature
	var n := 0
	## a Glim drawn in full, or null for one of the many small ones
	var glim: Creatures.Creature
	var from := Vector2.ZERO
	## 0 to 1 on the way in
	var age := 0.0
	var pace := 1.0
	## the lantern shook it out: how far it is off its seat
	var off := Vector2.ZERO
	var speed := Vector2.ZERO
	var at := Vector2.ZERO


var seats: Array[Seat] = []
var next := 0.0
## fill the bells at once: they have lived here for long
var at_home := true
var lit := 0.0


func _init() -> void:
	material = Textures.additive()


func clear() -> void:
	seats.clear()
	lit = 0.0
	at_home = true
	creatures.young.inside = 0


## How far a bell is open, 0 to 1, as its shader has it.
static func open(one: Creatures.Creature) -> float:
	var beat := one.beat * TAU
	return 0.5 + 0.5 * sin(beat + 0.7 * sin(beat))


func bell(one: Creatures.Creature) -> float:
	return Looks.RADIUS[2] * creatures.size_of(one) * creatures.body(one) * lerpf(0.44, 0.58, open(one))


func advance(delta: float, holds: bool, share: float) -> void:
	gather(Company.Bond.SHELTER)
	var full := with_room(share)
	var want := 0
	if full:
		want = clampi(roundi(share * pool.count(0)), mini(partners.size(), pool.count(0)), partners.size() * MOST)
	for i in range(seats.size() - 1, -1, -1):
		var seat := seats[i]
		if i >= want or seat.host.out or not creatures.all.has(seat.host) or seat.glim and not creatures.all.has(seat.glim):
			leave(seat)
			seats.remove_at(i)
	next -= delta
	while seats.size() < want and (next <= 0.0 or at_home):
		take(seats.size(), full)
		# the first ones are an event, then they come quicker
		next = lerpf(1.3, 0.35, minf(1.0, seats.size() / 8.0))
	at_home = at_home and seats.is_empty() and share > 0.0
	for one in partners:
		one.plump = move_toward(one.plump, 0.0 if want == 0 else 1.0, delta * 0.4)
	lit = move_toward(lit, float(seats.size()) / maxf(want, 1.0), delta * 0.7)
	# the small ones in here are some of those who else swim around their parents
	creatures.young.inside = 0
	for seat in seats:
		move(seat, delta)
		creatures.young.inside += int(seat.glim == null)
	if holds:
		for one in seekers:
			if not one.housed:
				beg(one, share > 0.0, delta)
	visible = lit > 0.0 or not seats.is_empty()
	if visible:
		queue_redraw()


func leave(seat: Seat) -> void:
	fx.burst(seat.at, 2, WARM, 120.0, 12.0)
	if seat.glim:
		seat.glim.housed = false
		seat.glim.flash = 1.0


func take(n: int, full: int) -> void:
	var seat := Seat.new()
	seat.host = partners[n % partners.size()]
	@warning_ignore("integer_division")
	seat.n = n / partners.size()
	var housed := 0
	var nearest := INF
	for one in seekers:
		if one.housed:
			housed += 1
		elif one.at.distance_squared_to(seat.host.at) < nearest:
			nearest = one.at.distance_squared_to(seat.host.at)
			seat.glim = one
	if housed >= full:
		seat.glim = null
	seat.from = seat.glim.at if seat.glim else seekers[randi() % seekers.size()].at
	if seat.glim:
		seat.glim.housed = true
	seat.pace = 1.0 / clampf(seat.from.distance_to(seat.host.at) / 210.0, 0.8, 3.0)
	seat.at = seat.from
	if at_home:
		seat.age = 1.0
	seats.append(seat)


func move(seat: Seat, delta: float) -> void:
	var before := seat.age
	seat.age = minf(1.0, seat.age + delta * seat.pace)
	# slowly round each other, wider as the bell opens
	var time := creatures.clock
	var far := bell(seat.host) * 0.74 * sqrt((seat.n + 0.55) / MOST)
	var home := seat.host.at + Vector2.from_angle(seat.n * 2.4 + time * 0.55) * far + Vector2(sin(time * 3.1 + seat.n * 2.0), cos(time * 2.7 + seat.n)) * 2.0
	seat.speed += (seat.off * -9.0 - seat.speed * 2.6) * delta
	seat.off += seat.speed * delta
	var t := smoothstep(0.0, 1.0, seat.age)
	var side := (home - seat.from).orthogonal() * 0.22 * sin(PI * t) * (1.0 if seat.n % 2 else -1.0)
	var to := seat.from.lerp(home, t) + side + seat.off
	if seat.glim:
		seat.glim.heading = (to - seat.at).angle() if seat.age < 1.0 or seat.off.length() > 12.0 else seat.glim.heading + delta * 0.6
		seat.glim.at = to
		seat.glim.speed = Vector2.ZERO
	seat.at = to
	if before < 1.0 and seat.age >= 1.0:
		seat.host.flash = 1.1
		fx.ring(seat.host.at, bell(seat.host) * 2.0, WARM, 0.7)
		sounds.under_roof(seat.n)


## No room, or not settled yet: it comes close, and bounces off.
func beg(one: Creatures.Creature, settled: bool, _delta: float) -> void:
	one.dim_goal = 0.65 if settled else 0.0
	if partners.is_empty() or fposmod(creatures.clock * 0.11 + one.wander, 1.0) > (0.45 if settled else 0.7):
		return
	var host := partners[int(one.wander) % partners.size()]
	var far := one.at.distance_to(host.at)
	one.goal = host.at
	one.haste = 1.8
	if far < bell(host) + 16.0:
		one.speed = (one.at - host.at) / maxf(far, 1.0) * 170.0
		one.flash = maxf(one.flash, 0.4)


## The lantern shakes them out. They hurry back.
func shake(at: Vector2, strength: float) -> void:
	for seat in seats:
		var far := seat.host.at.distance_to(at)
		if seat.age >= 1.0 and far < 190.0:
			seat.speed += Vector2.from_angle(randf() * TAU) * (190.0 - far + 90.0) * 5.0 * clampf(strength, 0.7, 1.4)


func _draw() -> void:
	var share := lit
	for one in partners:
		var wide := bell(one)
		var beat := open(one)
		spot(one.at, wide * (3.6 + 0.9 * beat), Color(1.0, 0.50, 0.14, 0.34 * share * (0.65 + 0.35 * beat)))
	for seat in seats:
		var twinkle := 0.85 + 0.15 * sin(creatures.clock * 5.0 + seat.n * 1.9 + seat.host.wander)
		var big := 1.0 + 0.8 * (1.0 - seat.age)
		spot(seat.at, 13.0 * big, Color(1.0, 0.66, 0.26, (0.5 if seat.glim else 0.8) * twinkle))
		if seat.glim == null:
			spot(seat.at, 5.0 * big, Color(1.0, 0.98, 0.86, 1.0))
