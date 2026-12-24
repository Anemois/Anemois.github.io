class_name Partner
extends Bot
## A bot that plays one of two jobs. CALL wires cars by day, and at night leads the horde away to one after the other;
## CARRY fills the tank, and at night fetches the rest while they are gone. SIDE is a pair with both skills whose
## second never leaves the first: the proof that two places need two people (test/pairs.gd).

enum {CALL, CARRY, SIDE}

const NAMES: Array[String] = ["call", "carry", "side"]
const FAR := 9.0  # a howling car this near the generator would call them to it
const EARLY := 12.0  # it goes when this much is missing: on the way back it will be more
const LATE := 18.0
const READY := 2  # cars it wants to have ready to howl at night

var role := CARRY
var leads := true  # of a SIDE pair: goes ahead
var _wiring := -1
var _calling := -1
var _caught := 0
var _can := Vector2.ZERO
var _last_can := Vector2.ZERO


func _init(role_ := CARRY, leads_ := true) -> void:
	role = role_
	leads = leads_


func _suits(world: World) -> int:
	var fits := super(world)
	if world.phase == World.DAY or fits == WATCH:
		return fits
	if role == CARRY:
		return USUAL if fits == LURE else fits
	return LURE


func _other(world: World, me: Fighter) -> Fighter:
	for p in world.players:
		if p != me and p.standing():
			return p
	return null


# --- the day ---

func _day(world: World, me: Fighter, o: Order) -> Order:
	var with := _other(world, me)
	if role == SIDE and not leads and with:
		return _along(world, me, with, o)
	var full := world.fuel >= world.tank() - 4.0 or world.cans.is_empty()
	if not me.carrying and (role == CALL or (role == SIDE and full)):
		var car := _to_wire(world, me)
		var left := world.day_time - world.time
		if car >= 0 and left > Noises.car_middle(car).distance_to(me.pos) * 1.3 / Fighter.SPEED + World.WIRE + 5.0:
			if world.dead_car(me.pos) == car:
				o.use = true
			else:
				o.move = me.pos.direction_to(_ahead(me.pos, Noises.car_middle(car)))
			return o
	return super(world, me, o)


## The second of a SIDE pair: never far from the first, but with hands of its own.
func _along(world: World, me: Fighter, with: Fighter, o: Order) -> Order:
	var to := with.pos
	if me.carrying:
		to = Block.GENERATOR
	elif world.fuel < world.tank() - 4.0:
		for c in world.cans:
			var at := Vector2(c.x, c.y)
			if at.distance_to(with.pos) < 6.0 and not (world.strays.can == at and world.strays.guarded(world)):
				to = at
	if me.pos.distance_to(to) > (1.8 if to == with.pos else 0.4):
		o.move = me.pos.direction_to(_ahead(me.pos, to))
	return o


## The nearest dead car worth it: far from the generator, and with nobody around it.
func _to_wire(world: World, me: Fighter) -> int:
	var best := -1
	var near := 60.0
	for car in Block.CARS.size():
		var at := Noises.car_middle(car)
		if car in world.noises.cars or world.noises.howling(car) or at.distance_to(Block.GENERATOR) < FAR:
			continue
		var far := at.distance_to(me.pos) - (3.0 if car == _wiring else 0.0)
		if far < near and _around(world.horde, at, 5.0) < 4:
			near = far
			best = car
	_wiring = best
	return best


# --- the night ---

