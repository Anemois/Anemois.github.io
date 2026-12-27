class_name Ground
extends RefCounted
## What lies on the street and what it does to whoever stands in it. Three rules, the same everywhere: petrol burns,
## water carries current and puts out fire, and whatever stands in it suffers. Fire is light, too. One entry per cell of the grid.
## What is done to it (spill, light, open_hydrant, fell, set_hot) needs no World; what comes of it happens in step().

const BURNS := 14.0  # seconds one metre of petrol burns
const BURNS_WET := 7.0  # in the rain of a STORM
const RUNS := 12.0  # metres a second: the fire along the petrol
const METRE := 0.5  # seconds of light in one metre of a trail
const FLOODS := 7  # metres around a hydrant that end up under water: a road from house to house
const LEAKS := 2  # and around one that a blast has only cracked: whoever wants the street opens it by hand
const CAN_WIDE := 0.45  # metres: a shot this near to a can hits it
const ARM := 3.5  # but only from this far: the one put down to shoot stays whole
const BURSTS := 0.17  # of a can that is shot: the rest is lost, whoever wants a trail pours it out
const SHINES := 4.0  # metres around a flame that are in the light
const FLOOD_TIME := 7.0  # seconds until they are
const LAMP_LONG := 4.0  # metres: a lamp lying in the street reaches this far
const CAR_FUSE := 4.0  # seconds from the first flame to the bang
const BREAKS := 4.6  # metres: a blast this near cracks hydrants and fells lamps
const AT_HAND := 1.9  # metres: near enough to shove a hydrant or a lamp

const FLAMES := 30.0  # what burning does to a body in a second
const BODY_BURNS := 3.0  # seconds it burns on out of the fire
const GENERATIONS := 3  # so often a fire goes on from body to body
const PASS := 0.5  # seconds between two tries to pass it on
const SHOCK := 24.0  # what live water does to a body in a second
const BOLT_SHOCK := 80.0  # and with a lightning in it
const BIG_SUFFERS := 3.0  # the big ones take this much more of both
const DRAINS := 0.012  # seconds of light a second for each body in live water
const HURTS_YOU := 7.0  # fire or current, a second: a mistake, not the end of the night
const BURNS_BOARDS := 45.0  # a second, for each burning metre beside them
const BOLT := 3.0  # seconds all water is live after a lightning
const BOLT_NEAR := 8.0  # metres around the generator where it lights petrol
const CAR_WARM := 2.0  # seconds one burning body must stand at a car until it burns, too

enum {PUT = 1, LIT = 2}

var petrol := PackedByteArray()  # 1: petrol lies here
var fire := PackedFloat32Array()  # seconds it still burns here
var water := PackedByteArray()  # 1: under water
var live := PackedByteArray()  # 1: under water with current in it, right now
var open: Array[int] = []  # places in Block.HYDRANTS that run
var cracked: Array[int] = []  # those of them that only leak
var bright := PackedByteArray()  # 1: in the light of a fire
var lamps: Dictionary = {}  # place in Block.LAMPS -> the way it fell, a unit vector
var hot: Dictionary = {}  # place in Block.CARS -> seconds until it goes up
var wrecks: Array[int] = []  # cars that did
var ages: Dictionary = {}  # hydrant -> seconds it has run
var bolt := 0.0  # seconds the lightning is still in the water
var shocked := 0  # bodies in live water
var draw := 0.0  # seconds of light these cost in a second
var burning := 0  # bodies that burn
var rain := false
var era := 0  # one more each time the street is cleaned
var diary := PackedInt32Array()  # since then: cell, and what happened there << 12. For the guests

var _news: Array[Dictionary] = []  # events of this step
var _alight := PackedInt32Array()  # the cells that burn
var _fresh := PackedInt32Array()  # those that have just begun to
var _fuse: Dictionary = {}  # cell -> seconds until the fire running along the petrol gets there
var _wet := PackedInt32Array()  # the cells under water
var _reach: Dictionary = {}  # hydrant -> [cell, second it gets wet], in that order
var _got: Dictionary = {}  # hydrant -> how many of them are
var _pool := PackedInt32Array()  # which water a cell belongs to
var wired := PackedByteArray()  # 1: a lamp lies in this pool, so it is live as long as the lamps are on
var _wired := PackedInt32Array()  # the same as a list of cells
var _mixed := false  # water or lamps have changed
var _state := 0
var _warm: Dictionary = {}  # car -> how long flames have touched it
var _half: Array[int] = [0, 0]  # bodies in live water, for each half of them
var _ablaze: Array[int] = [0, 0]
var _shocks: Dictionary = {}  # pool -> [bodies, sum of their places]
var _tick := 0
var _shone := false

