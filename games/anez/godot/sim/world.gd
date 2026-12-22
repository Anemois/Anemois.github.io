class_name World
extends RefCounted
## All the rules. No nodes and nothing drawn: the view reads this and the list of events. A step takes one
## Order per player, so the same code can run on a host with friends' orders coming over the network.

enum {DAY, NIGHT, DAWN, BUS, WON, LOST}

const STEP := 1.0 / 30.0
const NIGHTS := 3
const DAY_TIME := 45.0
const NIGHT_TIME := 92.0
const DAWN_TIME := 8.0
const MOST := 250  # bodies alive at once
const SURGES := 4
const SURGE_TIME := 9.0
const SURGE_EVERY := 19.0
const COUNTS: Array[int] = [120, 220, 350]
const GATES: Array[Array] = [[0], [1, 2], [0, 1, 2]]

const BOARDS_HEALTH := 260.0
const GENERATOR_HEALTH := 100.0
const RESTART := 2.5
const PELLETS := 10
const RANGE := 13.0
const LURE_TIME := 5.5
const LURE_FLIGHT := 0.6


class Boards:
	var id := 0
	var at := Vector2.ZERO
	var turn := 0
	var health := BOARDS_HEALTH
	var cells := PackedInt32Array()


class Lure:
	var from := Vector2.ZERO
	var at := Vector2.ZERO
	var age := 0.0


var phase := DAY
var time := 0.0  # seconds in this phase
var night := 1
var total := 0  # bodies this night
var spawned := 0
var killed := 0
var all_killed := 0
var power := true  # the generator runs
var generator := GENERATOR_HEALTH
var planks := 5
var grid := Block.grid()
var flow := Flow.new(grid)
var horde := Horde.new()
var players: Array[Fighter] = []
var boards: Array[Boards] = []
var barrels: Array[Vector2] = []
var fuses: Dictionary = {}  # barrel -> seconds until it goes off
var crates: Array[Array] = []  # position, kind (0 planks, 1 shells, 2 health)
var lures: Array[Lure] = []
var bus_in := 0.0  # 0 far away, 1 at the stop
var events: Array[Dictionary] = []
var routes: Array[PackedVector2Array] = []  # by day: the ways tonight's horde will take
var routes_new := false
var immortal := false  # behind the title
var random := RandomNumberGenerator.new()

var _made := 0
var _owed := 0.0
var _surge := 0


func _init(how_many := 1, luck := 0) -> void:
	if luck:
		random.seed = luck
	for i in how_many:
		var p := Fighter.new()
		p.id = i
		p.pos = Vector2(28 + i, 28)
		p.before = p.pos
		players.append(p)
	_begin_day()


func gates() -> Array:
	return GATES[mini(night, NIGHTS) - 1]


func left() -> int:
	return total - spawned + horde.count


func step(orders: Dictionary) -> void:
	time += STEP
	for p in players:
		p.before = p.pos
		if p.alive and phase < WON:
			_player(p, orders.get(p.id, p.last) as Order)
	_lures()
	_fuses()
	if phase != DAY:
		_flow()
		horde.step(STEP, self)
	else:
		_routes()
	_clear_dead()
	match phase:
		DAY:
			if time > DAY_TIME:
				_begin_night()
		NIGHT:
			_spawn()
			if time > NIGHT_TIME or left() == 0:
				_begin_dawn()
		DAWN:
			for i in horde.count:
				if random.randf() < 0.022:
					horde.health[i] = -1.0
					events.append({"what": "burn", "at": Vector2(horde.x[i], horde.z[i])})
			if time > DAWN_TIME:
				if night >= NIGHTS:
					phase = BUS
					time = 0.0
					events.append({"what": "bus"})
				else:
					night += 1
					_begin_day()
		BUS:
			bus_in = minf(1.0, time / 4.0)
			if horde.count < 45 and random.randf() < 0.12:
				_add_body([0, 2, 3][random.randi() % 3] as int, 0.2)
			for p in players:
				if p.alive and bus_in >= 1.0 and p.pos.distance_to(Block.BUS) < 3.4:
					phase = WON
					time = 0.0
					events.append({"what": "won"})
		WON:
			# the bus drives off with everybody in it
			bus_in = clampf(1.0 - (time - 0.8) / 4.0, 0.001, 1.0)
	if phase < WON and players.all(func(p: Fighter) -> bool: return not p.alive):
		phase = LOST
		time = 0.0
		events.append({"what": "lost"})


