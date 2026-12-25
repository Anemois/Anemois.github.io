class_name Dungeon
extends RefCounted
# One floor: a tree of rooms on a coarse grid, its walls, and the questions the rules ask about them.

const TILE := 48.0
const CELL := Vector2i(22, 16)
const COLS := 5
const ROWS := 3
const W := CELL.x * COLS
const H := CELL.y * ROWS
const ROCK := 0
const FLOOR := 1
const DOOR := 2
# nobody can stand there, but light, looks and whatever flies pass over it
const RIFT := 5
# what lies on the floor
const STONE := 0
const WATER := 1
const BRUSH := 2
const ASH := 3
const PILLAR := 15.0
const BOWL := 17.0

var grid := PackedByteArray()
# 1 where nobody walks
var solid := PackedByteArray()
# 1 where light stops. The visible front of a wall lets light in, so that it can be seen.
var opaque := PackedByteArray()
var rooms: Array[Room] = []
var soil := PackedByteArray()
# the tiles of each patch of brush
var patches: Array[PackedInt32Array] = []
# where candles stand: {pos, room}
var candles: Array[Dictionary] = []
# {rect, hall, a, b, open, dir, toll, warm, shut}: rect is the door itself, hall the whole corridor, shut: never opens again
var doors: Array[Dictionary] = []
# {from, to, ways: the two rooms, into and out: their doors, way: the one chosen, state}, see forks.gd
var forks: Array[Dictionary] = []
var pillars := PackedVector2Array()
var stairs := Vector2.ZERO
# every way down. Above the last floor there are two.
var ways := PackedVector2Array()
var paths := AStarGrid2D.new()
# what lies round the chasm of this floor
var rift := Rect2()


func generate(rng: RandomNumberGenerator, depth: int, place: String, boss: String) -> void:
	grid.resize(W * H)
	grid.fill(ROCK)
	soil.resize(W * H)
	soil.fill(STONE)
	var count := 7 if depth == 1 else 8
	# the first room with a rift comes after the first relic
	var split := 3 if depth == 1 else rng.randi_range(2, 3)
	var corners: Array[Array] = []
	var cells := _walk(rng, count, split, depth, corners)
	var tasks := _tasks(rng, count - 2, split)
	for i in count:
		var kind := "start" if i == 0 else ("boss" if i == count - 1 else "fight")
		_add_room(rng, cells[i], kind, i - 1, tasks[i - 1] if kind == "fight" else Tasks.FIGHT)
	for corner in corners:
		_add_room(rng, corner[1], "fight", corner[0] - 1, Tasks.FIGHT)
		rooms[-1].twin = corner[0]
		rooms[corner[0]].twin = rooms[-1].id
	Forks.feed(rng, self, count, split)
	_add_sides(rng, cells, depth, split, corners)
	for room in rooms:
		if room.parent >= 0:
			room.step = room.parent + 1
			_connect(rng, rooms[room.parent], room)
	for corner in corners:
		_fork(rng, corner[0])
	_tear(rng, rooms[split])
	for room in rooms:
		_furnish(rng, room, boss)
	var last := rooms[count - 1]
	var top := (last.rect.position.y + 1.6) * TILE
	for x: float in ([0.0] if depth >= World.LAST_DEPTH else [-2.7, 2.7]):
		ways.append(Vector2(last.center().x + x * TILE, top))
	stairs = ways[0]
	for room in rooms:
		_cover(rng, room, place)
	_bake()


# The door from the twin of room m to the room after both.
func _fork(rng: RandomNumberGenerator, m: int) -> void:
	var twin := rooms[m].twin
	var entry := rooms[m + 1].entry
	_connect(rng, rooms[twin], rooms[m + 1])
	rooms[m + 1].entry = entry
	forks.append({"from": m - 1, "to": m + 1, "ways": [m, twin], "way": -1, "state": Forks.OPEN,
		"into": [_door(m - 1, m), _door(m - 1, twin)], "out": [_door(m, m + 1), _door(twin, m + 1)]})


func _door(a: int, b: int) -> int:
	return doors.find_custom(func(door: Dictionary) -> bool: return door.a == a and door.b == b)