static var _walls: PackedByteArray
static var _car_by: PackedByteArray  # the car a cell lies beside, plus 1


func _init() -> void:
	if _walls.is_empty():
		var by := PackedByteArray()
		by.resize(Block.W * Block.H)
		for cell in Block.W * Block.H:
			for car in Block.CARS.size():
				if Noises.car_away(car, Block.centre(cell)) < 1.1:
					by[cell] = car + 1
		_car_by = by  # whole before the other one says that it is there: tests play in threads
		_walls = Block.grid()
	clear()


## A clean street: no petrol, no fire, hydrants shut, lamps up, no wrecks.
func clear() -> void:
	for a: PackedByteArray in [petrol, water, live, wired, bright]:
		a.resize(Block.W * Block.H)
		a.fill(0)
	fire.resize(Block.W * Block.H)
	fire.fill(0.0)
	_pool.resize(Block.W * Block.H)
	_pool.fill(0)
	open.clear()
	cracked.clear()
	wrecks.clear()
	for d: Dictionary in [lamps, hot, ages, _fuse, _reach, _got, _warm, _shocks]:
		d.clear()
	_news.clear()
	diary = PackedInt32Array()
	_alight = PackedInt32Array()
	_fresh = PackedInt32Array()
	_wet = PackedInt32Array()
	_wired = PackedInt32Array()
	bolt = 0.0
	shocked = 0
	draw = 0.0
	burning = 0
	_half = [0, 0]
	_ablaze = [0, 0]
	_state = 0
	era += 1


# --- what can be done to it ---

## Petrol on so many cells around a spot, the nearest first. Returns how many took it.
func spill(at: Vector2, metres := 1) -> int:
	var n := 0
	for cell in (PackedInt32Array([Block.cell_of(at)]) if metres == 1 else _around(at, metres)):
		n += int(_put(cell))
	return n


## A trail from here to there.
func trail(from: Vector2, to: Vector2) -> void:
	for i in ceili(from.distance_to(to)) + 1:
		spill(from.move_toward(to, i))


## A spark: petrol this near to it begins to burn. True when some did.
func light(at: Vector2, near := 0.8) -> bool:
	var any := false
	var far := ceili(near)
	for dz in range(-far, far + 1):
		for dx in range(-far, far + 1):
			var cell := Block.cell_of(at + Vector2(dx, dz))
			if petrol[cell] and (at.distance_to(Block.centre(cell)) <= near or (dx == 0 and dz == 0)):
				any = true
				_ignite(cell)
	if any:
		_news.append({"what": "fire", "at": at})
	return any


## All the way, or only cracked: then somebody can still open it.
func open_hydrant(id: int, wide := true) -> bool:
	if id < 0 or id >= Block.HYDRANTS.size() or (id in open and not (wide and id in cracked)):
		return false
	if not id in open:
		open.append(id)
	cracked.erase(id)
	if not wide:
		cracked.append(id)
	ages[id] = 0.0
	_got[id] = 0
	_reach[id] = flood(Block.HYDRANTS[id], FLOODS if wide else LEAKS)
	_news.append({"what": "hydrant", "id": id, "at": Block.HYDRANTS[id]})
	return true


func fell(id: int, way: Vector2) -> bool:
	if lamps.has(id) or id < 0 or id >= Block.LAMPS.size():
		return false
	lamps[id] = way.normalized() if way else Vector2.DOWN
	_mixed = true
	_news.append({"what": "lamp", "id": id, "at": Block.LAMPS[id], "way": lamps[id]})
	return true


## A body begins to burn.
func kindle(h: Horde, i: int) -> void:
	h.burn[i] = BODY_BURNS
	h.passed[i] = 0
	_ablaze[i & 1] += 1
	burning += 1


## A car begins to burn.
func set_hot(car: int) -> bool:
	if hot.has(car) or car in wrecks:
		return false
	hot[car] = CAR_FUSE
	_news.append({"what": "hot", "car": car, "at": Noises.car_middle(car)})
	return true


