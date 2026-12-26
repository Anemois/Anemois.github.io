class_name Forks
extends RefCounted
# Two doors, one choice. Where the way turns a corner, a second room (the twin) stands in the fourth cell of the square,
# with a door from the room before and one to the room after. Behind each door lies something else for the flame to eat.
# The flame decides: the first of the two rooms it burns in is the way, and the doors of the other one fall shut.

const OPEN := 0
# chosen, but somebody is still in the other room: its door waits for them
const WAITS := 1
const SHUT := 2
# how far in from the door the flame has to be, so that a look round the corner decides nothing
const INSIDE := 52.0
# nobody may be this near to a door that falls
const CLEAR := 90.0


# The corners of the way that have room for a twin, as [room, cell]. Never the rift, nor beside it: its plates depend on where
# one comes in.
static func corners(cells: Array[Vector2i], split: int) -> Array[Array]:
	var out: Array[Array] = []
	for m in range(1, cells.size() - 1):
		if absi(m - split) <= 1 or cells[m - 1].x == cells[m + 1].x or cells[m - 1].y == cells[m + 1].y:
			continue
		var cell := cells[m - 1] + cells[m + 1] - cells[m]
		if not cells.has(cell):
			out.append([m, cell])
	return out


# As many as wanted that do not touch each other. The first floor begins with one. [] when this way has too few.
static func pick(cells: Array[Vector2i], split: int, depth: int, wanted: int) -> Array[Array]:
	var out: Array[Array] = []
	for one in corners(cells, split):
		if out.size() < wanted and (out.is_empty() or one[0] - out[-1][0] > 1 and one[1] != out[-1][1]):
			out.append(one)
	if out.size() < wanted or depth == 1 and out[0][0] != 1:
		return []
	return out


# What lies by the bowls. The two rooms of a fork never have the same, one room gives a choice of two.
static func feed(rng: RandomNumberGenerator, dungeon: Dungeon, count: int, split: int) -> void:
	var rooms := dungeon.rooms
	var choice := 2 if split != 2 else 1
	var last := ""
	for i in range(1, count - 1):
		var room := rooms[i]
		if i == split:
			continue
		var left := Feeds.ALL.duplicate()
		var first: String = left.pop_at(rng.randi_range(0, left.size() - 1))
		if first == last:
			# rather not what lay in the room before
			left.append(first)
			first = left.pop_at(0)
		var second: String = left[rng.randi_range(0, left.size() - 1)]
		if room.twin >= 0:
			room.feeds = [first]
			rooms[room.twin].feeds = [second]
		elif i == choice:
			room.feeds = [first, second]
		elif room.task == Tasks.FIGHT or count < 8 or rng.randf() < 0.6:
			room.feeds = [first]
		last = first


static func at(world: World, room: Room) -> Dictionary:
	for fork in world.dungeon.forks:
		if fork.ways.has(room.id):
			return fork
	return {}


# Only where the world is real: a guest hears of it (put).
static func step(world: World) -> void:
	for i in world.dungeon.forks.size():
		var fork := world.dungeon.forks[i]
		if fork.state == OPEN:
			var flame := world.flame
			var room := world.dungeon.room_at(flame.pos)
			if room != null and flame.burning and flame.thief < 0 and fork.ways.has(room.id) and room.area().grow(-INSIDE).has_point(flame.pos):
				choose(world, room)
		elif fork.state == WAITS and _empty(world, fork):
			put(world, i, fork.way, SHUT)
		elif fork.state == SHUT and _caught(world, fork):
			# somebody slipped in as it fell
			put(world, i, fork.way, WAITS)


# This room is the way now.
static func choose(world: World, room: Room) -> void:
	for i in world.dungeon.forks.size():
		var fork := world.dungeon.forks[i]
		if fork.state == OPEN and fork.ways.has(room.id):
			put(world, i, room.id, SHUT if _empty(world, fork, room.id) else WAITS)


# way: the room that was chosen, or -1.
static func put(world: World, i: int, way: int, state: int) -> void:
	var fork := world.dungeon.forks[i]
	if fork.state == state and fork.way == way:
		return
	fork.way = way
	fork.state = state
	if way < 0:
		return
	var other := world.dungeon.rooms[other_way(fork)]
	other.shunned = true
	# from here on one comes in by this side
	world.dungeon.rooms[fork.to].entry = world.dungeon.rooms[fork.to].entries[fork.ways.find(way)]
	world.dungeon.doors[fork.out[fork.ways.find(other.id)]].shut = true
	var door: int = fork.into[fork.ways.find(other.id)]
	world.dungeon.doors[door].shut = state == SHUT
	if state == SHUT and world.dungeon.doors[door].open:
		world.dungeon.close_door(door)
		# whatever is behind it is out of this run, awake or not (a guest hears it from the host)
		if not world.mirror:
			world.foes = world.foes.filter(func(foe: Foe) -> bool: return not _behind(world, fork, way, foe.pos))
		world.emit("shut", Dungeon.gate(world.dungeon.doors[door]), {"door": door, "fork": i, "way": way})
	elif state == WAITS and not world.dungeon.doors[door].open and world.dungeon.rooms[fork.from].lit:
		world.open(door)


static func other_way(fork: Dictionary) -> int:
	return fork.ways[1 - fork.ways.find(fork.way)]


# Where one is behind the other door: its room and the corridor to it.
static func _behind(world: World, fork: Dictionary, way: int, p: Vector2) -> bool:
	var i: int = 1 - fork.ways.find(way)
	var tile := Dungeon.tile_of(p)
	return world.dungeon.rooms[fork.ways[i]].rect.has_point(tile) or world.dungeon.doors[fork.into[i]].hall.has_point(tile)


static func _caught(world: World, fork: Dictionary) -> bool:
	return _behind(world, fork, fork.way, world.flame.pos) or world.here.any(func(hero: Hero) -> bool: return _behind(world, fork, fork.way, hero.pos))


# Neither a friend nor the flame is behind the door or near it, and nothing stands in it.
static func _empty(world: World, fork: Dictionary, way: int = fork.way) -> bool:
	var door := world.dungeon.doors[fork.into[1 - fork.ways.find(way)]]
	var gate := Dungeon.gate(door)
	for p: Vector2 in [world.flame.pos] + world.here.map(func(hero: Hero) -> Vector2: return hero.pos):
		if _behind(world, fork, way, p) or p.distance_to(gate) < CLEAR:
			return false
	var sill := Rect2(Vector2(door.rect.position) * Dungeon.TILE, Vector2(door.rect.size) * Dungeon.TILE)
	return not world.foes.any(func(foe: Foe) -> bool: return foe.hp > 0 and sill.grow(foe.radius + 4.0).has_point(foe.pos))