func _night(world: World, me: Fighter, o: Order) -> Order:
	_wiring = -1
	_calling = -1
	_can = Vector2.ZERO
	# those who follow a noise don't look around: it walks right past their backs
	_shy = 0.06 if role != CALL and world.quiet > 0 and (me.carrying or world.fuel < world.tank() - EARLY) else 1.0
	super(world, me, o)
	# caught on the corner of a car: back to the middle of the cell first
	_caught = 8 if o.move and _caught <= 0 and me.pos.distance_squared_to(me.before) < 0.0001 else _caught - 1
	if _caught > 0:
		o.move = me.pos.direction_to(Block.centre(Block.cell_of(me.pos)))
	var close := _nearest(world.horde, me.pos)
	if role == CALL and _other(world, me) and (me.carrying or me.left_can):
		o.fire = me.carrying > 0  # not mine: down with it, and away
		return o
	if me.carrying or me.left_can or _can:
		# quietly past their backs: a shot puts the can down, and calls them
		o.shove = close < 1.5
		var full := world.fuel > world.tank() - 8.0 and me.pos.distance_to(Block.GENERATOR) < 4.0
		o.fire = o.fire and close < (5.0 if full else (3.5 if _can and not me.left_can else 1.7))
		if me.carrying:
			o.throw = false
			# down with it where it has no room yet, or in the middle of them
			o.fire = (full and close < 5.0) or (me.crowding > 3 and me.health < 60.0 and world.lit())
		o.use = o.use or (me.left_can != Vector2.ZERO and not o.fire)
		return o
	if _calling >= 0 and Noises.car_away(_calling, me.pos) < 1.2:
		o.aim = Noises.car_middle(_calling)
		o.shove = true
		o.fire = false
	elif _wiring >= 0 and world.dead_car(me.pos) == _wiring and _around(world.horde, me.pos, 2.5) == 0:
		o.use = true
		o.fire = false
		o.move = Vector2.ZERO
	return o


## What it does besides fighting: the second stays with the first, the caller goes from car to car.
func _errand(world: World, me: Fighter) -> Vector2:
	var with := _other(world, me)
	if role == SIDE and not leads:
		return with.pos if with and with.pos.distance_to(me.pos) > 2.5 else Vector2.ZERO
	if role == CARRY or _now == WATCH or world.phase != World.NIGHT:
		return Vector2.ZERO
	var ready := _ready_car(world, me)
	if world.quiet <= 1 and world.horde.count > 60 and ready >= 0:
		_calling = ready
		return Noises.car_middle(ready)
	if world.noises.cars.size() < READY or ready < 0:
		var car := _to_wire(world, me)
		if car >= 0:
			return Noises.car_middle(car)
	return Noises.car_middle(ready) if ready >= 0 and role == CALL else Vector2.ZERO


## A near car that can howl, better on the other side than where the friend is, unless they stand all around it.
func _ready_car(world: World, me: Fighter) -> int:
	var best := -1
	var near := 60.0
	var with := _other(world, me)
	for car in world.noises.cars:
		var at := Noises.car_middle(car)
		var far := at.distance_to(me.pos)
		far += 0.4 * _around(world.horde, at, 7.0)
		if role == CALL and with:
			far -= 0.4 * at.distance_to(with.pos)
		if far < near and at.distance_to(Block.GENERATOR) >= FAR and _around(world.horde, at, 4.0) < 12:
			near = far
			best = car
	return best


func _nearest(h: Horde, at: Vector2) -> float:
	var near := 99.0
	for i in h.count:
		if h.down[i] <= 0.0:
			near = minf(near, at.distance_squared_to(Vector2(h.x[i], h.z[i])))
	return sqrt(near)


func _seen_car(world: World, me: Fighter) -> Vector2:
	return Vector2.ZERO if role == CARRY and _other(world, me) else super(world, me)


## Petrol in the night: as soon as most of a can fits, and better a can nobody stands around.
func _can_to_fetch(world: World, me: Fighter) -> Vector2:
	if _other(world, me) and (role == CALL or not leads):
		return Vector2.ZERO
	if world.phase != World.NIGHT or world.fuel >= World.NIGHT_TIME - world.time - 1.0 or world.fuel > world.tank() - EARLY:
		_fetching = false
		return Vector2.ZERO
	# while they are called away, or when it can't wait any longer; until then it guards the generator
	_fetching = _fetching or world.quiet > 4 or world.fuel < LATE or world.horde.count < 20
	if not _fetching:
		return Vector2.ZERO
	var best := INF
	var to := Vector2.ZERO
	for c in world.cans:
		var at := Vector2(c.x, c.y)
		var cost := at.distance_to(me.pos) * 0.6 + at.distance_to(Block.GENERATOR) + 0.4 * _around(world.horde, at, 6.0) - 0.4 * c.z
		cost -= 4.0 if at == _last_can else 0.0
		if cost < best:
			best = cost
			to = at
	_can = to
	_last_can = to
	return to
