class_name Roof
extends Habit
## Glims under the bells of Jellies: a loose cluster of sparks in each bell, and the light they gather, which one sees rise until the bell
## is full to its rim. In the Pool it opens by itself and rains; in the Kelp it waits for a catch, and rings.

const WARM := Color("ffc56e")
const FALLS := 1.5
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


## Light that rains out of a bell that opened.
class Drop:
	var at := Vector2.ZERO
	var speed := Vector2.ZERO
	var age := 0.0
	var wide := 9.0


var seats: Array[Seat] = []
var drops: Array[Drop] = []
## how full each bell looks, what it held a moment ago, and how much it is still shaken by having opened, 1 to 0
var shown: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var light: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var jolt: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var next := 0.0
## fill the bells at once: they have lived here for long
var at_home := true
var lit := 0.0


func _init() -> void:
	material = Textures.additive()


func clear() -> void:
	seats.clear()
	drops.clear()
	shown.assign(pool.bells)
	light.assign(pool.nectar)
	jolt.fill(0.0)
	lit = 0.0
	at_home = true
	creatures.young.inside = 0


## How far a bell is open, 0 to 1, as its shader has it.
static func open_by(one: Creatures.Creature) -> float:
	var beat := one.beat * TAU
	return 0.5 + 0.5 * sin(beat + 0.7 * sin(beat))


func bell(one: Creatures.Creature) -> float:
	return Looks.RADIUS[2] * creatures.size_of(one) * creatures.body(one) * lerpf(0.44, 0.58, open_by(one))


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
	var many := number()
	for i in partners.size():
		# in the Kelp the small ones are soon full, and the large ones hold more
		var large := lerpf(0.45, 1.25, Bells.large(i)) if i < many and Bells.wait(pool) else 1.0
		var goal := 0.35 + 1.25 * large * minf(shown[i], 1.0) + 0.5 * maxf(0.0, shown[i] - 1.0) if i < many else 0.3
		partners[i].plump = move_toward(partners[i].plump, 0.0 if want == 0 else goal, delta * 1.2)
		partners[i].calm = i < many and shown[i] >= 1.0
	fill(many, delta)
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
	visible = lit > 0.0 or not seats.is_empty() or not drops.is_empty()
	if visible:
		queue_redraw()


# --- how full they are

## The bells of the rules hang on the first Jellies drawn here.
func number() -> int:
	return mini(partners.size(), Bells.many(pool)) if Company.meets(pool, Company.Bond.SHELTER) == creatures.where else 0


func fill(many: int, delta: float) -> void:
	for i in shown.size():
		jolt[i] = maxf(0.0, jolt[i] - delta * 0.9)
		var now := pool.bells[i]
		if i < many and now < shown[i] - 0.5 and not Bells.wait(pool):
			rain(partners[i], light[i])
			jolt[i] = 1.0
		elif i < many and now >= 1.0 and shown[i] < 1.0:
			partners[i].flash = 1.2
			fx.ring(partners[i].at, bell(partners[i]) * 2.4, Style.GOLD, 1.0)
			sounds.brim(i)
		shown[i] = now
		light[i] = pool.nectar[i]
	for i in range(drops.size() - 1, -1, -1):
		var drop := drops[i]
		drop.age += delta / FALLS
		drop.speed += Vector2(0.0, 190.0) * delta
		drop.speed *= exp(-0.9 * delta)
		drop.at += drop.speed * delta
		if drop.age >= 1.0:
			drops.remove_at(i)


## It opens by itself: its light rains down.
func rain(one: Creatures.Creature, worth: float) -> void:
	var wide := bell(one)
	for n in 26:
		var drop := Drop.new()
		var way := Vector2.from_angle(TAU * n / 26.0 + randf() * 0.2)
		drop.at = one.at + way * wide * randf_range(0.4, 1.0)
		drop.speed = way * randf_range(60.0, 210.0) + Vector2(0.0, -110.0)
		drop.age = -randf_range(0.0, 0.25)
		drop.wide = randf_range(6.0, 13.0)
		drops.append(drop)
	one.flash = 1.5
	one.speed += Vector2(0.0, -46.0)
	show.water.ripple(one.at, 0.7)
	fx.ring(one.at, wide * 3.2, WARM, 1.1)
	fx.note(one.at + Vector2(0.0, -wide - 16.0), "+" + Format.number(worth), Style.GOLD, 25, 2.4)
	sounds.pour(absi(hash(one.wander)) % 5)


