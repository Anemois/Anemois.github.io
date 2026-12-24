class_name Gust
extends RefCounted
## The player's own breath of wind, once a wave: it gathers everything on the river below one place back at that
## place, where the air then stands still for a moment. It does no harm by itself: what matters is which
## towers reach that place, whether plates open there or kites hang there, and how many have come by but not got away.

## How tight a crowd it makes of what it gathers, as a part of the river below that place.
const TIGHT := 0.08
## An airship is too heavy: it only goes this part of the way.
const HEAVY := 0.3
## It sets off fast and comes to rest slowly.
const RUSH := 3.2
const LEAST := 60.0
## There the river and the gust hold each other for so many seconds: in this still air, from a little above the place
## to the end of the crowd, everything tumbles on the spot, also what comes down the river meanwhile.
const STILL := 20.0
const CRAWL := 0.03
const ABOVE := 50.0
const BELOW := 30.0
## Upside down their soft side shows: hits do this much more, and plates hang open.
const BARE := 4.0
## So near to the river a press takes hold of it.
const NEAR := 58.0


## The place on the river nearest to a spot as a distance along it, or -1 when the spot is not on the river.
static func grip(route: Route, spot: Vector2, near := NEAR) -> float:
	var best := -1
	var least := near * near
	for i in route.points.size():
		var far := route.points[i].distance_squared_to(spot)
		if far < least:
			least = far
			best = i
	return minf(best * Route.GAP, route.length) if best >= 0 else -1.0


## Where the air stands still when it is blown to this place.
static func still(route: Route, d: float) -> Vector2:
	return Vector2(d - ABOVE, d + (route.length - d) * TIGHT + BELOW)


static func caught(battle: Battle, d: float) -> Array[Balloon]:
	return battle.balloons.filter(func(b: Balloon) -> bool: return b.layers > 0 and b.d >= d)


## How far it carries this one when it is blown to this place.
static func way_back(b: Balloon, d: float) -> float:
	return (b.d - d) * (1.0 - TIGHT) * (HEAVY if b.kind == "airship" else 1.0)


static func blow(battle: Battle, d: float) -> int:
	if battle.phase != Battle.Phase.FIGHT or not battle.breath:
		return 0
	var found := caught(battle, d)
	# into empty air is a slip of the hand, not a breath
	if found.is_empty():
		return 0
	# without it the harbour would fall this very moment
	var saves := needed(battle, open_from(battle))
	battle.breath = false
	for b in found:
		b.blown = way_back(b, d)
		b.push = 0.0
	battle.still = still(battle.route, d)
	battle.still_left = STILL
	battle.events.append(["gust", d, found.size(), saves])
	return found.size()


## One step of the way back.
static func carry(b: Balloon, dt: float) -> void:
	var far := minf(b.blown, (b.blown * RUSH + LEAST) * dt)
	b.blown -= far
	b.d = maxf(0.0, b.d - far)


## The heart of the player's trap: where on the river the most towers reach it, counted by what was paid for them.
static func trap(battle: Battle) -> float:
	var route := battle.route
	var best := 0.0
	var most := 0.0
	for i in range(0, route.points.size(), 4):
		var worth := 0.0
		for tower in battle.towers:
			var reach: float = tower.stats.range
			if not tower.stats.get("aura", 0.0) > 0.0 and route.points[i].distance_squared_to(tower.reach_center(battle.wind)) < reach * reach:
				worth += tower.spent
		# close to the harbour there is little below it to gather
		worth *= minf(1.0, (route.length - i * Route.GAP) / 600.0)
		if worth > most:
			most = worth
			best = i * Route.GAP
	return best


## The river's last stretch, where nothing can hurt them any more: from the end of the last reach to the harbour.
static func open_from(battle: Battle) -> float:
	var route := battle.route
	for i in range(route.points.size() - 1, -1, -1):
		for tower in battle.towers:
			var reach: float = tower.stats.range
			if not tower.stats.get("aura", 0.0) > 0.0 and route.points[i].distance_squared_to(tower.reach_center(battle.wind)) < reach * reach:
				return i * Route.GAP
	return 0.0


## The lives that what has slipped past every tower would cost.
static func slipping(battle: Battle, from: float) -> int:
	var cost := 0
	for b in battle.balloons:
		if b.layers > 0 and b.d > from:
			cost += b.layers + int(Tuning.KINDS[b.kind].leak)
	return cost


## The harbour is about to fall and the breath is still there.
static func needed(battle: Battle, from: float) -> bool:
	return battle.phase == Battle.Phase.FIGHT and battle.breath and slipping(battle, from) >= battle.lives