## What somebody there would shove over, pointing at that spot: ["hydrant" or "lamp", its place], or nothing.
func at_hand(from: Vector2, mark: Vector2) -> Array:
	var best := INF
	var out := []
	for what: String in ["hydrant", "lamp"]:
		var all: Array[Vector2] = Block.HYDRANTS if what == "hydrant" else Block.LAMPS
		for id in all.size():
			if from.distance_to(all[id]) > AT_HAND or ((id in open and not id in cracked) if what == "hydrant" else lamps.has(id)):
				continue
			var off := mark.distance_to(all[id])
			if off > 1.3 and from.direction_to(mark).dot(from.direction_to(all[id])) < 0.6:
				continue
			if off < best:
				best = off
				out = [what, id]
	return out


func shove(from: Vector2, mark: Vector2) -> bool:
	var it := at_hand(from, mark)
	if it.is_empty():
		return false
	return open_hydrant(it[1] as int) if it[0] == "hydrant" else fell(it[1] as int, from.direction_to(Block.LAMPS[it[1]]))


## The cells a lamp lies on, its foot first.
static func lamp_cells(id: int, way: Vector2) -> PackedInt32Array:
	var out := PackedInt32Array()
	var d := 0.0
	while d <= LAMP_LONG:
		var cell := Block.cell_of(Block.LAMPS[id] + way * d)
		if d > 0.0 and _walls[cell] == Block.WALL:
			break
		if not cell in out:
			out.append(cell)
		d += 0.5
	return out


## Does a lamp lie on any of these cells?
func wires(cells: PackedInt32Array) -> bool:
	for id: int in lamps:
		for cell in lamp_cells(id, lamps[id] as Vector2):
			if cell in cells:
				return true
	return false


## All the water that hangs together with some of these cells, also where it only gets to in a moment. Empty when they stay dry.
func pool_of(cells: PackedInt32Array) -> PackedInt32Array:
	var out := PackedInt32Array()
	var grown := true
	var left: Array[PackedInt32Array] = []
	for id in open:
		var one := PackedInt32Array()
		for f: Vector2 in _reach[id]:
			one.append(int(f.y))
		left.append(one)
	while grown:
		grown = false
		for one in left.duplicate():
			var touch := false
			for cell in one:
				touch = touch or cell in cells or cell in out
			if touch:
				out.append_array(one)
				left.erase(one)
				grown = true
	return out


func _put(cell: int) -> bool:
	if petrol[cell] or water[cell] or _walls[cell] != Block.OPEN:
		return false
	diary.append(cell | PUT << 12)
	if fire[cell] > 0.0:
		_ignite(cell)
		return true
	petrol[cell] = 1
	for n in _beside(cell):
		if fire[n] > 0.0:
			_fuse[cell] = 1.0 / RUNS
	return true


func _ignite(cell: int, late := 0.0) -> void:
	petrol[cell] = 0
	_fuse.erase(cell)
	if water[cell]:
		return
	if fire[cell] <= 0.0:
		_alight.append(cell)
	fire[cell] = BURNS_WET if rain else BURNS
	_fresh.append(cell)
	diary.append(cell | LIT << 12)
	for n in _beside(cell):
		if petrol[n] and not _fuse.has(n):
			_fuse[n] = Block.centre(n).distance_to(Block.centre(cell)) / RUNS + late


static func _beside(cell: int) -> PackedInt32Array:
	var W := Block.W
	if cell < W + 1 or cell >= W * Block.H - W - 1:
		return PackedInt32Array()
	return PackedInt32Array([cell - 1, cell + 1, cell - W, cell + W, cell - W - 1, cell - W + 1, cell + W - 1, cell + W + 1])


## So many cells of open street, from the middle outwards.
func _around(at: Vector2, many: int) -> PackedInt32Array:
	var found: Array[Vector2] = []
	var far := ceili(sqrt(many)) + 1
	for dz in range(-far, far + 1):
		for dx in range(-far, far + 1):
			var cell := Block.cell_of(at + Vector2(dx, dz))
			if _walls[cell] == Block.OPEN:
				found.append(Vector2(at.distance_to(Block.centre(cell)), cell))
	found.sort()
	var out := PackedInt32Array()
	for f in found.slice(0, many):
		out.append(int(f.y))
	return out