# --- the phases ---

func _begin_day() -> void:
	phase = DAY
	time = 0.0
	total = COUNTS[night - 1]
	spawned = 0
	killed = 0
	horde = Horde.new()
	planks += 3 if night > 1 else 0
	for p in players:
		p.crackers = 2
		if night > 1:
			p.health = minf(Fighter.HEALTH, p.health + 50.0)
			p.reserve += 40
	# the crates and barrels lie somewhere else each day
	var spots := Block.CRATES.duplicate()
	crates = []
	for i in 7:
		var at := random.randi() % spots.size()
		crates.append([spots[at], [0, 1, 0, 1, 2, 1, 0][i]])
		spots.remove_at(at)
	barrels = Block.BARRELS.duplicate()
	fuses = {}
	routes_new = true
	_plan()
	events.append({"what": "day"})


func _begin_night() -> void:
	phase = NIGHT
	time = 0.0
	_surge = 0
	_owed = 0.0
	flow.busy = false
	events.append({"what": "night"})


func _begin_dawn() -> void:
	phase = DAWN
	time = 0.0
	events.append({"what": "dawn"})


## A surge is coming in right now (between them the street gets a breather).
func pouring() -> bool:
	var since := time - 1.0
	return phase == NIGHT and since > 0.0 and since < SURGES * SURGE_EVERY and fmod(since, SURGE_EVERY) < SURGE_TIME


func _spawn() -> void:
	if not pouring():
		return
	var surge := int((time - 1.0) / SURGE_EVERY)
	if surge > _surge:
		_surge = surge
		events.append({"what": "surge", "number": surge})
	_owed += total / (SURGES * SURGE_TIME) * STEP
	while _owed >= 1.0 and spawned < total and horde.count < MOST:
		_owed -= 1.0
		var open := gates()
		_add_body(open[random.randi() % open.size()] as int, (night - 1) * 0.5)
		spawned += 1


func _add_body(gate: int, luck: float) -> void:
	var area := Block.GATES[gate]
	var at := area.position + Vector2(random.randf() * area.size.x, random.randf() * area.size.y)
	var what := Horde.WALKER
	var pace := random.randf_range(1.6, 2.4) + luck * 0.3
	if random.randf() < luck * 0.10:
		what = Horde.RUNNER
		pace = random.randf_range(3.6, 4.2)
	elif luck >= 1.0 and random.randf() < 0.02:
		what = Horde.BIG
		pace = 1.5
	horde.add(at, what, pace)


# --- where the horde goes ---

func _flow() -> void:
	if not flow.busy:
		flow.begin(_targets())
	flow.work(420, grid, horde.crowd)


## Pairs of cell and head start in tenths of a metre. A lure beats a player who is up to 16 m nearer.
func _targets() -> PackedInt32Array:
	var out := PackedInt32Array()
	var late := 0
	for l in lures:
		if l.age > LURE_FLIGHT:
			out.append_array([Block.cell_of(l.at), 0])
			late = 160
	for p in players:
		if p.alive:
			out.append_array([Block.cell_of(p.pos), late])
	if power and phase == NIGHT:
		# the ground around it, since the machine itself is solid
		for z in 4:
			for x in 4:
				if x == 0 or x == 3 or z == 0 or z == 3:
					out.append_array([(22 + z) * Block.W + 28 + x, late + 40])
	return out


## By day: works out the ways from tonight's entrances to the generator again whenever a barricade changed.
func _plan() -> void:
	flow.begin(PackedInt32Array([23 * Block.W + 28, 0, 22 * Block.W + 30, 0, 24 * Block.W + 31, 0, 25 * Block.W + 29, 0]))


func _routes() -> void:
	if flow.busy and flow.work(900, grid, horde.crowd):
		routes = []
		for g: int in gates():
			var area := Block.GATES[g]
			for i in 3:
				var at := area.position + area.size * Vector2(0.5, 0.5) + (area.size - Vector2(2, 2)) * (i - 1) * 0.4
				routes.append(flow.path(Block.cell_of(at)))
		routes_new = true


func lure_near(at: Vector2) -> bool:
	for l in lures:
		if l.age > LURE_FLIGHT and l.at.distance_squared_to(at) < 400.0:
			return true
	return false


# --- players ---