# The first room is a plain fight, and split is the one with the rift. The others are each kind of task once, in any order,
# and fights. On the first floor, which is shorter, one of all those is missing.
func _tasks(rng: RandomNumberGenerator, count: int, split: int) -> Array[String]:
	var rest: Array[String] = [Tasks.VIGIL, Tasks.CANDLES, Tasks.AMBUSH]
	while rest.size() < count - 1:
		rest.append(Tasks.FIGHT)
	var out: Array[String] = [Tasks.FIGHT]
	while not rest.is_empty():
		out.append(rest.pop_at(rng.randi_range(0, rest.size() - 1)))
	# deeper there are two fights to spare, and one of them makes room
	var spare := out.rfind(Tasks.FIGHT)
	if count > 5 and spare > 0:
		out[spare] = out[split - 1]
	out[split - 1] = Tasks.RIFT
	return out


# Also says at which corners the way forks, two of them if that can be had.
func _walk(rng: RandomNumberGenerator, count: int, split: int, depth: int, corners: Array[Array]) -> Array[Vector2i]:
	var tries := 0
	while true:
		tries += 1
		var cells: Array[Vector2i] = [Vector2i(rng.randi_range(0, COLS - 1), rng.randi_range(0, ROWS - 1))]
		while cells.size() < count:
			var next := _free_next(rng, cells, cells[-1])
			if next.x < 0:
				break
			cells.append(next)
		if cells.size() < count or _straight_down(cells, split):
			continue
		corners.assign(Forks.pick(cells, split, depth, 2 if tries < 3000 else 1))
		if not corners.is_empty() and not _side_cells(cells, split, corners).is_empty():
			return cells
	return []


# A rift needs a wall above or below it that has no door.
func _straight_down(cells: Array[Vector2i], split: int) -> bool:
	return cells[split - 1].x == cells[split].x and cells[split + 1].x == cells[split].x


func _free_next(rng: RandomNumberGenerator, cells: Array[Vector2i], from: Vector2i) -> Vector2i:
	var options: Array[Vector2i] = []
	for step: Vector2i in [Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT, Vector2i.RIGHT]:
		var cell: Vector2i = from + step
		if cell.x >= 0 and cell.y >= 0 and cell.x < COLS and cell.y < ROWS and not cells.has(cell):
			options.append(cell)
	return Vector2i(-1, -1) if options.is_empty() else options[rng.randi_range(0, options.size() - 1)]


# Free cells beside the way, but not beside the room with the rift or one that may never be seen: [parent, cell]
func _side_cells(cells: Array[Vector2i], split: int, corners: Array[Array]) -> Array[Array]:
	var out: Array[Array] = []
	for i in range(1, cells.size() - 1):
		if i == split or corners.any(func(corner: Array) -> bool: return corner[0] == i):
			continue
		for step: Vector2i in [Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT, Vector2i.RIGHT]:
			var cell := cells[i] + step
			if cell.x >= 0 and cell.y >= 0 and cell.x < COLS and cell.y < ROWS and not cells.has(cell) and not corners.any(func(corner: Array) -> bool: return corner[1] == cell):
				out.append([i, cell])
	return out


# Rooms nobody has to enter. The first one of a floor holds a relic, the second something else.
func _add_sides(rng: RandomNumberGenerator, cells: Array[Vector2i], depth: int, split: int, corners: Array[Array]) -> void:
	var prizes: Array[String] = ["relic", "heart" if rng.randf() < 0.55 else "oil"]
	var used: Array[Vector2i] = []
	var parents: Array[int] = []
	var free := _side_cells(cells, split, corners)
	while not free.is_empty() and used.size() < (1 if depth == 1 else 2):
		var pick: Array = free.pop_at(rng.randi_range(0, free.size() - 1))
		if used.has(pick[1]) or parents.has(pick[0]):
			continue
		_add_room(rng, pick[1], "side", pick[0], Tasks.FIGHT)
		rooms[-1].prize = prizes[used.size()]
		rooms[-1].gift = rooms[-1].prize == "relic"
		used.append(pick[1])
		parents.append(pick[0])


