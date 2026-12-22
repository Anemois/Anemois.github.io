class_name Bonds
extends RefCounted
## What towers do together: the arcs between storm lanterns, and what a Beacon shares.
## Also answers "what if": a tower with these stats at that spot.

enum {CHILL = 1, BURN = 2, BREAK = 4}


## What this tower's own hits do, and a Beacon can share.
static func gift(kind: String, stats: Dictionary) -> int:
	match kind:
		"needler":
			return BREAK if stats.breaks else 0
		"mortar":
			return (BREAK if stats.breaks else 0) | (BURN if stats.ember > 0.0 else 0)
		"bellows":
			return CHILL if stats.chill > 0.0 else 0
	return 0


## The lanterns that an arc would join to a lantern with these stats at this spot. planned: where all will stand next.
static func partners(battle: Battle, stats: Dictionary, spot: Vector2, planned: bool, but: Tower = null) -> Array[Tower]:
	return battle.towers.filter(func(other: Tower) -> bool:
		return other.kind == "lantern" and other != but \
			and spot.distance_to(other.plan if planned else other.pos) <= maxf(stats.fence, other.stats.fence))


## The places on the route, as distances along it, where a line between two spots crosses it.
static func cuts(route: Route, a: Vector2, b: Vector2) -> PackedFloat32Array:
	var found := PackedFloat32Array()
	var way := b - a
	var side := way.cross(route.points[0] - a)
	for i in range(1, route.points.size()):
		var next := way.cross(route.points[i] - a)
		if (side > 0.0) != (next > 0.0):
			var part := side / (side - next)
			var spot := route.points[i - 1].lerp(route.points[i], part)
			var along := (spot - a).dot(way) / way.length_squared()
			if along > 0.0 and along < 1.0:
				found.append((i - 1 + part) * Route.GAP)
		side = next
	return found


static func fences(battle: Battle) -> Array[Dictionary]:
	var made: Array[Dictionary] = []
	for i in battle.towers.size():
		var a := battle.towers[i]
		if a.kind != "lantern" or a.sail < 1.0:
			continue
		for j in i:
			var b := battle.towers[j]
			if b.kind != "lantern" or b.sail < 1.0 or a.pos.distance_to(b.pos) > maxf(a.stats.fence, b.stats.fence):
				continue
			# the stronger of the two makes the arc
			var strong := a if a.stats.fence_damage >= b.stats.fence_damage else b
			made.append({
				"a": a, "b": b, "cuts": cuts(battle.route, a.pos, b.pos), "damage": strong.stats.fence_damage, "cold": strong.stats.cold_bonus,
				"fork": strong.stats.fork, "fork_damage": strong.stats.damage, "gifts": a.gifts | b.gifts, "rest": 0.0,
			})
	return made


## The towers in the light of a Beacon with these stats at this spot.
static func lit(battle: Battle, stats: Dictionary, spot: Vector2, planned: bool, but: Tower = null) -> Array[Tower]:
	return battle.towers.filter(func(other: Tower) -> bool:
		return other != but and spot.distance_to(other.plan if planned else other.pos) <= stats.aura)


## All gifts of these towers together.
static func pool(towers: Array[Tower]) -> int:
	var all := 0
	for tower in towers:
		all |= gift(tower.kind, tower.stats)
	return all


## What each tower gets from the Beacons that reach it: the strongest haste, and every shared gift.
static func share_light(battle: Battle) -> void:
	for tower in battle.towers:
		tower.haste = 0.0
		tower.spark = 0
		tower.gifts = 0
	for beacon in battle.towers:
		if beacon.kind != "lantern" or beacon.stats.aura <= 0.0:
			continue
		var there := lit(battle, beacon.stats, beacon.pos, false, beacon)
		var gifts := pool(there) if beacon.stats.gathers else 0
		beacon.gifts |= gifts
		for tower in there:
			tower.gifts |= gifts
			if beacon.stats.haste > tower.haste:
				tower.haste = beacon.stats.haste
				tower.spark = beacon.stats.spark