func waiting() -> Array[CompanyShow.Vessel]:
	var some: Array[CompanyShow.Vessel] = []
	if Bells.wait(pool):
		for i in Bells.full(pool):
			if i < number():
				var one := CompanyShow.Vessel.new()
				one.who = partners[i]
				one.n = i
				one.habit = self
				some.append(one)
	return some


func scatter(who: Creatures.Creature, k: int, many: int) -> Vector2:
	return who.at + Vector2.from_angle(TAU * k / many + who.wander) * (bell(who) * 1.75 + 5.0 * (k % 2))


## Its turn in a catch: it bursts into a wreath, and the chime goes on to the next one.
func open(who: Creatures.Creature, n: int, from: Vector2) -> void:
	var i := partners.find(who)
	if i >= 0 and i < jolt.size():
		jolt[i] = 1.0
	who.flash = 2.0
	who.speed += (who.at - from).normalized() * 60.0
	sounds.chime(n)
	show.water.ripple(who.at, 0.8 + 0.1 * mini(n, 5))
	fx.ring(who.at, bell(who) * 3.0, Style.GOLD, 0.8)
	fx.ring(who.at, bell(who) * 4.6, WARM, 1.1)
	fx.burst(who.at, 16, WARM, 260.0, 15.0)
	for t in 5:
		fx.burst(from.lerp(who.at, t / 5.0), 2, Style.GOLD, 40.0, 11.0)


# --- who sits in them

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
	var many := number()
	var waits := Bells.wait(pool)
	for i in partners.size():
		var one := partners[i]
		var wide := bell(one)
		var beat := open_by(one)
		spot(one.at, wide * (2.6 + 0.6 * beat), Color(1.0, 0.50, 0.14, 0.20 * lit * (0.65 + 0.35 * beat)))
		if i < many:
			paint_light(one, i, wide, waits)
	for seat in seats:
		var twinkle := 0.85 + 0.15 * sin(creatures.clock * 5.0 + seat.n * 1.9 + seat.host.wander)
		var big := 1.0 + 0.8 * (1.0 - seat.age)
		spot(seat.at, 13.0 * big, Color(1.0, 0.66, 0.26, (0.5 if seat.glim else 0.8) * twinkle))
		if seat.glim == null:
			spot(seat.at, 5.0 * big, Color(1.0, 0.98, 0.86, 1.0))
	for drop in drops:
		if drop.age > 0.0:
			var left := 1.0 - drop.age
			spot(drop.at, drop.wide * (1.0 + 0.5 * left), Color(1.0, 0.72, 0.28, 0.9 * left))
			spot(drop.at, drop.wide * 0.45, Color(1.0, 0.97, 0.80, left))
			draw_line(drop.at, drop.at - drop.speed * 0.07, Color(1.0, 0.80, 0.42, 0.5 * left), 2.0, true)


## The light in a bell: a warm lake that grows from its middle to the rim. Full, the rim itself is gold and beats.
func paint_light(one: Creatures.Creature, i: int, wide: float, waits: bool) -> void:
	var full := minf(shown[i], 1.0)
	var more := maxf(0.0, shown[i] - 1.0)
	var throb := 0.5 + 0.5 * sin(creatures.clock * 3.4 + i)
	var lake := wide * sqrt(full) * 0.96
	if lake > 2.0:
		draw_circle(one.at, lake, Color(1.0, 0.50, 0.10, 0.20 + 0.14 * full), true, -1.0, true)
		spot(one.at, lake * 1.5, Color(1.0, 0.66, 0.22, 0.20 + 0.22 * full * full))
		draw_arc(one.at, lake, 0.0, TAU, 40, Color(1.0, 0.86, 0.50, 0.55), 2.2, true)
	if full >= 1.0:
		spot(one.at, wide * (3.0 + 0.5 * throb + more), Color(1.0, 0.62, 0.18, 0.24 + 0.12 * throb + 0.12 * more))
		draw_arc(one.at, wide * 1.08, 0.0, TAU, 48, Color(1.0, 0.90, 0.58, 0.75 + 0.25 * throb), 3.4 + 1.6 * more, true)
		if waits:
			# ready for the hand: small lights run round the rim
			for n in 3:
				spot(one.at + Vector2.from_angle(creatures.clock * 1.3 + TAU * n / 3.0) * wide * 1.08, 10.0, Color(1.0, 0.95, 0.75, 0.9))
	if jolt[i] > 0.0:
		var out := 1.0 - jolt[i]
		draw_arc(one.at, wide * (1.0 + 1.3 * out), 0.0, TAU, 48, Color(1.0, 0.85, 0.48, 0.8 * jolt[i] * jolt[i]), 5.0 * jolt[i] + 1.0, true)
