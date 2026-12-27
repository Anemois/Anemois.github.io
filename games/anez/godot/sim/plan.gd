class_name Plan
extends RefCounted
## What tonight's plan is here, and what of it is still missing: the walls worth their boards, the car and the can that
## matter. It follows from the street alone, so the outlines, the voice, the bots and a guest's copy read the same.
## A place for boards is [middle, turn]; a wall is a list of them that shuts one way from house to house.

const SNAP := 2.6  # metres from the mouse to the middle of an outline that takes the boards
const DONE := 1.6  # and this near to one that stands already nothing is built: a click too many costs no board
const HEARS := 24.0  # around a car: who will surely come to it
const ENOUGH := 30  # bodies there that make it time to call
const OUT := 3.0  # metres from the generator to where one holds an open road: further north the voice would lie over it

# across each entrance where it is narrowest, and once more close behind
const SHUT: Array[Array] = [
	[[Vector2(7.5, 21.5), 1], [Vector2(7.5, 24.5), 1], [Vector2(7.5, 27.5), 1]],
	[[Vector2(27.5, 5.5), 0], [Vector2(30.5, 5.5), 0], [Vector2(32.5, 5.5), 0]],
	[[Vector2(51.5, 23.5), 1], [Vector2(51.5, 26.5), 1], [Vector2(56.5, 19.5), 0], [Vector2(58.5, 19.5), 0]],
	[[Vector2(7.5, 37.5), 1]],
]
const AGAIN: Array[Array] = [
	[[Vector2(5.5, 21.5), 1], [Vector2(5.5, 24.5), 1], [Vector2(5.5, 27.5), 1]],
	[[Vector2(27.5, 3.5), 0], [Vector2(30.5, 3.5), 0], [Vector2(32.5, 3.5), 0]],
	[[Vector2(53.5, 23.5), 1], [Vector2(53.5, 26.5), 1], [Vector2(56.5, 17.5), 0], [Vector2(58.5, 17.5), 0]],
]
# the crossing itself: on the first day everything is close by
const CROSSING: Array[Array] = [
	[[Vector2(23.5, 21.5), 1], [Vector2(23.5, 24.5), 1], [Vector2(23.5, 27.5), 1]],
	[[Vector2(27.5, 30.5), 0], [Vector2(30.5, 30.5), 0], [Vector2(32.5, 30.5), 0]],
]
# all around the generator, with room inside for whoever has to start it
const SHELTER: Array[Array] = [
	[Vector2(28.5, 21.5), 0], [Vector2(31.5, 21.5), 0], [Vector2(32.5, 23.5), 1], [Vector2(32.5, 25.5), 1],
	[Vector2(31.5, 26.5), 0], [Vector2(28.5, 26.5), 0], [Vector2(27.5, 24.5), 1], [Vector2(27.5, 22.5), 1],
]

static var _streets := Block.grid()


# --- walls ---

## The walls of tonight, the most important first: only those the boards at hand can finish. The first one stands there
## in any case, as long as there are boards to be had.
static func walls(world: World) -> Array[Array]:
	var out: Array[Array] = []
	var left := world.planks
	for wall in _wanted(world):
		var need := gaps(world, wall).size()
		if need > left and not (out.is_empty() and (left > 0 or world.crates.any(func(c: Array) -> bool: return c[1] == 0))):
			break
		out.append(wall)
		left -= need
	return out


static func _wanted(world: World) -> Array[Array]:
	match world.kind:
		Kinds.PLAIN: return CROSSING
		Kinds.ROAD: return [SHUT[world.road], AGAIN[world.road]]
		Kinds.STORM: return [SHELTER]
		Kinds.RUNNERS:
			# two ways shut leave one to fight for, another one each time
			var first := absi(hash([world.fortune(), world.night, "shut"])) % 3
			return [SHUT[first], SHUT[(first + 1) % 3], SHUT[(first + 2) % 3]]
	return []


## The cells boards there have to fill.
static func cells(spot: Array) -> PackedInt32Array:
	var out := PackedInt32Array()
	var middle := Block.cell_of(spot[0] as Vector2)
	for i in range(-1, 2):
		var cell := middle + (i if spot[1] == 0 else i * Block.W)
		if _streets[cell] == Block.OPEN:
			out.append(cell)
	return out


static func filled(world: World, spot: Array) -> bool:
	for cell in cells(spot):
		if world.grid[cell] != Block.BOARDS:
			return false
	return true


static func gaps(world: World, wall: Array) -> Array[Array]:
	var out: Array[Array] = []
	for spot: Array in wall:
		if not filled(world, spot):
			out.append(spot)
	return out


## Every outline that is still empty.
static func missing(world: World) -> Array[Array]:
	var out: Array[Array] = []
	if world.phase == World.DAY:
		for wall in walls(world):
			out.append_array(gaps(world, wall))
	return out


