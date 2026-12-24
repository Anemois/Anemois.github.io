class_name Standing
extends RefCounted
## What the pennants, the course and its cargo make of a tower at a place, in one wave. The battle, the bot, the advice
## and the screen all ask here, so that the game never advises against its own rules. Outlook keeps one for this wave
## and one for the next.

var pennants: Array[String] = []
## What the course in this wave does (its entry in Courses.LIST) and the kind its cargo is for.
var rules := {}
var kit := ""
var wind := Vector2.ZERO
var route: Route
## The two rivers of a Swinging wind, or none.
var rivers: Array[Route] = []


func flies(pennant: String) -> bool:
	return pennant in pennants


func is_plain() -> bool:
	return pennants.is_empty() and rules.is_empty() and kit == ""


## How many of these places are near enough to count as company.
func company(spot: Vector2, others: PackedVector2Array, far: float) -> int:
	var count := 0
	for other in others:
		count += int(spot.distance_squared_to(other) <= far * far)
	return count


## How much faster it fires here (0.5: half as fast again). others: where all the other towers stand.
func haste(stats: Dictionary, spot: Vector2, others: PackedVector2Array) -> float:
	var sum := 0.0
	if flies("lone"):
		sum += Pennants.LONE_HASTE if company(spot, others, Pennants.LONE_FAR) == 0 else -Pennants.LONE_SLOW
	if flies("loose") and near_river(spot):
		sum -= Pennants.TUG_SLOW
	if not rivers.is_empty() and not on_both(stats, spot):
		sum -= float(rules.others)
	return sum


## How much harder it hits here. still: waves won in this place; far: it has just sailed far for this wave.
func might(kind: String, spot: Vector2, others: PackedVector2Array, still: int, far: bool) -> float:
	var sum := 1.0
	if flies("close"):
		var many := company(spot, others, Pennants.CLOSE_FAR)
		sum += Pennants.CLOSE_MORE * mini(many, Pennants.CLOSE_MOST) if many >= Pennants.CLOSE_LEAST else -Pennants.CLOSE_LESS
	if flies("fresh"):
		sum += Pennants.FRESH_MORE if far else -Pennants.FRESH_LESS
	if flies("old"):
		sum += Pennants.OLD_MORE * mini(still, Pennants.OLD_MOST) - Pennants.OLD_LESS
	if far and rules.get("tired", 0.0) > 0.0:
		sum -= float(rules.tired)
	if kit == kind:
		sum += Courses.KIT_MORE
	return maxf(0.2, sum)


## Loose anchors: so close to the river its current tugs at the tower.
func near_river(spot: Vector2) -> bool:
	return is_near(route, spot)


static func is_near(river: Route, spot: Vector2) -> bool:
	for i in range(0, river.points.size(), 2):
		if river.points[i].distance_squared_to(spot) < Pennants.TUG_FAR * Pennants.TUG_FAR:
			return true
	return false


## Whether it touches both rivers of a Swinging wind.
func on_both(stats: Dictionary, spot: Vector2) -> bool:
	return rivers.all(func(river: Route) -> bool: return Outlook.touches(river, stats, spot))


## How much harder a hit on this part of the river is, for what flies there from a tower's place.
func along(kind: String, spot: Vector2, point: Vector2, d: float) -> float:
	var more := 1.0
	if flies("tail") and kind in ["needler", "mortar"]:
		more *= tail(wind, point - spot)
	if flies("last"):
		more *= Pennants.LAST_MORE if d > route.length * Pennants.LAST_PART else Pennants.LAST_LESS
	if flies("headwind"):
		more *= route.exposed(d)
	return more


## Tail shot: how much harder something hits that flies this way.
static func tail(air: Vector2, way: Vector2) -> float:
	var with := way.normalized().dot(air)
	return 1.0 + with * (Pennants.TAIL_MORE if with > 0.0 else Pennants.TAIL_LESS)
