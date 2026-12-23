class_name Outlook
extends RefCounted
## What a tower gets to do in this wave's wind and in the next one: how long balloons stay in its reach.

## A tower that has balloons in reach for less than this part of its range (in calm air) hardly touches them.
const HARDLY := 0.8

## This wave, then the next.
var winds: Array[Vector2] = [Vector2.ZERO, Vector2.ZERO]
var routes: Array[Route] = [Route.new(), Route.new()]
## Whether the pennant Headwind flies, see Route.
var headwind := false
## Waves before this one come quicker, see Ascent.
var summit := 0


func turn_to(now: Vector2, next: Vector2) -> void:
	winds = [now, next]
	for i in 2:
		routes[i].headwind = headwind
		routes[i].build(winds[i])


## Which wave: 0 this one, 1 the next.
func air(which: int, stats: Dictionary, spot: Vector2) -> float:
	return routes[which].air_in(spot + winds[which] * float(stats.drift), stats.range)


## The seconds a plain balloon spends in reach.
func seconds(which: int, stats: Dictionary, spot: Vector2, wave: int) -> float:
	return air(which, stats, spot) / (Tuning.LAYER_SPEED[1] * Ascent.hurry(wave + which, summit))


## A Beacon works through others, and a far lance sees the whole sky: they never miss.
func misses(which: int, stats: Dictionary, spot: Vector2) -> bool:
	return stats.get("aura", 0.0) <= 0.0 and not stats.get("far", false) and air(which, stats, spot) < HARDLY * float(stats.range)


## The towers that hardly touch this wave (where they stand) or the next (where they will stand).
func missing(which: int, towers: Array[Tower]) -> Array[Tower]:
	return towers.filter(func(tower: Tower) -> bool:
		return misses(which, tower.stats, _place(which, tower)) and not (tower.kind == "lantern" and _has_arc(which, tower, towers)))


func _place(which: int, tower: Tower) -> Vector2:
	return tower.plan if which == 1 or tower.sail < 1.0 else tower.pos


## An arc across the route works even when the lantern itself is out of reach.
func _has_arc(which: int, tower: Tower, towers: Array[Tower]) -> bool:
	var spot := _place(which, tower)
	return towers.any(func(other: Tower) -> bool:
		return other != tower and other.kind == "lantern" \
			and spot.distance_to(_place(which, other)) <= maxf(tower.stats.fence, other.stats.fence) \
			and not Bonds.cuts(routes[which], spot, _place(which, other)).is_empty())


## The straight line from this spot that has the most balloons on it: much of the route, and where the air is slow.
## Gives its direction, how much of the trip it meets, and how often it crosses the route.
func sight(which: int, stats: Dictionary, spot: Vector2) -> Array:
	var points := routes[which].points
	var center := spot + winds[which] * float(stats.drift)
	var best := [Vector2.RIGHT, 0.0, 0]
	for i in range(0, points.size(), 3):
		if points[i].x < 6.0 or points[i].distance_to(center) > (9999.0 if stats.get("far", false) else stats.range):
			continue
		var way := (points[i] - spot).normalized()
		var met := 0.0
		var times := 0
		var on := false
		for k in range(0, points.size(), 2):
			var to := points[k] - spot
			var was := on
			on = absf(to.cross(way)) < Arms.LINE and to.dot(way) > 0.0 and points[k].x > 6.0
			if on:
				times += int(not was)
				# what a harpoon would pull back counts double
				var back: bool = stats.get("drag", 0.0) > 0.0 and k > 0 and (points[k] - points[k - 1]).dot(way) > 0.8
				met += Route.GAP * (4.0 if back else 2.0) / routes[which].flow[k]
		if met > best[1]:
			best = [way, met, times]
	return best
