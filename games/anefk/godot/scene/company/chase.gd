class_name Chase
extends Habit
## Ribbons after Jellies. Now and then a Jelly strays into their Kelp: they dart at it, and it shoots up out of the picture in a trail of
## bubbles. In the Pool the same Jelly comes up from below.

enum Act {REST, STRAY, FLEE}


class Bubble:
	var at := Vector2.ZERO
	var wide := 4.0
	var age := 0.0
	var own := 0.0


var act := Act.REST
var wait := 1.5
var time := 0.0
var prey: Creatures.Creature
var bubbles: Array[Bubble] = []
var next := 0.0
## where it dodges to before it finds the way up
var dodge := Vector2.ZERO


func clear() -> void:
	act = Act.REST
	wait = 1.5
	prey = null
	bubbles.clear()


func advance(delta: float, holds: bool, share: float) -> void:
	gather(Company.Bond.HUNT)
	time += delta
	var fled := creatures.where == 0 and pool.lodgers[1] == Company.RIBBON
	if act == Act.REST:
		wait -= delta
		if wait <= 0.0 and Company.settled(pool) and (holds and share > 0.0 and not seekers.is_empty() or fled):
			stray(fled)
	elif not creatures.all.has(prey):
		rest()
	elif creatures.where == 1:
		hunt(delta)
	else:
		rise(delta)
	# a species on its way up leaves bubbles as well
	next -= delta
	if next <= 0.0:
		next = 0.07
		for one in creatures.all:
			if one.kind == Company.JELLY and one.arrive > 0.0 and one.born > 0.0 and randf() < 0.35:
				bubble(one.at)
	for i in range(bubbles.size() - 1, -1, -1):
		var one := bubbles[i]
		one.age += delta * 0.6
		one.at += Vector2(sin(one.age * 9.0 + one.own) * 22.0, -46.0 - one.wide * 5.0) * delta
		if one.age >= 1.0:
			bubbles.remove_at(i)
	visible = not bubbles.is_empty() or prey != null
	if visible:
		queue_redraw()


func rest() -> void:
	act = Act.REST
	wait = randf_range(5.0, 9.0)
	prey = null


func stray(up: bool) -> void:
	time = 0.0
	act = Act.STRAY
	if up:
		# one of those who fled is curious, and dives
		for one in creatures.all:
			if one.kind == Company.JELLY and not one.out and not one.guest and (prey == null or one.at.distance_to(creatures.hole) < prey.at.distance_to(creatures.hole)):
				prey = one
		return
	prey = creatures.hatch(Company.JELLY, Vector2(creatures.area.position.x + creatures.area.size.x * randf_range(0.35, 0.7), -90.0))
	prey.guest = true
	prey.plump = 1.0
	prey.born = 1.0
	prey.flash = 0.0
	prey.heading = PI * 0.5


func hunt(delta: float) -> void:
	if act == Act.STRAY:
		prey.goal = creatures.area.get_center() + Vector2((prey.at.x - creatures.area.get_center().x) * 0.5, 30.0)
		prey.haste = 6.5
		prey.flash = maxf(prey.flash, 0.45)
		var near := INF
		for one in seekers:
			near = minf(near, one.at.distance_to(prey.at))
			if time > 2.2:
				after(one, 3.0)
		if prey.at.y > creatures.area.get_center().y - 70.0 and near < 120.0 or time > 8.0:
			flee(delta)
		return
	prey.goal = dodge if time < 1.3 else Vector2(prey.at.x + 60.0 * sin(time * 7.0), -260.0)
	prey.haste = 9.0 if time < 1.3 else minf(16.0, 5.0 + time * 6.0)
	for one in seekers:
		if time < 2.8:
			after(one, 4.2)
	trail(delta)
	if time > 1.3 and prey.at.y < -100.0:
		creatures.all.erase(prey)
		rest()