func _add_room(rng: RandomNumberGenerator, cell: Vector2i, kind: String, parent: int, task: String) -> void:
	var room := Room.new()
	var size := Vector2i(rng.randi_range(14, 17), rng.randi_range(9, 11))
	if kind == "start":
		size = Vector2i(12, 9)
	elif kind == "side":
		size = Vector2i(13, 9)
	elif kind == "boss":
		size = Vector2i(18, 12)
	else:
		var shapes: Array = {Tasks.VIGIL: ["box", "isles"], Tasks.CANDLES: ["isles", "ring", "box"]}.get(task, ["box", "hall", "ell", "ring", "isles"])
		room.shape = shapes[rng.randi_range(0, shapes.size() - 1)]
		match room.shape:
			"hall":
				size = Vector2i(19, 7) if rng.randf() < 0.6 else Vector2i(9, 13)
			"ell", "ring", "isles":
				size = Vector2i(17, 11)
		if task == Tasks.CANDLES:
			size = Vector2i(19, 12)
		elif task == Tasks.RIFT:
			room.shape = "rift"
			size = Vector2i(19, 12)
	room.id = rooms.size()
	room.kind = kind
	room.task = task
	room.parent = parent
	room.rect = Rect2i(cell * CELL + (CELL - size) / 2 + Vector2i(0, 0 if kind == "boss" else rng.randi_range(0, 1)), size)
	rooms.append(room)
	_carve(room.rect, FLOOR)
	_shape(rng, room)


# Rock that stands inside a room.
func _shape(rng: RandomNumberGenerator, room: Room) -> void:
	var r := room.rect
	var mid := r.position + r.size / 2
	room.brazier = room.center().snapped(Vector2(4, 4))
	match room.shape:
		"ell":
			var cut := Vector2i(r.size.x / 2 - 1, r.size.y / 2)
			var corner := Vector2i(rng.randi_range(0, 1), rng.randi_range(0, 1))
			_carve(Rect2i(r.position + (r.size - cut) * corner, cut), ROCK)
			# where the two arms meet
			room.brazier = (Vector2(mid) + Vector2(2.6 if corner.x == 0 else -2.6, 2.4 if corner.y == 0 else -1.4)) * TILE
		"ring":
			_carve(Rect2i(mid.x - 3, mid.y - 3, 6, 4), ROCK)
			room.brazier = Vector2(mid.x, mid.y + 2.9) * TILE
		"isles":
			for x: int in [-5, 3]:
				for y: int in [-3, 2]:
					_carve(Rect2i(mid.x + x, mid.y + y, 2, 2), ROCK)


func _carve(rect: Rect2i, kind: int) -> void:
	for y in range(rect.position.y, rect.end.y):
		for x in range(rect.position.x, rect.end.x):
			grid[y * W + x] = kind


func _connect(rng: RandomNumberGenerator, a: Room, b: Room) -> void:
	var strip: Rect2i
	var hall: Rect2i
	var dir := Vector2i.ZERO
	var ra := a.rect
	var rb := b.rect
	if absi(ra.get_center().y - rb.get_center().y) < 6:
		var y := rng.randi_range(maxi(ra.position.y, rb.position.y) + 1, mini(ra.end.y, rb.end.y) - 4)
		dir.x = 1 if rb.position.x > ra.position.x else -1
		if dir.x > 0:
			hall = Rect2i(ra.end.x, y, rb.position.x - ra.end.x, 3)
			strip = Rect2i(ra.end.x, y, 1, 3)
			b.entry = Vector2(rb.position.x + 0.5, y + 1.5) * TILE
		else:
			hall = Rect2i(rb.end.x, y, ra.position.x - rb.end.x, 3)
			strip = Rect2i(ra.position.x - 1, y, 1, 3)
			b.entry = Vector2(rb.end.x - 0.5, y + 1.5) * TILE
	else:
		var x := rng.randi_range(maxi(ra.position.x, rb.position.x) + 1, mini(ra.end.x, rb.end.x) - 4)
		dir.y = 1 if rb.position.y > ra.position.y else -1
		if dir.y > 0:
			hall = Rect2i(x, ra.end.y, 3, rb.position.y - ra.end.y)
			strip = Rect2i(x, ra.end.y, 3, 1)
			b.entry = Vector2(x + 1.5, rb.position.y + 0.5) * TILE
		else:
			hall = Rect2i(x, rb.end.y, 3, ra.position.y - rb.end.y)
			strip = Rect2i(x, ra.position.y - 1, 3, 1)
			b.entry = Vector2(x + 1.5, rb.end.y - 0.5) * TILE
	b.entries.append(b.entry)
	_carve(hall, FLOOR)
	_carve(strip, DOOR)
	doors.append({"hall": hall, "rect": strip, "a": a.id, "b": b.id, "open": false, "dir": dir, "toll": b.kind == "side", "warm": 0.0, "shut": false})
	# never a rock right behind a door
	for inward: Array in [[a, -dir], [b, dir]]:
		var room: Room = inward[0]
		var way: Vector2i = inward[1]
		var row := Rect2i(hall.position, hall.size)
		if way.x != 0:
			row = Rect2i(room.rect.end.x - 1 if way.x < 0 else room.rect.position.x, hall.position.y, 1, 3)
		else:
			row = Rect2i(hall.position.x, room.rect.end.y - 1 if way.y < 0 else room.rect.position.y, 3, 1)
		while room.rect.encloses(row) and _rocky(row):
			_carve(row, FLOOR)
			row.position += way