func _player(p: Fighter, order: Order) -> void:
	p.gun_wait -= STEP
	p.shove_wait -= STEP
	var aim := order.aim - p.pos
	if aim.length_squared() > 0.04:
		p.aim = aim.normalized()

	p.crowding = 0
	for i in horde.count:
		var dx := horde.x[i] - p.pos.x
		var dz := horde.z[i] - p.pos.y
		if dx * dx + dz * dz < 0.8:
			p.crowding += 1
	var pace := Fighter.SPEED * maxf(0.4, 1.0 - 0.13 * p.crowding)
	if grid[Block.cell_of(p.pos)] == Block.BOARDS:
		pace *= 0.45
	p.velocity = p.velocity.lerp(order.move.limit_length(1.0) * pace, 0.35)
	_walk(p, p.velocity * STEP)

	var shoot := order.fire and not p.last.fire
	if phase == DAY:
		if shoot:
			place(order.aim, order.turn, p)
		if order.shove and not p.last.shove:
			take_back(order.aim)
		if order.ready and not p.last.ready:
			_begin_night()
	else:
		if order.fire and p.gun_wait <= 0.0:
			if p.shells > 0:
				_shoot(p)
			elif shoot:
				events.append({"what": "empty", "at": p.pos})
		if order.shove and p.shove_wait <= 0.0:
			_shove(p)
		if order.throw and not p.last.throw and p.crackers > 0:
			p.crackers -= 1
			var l := Lure.new()
			l.from = p.pos
			l.at = _landing(p.pos, order.aim)
			lures.append(l)
			events.append({"what": "throw", "at": p.pos, "to": l.at})

	_reload(p, order)
	_use(p, order)
	for i in range(crates.size() - 1, -1, -1):
		var at: Vector2 = crates[i][0]
		if at.distance_squared_to(p.pos) < 1.4:
			var what: int = crates[i][1]
			if what == 0:
				planks += 2
			elif what == 1:
				p.reserve += 18
			else:
				p.health = minf(Fighter.HEALTH, p.health + 40.0)
			events.append({"what": "crate", "at": at, "kind": what})
			crates.remove_at(i)
	p.last = order


func _walk(p: Fighter, by: Vector2) -> void:
	var r := 0.32
	var to := p.pos + by
	var limit_x := clampf(to.x, 3.2, Block.W - 3.2)
	if _free(Vector2(limit_x + r * signf(by.x), p.pos.y - r * 0.8)) and _free(Vector2(limit_x + r * signf(by.x), p.pos.y + r * 0.8)):
		p.pos.x = limit_x
	var limit_z := clampf(to.y, 3.2, Block.H - 3.2)
	if _free(Vector2(p.pos.x - r * 0.8, limit_z + r * signf(by.y))) and _free(Vector2(p.pos.x + r * 0.8, limit_z + r * signf(by.y))):
		p.pos.y = limit_z


## Players climb over barricades, slowly enough to matter only when chased.
func _free(at: Vector2) -> bool:
	var what := grid[Block.cell_of(at)]
	return what == Block.OPEN or what == Block.BOARDS


func _reload(p: Fighter, order: Order) -> void:
	if p.gun_wait > 0.0 or p.shells >= Fighter.SHELLS or p.reserve <= 0:
		p.reload_wait = 0.32
		return
	p.reload_wait -= STEP
	if p.reload_wait <= 0.0:
		p.reload_wait = 0.30
		p.shells += 1
		p.reserve -= 1
		events.append({"what": "shell", "at": p.pos, "full": p.shells == Fighter.SHELLS})


func _use(p: Fighter, order: Order) -> void:
	if not order.use:
		p.using = 0.0
		return
	if not power and p.pos.distance_to(Block.GENERATOR) < 2.6:
		p.using += STEP
		if p.using >= RESTART:
			p.using = 0.0
			power = true
			generator = GENERATOR_HEALTH * 0.7
			events.append({"what": "power", "on": true})
	elif phase == DAY and p.pos.distance_to(Block.BELL) < 2.2:
		p.using += STEP
		if p.using >= 1.0:
			p.using = 0.0
			_begin_night()
	else:
		p.using = 0.0


func hurt_player(p: Fighter, much: float, way: Vector2) -> void:
	if not p.alive or phase >= WON or immortal:
		return
	p.health -= much
	events.append({"what": "hurt", "who": p.id, "at": p.pos, "way": way})
	if p.health <= 0.0:
		p.health = 0.0
		p.alive = false
		events.append({"what": "fall", "who": p.id, "at": p.pos})


