class_name Fear
extends Habit
## Whoever is kept from its partner by somebody it fears: pale, trembling, pressed to the rim. Red rings go out from the one it fears.

const RED := Color("ff6a55")

## after so many seconds it has been understood, and only a little of it stays
const LONG := 16.0

var lit := 0.0
var told := 0.0
var scarers: Array[Creatures.Creature] = []


func clear() -> void:
	lit = 0.0
	told = 0.0


func advance(delta: float, _holds: bool, _share: float) -> void:
	scarers.clear()
	for bond: Company.Bond in [Company.Bond.SHELTER, Company.Bond.FEED]:
		var who := Company.afraid(pool, bond)
		if who >= 0 and Company.at(pool, who) == creatures.where:
			scare(Company.PAIRS[bond][0], who)
	told = 0.0 if scarers.is_empty() else told + delta
	lit = move_toward(lit, 0.0 if scarers.is_empty() else (1.0 if told < LONG else 0.22), delta * 0.7)
	visible = lit > 0.0
	if visible:
		queue_redraw()


func scare(kind: int, who: int) -> void:
	var first := scarers.size()
	for one in creatures.all:
		if one.kind == who and not one.out and one.deep < 0.5 and one.born > 0.3:
			scarers.append(one)
	if scarers.size() == first:
		return
	var middle := creatures.area.get_center()
	for one in creatures.all:
		if one.kind != kind or one.out or one.arrive > 0.0:
			continue
		var near := scarers[first]
		for i in range(first + 1, scarers.size()):
			if scarers[i].at.distance_squared_to(one.at) < near.at.distance_squared_to(one.at):
				near = scarers[i]
		var own := ((one.at - middle) / creatures.area.size).angle()
		var off := angle_difference(((near.at - middle) / creatures.area.size).angle(), own)
		var far := near.at.distance_to(one.at)
		if absf(off) < 0.9:
			own += 0.5 * (1.0 if off >= 0.0 else -1.0)
		else:
			own += 0.12 * sin(creatures.clock * 0.5 + one.wander)
		one.goal = middle + Vector2.from_angle(own) * creatures.area.size * 0.5 * (0.93 + 0.05 * sin(one.wander))
		one.haste = 3.2 if far < 190.0 else 1.3
		one.dim_goal = 0.8
		one.fear = 1.0 if far < 260.0 else 0.4


func _draw() -> void:
	for i in scarers.size():
		var one := scarers[i]
		for n in 2:
			var t := fposmod(creatures.clock * 0.32 + 0.5 * n + 0.23 * i, 1.0)
			draw_arc(one.at, 50.0 + 95.0 * t, 0.0, TAU, 40, Color(RED, 0.42 * lit * sin(PI * t)), 2.5, true)