# The chasm: from a wall without a door down to four tiles before the other one. There the bowl stands on the way across.
func _tear(rng: RandomNumberGenerator, room: Room) -> void:
	var up := true
	var down := true
	for door in doors:
		if door.a == room.id or door.b == room.id:
			var way: Vector2i = door.dir if door.a == room.id else -door.dir
			up = up and way != Vector2i.UP
			down = down and way != Vector2i.DOWN
	var from_top := up and (not down or rng.randf() < 0.5)
	var r := room.rect
	var mid := r.position.x + r.size.x / 2
	for i in r.size.y - 4:
		var y := r.position.y + i if from_top else r.end.y - 1 - i
		_carve(Rect2i(mid - 2, y, 5, 1), RIFT)
		var side := 1 if rng.randf() < 0.5 else -1
		if i == r.size.y - 5:
			# it ends in a tip
			_carve(Rect2i(mid - 2 if side < 0 else mid + 1, y, 2, 1), FLOOR)
		elif (i < 1 or i > 3) and rng.randf() < 0.6:
			# a ragged edge, but not beside the plates
			var out := rng.randf() < 0.4
			grid[y * W + mid + side * (3 if out else 2)] = RIFT if out else FLOOR
	var far := 2.6 if from_top else r.size.y - 2.6
	for side: float in [-1.0, 1.0]:
		room.plates.append(room.center() + Vector2(side * Rift.APART * 0.5, (far - r.size.y * 0.5) * TILE))
	room.brazier = Vector2(room.center().x, (r.position.y + (r.size.y - 2.4 if from_top else 2.4)) * TILE)
	# the flame is wanted first on the bank where it comes in
	room.sun = room.bank(room.entry)
	rift = Rect2(mid - 3, r.position.y, 7, r.size.y)
	rift = Rect2(rift.position * TILE, rift.size * TILE)


func _rocky(rect: Rect2i) -> bool:
	for y in range(rect.position.y, rect.end.y):
		for x in range(rect.position.x, rect.end.x):
			if grid[y * W + x] == ROCK:
				return true
	return false


func _furnish(rng: RandomNumberGenerator, room: Room, boss: String) -> void:
	if room.kind == "start":
		room.brazier += Vector2(0, -36)
		return
	var half := Vector2(room.rect.size) * TILE * 0.5
	if room.kind == "boss" and boss == "bell" or room.task == Tasks.CANDLES:
		var corners: Array[Vector2] = [Vector2(-1, -1), Vector2(1, -1), Vector2(1, 1), Vector2(-1, 1)]
		if room.kind != "boss":
			corners.remove_at(rng.randi_range(0, 3))
		for corner in corners:
			candles.append({"pos": room.center() + corner * (half - Vector2(88, 96)), "room": room.id})
	if room.shape != "box" or room.kind == "boss" and boss == "bell":
		return
	var gap := half * 0.54
	var shapes := [[Vector2(-1, -1), Vector2(1, 1)], [Vector2(-1, -1), Vector2(1, -1), Vector2(-1, 1), Vector2(1, 1)],
		[Vector2(-1, 0), Vector2(1, 0)], [Vector2(-1, 1), Vector2(1, -1)]]
	var shape: Array = shapes[1] if room.kind == "boss" else shapes[rng.randi_range(0, 3)]
	for corner: Vector2 in shape:
		pillars.append(room.center() + corner * gap)


