class_name Crumbs
extends Habit
## Frills behind Stars: a Star leaves golden crumbs, and a small procession of Frills eats them up and grows plump.

const STEP := 14.0
const LASTS := 12.0
## so many Frills go behind one Star
const FILE := 3
const CRUMB := Color("ffcf6a")


class Crumb:
	var star: Creatures.Creature
	var at := Vector2.ZERO
	var n := 0
	## which of those behind the Star it is for
	var who := 0
	var age := 0.0


var crumbs: Array[Crumb] = []
## how many each Star has laid, and where the last one lies
var laid := {}
var last := {}
var lit := 0.0


func _init() -> void:
	material = Textures.additive()


func clear() -> void:
	crumbs.clear()
	laid.clear()
	last.clear()
	lit = 0.0


func advance(delta: float, holds: bool, share: float) -> void:
	gather(Company.Bond.FEED)
	var full := with_room(share)
	lit = move_toward(lit, 1.0 if holds and pool.count(1) > 0 else 0.0, delta * 0.5)
	for i in range(crumbs.size() - 1, -1, -1):
		crumbs[i].age += delta
		if crumbs[i].age > LASTS or not holds and crumbs[i].age > 1.0 and randf() < delta * 2.0:
			crumbs.remove_at(i)
	if holds and not partners.is_empty():
		var files := leaders(full)
		for i in partners.size():
			partners[i].haste = 3.6
			@warning_ignore("integer_division")
			lay(partners[i], maxi(1, full / files + int(i < full % files)))
	elif not laid.is_empty():
		laid.clear()
		last.clear()
	for i in seekers.size():
		var one := seekers[i]
		if holds and i < full and not partners.is_empty():
			@warning_ignore("integer_division")
			follow(one, partners[i % leaders(full)], i / leaders(full))
		else:
			one.dim_goal = 0.6 if holds and share > 0.0 else one.dim_goal
		one.plump = maxf(0.0, one.plump - delta * 0.035)
	visible = not crumbs.is_empty()
	if visible:
		queue_redraw()


## How many Stars have Frills behind them: a few long files are easier to see than many short ones.
func leaders(full: int) -> int:
	return clampi(ceili(float(full) / FILE), 1, partners.size())


func lay(star: Creatures.Creature, each: int) -> void:
	if not last.has(star):
		last[star] = star.at
		laid[star] = 0
	if star.at.distance_to(last[star]) < STEP:
		return
	last[star] = star.at
	laid[star] += 1
	var crumb := Crumb.new()
	crumb.star = star
	crumb.n = laid[star]
	crumb.who = crumb.n % each
	crumb.at = star.at - star.speed.normalized() * 26.0 + Vector2.from_angle(crumb.n * 2.4) * 7.0
	crumbs.append(crumb)


## Its next crumb, but it leaves room for those in front.
func follow(one: Creatures.Creature, star: Creatures.Creature, k: int) -> void:
	var behind := 4 + 4 * k
	one.haste = 1.9
	one.goal = star.at - Vector2.from_angle(star.heading) * (80.0 + 56.0 * k)
	for crumb in crumbs:
		if crumb.star == star and crumb.who == k and laid[star] - crumb.n >= behind:
			one.goal = crumb.at
			if one.at.distance_to(crumb.at) < 24.0:
				one.plump = minf(1.0, one.plump + 0.22)
				one.flash = 0.9
				fx.burst(crumb.at, 4, CRUMB, 60.0, 9.0)
				crumbs.erase(crumb)
			return


func _draw() -> void:
	for crumb in crumbs:
		var strength := minf(1.0, crumb.age * 2.0) * clampf((LASTS - crumb.age) * 0.25, 0.0, 1.0)
		var beat := 0.85 + 0.15 * sin(creatures.clock * 3.0 + crumb.n)
		spot(crumb.at, 21.0 * beat, Color(1.0, 0.68, 0.22, 0.85 * strength))
		spot(crumb.at, 6.5, Color(1.0, 0.92, 0.62, strength))
