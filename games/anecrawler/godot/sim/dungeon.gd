class_name Dungeon
extends RefCounted
# One floor: a tree of rooms on a coarse grid, its walls, and the questions the rules ask about them.

const TILE := 48.0
const CELL := Vector2i(22, 16)
const COLS := 4
const ROWS := 3
const W := CELL.x * COLS
const H := CELL.y * ROWS
const ROCK := 0
const FLOOR := 1
const DOOR := 2
const PILLAR := 15.0
const BOWL := 17.0

var grid := PackedByteArray()
# 1 where nobody walks
var solid := PackedByteArray()
# 1 where light stops. The visible front of a wall lets light in, so that it can be seen.
var opaque := PackedByteArray()
var rooms: Array[Room] = []
# {rect, hall, a, b, open, dir}: rect is the door itself, hall the whole corridor
var doors: Array[Dictionary] = []
var pillars := PackedVector2Array()
var stairs := Vector2.ZERO
var paths := AStarGrid2D.new()


func generate(rng: RandomNumberGenerator, depth: int) -> void:
	grid.resize(W * H)
	grid.fill(ROCK)
	var count := 5 if depth == 1 else 6
	var cells := _walk(rng, count)
	for i in count:
		var kind := "start" if i == 0 else ("boss" if i == count - 1 else "fight")
		_add_room(rng, cells[i], kind, i - 1)
	_add_side(rng, cells, count)
	rooms[2].gift = true
	for room in rooms:
		if room.parent >= 0:
			_connect(rng, rooms[room.parent], room)
	for room in rooms:
		_furnish(rng, room)
	var last := rooms[count - 1]
	stairs = Vector2(last.center().x, (last.rect.position.y + 1.6) * TILE)
	_bake()


func _walk(rng: RandomNumberGenerator, count: int) -> Array[Vector2i]:
	while true:
		var cells: Array[Vector2i] = [Vector2i(rng.randi_range(0, COLS - 1), rng.randi_range(0, ROWS - 1))]
		while cells.size() < count:
			var next := _free_next(rng, cells, cells[-1])
			if next.x < 0:
				break
			cells.append(next)
		if cells.size() == count and _side_parent(rng, cells) >= 0:
			return cells
	return []


func _free_next(rng: RandomNumberGenerator, cells: Array[Vector2i], from: Vector2i) -> Vector2i:
	var options: Array[Vector2i] = []
	for step: Vector2i in [Vector2i.UP, Vector2i.DOWN, Vector2i.LEFT, Vector2i.RIGHT]:
		var cell: Vector2i = from + step
		if cell.x >= 0 and cell.y >= 0 and cell.x < COLS and cell.y < ROWS and not cells.has(cell):
			options.append(cell)
	return Vector2i(-1, -1) if options.is_empty() else options[rng.randi_range(0, options.size() - 1)]


func _side_parent(rng: RandomNumberGenerator, cells: Array[Vector2i]) -> int:
	for i in range(1, cells.size() - 1):
		if _free_next(rng, cells, cells[i]).x >= 0:
			return i
	return -1


func _add_side(rng: RandomNumberGenerator, cells: Array[Vector2i], _count: int) -> void:
	var parent := _side_parent(rng, cells)
	_add_room(rng, _free_next(rng, cells, cells[parent]), "side", parent)
	rooms[-1].gift = true


func _add_room(rng: RandomNumberGenerator, cell: Vector2i, kind: String, parent: int) -> void:
	var size := Vector2i(rng.randi_range(14, 17), rng.randi_range(9, 11))
	if kind == "start":
		size = Vector2i(11, 8)
	elif kind == "side":
		size = Vector2i(12, 9)
	elif kind == "boss":
		size = Vector2i(18, 12)
	var room := Room.new()
	room.id = rooms.size()
	room.kind = kind
	room.parent = parent
	room.rect = Rect2i(cell * CELL + (CELL - size) / 2 + Vector2i(0, 0 if kind == "boss" else rng.randi_range(0, 1)), size)
	rooms.append(room)
	_carve(room.rect, FLOOR)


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
	_carve(hall, FLOOR)
	_carve(strip, DOOR)
	doors.append({"hall": hall, "rect": strip, "a": a.id, "b": b.id, "open": false, "dir": dir})


func _furnish(rng: RandomNumberGenerator, room: Room) -> void:
	room.brazier = room.center().snapped(Vector2(4, 4))
	if room.kind == "start":
		room.brazier += Vector2(0, -36)
		return
	var gap := Vector2(room.rect.size) * TILE * 0.27
	var shapes := [[Vector2(-1, -1), Vector2(1, 1)], [Vector2(-1, -1), Vector2(1, -1), Vector2(-1, 1), Vector2(1, 1)],
		[Vector2(-1, 0), Vector2(1, 0)], [Vector2(-1, 1), Vector2(1, -1)]]
	var shape: Array = shapes[1] if room.kind == "boss" else shapes[rng.randi_range(0, 3)]
	for corner: Vector2 in shape:
		pillars.append(room.center() + corner * gap)


# Fills the lookup grids from the tiles and doors.
func _bake() -> void:
	solid.resize(W * H)
	opaque.resize(W * H)
	for i in W * H:
		var rock := grid[i] != FLOOR
		solid[i] = 1 if rock else 0
		var front := grid[i] == ROCK and i + W < W * H and grid[i + W] != ROCK
		opaque[i] = 1 if rock and not front else 0
	paths.region = Rect2i(0, 0, W, H)
	paths.cell_size = Vector2(TILE, TILE)
	paths.offset = Vector2(TILE, TILE) * 0.5
	paths.diagonal_mode = AStarGrid2D.DIAGONAL_MODE_ONLY_IF_NO_OBSTACLES
	paths.update()
	for y in H:
		for x in W:
			if solid[y * W + x]:
				paths.set_point_solid(Vector2i(x, y))
	for p in pillars:
		paths.set_point_solid(tile_of(p))
	for room in rooms:
		paths.set_point_solid(tile_of(room.brazier))


func open_door(i: int) -> void:
	var door := doors[i]
	door.open = true
	var rect: Rect2i = door.rect
	for y in range(rect.position.y, rect.end.y):
		for x in range(rect.position.x, rect.end.x):
			solid[y * W + x] = 0
			opaque[y * W + x] = 0
			paths.set_point_solid(Vector2i(x, y), false)


static func tile_of(p: Vector2) -> Vector2i:
	return Vector2i(floori(p.x / TILE), floori(p.y / TILE))


func is_solid(p: Vector2) -> bool:
	var t := tile_of(p)
	return t.x < 0 or t.y < 0 or t.x >= W or t.y >= H or solid[t.y * W + t.x] == 1


func room_at(p: Vector2) -> Room:
	var t := tile_of(p)
	for room in rooms:
		if room.rect.has_point(t):
			return room
	return null


# Moves a round body and slides it along walls, pillars and braziers.
func slide(pos: Vector2, delta: Vector2, r: float, flies := false) -> Vector2:
	var p := pos
	var x := p.x + delta.x
	var side := r * signf(delta.x)
	if delta.x != 0.0 and not is_solid(Vector2(x + side, p.y - r * 0.7)) and not is_solid(Vector2(x + side, p.y + r * 0.7)):
		p.x = x
	var y := p.y + delta.y
	side = r * signf(delta.y)
	if delta.y != 0.0 and not is_solid(Vector2(p.x - r * 0.7, y + side)) and not is_solid(Vector2(p.x + r * 0.7, y + side)):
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
