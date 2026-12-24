class_name Strays
extends RefCounted
## By day, once: a few of them stand around a big can, next to a car that can still howl. Whoever shoves the car sees
## what an alarm does, and the can is free. They bite, but by day nobody dies of it.

const MANY := 8
const GUARD := 2.4  # how close around the can they stand
const LEAST := 40.0  # health that is left to whoever they bite by day
const PACE := 1.5
const SEES := 3.4

var can := Vector2.ZERO  # the one they stand around
var car := -1  # -1 when it has howled, or without strays


## Among the big cans of the day the first with a car near enough to be seen with it, but not on top of it.
func begin(world: World, r: RandomNumberGenerator) -> void:
	for i in world.cans.size():
		var at := Vector2(world.cans[i].x, world.cans[i].y)
		if world.big(int(world.cans[i].z)) and _car_by(at, world) >= 0:
			_stand(at, world, r)
			return
	# none lies well: the last one moves
	for at: Vector2 in Block.CANS_FAR:
		if _car_by(at, world) >= 0:
			world.cans[-1] = Vector3(at.x, at.y, world.cans[-1].z)
			_stand(at, world, r)
			return


func _car_by(at: Vector2, world: World) -> int:
	for one in Block.CARS.size():
		var far := Noises.car_away(one, at)
		if far > 2.8 and far < 8.5 and not one in world.noises.cars:
			return one
	return -1


func _stand(at: Vector2, world: World, r: RandomNumberGenerator) -> void:
	can = at
	car = _car_by(at, world)
	world.noises.cars.append(car)
	for i in 60:
		if world.horde.count >= MANY:
			return
		var spot := at + Vector2.from_angle(r.randf() * TAU) * r.randf_range(0.7, GUARD)
		if world.grid[Block.cell_of(spot)] == Block.OPEN:
			world.horde.add(spot, Horde.WALKER, PACE)


## Is the can still guarded?
func guarded(world: World) -> bool:
	if car < 0 or not can:
		return false
	for i in world.horde.count:
		if can.distance_squared_to(Vector2(world.horde.x[i], world.horde.z[i])) < 9.0:
			return true
	return false


## Can somebody there shove the car, pointing at that spot?
func beside(at: Vector2, aim: Vector2) -> bool:
	return car >= 0 and Noises.car_away(car, at) < 2.4 and (Noises.car_away(car, aim) < 1.0 or Noises.car_away(car, at + at.direction_to(aim) * 0.8) < 1.0)


## What one of them wants by day: whoever comes close, the noise, or to stand around the can.
func way(i: int, at: Vector2, world: World) -> Vector2:
	var h := world.horde
	if h.heard[i] > 0.0:
		return Vector2.INF  # the horde's own rules for noise
	for p in world.players:
		if p.standing() and at.distance_to(p.pos) < SEES and at.distance_to(can) < 7.0:
			if at.distance_to(p.pos) < 1.0 and h.bite[i] <= 0.0:
				h.bite[i] = 1.0
				world.bite_player(p, 2.5, at.direction_to(p.pos))
			return at.direction_to(p.pos)
	var home := can + Vector2.from_angle(h.uid[i] * 2.4) * (0.8 + fposmod(h.uid[i] * 0.618, 1.0) * 1.4)
	return at.direction_to(home) * clampf(at.distance_to(home) - 0.3, 0.0, 0.7) if car >= 0 else Vector2.ZERO
