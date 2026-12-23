class_name Flow
extends RefCounted
## The way from every cell to the nearest thing the horde wants, like water running downhill.
## Dijkstra outwards from the targets. It is worked out a slice per step, so no single step is slow.

const FAR := 1 << 24
const BOARDS_COST := 620  # going through a barricade is worth a detour of 62 m
const CROWD_COST := 5  # each body in a cell: a packed street sends the rest around
const RING := 1024  # more than the dearest single move
const STEPS: PackedInt32Array = [10, 10, 10, 10, 14, 14, 14, 14]

var dist := PackedInt32Array()  # finished field: cost to the target (10 = one metre)
var next := PackedInt32Array()  # finished field: the cell to go to from here

var _near := PackedInt32Array()  # eight neighbours per cell, -1 where a wall is
var _dist := PackedInt32Array()
var _next := PackedInt32Array()
var _ring: Array[PackedInt32Array] = []
var _at := 0
var _left := 0
var busy := false


## `like`: another field of the same street, to save working out the neighbours again.
func _init(grid: PackedByteArray, like: Flow = null) -> void:
	_ring.resize(RING)
	dist.resize(grid.size())
	dist.fill(FAR)
	next.resize(grid.size())
	next.fill(-1)
	if like:
		_near = like._near
		return
	var ways: Array[Vector2i] = [
		Vector2i(1, 0), Vector2i(-1, 0), Vector2i(0, 1), Vector2i(0, -1),
		Vector2i(1, 1), Vector2i(-1, 1), Vector2i(1, -1), Vector2i(-1, -1),
	]
	_near.resize(grid.size() * 8)
	_near.fill(-1)
	for z in range(1, Block.H - 1):
		for x in range(1, Block.W - 1):
			var cell := z * Block.W + x
			if grid[cell] != Block.OPEN:
				continue
			for k in 8:
				var w := ways[k]
				var to := cell + w.y * Block.W + w.x
				# no cutting corners
				if grid[to] == Block.OPEN and grid[cell + w.x] == Block.OPEN and grid[cell + w.y * Block.W] == Block.OPEN:
					_near[cell * 8 + k] = to


## targets: pairs of cell and head start (0 = most wanted).
func begin(targets: PackedInt32Array) -> void:
	for i in RING:
		if _ring[i].size() > 0:
			_ring[i] = PackedInt32Array()
	_dist = PackedInt32Array()
	_dist.resize(dist.size())
	_dist.fill(FAR)
	_next = PackedInt32Array()
	_next.resize(dist.size())
	_next.fill(-1)
	_at = 0
	_left = 0
	for i in range(0, targets.size(), 2):
		var cell := targets[i]
		if targets[i + 1] < _dist[cell]:
			_dist[cell] = targets[i + 1]
			_next[cell] = cell
			_ring[targets[i + 1] & (RING - 1)].append(cell)
			_left += 1
	busy = true


## Works through up to `budget` cells. True when the new field is ready and in use.
func work(budget: int, boards: PackedByteArray, crowd: PackedInt32Array) -> bool:
	while _left > 0:
		var slot := _at & (RING - 1)
		var cells := _ring[slot]
		if cells.is_empty():
			_at += 1
			continue
		if budget <= 0:
			return false
		_ring[slot] = PackedInt32Array()
		_left -= cells.size()
		for cell in cells:
			if _dist[cell] != _at:
				continue
			budget -= 1
			var here := _at + crowd[cell] * CROWD_COST
			if boards[cell] == Block.BOARDS:
				here += BOARDS_COST
			var base := cell * 8
			for k in 8:
				var to := _near[base + k]
				if to < 0:
					continue
				var cost := here + STEPS[k]
				if cost < _dist[to]:
					_dist[to] = cost
					_next[to] = cell
					_ring[cost & (RING - 1)].append(to)
					_left += 1
		_at += 1
	dist = _dist
	next = _next
	busy = false
	return true


## The line of points a body would walk from a cell to the target.
func path(from: int) -> PackedVector2Array:
	var out := PackedVector2Array()
	var cell := from
	for i in 200:
		if cell < 0:
			break
		out.append(Block.centre(cell))
		if next[cell] == cell:
			break
		cell = next[cell]
	return out