# --- the gun and the kick ---

func _shoot(p: Fighter) -> void:
	p.shells -= 1
	p.gun_wait = 0.65
	var from := p.pos + p.aim * 0.5
	var kills := 0
	var ends := PackedVector2Array()

	# bodies in front, nearest first
	var row: Array[Vector2] = []  # distance, index
	for i in horde.count:
		var to := Vector2(horde.x[i], horde.z[i]) - from
		var ahead := to.dot(p.aim)
		if ahead > -0.4 and ahead < RANGE and absf(to.cross(p.aim)) < 0.8 + ahead * 0.3:
			row.append(Vector2(to.length(), i))
	row.sort()

	var hurt := PackedFloat32Array()
	hurt.resize(horde.count)
	for n in PELLETS:
		var way := p.aim.rotated(((n + 0.5) / PELLETS - 0.5) * 0.36 + random.randf_range(-0.02, 0.02))
		var reach := _ray(from, way, RANGE)
		var bite := 37.0
		var hits := 0
		for r in row:
			var i := int(r.y)
			if r.x > reach or hits >= 4:
				break
			var to := Vector2(horde.x[i], horde.z[i]) - from
			if absf(to.cross(way)) > (0.75 if horde.kind[i] == Horde.BIG else 0.4) or to.dot(way) < -0.4:
				continue
			hurt[i] += bite * clampf(1.35 - r.x / RANGE, 0.3, 1.15)
			bite *= 0.72
			hits += 1
			if hits == 4:
				reach = r.x
		for b in barrels:
			var to := b - from
			if to.dot(way) > 0.0 and to.length() < reach and absf(to.cross(way)) < 0.55 and not fuses.has(b):
				fuses[b] = 0.12
		ends.append(from + way * reach)
	for i in horde.count:
		if hurt[i] > 0.0:
			var to := Vector2(horde.x[i], horde.z[i]) - p.pos
			var close := clampf(1.4 - to.length() / 9.0, 0.35, 1.3)
			horde.push(i, to.normalized(), (5.0 + hurt[i] * 0.07) * close, 0.35)
			if hurt_body(i, hurt[i], to.normalized(), 6.0 * close, p):
				kills += 1
	p.velocity -= p.aim * 2.2
	events.append({"what": "shot", "who": p.id, "at": from, "way": p.aim, "ends": ends, "kills": kills})


## How far a pellet flies before a wall stops it.
func _ray(from: Vector2, way: Vector2, far: float) -> float:
	var d := 0.0
	while d < far:
		if grid[Block.cell_of(from + way * d)] == Block.WALL:
			return d
		d += 0.3
	return far


## Returns true when that killed it. The body stays in the list until the end of the step.
func hurt_body(i: int, much: float, way: Vector2, power_: float, by: Fighter = null) -> bool:
	if horde.health[i] <= 0.0:
		return false
	horde.health[i] -= much
	horde.flash[i] = 1.0
	var at := Vector2(horde.x[i], horde.z[i])
	if horde.health[i] > 0.0:
		events.append({"what": "hit", "at": at, "way": way})
		return false
	if by:
		by.kills += 1
	events.append({"what": "kill", "at": at, "way": way, "power": power_, "uid": horde.uid[i], "kind": horde.kind[i]})
	return true


func _shove(p: Fighter) -> void:
	p.shove_wait = 1.5
	var n := 0
	for i in horde.count:
		var to := Vector2(horde.x[i], horde.z[i]) - p.pos
		var d := to.length()
		if d < 2.7 and (d < 0.9 or to.normalized().dot(p.aim) > 0.2):
			var way := (to.normalized() + p.aim * 0.6).normalized()
			horde.push(i, way, 13.0 - d * 2.0, 0.8)
			hurt_body(i, 9.0, way, 5.0, p)
			n += 1
	events.append({"what": "shove", "who": p.id, "at": p.pos, "way": p.aim, "hits": n})


# --- things in the street ---

func _landing(from: Vector2, to: Vector2) -> Vector2:
	var way := (to - from).limit_length(13.0)
	var far := way.length()
	var d := minf(far, _ray(from, way.normalized(), far))
	var at := from + way.normalized() * d
	while d > 0.0 and grid[Block.cell_of(at)] != Block.OPEN:
		d -= 0.3
		at = from + way.normalized() * d
	return at


