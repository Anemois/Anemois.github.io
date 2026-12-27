class_name Crumbs
extends Habit
## Frills behind Stars: a Star leaves large golden crumbs, and a small procession of Frills eats them, bite by bite, and grows visibly fat.
## In the Kelp the fattest lays an egg, and a creature hatches from it. In the Pool the fat ones wait for a catch.

const STEP := 52.0
const LASTS := 30.0
## so many Frills go behind one Star
const FILE := 3
## the bites in a crumb, and the seconds between them
const BITES := 3
const CHEWS := 0.55
const CRUMB := Color("ffcf6a")
const EGG := 3.4


class Crumb:
	var star: Creatures.Creature
	var at := Vector2.ZERO
	var n := 0
	## which of those behind the Star it is for
	var who := 0
	var age := 0.0
	## what is left of it, 1 to 0, and how it is still shaken by the last bite
	var left := 1.0
	var jolt := 0.0


class Egg:
	var at := Vector2.ZERO
	var kind := 0
	var age := 0.0


var crumbs: Array[Crumb] = []
var eggs: Array[Egg] = []
## how many each Star has laid, and where the last one lies
var laid := {}
var last := {}
## the seconds until each Frill bites again
var chews := {}
var full := 0
var files := 1
## another place has just come into view: whoever eats here has long been at it
var at_home := true


func _init() -> void:
	material = Textures.additive()


func clear() -> void:
	crumbs.clear()
	laid.clear()
	last.clear()
	chews.clear()
	at_home = true
	# what was laid out of sight has long hatched
	for egg in eggs:
		hatch(egg)
	eggs.clear()
	pool.laid.clear()


func advance(delta: float, holds: bool, share: float) -> void:
	gather(Company.Bond.FEED)
	full = with_room(share)
	files = leaders(full) if not partners.is_empty() else 1
	for i in range(crumbs.size() - 1, -1, -1):
		var crumb := crumbs[i]
		crumb.age += delta
		crumb.jolt = maxf(0.0, crumb.jolt - delta * 3.0)
		if crumb.left <= 0.0 or crumb.age > LASTS or not holds and crumb.age > 1.0 and randf() < delta * 2.0:
			crumbs.remove_at(i)
	if holds and not partners.is_empty():
		for i in partners.size():
			# those without a file behind them drop none: a few long files are easier to see than crumbs everywhere
			partners[i].haste = 3.4 if i < files else 1.0
			if i < files:
				@warning_ignore("integer_division")
				lay(partners[i], maxi(1, full / files + int(i < full % files)))
	elif not laid.is_empty():
		laid.clear()
		last.clear()
	if at_home and full:
		at_home = false
		for i in full:
			seekers[i].plump = fat_of(i)
	for i in seekers.size():
		var one := seekers[i]
		if holds and i < full and not partners.is_empty():
			if i < Feast.many(pool) and pool.bellies[i] >= 1.0:
				rest(one, i, delta)
				continue
			@warning_ignore("integer_division")
			follow(one, partners[i % files], i / files, delta)
			one.plump = move_toward(one.plump, minf(one.plump, fat_of(i)), delta * 0.8)
		else:
			one.dim_goal = 0.6 if holds and share > 0.0 else one.dim_goal
			one.plump = maxf(0.0, one.plump - delta * 0.1)
	breed(delta)
	visible = not crumbs.is_empty() or not eggs.is_empty() or not seekers.is_empty() and holds
	if visible:
		queue_redraw()


## It has had enough: it leaves the others to it and digests, each in a corner of its own, where one sees it and can get at it.
func rest(one: Creatures.Creature, i: int, delta: float) -> void:
	if not one.calm and one.flash < 0.5:
		one.flash = 1.0
	one.calm = true
	one.plump = move_toward(one.plump, fat_of(i), delta * 0.8)
	var way := Vector2.from_angle(TAU * i / Feast.MOST - 2.0) * (0.60 + 0.05 * sin(creatures.clock * 0.3 + i))
	one.goal = creatures.area.get_center() + way * creatures.area.size * 0.5
	one.haste = 2.6 if one.at.distance_to(one.goal) > 90.0 else 0.6