# Pools or brush, with dry stone round everything that matters and dry ways between.
func _cover(rng: RandomNumberGenerator, room: Room, place: String) -> void:
	if place != Place.CISTERN and place != Place.TINDER:
		return
	var wet := place == Place.CISTERN
	var keep := PackedVector2Array([room.brazier])
	var gates := PackedVector2Array()
	for door in doors:
		if door.a == room.id or door.b == room.id:
			gates.append(gate(door))
	if room.kind == "start":
		keep.append(room.center() + Vector2(-70, 80))
	if room.kind == "boss":
		keep.append_array(ways)
	for candle in candles:
		if candle.room == room.id:
			keep.append(candle.pos)
	keep.append_array(room.plates)
	gates.append_array(room.plates)
	var blobs := 3 if room.kind == "start" else (6 if wet else 4)
	for i in blobs:
		var mid := Vector2(rng.randf_range(room.rect.position.x + 1.0, room.rect.end.x - 1.0), rng.randf_range(room.rect.position.y + 1.0, room.rect.end.y - 1.0))
		var wide := Vector2(rng.randf_range(2.2, 3.7), rng.randf_range(1.7, 2.7)) * (1.0 if wet else 0.82)
		var patch := PackedInt32Array()
		for y in range(room.rect.position.y, room.rect.end.y):
			for x in range(room.rect.position.x, room.rect.end.x):
				var t := Vector2(x + 0.5, y + 0.5)
				var tile := y * W + x
				if ((t - mid) / wide).length() > 1.0 or grid[tile] != FLOOR or soil[tile] != STONE or _kept(t * TILE, room, keep, gates, wet):
					continue
				soil[tile] = WATER if wet else BRUSH
				patch.append(tile)
		if not wet and not patch.is_empty():
			patches.append(patch)


func _kept(p: Vector2, room: Room, keep: PackedVector2Array, gates: PackedVector2Array, wet: bool) -> bool:
	for i in keep.size():
		if p.distance_to(keep[i]) < (96.0 if i == 0 else 64.0):
			return true
	for from in gates:
		if p.distance_to(from) < 110.0 or wet and p.distance_to(Geometry2D.get_closest_point_to_segment(p, from, room.brazier)) < 34.0:
			return true
	return false


static func gate(door: Dictionary) -> Vector2:
	var rect: Rect2i = door.rect
	return (Vector2(rect.position) + Vector2(rect.size) * 0.5) * TILE


static func index(p: Vector2) -> int:
	return floori(p.y / TILE) * W + floori(p.x / TILE)


static func middle(tile: int) -> Vector2:
	return Vector2(tile % W + 0.5, tile / W + 0.5) * TILE


func soil_at(p: Vector2) -> int:
	var t := tile_of(p)
	return STONE if t.x < 0 or t.y < 0 or t.x >= W or t.y >= H else soil[t.y * W + t.x]


# Fills the lookup grids from the tiles and doors.
func _bake() -> void:
	solid.resize(W * H)
	opaque.resize(W * H)
	for i in W * H:
		var rock := grid[i] != FLOOR
		solid[i] = 1 if rock else 0
		var front := grid[i] == ROCK and i + W < W * H and grid[i + W] != ROCK
		opaque[i] = 1 if rock and not front and grid[i] != RIFT else 0
	paths.region = Rect2i(0, 0, W, H)
	paths.cell_size = Vector2(TILE, TILE)
	paths.offset = Vector2(TILE, TILE) * 0.5
	paths.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	paths.update()
	for y in H:
		for x in W:
			if solid[y * W + x]:
				paths.set_point_solid(Vector2i(x, y))
			elif soil[y * W + x] == WATER:
				paths.set_point_weight_scale(Vector2i(x, y), 2.2)
	for p in pillars:
		paths.set_point_solid(tile_of(p))
	for room in rooms:
		paths.set_point_solid(tile_of(room.brazier))


func open_door(i: int) -> void:
	_move_door(i, true)


func close_door(i: int) -> void:
	_move_door(i, false)


func _move_door(i: int, open: bool) -> void:
	var door := doors[i]
	door.open = open
	var rect: Rect2i = door.rect
	for y in range(rect.position.y, rect.end.y):
		for x in range(rect.position.x, rect.end.x):
			solid[y * W + x] = 0 if open else 1
			opaque[y * W + x] = 0 if open else 1
			paths.set_point_solid(Vector2i(x, y), not open)


static func tile_of(p: Vector2) -> Vector2i:
	return Vector2i(floori(p.x / TILE), floori(p.y / TILE))