## Where the water of a hydrant gets to, and when: around walls, but under cars, fences and barricades.
static func flood(at: Vector2, metres := FLOODS) -> Array[Vector2]:
	var W := Block.W
	var from := Block.cell_of(at)
	var far := {from: 0.0}
	var todo: Array[int] = [from]
	while not todo.is_empty():
		var c: int = todo.pop_front()
		for n in _beside(c):
			var side: int = absi(n - c)
			var slant := side != 1 and side != W
			if _walls[n] == Block.WALL or (slant and (_walls[(c / W) * W + n % W] == Block.WALL or _walls[(n / W) * W + c % W] == Block.WALL)):
				continue
			var d: float = far[c] + (1.4 if slant else 1.0)
			if d <= metres + 0.5 and d < far.get(n, INF) - 0.01:
				far[n] = d
				todo.append(n)
	var out: Array[Vector2] = []
	for c: int in far:
		out.append(Vector2(FLOOD_TIME * pow(far[c] / (FLOODS + 0.5), 1.5), c))
	out.sort()
	return out


## A guest hears from the host what was spilled or lit there, and for how long it still burns when that is not new.
func catch_up(cell: int, what: int, left := 0.0) -> void:
	if water[cell] or _walls[cell] != Block.OPEN:
		return
	if what == PUT:
		petrol[cell] = int(fire[cell] <= 0.0)
		return
	petrol[cell] = 0
	if fire[cell] <= 0.0:
		_alight.append(cell)
	fire[cell] = left if left > 0.0 else (BURNS_WET if rain else BURNS)


## A guest's copy goes on by itself: the fire runs on along what petrol is left.
func carry_on() -> void:
	_ablaze = [burning, 0]
	for cell in _alight:
		for n in _beside(cell):
			if petrol[n]:
				_fuse[n] = 1.0 / RUNS


# --- what comes of it ---

func step(world: World) -> void:
	_tick += 1
	if not world.mirror:
		rain = world.kind == Kinds.STORM and world.phase == World.NIGHT
	_flow()
	_burn(world)
	_current(world)
	if not world.mirror:
		_cars(world)
		_bodies(world)
		if _tick % 9 == 0:
			_people(world)
		world.events.append_array(_news)
	else:
		_shown(world)
	_news.clear()


## What a guest's copy works out for the eye and the ear; the rest it is told.
func _shown(world: World) -> void:
	for car: int in hot:
		hot[car] = maxf(hot[car] - World.STEP, 0.03)
	if _tick % 8 == 0:
		shocked = 0
		for i in (world.horde.count if _state > 0 else 0):
			shocked += live[Block.cell_of(Vector2(world.horde.x[i], world.horde.z[i]))]


func _flow() -> void:
	var out := Vector2.INF  # where water put out fire
	for id in open:
		ages[id] += World.STEP
		var all: Array = _reach[id]
		while _got[id] < all.size() and all[_got[id]].x <= ages[id]:
			var cell := int(all[_got[id]].y)
			_got[id] += 1
			if water[cell]:
				continue
			water[cell] = 1
			_wet.append(cell)
			_mixed = true
			petrol[cell] = 0
			_fuse.erase(cell)
			if fire[cell] > 0.0:
				fire[cell] = 0.0
				out = Block.centre(cell)
	if out != Vector2.INF:
		_news.append({"what": "doused", "at": out})


func _burn(world: World) -> void:
	for cell: int in _fuse.keys():
		_fuse[cell] -= World.STEP
		if _fuse[cell] <= 0.0:
			var late: float = _fuse[cell]
			_fuse.erase(cell)
			if petrol[cell]:
				_ignite(cell, late)
	for k in range(_alight.size() - 1, -1, -1):
		var cell := _alight[k]
		fire[cell] -= World.STEP
		if fire[cell] <= 0.0:
			fire[cell] = 0.0
			_alight.remove_at(k)
	if not world.mirror:
		for cell in _fresh:
			var at := Block.centre(cell)
			for b in world.barrels:
				if b.distance_to(at) < 1.2 and not world.fuses.has(b):
					world.fuses[b] = 0.5
			if _car_by[cell]:
				set_hot(_car_by[cell] - 1)
		if _tick % 10 == 0 and not _alight.is_empty():
			_boards(world)
			for i in range(world.cans.size() - 1, -1, -1):
				if i < world.cans.size() and fire[Block.cell_of(Vector2(world.cans[i].x, world.cans[i].y))] > 0.0:
					burst(world, i)
	_fresh = PackedInt32Array()
	if _tick % 6 == 0:
		_shine()