## How fat the rules say this one is. In the Kelp all of them grow until the next egg, the one that lays it most.
func fat_of(i: int) -> float:
	if i < Feast.many(pool):
		return 0.15 + (0.55 + 0.95 * Feast.large(i)) * minf(pool.bellies[i], 1.0) + 0.5 * maxf(0.0, pool.bellies[i] - 1.0)
	if Feast.lays(pool):
		return (0.2 + 1.6 * pool.egg) if i == layer() else 0.2 + 0.5 * fposmod(pool.egg + 0.37 * i, 1.0)
	return 0.35


func layer() -> int:
	return pool.eggs % maxi(1, full)


## How many Stars have Frills behind them.
func leaders(some: int) -> int:
	return clampi(ceili(float(some) / FILE), 1, partners.size())


func lay(star: Creatures.Creature, each: int) -> void:
	if not last.has(star):
		last[star] = star.at
		laid[star] = 0
	if star.at.distance_to(last[star]) < STEP / minf(each, 2):
		return
	last[star] = star.at
	laid[star] += 1
	var crumb := Crumb.new()
	crumb.star = star
	crumb.n = laid[star]
	crumb.who = crumb.n % each
	crumb.at = star.at - star.speed.normalized() * 40.0 + Vector2.from_angle(crumb.n * 2.4) * 9.0
	crumbs.append(crumb)


## Its next crumb. It stops in front of it and eats it up, a third at a time, and every bite shows on its body.
func follow(one: Creatures.Creature, star: Creatures.Creature, k: int, delta: float) -> void:
	one.haste = 2.3
	one.goal = star.at - Vector2.from_angle(star.heading) * (92.0 + 60.0 * k)
	chews[one] = maxf(0.0, chews.get(one, 0.0) - delta)
	for crumb in crumbs:
		if crumb.star != star or crumb.who != k or crumb.age < 1.0:
			continue
		var mouth := one.at + Vector2.from_angle(one.heading) * Looks.RADIUS[1] * creatures.size_of(one) * creatures.body(one) * 0.72
		one.goal = crumb.at
		if mouth.distance_to(crumb.at) < 26.0:
			one.goal = one.at + (crumb.at - one.at) * 0.35
			one.haste = 0.6
			if chews[one] <= 0.0:
				bite(one, crumb)
		return


func bite(one: Creatures.Creature, crumb: Crumb) -> void:
	chews[one] = CHEWS
	crumb.left -= 1.0 / BITES + 0.001
	crumb.jolt = 1.0
	one.flash = 0.8
	one.speed += Vector2.from_angle(one.heading) * 34.0
	var i := seekers.find(one)
	one.plump = move_toward(one.plump, fat_of(i) + (0.12 if crumb.left > 0.0 else 0.0), 0.22)
	fx.burst(crumb.at, 5, CRUMB, 90.0, 8.0)
	if crumb.left <= 0.0:
		fx.ring(crumb.at, 26.0, CRUMB, 0.4)
	sounds.bite()


# --- eggs

func breed(delta: float) -> void:
	while pool.laid:
		var kind: int = pool.laid.pop_front()
		if creatures.where != 1 or full == 0:
			# seen from another place, it simply comes swimming in
			if Company.at(pool, kind) == creatures.where:
				creatures.match_to(pool, creatures.place(), show.arriving)
			continue
		var mother := seekers[(pool.eggs - 1 - pool.laid.size()) % full]
		var egg := Egg.new()
		egg.kind = kind
		egg.at = mother.at - Vector2.from_angle(mother.heading) * 44.0
		eggs.append(egg)
		mother.plump = 0.1
		mother.speed += Vector2.from_angle(mother.heading) * 90.0
		mother.flash = 1.4
		fx.ring(egg.at, 70.0, Looks.HUES[kind], 0.8)
		sounds.egg()
	for i in range(eggs.size() - 1, -1, -1):
		eggs[i].age += delta
		if eggs[i].age >= EGG:
			var egg := eggs[i]
			eggs.remove_at(i)
			fx.burst(egg.at, 18, Looks.HUES[egg.kind], 190.0, 13.0)
			fx.ring(egg.at, 96.0, Looks.HUES[egg.kind], 0.9)
			fx.note(egg.at + Vector2(0.0, -40.0), "+1 " + Balance.SPECIES[egg.kind].name, Looks.HUES[egg.kind].lerp(Color.WHITE, 0.4), 24, 2.4)
			show.water.ripple(egg.at, 0.6)
			sounds.crack(egg.kind)
			hatch(egg)