## Where boards meant for that place go: into the nearest outline, turned the right way, else just there. Empty right
## beside an outline that is filled already.
static func snap(world: World, at: Vector2, turn: int) -> Array:
	var near := SNAP
	var out := [at, turn]
	for spot in missing(world):
		var far := at.distance_to(spot[0] as Vector2)
		if far < near:
			near = far
			out = [spot[0], spot[1]]
			for cell in cells(spot):  # half of it is filled already
				if world.grid[Block.cell_of(spot[0] as Vector2)] != Block.OPEN and world.grid[cell] == Block.OPEN:
					out[0] = Block.centre(cell)
	if near == SNAP:
		for wall in walls(world):
			for spot: Array in wall:
				if at.distance_to(spot[0] as Vector2) < DONE:
					return []
	return out


# --- where to stand ---

## Where the plan wants somebody at night, and what they look at: behind the two walls, on the one road that stays open,
## inside the shelter, beside the car. Empty when there is no such place.
static func post(world: World) -> Array[Vector2]:
	var out: Array[Vector2] = []
	if world.phase != World.DAY:
		return out
	var framed := car(world)
	if framed >= 0:
		var at := Noises.car_middle(framed)
		var side := at + _beside(framed, at.direction_to(Block.GENERATOR))
		return [side, at]
	var shut := walls(world)
	match world.kind:
		Kinds.STORM:
			out = [Block.GENERATOR + Vector2(-1.4, 1.2), Block.GENERATOR]
		Kinds.ROAD:
			if shut:
				var middle: Vector2 = SHUT[world.road][1][0]
				out = [middle.move_toward(Block.GENERATOR, 3.5), middle]
		Kinds.RUNNERS:
			var open := world.gates().filter(func(gate: int) -> bool: return not SHUT[gate] in shut)
			if open.size() == 1:
				var way := Block.GATES[open[0]].get_center()
				out = [Block.GENERATOR.move_toward(way, OUT), way]
	return out


## Just off a car's side, whichever looks that way.
static func _beside(car_: int, way: Vector2) -> Vector2:
	var across := Vector2.DOWN if int(Block.CARS[car_][2]) > int(Block.CARS[car_][3]) else Vector2.RIGHT
	return across * (2.0 if across.dot(way) > 0.0 else -2.0)


# --- the car ---

## Does a car hold tonight? A herd always, one road when there is nothing to build with.
static func by_car(world: World) -> bool:
	return world.kind == Kinds.HERD or (world.kind == Kinds.ROAD and Roads.planks(world.start) == 0)


## The car to make howl next, or -1: by day the nearest one far enough from the generator, at night where most hear it.
static func car(world: World) -> int:
	var best := -1
	var most := -INF
	if not by_car(world) or world.phase > World.NIGHT:
		return best
	for one in world.noises.cars:
		var at := Noises.car_middle(one)
		var far := at.distance_to(Block.GENERATOR)
		if far <= Kinds.LED_FAR or one == world.strays.car:
			continue
		var worth := -far + (minf(around(world, at), 160.0) * 0.15 if world.phase == World.NIGHT else 0.0)
		if worth > most:
			most = worth
			best = one
	return best


## It is quiet, and enough of them are near enough to hear that car.
static func call_now(world: World, one: int) -> bool:
	return one >= 0 and world.phase == World.NIGHT and world.quiet <= 0 and around(world, Noises.car_middle(one)) >= ENOUGH


static func around(world: World, at: Vector2) -> int:
	var n := 0
	var h := world.horde
	for i in range(0, h.count, 2):
		var dx := h.x[i] - at.x
		var dz := h.z[i] - at.y
		n += int(dx * dx + dz * dz < HEARS * HEARS)
	return n * 2


# --- the can ---

## By day the one can that is worth the walk now, from where somebody stands: the most light for the time it takes. Zero
## when none can be brought home any more, or the tank is full. `before` keeps a little, so that it doesn't jump about.
static func can(world: World, i: Fighter, before := Vector2.ZERO) -> Vector3:
	var best := Vector3.ZERO
	var most := -INF
	var room := world.tank() - world.fuel
	if world.phase != World.DAY or room <= 1.0:
		return best
	var left := world.day_time - world.time
	for c in world.cans:
		var at := Vector2(c.x, c.y)
		var takes := Steps.between(i.pos, at) / Fighter.SPEED + Steps.between(at, Block.GENERATOR) / (Fighter.SPEED * Fighter.LOADED) + World.POUR
		if takes > left - 1.0 or taken(world, i, at):
			continue
		var worth := 10.0 * minf(c.z, room) / (takes + 1.0)
		if at == world.strays.can and world.strays.guarded(world):
			worth *= 0.6
		if at.distance_to(before) < 0.5:
			worth += 5.0
		if worth > most:
			most = worth
			best = c
	return best


## Somebody else is nearer to that can, and fetching is what they do.
static func taken(world: World, i: Fighter, at: Vector2) -> bool:
	return world.players.any(func(p: Fighter) -> bool: return p != i and p.standing() and not p.carrying and p.job == Fighter.PETROL and p.pos.distance_to(at) < i.pos.distance_to(at))
