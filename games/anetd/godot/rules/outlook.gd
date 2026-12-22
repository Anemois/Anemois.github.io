class_name Outlook
extends RefCounted
## What a tower gets to do in this wave's wind and in the next one: how long balloons stay in its reach.

## A tower that has balloons in reach for less than this part of its range (in calm air) hardly touches them.
const HARDLY := 0.8

## This wave, then the next.
var winds: Array[Vector2] = [Vector2.ZERO, Vector2.ZERO]
var routes: Array[Route] = [Route.new(), Route.new()]


func turn_to(now: Vector2, next: Vector2) -> void:
	winds = [now, next]
	for i in 2:
		routes[i].build(winds[i])


## Which wave: 0 this one, 1 the next.
func air(which: int, stats: Dictionary, spot: Vector2) -> float:
	return routes[which].air_in(spot + winds[which] * float(stats.drift), stats.range)


## The seconds a plain balloon spends in reach.
func seconds(which: int, stats: Dictionary, spot: Vector2, wave: int) -> float:
	return air(which, stats, spot) / (Tuning.LAYER_SPEED[1] * Tuning.hurry(wave + which))


## A Beacon works through others, so it never misses.
func misses(which: int, stats: Dictionary, spot: Vector2) -> bool:
	return stats.get("aura", 0.0) <= 0.0 and air(which, stats, spot) < HARDLY * float(stats.range)


## The towers that hardly touch this wave (where they stand) or the next (where they will stand).
func missing(which: int, towers: Array[Tower]) -> Array[Tower]:
	return towers.filter(func(tower: Tower) -> bool:
		return misses(which, tower.stats, tower.plan if which == 1 or tower.sail < 1.0 else tower.pos))