## Whoever lives elsewhere hatches here all the same, and swims home.
func hatch(egg: Egg) -> void:
	if creatures.kinds.has(egg.kind):
		creatures.match_to(pool, egg.at, show.arriving)
	elif creatures.where == 1 and creatures.all.size() < 44:
		creatures.dress(pool, egg.kind)
		creatures.send(creatures.hatch(egg.kind, egg.at), Company.at(pool, egg.kind) > 1)


# --- fat ones that wait for the hand

func waiting() -> Array[CompanyShow.Vessel]:
	var some: Array[CompanyShow.Vessel] = []
	if Company.meets(pool, Company.Bond.FEED) == creatures.where:
		for i in Feast.fat(pool):
			if i < mini(full, seekers.size()):
				var one := CompanyShow.Vessel.new()
				one.who = seekers[i]
				one.n = i
				one.habit = self
				some.append(one)
	return some


## It gives it all back in one long mouthful.
func scatter(who: Creatures.Creature, k: int, _many: int) -> Vector2:
	var way := Vector2.from_angle(who.heading)
	return who.at + way * (46.0 + 21.0 * k) + way.orthogonal() * 16.0 * sin(k * 1.3)


func open(who: Creatures.Creature, n: int, _from: Vector2) -> void:
	who.plump = 0.0
	who.flash = 2.0
	who.speed -= Vector2.from_angle(who.heading) * 150.0
	sounds.gulp(n)
	show.water.ripple(who.at, 0.8)
	fx.ring(who.at, 120.0, CRUMB, 0.8)
	fx.burst(who.at, 18, CRUMB, 240.0, 14.0)


func _draw() -> void:
	for crumb in crumbs:
		var strength := minf(1.0, crumb.age * 2.0) * clampf((LASTS - crumb.age) * 0.25, 0.0, 1.0)
		var wide := (0.45 + 0.55 * crumb.left) * (1.0 + 0.35 * crumb.jolt)
		var beat := 0.9 + 0.1 * sin(creatures.clock * 3.0 + crumb.n)
		spot(crumb.at, 46.0 * wide * beat, Color(1.0, 0.62, 0.18, 0.70 * strength))
		lump(crumb, 15.0 * wide, Color(1.0, 0.74, 0.30, 0.95 * strength))
		spot(crumb.at, 11.0 * wide, Color(1.0, 0.98, 0.80, 0.8 * strength))
	for i in mini(full, seekers.size()):
		var one := seekers[i]
		if one.plump > 0.05:
			var wide := Looks.RADIUS[1] * creatures.size_of(one) * creatures.body(one)
			spot(one.at, wide * 1.7, Color(1.0, 0.70, 0.26, 0.30 if one.calm else 0.10 * minf(one.plump, 1.6)))
			if one.calm:
				var throb := 0.5 + 0.5 * sin(creatures.clock * 3.4 + i)
				draw_arc(one.at, wide * 1.12, 0.0, TAU, 44, Color(1.0, 0.90, 0.58, 0.7 + 0.3 * throb), 3.0, true)
				for n in 3:
					spot(one.at + Vector2.from_angle(creatures.clock * 1.3 + TAU * n / 3.0) * wide * 1.12, 10.0, Color(1.0, 0.95, 0.75, 0.9))
	for egg in eggs:
		var t := egg.age / EGG
		var shake := Vector2(sin(egg.age * 31.0), 0.0) * 3.0 * smoothstep(0.6, 1.0, t)
		var wide := 15.0 * minf(1.0, egg.age * 4.0) * (1.0 + 0.25 * t)
		spot(egg.at + shake, wide * (2.6 + 1.6 * t), Color(Looks.HUES[egg.kind], 0.55 + 0.35 * t))
		draw_circle(egg.at + shake, wide, Color(Looks.HUES[egg.kind].lerp(Color.WHITE, 0.35), 0.85), true, -1.0, true)
		spot(egg.at + shake + Vector2(-4.0, -5.0), wide * 0.6, Color(1, 1, 1, 0.9))


## A crumb is a rough lump, not another round light.
func lump(crumb: Crumb, wide: float, color: Color) -> void:
	var points := PackedVector2Array()
	for n in 7:
		points.append(crumb.at + Vector2.from_angle(TAU * n / 7.0 + crumb.n) * wide * (0.78 + 0.34 * fposmod((n + crumb.n) * 0.618, 1.0)))
	draw_colored_polygon(points, color)
