class_name Fear
extends Habit
## Whoever shies from somebody who lives here too keeps its distance, a little pale. It costs nothing, so nothing in the water warns of it.

const FAR := 170.0


func advance(_delta: float, _holds: bool, _share: float) -> void:
	for bond: Company.Bond in [Company.Bond.SHELTER, Company.Bond.FEED]:
		var who := Company.afraid(pool, bond)
		if who >= 0 and Company.at(pool, who) == creatures.where:
			shy(Company.PAIRS[bond][0], who)


func shy(kind: int, who: int) -> void:
	for one in creatures.all:
		if one.kind != kind or one.out or one.arrive > 0.0:
			continue
		one.dim_goal = 0.25
		for other in creatures.all:
			if other.kind == who and not other.driven and other.at.distance_to(one.at) < FAR:
				one.goal = (one.at + (one.at - other.at).normalized() * 90.0).clamp(creatures.area.position, creatures.area.end)
				one.haste = 1.8
				break