func is_solid(p: Vector2) -> bool:
	var t := tile_of(p)
	return t.x < 0 or t.y < 0 or t.x >= W or t.y >= H or solid[t.y * W + t.x] == 1


# Only rock and doors: what stops a thing in the air.
func is_wall(p: Vector2) -> bool:
	return is_solid(p) and not over_rift(p)


func over_rift(p: Vector2) -> bool:
	return rift.has_point(p) and grid[index(p)] == RIFT


# The nearest ground beside the chasm, for something that must not be lost in it.
func ashore(p: Vector2) -> Vector2:
	if not over_rift(p):
		return p
	for ring in range(1, 16):
		for i in 16:
			var q := p + Vector2.from_angle(i * TAU / 16.0) * ring * 12.0
			if not is_solid(q) and not is_solid(q + p.direction_to(q) * 22.0):
				return slide(q + p.direction_to(q) * 14.0, Vector2.ZERO, 8.0)
	return p


# Can feet go straight from a to b?
func clear_way(a: Vector2, b: Vector2) -> bool:
	if not clear_line(a, b):
		return false
	if not Rect2(a, Vector2.ZERO).expand(b).grow(1.0).intersects(rift):
		return true
	var n := ceili(a.distance_to(b) / 12.0)
	for i in n:
		if over_rift(a.lerp(b, float(i) / n)):
			return false
	return true


func room_at(p: Vector2) -> Room:
	var t := tile_of(p)
	for room in rooms:
		if room.rect.has_point(t):
			return room
	return null


# Moves a round body and slides it along walls, pillars and braziers.
func slide(pos: Vector2, delta: Vector2, r: float, flies := false) -> Vector2:
	var p := pos
	var stops := is_wall if flies else is_solid
	var x := p.x + delta.x
	var side := r * signf(delta.x)
	if delta.x != 0.0 and not stops.call(Vector2(x + side, p.y - r * 0.7)) and not stops.call(Vector2(x + side, p.y + r * 0.7)):
		p.x = x
	var y := p.y + delta.y
	side = r * signf(delta.y)
	if delta.y != 0.0 and not stops.call(Vector2(p.x - r * 0.7, y + side)) and not stops.call(Vector2(p.x + r * 0.7, y + side)):
		p.y = y
	if flies:
		return p
	for pillar in pillars:
		p = _push_out(p, pillar, r + PILLAR)
	for room in rooms:
		p = _push_out(p, room.brazier, r + BOWL)
	return p


func _push_out(p: Vector2, from: Vector2, reach: float) -> Vector2:
	var away := p - from
	if away.length_squared() >= reach * reach:
		return p
	return from + (away.normalized() if away != Vector2.ZERO else Vector2.DOWN) * reach


# Can light (or a look) pass from a to b?
func clear_line(a: Vector2, b: Vector2) -> bool:
	var t := tile_of(a)
	var goal := tile_of(b)
	var d := b - a
	var step := Vector2i(1 if d.x > 0 else -1, 1 if d.y > 0 else -1)
	var each := Vector2(absf(TILE / d.x) if d.x != 0.0 else INF, absf(TILE / d.y) if d.y != 0.0 else INF)
	var next := Vector2.INF
	if d.x != 0.0:
		next.x = absf(((t.x + (1 if d.x > 0 else 0)) * TILE - a.x) / d.x)
	if d.y != 0.0:
		next.y = absf(((t.y + (1 if d.y > 0 else 0)) * TILE - a.y) / d.y)
	for i in 80:
		if t.x < 0 or t.y < 0 or t.x >= W or t.y >= H or opaque[t.y * W + t.x]:
			return false
		if t == goal:
			break
		if next.x < next.y:
			t.x += step.x
			next.x += each.x
		else:
			t.y += step.y
			next.y += each.y
	for pillar in pillars:
		var near := Geometry2D.get_closest_point_to_segment(pillar, a, b)
		if near.distance_squared_to(pillar) < 144.0:
			return false
	return true


# The next point to walk to on the way from a to b.
func toward(a: Vector2, b: Vector2) -> Vector2:
	var from := tile_of(a)
	var to := tile_of(b)
	var found := paths.get_point_path(from, to, true) if paths.is_in_boundsv(from) and paths.is_in_boundsv(to) else PackedVector2Array()
	if found.size() < 2:
		return b
	return found[1]