## Whoever is near a fire stands in its light.
func _shine() -> void:
	if not _shone and _alight.is_empty():
		return
	bright.fill(0)
	_shone = not _alight.is_empty()
	var far := int(SHINES)
	for cell in _alight:
		for dz in range(-far, far + 1):
			var row := cell + dz * Block.W
			if row >= 0 and row < bright.size():
				var wide := int(sqrt(SHINES * SHINES - dz * dz))
				for c in range(maxi(row - wide, 0), mini(row + wide + 1, bright.size())):
					bright[c] = 1


func _boards(world: World) -> void:
	for cell in _alight:
		if world.grid[cell] == Block.BOARDS:
			world.hurt_boards(cell, BURNS_BOARDS * World.STEP * 10.0, Vector2.DOWN, false)
			continue
		for n in _beside(cell).slice(0, 4):
			if world.grid[n] == Block.BOARDS:
				world.hurt_boards(n, BURNS_BOARDS * World.STEP * 10.0, Block.centre(cell).direction_to(Block.centre(n)), false)
				break


## A can bursts: a burning puddle, a small part of what was in it.
func burst(world: World, can: int) -> void:
	var c := world.cans[can]
	var at := Vector2(c.x, c.y)
	world.cans.remove_at(can)
	for p in world.players:
		if p.left_can and p.left_can.distance_squared_to(at) < 0.1:
			p.left_can = Vector2.ZERO
	if spill(at, maxi(3, roundi(c.z / METRE * BURSTS))) and not light(at, 1.5):
		_news.append({"what": "fire", "at": at})


## A shot, a nail or a cracker there: petrol goes up, and a can that is really hit. Nobody shoots the can at their own feet.
func spark(world: World, at: Vector2, near := 0.8, by := Vector2.INF) -> void:
	light(at, near)
	for i in range(world.cans.size() - 1, -1, -1):
		var can := Vector2(world.cans[i].x, world.cans[i].y)
		if can.distance_to(at) < (CAN_WIDE if by != Vector2.INF else near) and can.distance_to(by) > ARM:
			burst(world, i)
			return


func blast(world: World, at: Vector2, wide: float) -> void:
	for id in Block.HYDRANTS.size():
		if Block.HYDRANTS[id].distance_to(at) < BREAKS:
			open_hydrant(id, false)
	for id in Block.LAMPS.size():
		if Block.LAMPS[id].distance_to(at) < BREAKS:
			fell(id, at.direction_to(Block.LAMPS[id]))
	light(at, wide)
	for i in range(world.cans.size() - 1, -1, -1):
		if i < world.cans.size() and Vector2(world.cans[i].x, world.cans[i].y).distance_to(at) < wide * 0.6:
			burst(world, i)


## Lightning strikes the generator: it is in all water at once, and lights petrol close by.
func strike() -> void:
	bolt = BOLT
	light(Block.GENERATOR, BOLT_NEAR)


func _current(world: World) -> void:
	bolt = maxf(bolt - World.STEP, 0.0)
	if _mixed:
		_mixed = false
		_state = -1
		_connect()
	# by day the lamps are off
	var on := world.lit() and (world.phase == World.NIGHT or world.phase == World.DAWN)
	var state := 2 if bolt > 0.0 else int(on)
	if state == _state:
		return
	_state = state
	live.fill(0)
	for cell in (_wet if state == 2 else (_wired if state == 1 else PackedInt32Array())):
		live[cell] = 1


## Water that touches is one pool, and one lamp in it is enough.
func _connect() -> void:
	_pool.fill(0)
	wired.fill(0)
	_wired = PackedInt32Array()
	var lying := {}
	for id: int in lamps:
		for cell in lamp_cells(id, lamps[id] as Vector2):
			lying[cell] = true
	var many := 0
	for first in _wet:
		if _pool[first]:
			continue
		many += 1
		_pool[first] = many
		var cells := PackedInt32Array([first])
		var touched := false
		var k := 0
		while k < cells.size():
			var c := cells[k]
			k += 1
			touched = touched or lying.has(c)
			for n in _beside(c).slice(0, 4):
				if water[n] and _pool[n] == 0:
					_pool[n] = many
					cells.append(n)
		if touched:
			_wired.append_array(cells)
			for c in cells:
				wired[c] = 1