func _lures() -> void:
	for i in range(lures.size() - 1, -1, -1):
		lures[i].age += STEP
		if lures[i].age > LURE_TIME:
			lures.remove_at(i)


func _fuses() -> void:
	for b: Vector2 in fuses.keys():
		fuses[b] -= STEP
		if fuses[b] <= 0.0:
			fuses.erase(b)
			barrels.erase(b)
			explode(b)


func explode(at: Vector2) -> void:
	var kills := 0
	events.append({"what": "boom", "at": at})
	for i in horde.count:
		var to := Vector2(horde.x[i], horde.z[i]) - at
		var d := to.length()
		if d < 5.2:
			var close := 1.0 - d / 5.2
			horde.push(i, to.normalized(), 6.0 + 14.0 * close, 0.8)
			if hurt_body(i, 30.0 + 260.0 * close, to.normalized(), 6.0 + 9.0 * close):
				kills += 1
	for p in players:
		var d := p.pos.distance_to(at)
		if p.alive and d < 4.0:
			p.velocity += at.direction_to(p.pos) * 9.0
			hurt_player(p, 45.0 * (1.0 - d / 4.0), at.direction_to(p.pos))
	for b in boards.duplicate():
		if b.at.distance_to(at) < 4.0:
			hurt_boards(b.cells[0], 150.0, at.direction_to(b.at))
	for b in barrels:
		if b.distance_to(at) < 5.0 and not fuses.has(b):
			fuses[b] = 0.25
	events.append({"what": "boomed", "at": at, "kills": kills})


func hurt_generator(much: float) -> void:
	if not power or phase != NIGHT:
		return
	generator -= much
	events.append({"what": "clang", "at": Block.GENERATOR})
	if generator <= 0.0:
		generator = 0.0
		power = false
		events.append({"what": "power", "on": false})


# --- barricades ---

## The cells a barricade would take there. Empty when it can't stand there.
func board_cells(at: Vector2, turn: int) -> PackedInt32Array:
	var out := PackedInt32Array()
	var middle := Block.cell_of(at)
	if grid[middle] != Block.OPEN:
		return out
	for b in barrels:
		if absf(b.x - Block.centre(middle).x) < (2.0 if turn == 0 else 0.6) and absf(b.y - Block.centre(middle).y) < (0.6 if turn == 0 else 2.0):
			return out
	for i in range(-1, 2):
		var cell := middle + (i if turn == 0 else i * Block.W)
		if grid[cell] == Block.OPEN and Block.centre(cell).distance_to(Block.GENERATOR) > 1.8:
			out.append(cell)
	return out


func place(at: Vector2, turn: int, p: Fighter) -> bool:
	var cells := board_cells(at, turn)
	if planks <= 0 or cells.is_empty():
		events.append({"what": "no", "at": at})
		return false
	planks -= 1
	var b := Boards.new()
	_made += 1
	b.id = _made
	b.at = Block.centre(Block.cell_of(at))
	b.turn = turn
	b.cells = cells
	for c in cells:
		grid[c] = Block.BOARDS
	boards.append(b)
	events.append({"what": "built", "at": b.at})
	_plan()
	return true


func take_back(at: Vector2) -> bool:
	var b := boards_at(Block.cell_of(at))
	if not b:
		return false
	planks += 1
	_remove(b)
	events.append({"what": "taken", "at": b.at})
	_plan()
	return true


func boards_at(cell: int) -> Boards:
	for b in boards:
		if cell in b.cells:
			return b
	return null


func _remove(b: Boards) -> void:
	for c in b.cells:
		grid[c] = Block.OPEN
	boards.erase(b)


func hurt_boards(cell: int, much: float, way: Vector2) -> void:
	var b := boards_at(cell)
	if not b:
		return
	b.health -= much
	events.append({"what": "crack", "at": b.at, "id": b.id, "way": way})
	if b.health <= 0.0:
		_remove(b)
		events.append({"what": "broken", "at": b.at, "way": way, "turn": b.turn})


func _clear_dead() -> void:
	for i in range(horde.count - 1, -1, -1):
		if horde.health[i] <= 0.0:
			horde.remove(i)
			if phase < WON:
				killed += 1
				all_killed += 1