## The nearest three dart at it, the others look up.
func after(one: Creatures.Creature, haste: float) -> void:
	var closer := 0
	for other in seekers:
		closer += int(other != one and other.at.distance_squared_to(prey.at) < one.at.distance_squared_to(prey.at))
	if closer < 3:
		one.goal = prey.at
		one.haste = haste
		one.flash = maxf(one.flash, 0.7)


func flee(_delta: float) -> void:
	act = Act.FLEE
	time = 0.0
	prey.flash = 1.6
	prey.tempo = 5.0
	# away from the nearest, across the open water
	var near: Creatures.Creature = seekers[0] if not seekers.is_empty() else prey
	for one in seekers:
		if one.at.distance_squared_to(prey.at) < near.at.distance_squared_to(prey.at):
			near = one
	var way := (prey.at - near.at).normalized() if near != prey else Vector2.RIGHT
	dodge = (prey.at + Vector2(way.x, way.y * 0.4).normalized() * 330.0).clamp(creatures.area.position + Vector2(120, 120), creatures.area.end - Vector2(120, 60))
	prey.heading = (dodge - prey.at).angle()
	show.water.ripple(prey.at, 1.2)
	fx.ring(prey.at, 150.0, Looks.HUES[Company.JELLY], 0.7)
	fx.burst(prey.at, 16, Looks.ACCENTS[Company.JELLY], 220.0, 13.0)
	sounds.flight()
	for i in 14:
		bubble(prey.at)


func trail(_delta: float) -> void:
	prey.flash = 1.0
	if bubbles.size() < 70:
		bubble(prey.at + Vector2(0.0, 24.0))


## In the Pool: down through the hole, a moment of nothing, and up again much faster.
func rise(delta: float) -> void:
	if act == Act.STRAY:
		prey.goal = creatures.hole
		prey.haste = 4.6
		if prey.at.distance_to(creatures.hole) < 50.0:
			prey.deep = minf(1.0, prey.deep + delta * 0.9)
		if prey.deep >= 1.0:
			act = Act.FLEE
			time = -1.4
		elif time > 14.0:
			prey.deep = 0.0
			rest()
		return
	if time < 0.0:
		prey.goal = creatures.hole
		if randf() < 0.3:
			bubble(creatures.hole + Vector2.from_angle(randf() * TAU) * 30.0)
		return
	if prey.deep >= 1.0:
		sounds.flight()
		show.water.ripple(creatures.hole, 1.3)
		fx.ring(creatures.hole, 170.0, Looks.HUES[Company.JELLY], 0.8)
		prey.flash = 1.6
		prey.odd = prey.tempo
		prey.tempo = 5.0
		prey.wander = randf() * 100.0
	prey.deep = maxf(0.0, prey.deep - delta * 2.4)
	prey.goal = creatures.hole + Vector2.from_angle(prey.wander) * 330.0
	prey.haste = 11.0
	trail(delta)
	if time > 1.5:
		prey.deep = 0.0
		prey.tempo = prey.odd
		rest()


func bubble(at: Vector2) -> void:
	if bubbles.size() >= 90:
		return
	var one := Bubble.new()
	one.at = at + Vector2.from_angle(randf() * TAU) * randf_range(4.0, 26.0)
	one.wide = randf_range(2.5, 9.0)
	one.own = randf() * TAU
	one.age = randf_range(0.0, 0.3)
	bubbles.append(one)


func _draw() -> void:
	if prey and creatures.where == 1:
		# a light around the one it is all about
		var wide := 150.0 + 20.0 * sin(time * (3.0 if act == Act.STRAY else 14.0))
		spot(prey.at, wide, Color(0.74, 0.66, 1.0, 0.42))
	for one in bubbles:
		var strength := sin(PI * one.age) * 0.85
		draw_circle(one.at, one.wide, Color(0.75, 0.92, 1.0, 0.16 * strength), true, -1.0, true)
		draw_arc(one.at, one.wide, 0.0, TAU, 14, Color(0.85, 0.97, 1.0, strength), 1.4, true)
		draw_circle(one.at - Vector2(one.wide, one.wide) * 0.35, one.wide * 0.22, Color(1, 1, 1, strength), true, -1.0, true)