func _cars(world: World) -> void:
	for car: int in hot.keys():
		hot[car] -= World.STEP
		if _tick % 6 == 0:
			var c := Block.CARS[car]
			for z in range(int(c[1]) - 1, int(c[1]) + int(c[3]) + 1):
				for x in range(int(c[0]) - 1, int(c[0]) + int(c[2]) + 1):
					if petrol[z * Block.W + x]:
						light(Vector2(x + 0.5, z + 0.5), 0.5)
		if hot[car] > 0.0:
			continue
		hot.erase(car)
		wrecks.append(car)
		world.noises.wreck(car)
		if world.strays.car == car:
			world.strays.car = -1
		world.explode(Noises.car_middle(car), true)


## Half of the bodies each step: who stands in it suffers, and who burns takes others along.
func _bodies(world: World) -> void:
	var turn := _tick & 1
	if _alight.is_empty() and _wet.is_empty() and burning == 0:
		shocked = 0
		draw = 0.0
		return
	var h := world.horde
	var W := Block.W
	var dt := World.STEP * 2.0
	var here := 0
	var ablaze := 0
	var flooded := not _wet.is_empty()
	for i in range(turn, h.count, 2):
		var c := int(h.z[i]) * W + int(h.x[i])
		if flooded:
			if water[c]:
				h.burn[i] = 0.0
				if live[c]:
					here += 1
					h.stun[i] = maxf(h.stun[i], 0.2)
					h.vx[i] *= 0.4
					h.vz[i] *= 0.4
					h.kx[i] *= 0.5
					h.kz[i] *= 0.5
					var sum: Array = _shocks.get_or_add(_pool[c], [0, Vector2.ZERO])
					sum[0] += 1
					sum[1] += Vector2(h.x[i], h.z[i])
					_harm(world, i, (BOLT_SHOCK if bolt > 0.0 else SHOCK) * dt, "current")
				continue
		if fire[c] > 0.0:
			h.burn[i] = BODY_BURNS
			h.passed[i] = 0
		if h.burn[i] <= 0.0:
			continue
		h.burn[i] -= dt
		ablaze += 1
		if petrol[c]:
			light(Vector2(h.x[i], h.z[i]), 0.5)
		if _car_by[c]:
			var car := _car_by[c] - 1
			_warm[car] = _warm.get(car, 0.0) + dt
			if _warm[car] > CAR_WARM:
				set_hot(car)
		if h.passed[i] < GENERATIONS and (_tick / 2 + h.uid[i]) % roundi(PASS / dt) == 0:
			_pass(h, i, c)
		_harm(world, i, FLAMES * dt, "fire")
	_half[turn] = here
	shocked = _half[0] + _half[1]
	_ablaze[turn] = ablaze
	burning = _ablaze[0] + _ablaze[1]
	draw = DRAINS * shocked if _state == 1 else 0.0
	if _tick % 8 == 0:
		for sum: Array in _shocks.values():
			_news.append({"what": "shock", "at": sum[1] / float(sum[0]), "count": ceili(sum[0] / 4.0)})
		_shocks.clear()


## To one that touches it, in front of it or beside it.
func _pass(h: Horde, i: int, c: int) -> void:
	var beside := _beside(c)
	if beside.is_empty():
		return
	for cell: int in [c, beside[(h.uid[i] + _tick / 2) % 8], beside[(h.uid[i] * 3 + _tick) % 8]]:
		var o := h.first_in(cell)
		while o >= 0:
			if o != i and h.burn[o] <= 0.0 and absf(h.x[o] - h.x[i]) < 0.9 and absf(h.z[o] - h.z[i]) < 0.9:
				h.burn[o] = BODY_BURNS
				h.passed[o] = h.passed[i] + 1
				return
			o = h.next_in(o)


func _harm(world: World, i: int, much: float, how: String) -> void:
	var h := world.horde
	if h.kind[i] == Horde.BIG:
		much *= BIG_SUFFERS
	if h.health[i] > much:
		h.health[i] -= much
	elif h.health[i] > 0.0:
		world.hurt_body(i, much, Vector2(h.wx[i], h.wz[i]), 0.8, null, how)


func _people(world: World) -> void:
	for p in world.players:
		var c := Block.cell_of(p.pos)
		if p.alive and (live[c] or fire[c] > 0.0):
			world.hurt_player(p, HURTS_YOU * World.STEP * 9.0, -p.aim)
