class_name World
extends RefCounted
## All the rules. No nodes and nothing drawn: the view reads this and the list of events. A step takes one
## Order per player, so the same code can run on a host with friends' orders coming over the network.

enum {DAY, NIGHT, DAWN, BUS, WON, LOST}

const STEP := 1.0 / 30.0
const NIGHTS := 3
const DAY_TIME := 60.0
const NIGHT_TIME := 92.0
const DAWN_TIME := 8.0
const MOST := 440  # bodies alive at once
const SURGES := 4
# seconds into the night, and how long each keeps coming: a pack, a breather, a bigger pack, and the whole street
const SURGE_FROM: Array[float] = [1.0, 19.0, 37.0, 57.0]
const STEADY := 72.0  # when there are no surges but one river: it ends here
const SURGE_TIME: Array[float] = [8.0, 6.0, 6.0, 5.5]
# how much of a night comes in each surge
const SHARES: Array[Array] = [[0.10, 0.15, 0.20, 0.55], [0.18, 0.20, 0.20, 0.42], [0.10, 0.13, 0.17, 0.60]]
const SHARES_TOGETHER: Array[Array] = [[0.13, 0.17, 0.22, 0.48], [0.13, 0.17, 0.24, 0.46], [0.15, 0.19, 0.24, 0.42]]
const MORE: Array[float] = [1.2, 1.5, 1.5]  # by night: this much of COUNTS again for each further player
const GATES: Array[Array] = [[0, 3], [1, 2], [0, 1, 2]]

const TANK := NIGHT_TIME  # seconds of light: a full tank lasts exactly until dawn
const TANK_SHARED: Array[float] = [62.0, 40.0, 40.0]  # with friends it is full here: the rest is fetched in the night
const MORNING := 8  # what is in the tank each day at least
const CAN_NEAR := 12
const CAN_FAR := 26
const POUR := 0.8
const CAN_BACK := 0.8  # seconds after the last shot until a can at one's feet is taken up again
const LOW := 10.0  # the generator sputters
const DARK_SHARED := 15.0  # with friends the block falls after so long without light: two could run from them for ever
const DUSK := 10.0  # the warning before the night

const BOARDS_HEALTH := 2000.0
const BRACED := 2.0  # a finished wall holds as one, and each blow does this much less to it
const WILD := 8.0  # without light at night they tear at boards this much harder: no wall makes up for petrol
const HAMMER := 270.0  # health a second
const REACH := 9.0  # how far away a barricade can be placed
const GENERATOR_HEALTH := 100.0
const GENERATOR_BITE := 0.3
const RESTART := 2.5
const SWARM := 3  # with friends: more of them around the generator, and nobody can pour
const WIRE := 2.5  # seconds of holding E until a dead car can howl again
const PELLETS := 10
const PELLET := 90.0  # the damage one can do before it is spent
const SPREAD := 0.40
const RANGE := 14.0
const THROW := 11.0  # how hard a shell throws those it doesn't kill
const THROW_ASIDE := 0.9  # and how much of that goes to the sides
const SORE := 0.28  # only so many mouths get at one player: the crowd holds you, it doesn't delete you
const SORE_DARK := 0.17  # without light at night they are wilder
const NAIL := 24.0  # what one does to a body
const UNAWARE := 2.6  # times that to one that has not noticed anybody: a walker drops at once
const NAIL_RANGE := 16.0
const NAIL_FAR := 24.0  # to a car or a barrel under the mouse
const NAIL_WAIT := 0.28
const NAIL_RELOAD := 1.5
const SWAP := 0.22
const LURE_TIME := 5.5
const BLAST := 5.2  # metres
const BLAST_CAR := 7.0
const LURE_FLIGHT := 0.6

const BLEED := 28.0  # seconds a friend has to get you up
const REVIVE := 2.6
const BUS_COMES := 14.0
const CHASE_EARLY: Array[int] = [1, 0, 2]
const CHASE_LATE: Array[int] = [1, 0, 3, 3, 5, 5, 4, 4]
const CHASERS := 270  # after the last night, and 30 more for each player
const BUS_CLEARS := 5.0  # metres in front of it, as it brakes
const BUS_WAIT := 15.0  # the bus leaves this long after the first one got in, whoever dawdles

enum {SHOT = 1, SHOVED = 2, EMPTY = 4, SHELL = 8, DROPPED = 16, NAILED = 32, SWAPPED = 64}  # what the hands did, see move_player


const DEEDS: Array[String] = ["gun", "fire", "current", "blast"]  # an event says `how`: its place here plus 1, 0 for the rest


class Boards:
	var id := 0
	var at := Vector2.ZERO
	var turn := 0
	var health := BOARDS_HEALTH
	var cells := PackedInt32Array()
	var wall := 0  # above 0: braced, one wall with all others of this number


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
var power := true  # the generator is whole
var fuel := 0.0  # seconds of light in the tank
var cans: Array[Vector3] = []  # x, z, seconds of light
var rush := 0.0  # 1 when the dark makes them run
var out_at := -1.0  # when the light went out this night, -1 while it is on
var lost_at := 0.0  # the second of the phase it was lost in
var dark := 0.0  # seconds without light this night
var blackouts: Array[Vector2] = []  # from and to, in seconds of this night: for the bar at the end
var last_run := false  # it was lost on the way to the bus
var broken := 0  # barricades torn down this night
var generator := GENERATOR_HEALTH
var planks := 5
var grid := Block.grid()
var flow := Flow.new(grid)  # to the hum of the generator, or in the dark to the players
var echo := Flow.new(grid, flow)  # to the noises, for those who heard one
var noises := Noises.new()
var hunting := false  # no hum hides the players: every body knows where they are
var horde := Horde.new()
var ground := Ground.new()  # petrol, water, fire and current in the street
var deeds: Dictionary = {"gun": 0, "fire": 0, "current": 0, "blast": 0}  # what killed how many tonight: gun, fire, current, blast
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
var waiting := false  # hosted and nobody has joined yet: the first day stands still until the host takes something
var bus_wait := 0.0
var mirror := false  # a guest's copy: what bodies suffer is only shown, the host decides
var random := RandomNumberGenerator.new()
var fate := RandomNumberGenerator.new()  # what lies where, and who comes: the same however the day was used
var luck_ := 0
var way := 1  # the roads taken so far, see Roads
var start := Roads.USUAL  # what this stop gives and takes
var wish_start := -1  # for tests and pictures, as `wish`
var day_time := DAY_TIME
var back := 0  # times somebody went back to a dawn in this run
var kept := {}  # all it takes to begin again at the last dawn, see Keep
var kind := Kinds.PLAIN  # of tonight's horde
var wish := -1  # for tests and pictures: this kind instead of the one the luck says
var road := 1  # the entrance they all come through on a ROAD night
var led := 0  # wandered out of town this night
var all_led := 0
var leaving := Leaving.new()
var strays := Strays.new()
var struck := 0  # lightnings so far tonight
var quiet := 0  # seconds a howling car will still hold them
var caller := -1  # and who made it howl

var _made := 0
var _owed := 0.0
var _surge := 0
var _by_turns := false


func _init(how_many := 1, luck := 0) -> void:
	luck_ = luck if luck else randi() | 1
	random.seed = luck_
	for i in how_many:
		var p := Fighter.new()
		p.id = i
		p.job = i % 2
		p.pos = Vector2(28 + i, 28)
		p.before = p.pos
		players.append(p)
	_begin_day()


# --- who is here ---

func player(id: int) -> Fighter:
	for p in players:
		if p.id == id:
			return p
	return null


func standing() -> Array[Fighter]:
	return players.filter(func(p: Fighter) -> bool: return p.standing())


func add_player(id: int) -> Fighter:
	var p := Fighter.new()
	p.id = id
	p.job = id % 2
	for job: int in [Fighter.PETROL, Fighter.NOISE]:
		# what nobody does while others are at work on the other thing
		if players.any(func(other: Fighter) -> bool: return other.shown and other.job != job) and not players.any(func(other: Fighter) -> bool: return other.shown and other.job == job):
			p.job = job
	_arrive(p)
	total += _share_left()
	players.append(p)
	if out_at >= 0.0 and players.size() == 2:
		out_at = time  # only from now on the darkness counts
	if phase == DAY:
		var near := mini(Roads.cans(start).x, 1)
		_lay(Block.CANS_NEAR, near, CAN_NEAR)
		_lay(Block.CANS_FAR, 2 - near, CAN_FAR)
	if waiting and start != Roads.CARS:
		# the day has not begun: it is laid out for two from here on
		while noises.cars.size() > Noises.BATTERIES_SHARED + (Kinds.HERD_CARS if kind == Kinds.HERD else 0) + int(strays.car >= 0):
			noises.cars.pop_at(0 if noises.cars[-1] == strays.car else -1)
	waiting = false
	events.append({"what": "joined", "who": id})
	return p


func remove_player(id: int) -> void:
	var p := player(id)
	if p:
		put_down(p)
		players.erase(p)
		total = maxi(spawned, total - _share_left())
		events.append({"what": "left", "who": id})


## The bodies one player more or less means for the rest of this night.
func _share_left() -> int:
	var part := 1.0 if phase == DAY else (clampf(1.0 - time / (SURGE_FROM[-1] + SURGE_TIME[-1]), 0.0, 1.0) if phase == NIGHT else 0.0)
	return roundi(_crowd() * MORE[night - 1] * part)


## Bodies tonight for one player.
func _crowd() -> float:
	return Roads.crowd(stop(), night, kind, start)


func stop() -> int:
	return Roads.stop(way)


## All dice of this stop: at the first one the luck itself.
func fortune() -> int:
	return luck_ if way == 1 else hash([luck_, way])


## Nights held at this stop.
func held() -> int:
	if last_run or phase == WON:
		return NIGHTS
	return night if phase == DAWN or (phase == LOST and lost_at >= NIGHT_TIME) else night - 1


## Next to the generator, where the fewest bodies are.
func _arrive(p: Fighter) -> void:
	var best := -INF
	for k in 16:
		var at := Block.GENERATOR + Vector2.from_angle(k * TAU / 16.0) * 3.0
		if not _free(at):
			continue
		var room := 6.0
		for i in horde.count:
			room = minf(room, at.distance_to(Vector2(horde.x[i], horde.z[i])))
		for other in players:
			room = minf(room, at.distance_to(other.pos) * 2.0)
		if room > best:
			best = room
			p.pos = at
	p.before = p.pos
	p.velocity = Vector2.ZERO


func gates() -> Array:
	match kind:
		Kinds.ROAD: return [road]
		Kinds.STORM: return Kinds.EVERY_WAY
		Kinds.RUNNERS, Kinds.HERD: return Kinds.ALL_SIDES
	return GATES[mini(night, NIGHTS) - 1]


func left() -> int:
	return total - spawned + horde.count


## An order per player id, or a list of them: a guest's may arrive in bunches, and nobody moves without one.
## Whoever is not in there at all goes on as before.
func step(orders: Dictionary) -> void:
	if not (waiting and phase == DAY):
		time += STEP
	for p in players:
		p.before = p.pos
		p.sore -= STEP
		var mine: Variant = orders.get(p.id, p.last)
		for order: Order in (mine if mine is Array else [mine]):
			if p.alive and phase < WON:
				_player(p, order)
	_fallen()
	_everyone_ready()
	_lures()
	_fuses()
	_light()
	noises.step(self)
	var call := noises.calling()
	quiet = call.left() if call else 0
	caller = call.who if call else -1
	if phase != DAY:
		_flow()
		horde.step(STEP, self)
	else:
		_routes()
		_by_day()
	ground.step(self)
	_clear_dead()
	match phase:
		DAY:
			if time > day_time - DUSK and time - STEP <= day_time - DUSK and not waiting:
				events.append({"what": "dusk"})
			if time > day_time:
				_begin_night()
		NIGHT:
			_spawn()
			_storm()
			if kind == Kinds.HERD:
				leaving.step(self)
			if time > NIGHT_TIME or left() == 0:
				_begin_dawn()
		DAWN:
			for i in horde.count:
				if random.randf() < 0.022:
					horde.health[i] = -1.0
					events.append({"what": "burn", "at": Vector2(horde.x[i], horde.z[i]), "uid": horde.uid[i]})
			if time > DAWN_TIME:
				if night >= NIGHTS:
					_begin_bus()
				else:
					night += 1
					_begin_day()
		BUS:
			bus_in = bus_near(time)
			_plough()
			_chase()
			_board()
		WON:
			# the bus drives off with everybody in it
			bus_in = clampf(1.0 - (time - 0.8) / 4.0, 0.001, 1.0)
	if phase < WON and (standing().is_empty() or dark_left() < 0.0):
		phase = LOST
		lost_at = time if phase != DAWN else NIGHT_TIME
		time = 0.0
		events.append({"what": "lost"})


# --- the phases ---

func _begin_day() -> void:
	kept = Keep.of(self, Keep.DAY, night)
	ground.clear()
	var place := Roads.here(luck_, way)
	start = wish_start if wish_start >= 0 else place.start
	phase = DAY
	time = 0.0
	day_time = Roads.day_time(start)
	kind = wish if wish >= 0 else place.kinds[night - 1]
	road = Kinds.road(fortune(), night)
	led = 0
	struck = 0
	total = roundi(_crowd() * (1.0 + MORE[night - 1] * maxi(0, players.size() - 1)))
	spawned = 0
	killed = 0
	horde = Horde.new()
	planks += 3 if night > 1 and Roads.planks(start) > 0 else 0
	fuel = maxf(fuel, Roads.morning(self))
	power = true
	generator = GENERATOR_HEALTH
	out_at = -1.0
	fate.seed = hash([fortune(), night, "day"])
	for p in players:
		p.crackers = 2
		p.ready = false
		p.downs = 0
		if night > 1:
			p.health = minf(Fighter.HEALTH, p.health + 65.0)
			p.reserve += 40
	# the crates and barrels lie somewhere else each day
	var spots := Block.CRATES.duplicate()
	crates = []
	for i in 7:
		var at := fate.randi() % spots.size()
		crates.append([spots[at], [0, 1, 0, 1, 2, 1, 0][i]])
		spots.remove_at(at)
	if Roads.planks(start) == 0:
		crates = crates.filter(func(c: Array) -> bool: return c[1] == 2)
	cans = []
	var extra := maxi(0, players.size() - 1)
	var many := Roads.cans(start)
	_lay(Block.CANS_NEAR, many.x + (extra if many.x else 0), CAN_NEAR)
	_lay(Block.CANS_FAR, many.y + (extra if many.x else extra * 2), CAN_FAR)
	noises = Noises.new()
	noises.charge(fate, Kinds.HERD_CARS if kind == Kinds.HERD else 0, players.size() > 1, Roads.LIVE if start == Roads.CARS else 0)
	barrels = Block.BARRELS.duplicate()
	fuses = {}
	strays = Strays.new()
	if night == 1 and way == 1:
		strays.begin(self, fate)
	if night == 1 and start == Roads.BOARDED and boards.is_empty():
		Roads.board_up(self, fate)
	_brace()  # what stands from before may be a whole wall of today
	routes_new = true
	_plan()
	events.append({"what": "day"})


## Where the tank is full. Alone it holds a whole night, with friends somebody has to go out there in the dark.
func tank() -> float:
	if players.size() < 2:
		return TANK
	return TANK_SHARED[0 if kind == Kinds.STORM else mini(night, NIGHTS) - 1]  # in a storm nobody can call them away


func big(seconds: int) -> bool:
	return seconds > 1.3 * CAN_NEAR


func _lay(where: Array[Vector2], how_many: int, seconds: int) -> void:
	var spots := where.filter(func(p: Vector2) -> bool: return not cans.any(func(c: Vector3) -> bool: return p.distance_to(Vector2(c.x, c.y)) < 1.0))
	for i in mini(how_many, spots.size()):
		var at := fate.randi() % spots.size()
		cans.append(Vector3(spots[at].x, spots[at].y, seconds))
		spots.remove_at(at)


func _begin_night() -> void:
	phase = NIGHT
	waiting = false
	time = 0.0
	_surge = 0
	_owed = 0.0
	broken = 0
	deeds = {"gun": 0, "fire": 0, "current": 0, "blast": 0}
	dark = 0.0
	blackouts = []
	fate.seed = hash([fortune(), night, "night"])
	# strays that are still here belong to the horde now
	spawned += horde.count
	strays.car = -1
	noises.drowned = Kinds.DROWNED if kind == Kinds.STORM else 1.0
	if kind == Kinds.HERD:
		leaving.begin(self)
	flow.busy = false
	echo.busy = false
	events.append({"what": "night"})


func _begin_dawn() -> void:
	phase = DAWN
	time = 0.0
	events.append({"what": "dawn"})
	for p in players:
		if not p.standing():
			if not p.alive:
				_arrive(p)
			_get_up(p, 60.0)
	kept = Keep.of(self, Keep.DAY if night < NIGHTS else Keep.BUS, mini(night + 1, NIGHTS))


func _begin_bus() -> void:
	kept = Keep.of(self, Keep.BUS, NIGHTS)
	phase = BUS
	time = 0.0
	last_run = true
	ground.clear()
	cans = []
	for p in players:
		p.carrying = 0
		if p.standing():
			p.health = minf(Fighter.HEALTH, p.health + 10.0)
	fate.seed = hash([fortune(), "bus"])
	events.append({"what": "bus"})


## The bus leaves with these.
func _get_in(inside: Array[Fighter]) -> void:
	for p in players:
		p.out = p in inside
	phase = WON
	time = 0.0
	kept = Keep.of(self, Keep.FORK, NIGHTS)
	events.append({"what": "won"})


## Down one of the two roads, to the next stop.
func take_road(which: int) -> void:
	if phase != WON:
		return
	way = Roads.on(way, which)
	arrive()


## The first day of a stop: the same crossing, with nothing of the last one left.
func arrive() -> void:
	night = 1
	fuel = 0.0
	bus_in = 0.0
	bus_wait = 0.0
	last_run = false
	rush = 0.0
	dark = 0.0
	broken = 0
	lures = []
	clear_boards()
	start = wish_start if wish_start >= 0 else Roads.here(luck_, way).start
	planks = Roads.planks(start)
	for i in players.size():
		var p := players[i]
		p.health = clampf((p.health if p.standing() else 0.0) + Roads.REST, Roads.LEAST_HEALTH, Fighter.HEALTH)
		p.reserve = maxi(p.reserve, Roads.LEAST_SHELLS)
		p.shells = Fighter.SHELLS
		p.alive = true
		p.down = false
		p.out = false
		p.carrying = 0
		p.left_can = Vector2.ZERO
		p.task = ""
		p.using = 0.0
		p.pos = Vector2(28 + i, 28)
		p.before = p.pos
		p.velocity = Vector2.ZERO
	_begin_day()


## Everybody still on their feet has to agree.
func _everyone_ready() -> void:
	if phase == DAY and not players.is_empty() and standing().all(func(p: Fighter) -> bool: return p.ready):
		_begin_night()


func _board() -> void:
	var up := standing()
	var inside := up.filter(func(p: Fighter) -> bool: return p.pos.distance_to(Block.BUS) < 3.4)
	if bus_in < 1.0 or inside.is_empty():
		return
	bus_wait += STEP
	var helpless := players.any(func(p: Fighter) -> bool: return p.down)
	if (inside.size() == up.size() and not helpless) or bus_wait > BUS_WAIT:
		_get_in(inside)


## The bus drives right through them, and throws aside those in front of it.
func _plough() -> void:
	if bus_in <= 0.0:
		return
	if bus_near(time - STEP) <= 0.0:
		events.append({"what": "plough", "at": Block.BUS, "kills": 0})
	var front := bus_front(bus_in)
	var kills := 0
	for i in horde.count:
		var side := horde.x[i] - Block.BUS.x
		var ahead := front - horde.z[i]
		if ahead > BUS_CLEARS or absf(side) > 1.7 + maxf(ahead, 0.0) * 0.7 or bus_in >= 1.0:
			continue
		var way := Vector2(signf(side) * 1.1, -0.8).normalized()
		if ahead < 0.8 and absf(side) < 1.8:
			kills += int(hurt_body(i, 9999.0, way, 9.0))
		elif horde.down[i] <= 0.1:
			# those right in front only fall over, and it goes over them
			horde.knock(i, way, 2.0 if absf(side) < 1.4 else 12.0, 1.5)
	if kills:
		events.append({"what": "plough", "at": Vector2(Block.BUS.x, front), "kills": kills})


## Where its nose is.
static func bus_front(in_: float) -> float:
	return Block.BUS.y - 0.9 + 16.0 * pow(1.0 - in_, 2.0)


## How far the bus has come: it drives up in the last four seconds.
static func bus_near(since: float) -> float:
	return clampf((since - BUS_COMES + 4.0) / 4.0, 0.0, 1.0)


## A surge is coming in right now (between them the street gets a breather).
func pouring() -> bool:
	if phase == NIGHT and steady():
		return time < STEADY
	if kind == Kinds.RUNNERS:
		return phase == NIGHT and Kinds.pack_at(time) >= 0
	var surge := surge_at(time)
	return phase == NIGHT and surge >= 0 and time < SURGE_FROM[surge] + SURGE_TIME[surge]


## No breathers: one river, all night.
func steady() -> bool:
	return kind in [Kinds.ROAD, Kinds.STORM, Kinds.HERD]


## The last one that has begun, -1 before the first.
static func surge_at(since: float) -> int:
	var n := -1
	while n + 1 < SURGES and since > SURGE_FROM[n + 1]:
		n += 1
	return n


func _spawn() -> void:
	if not pouring():
		return
	if steady():
		_owed += total / STEADY * lerpf(0.55, 1.45, time / STEADY) * STEP  # it swells
	elif kind == Kinds.RUNNERS:
		_owed += total * Kinds.pack_share(Kinds.pack_at(time)) / Kinds.PACK_TIME * STEP
	else:
		var surge := surge_at(time)
		if surge > _surge:
			_surge = surge
			events.append({"what": "surge", "number": surge})
		var shares: Array = (SHARES if players.size() < 2 else SHARES_TOGETHER)[mini(night, NIGHTS) - 1]
		_owed += total * (shares[surge] as float) / SURGE_TIME[surge] * STEP
	while _owed >= 1.0 and spawned < total and horde.count < MOST:
		_owed -= 1.0
		var open := gates()
		_add_body(open[fate.randi() % open.size()] as int, (night - 1) * 0.5 + Roads.wild(stop()))
		spawned += 1


func _add_body(gate: int, luck: float) -> void:
	var area := Block.GATES[gate]
	var at := area.position + Vector2(fate.randf() * area.size.x, fate.randf() * area.size.y)
	var what := Horde.WALKER
	var pace := fate.randf_range(1.6, 2.4) + luck * 0.3
	if fate.randf() < luck * 0.10:
		what = Horde.RUNNER
		pace = fate.randf_range(3.6, 4.2)
	elif luck >= 1.0 and fate.randf() < 0.02:
		what = Horde.BIG
		pace = 1.5
	if kind == Kinds.RUNNERS and phase == NIGHT:
		what = Horde.RUNNER
		pace = fate.randf_range(4.0, 4.5)
	horde.add(at, what, Roads.pace(stop(), pace))


## After the last night everything left in the city runs after them: from the north and the sides, then out of the
## side streets next to the stop and from the south, right behind it, until the bus drives over those.
func _chase() -> void:
	var from := CHASE_LATE if time > 2.5 else CHASE_EARLY
	var gate := from[fate.randi() % (from.size() if bus_in <= 0.0 else mini(from.size(), 6))]
	if horde.count < CHASERS + 30 * players.size() and fate.randf() < (1.0 if time < 4.0 else 0.8):
		_add_body(gate, 1.0)


# --- what the kinds of night do ---

## Lightning stops the generator: it is seen coming, and somebody has to start it again by hand.
func _storm() -> void:
	if kind != Kinds.STORM or struck >= Kinds.STRIKES.size():
		return
	var at := Kinds.strikes(fortune(), night)[struck]
	if time >= at - Kinds.OMEN and time - STEP < at - Kinds.OMEN:
		events.append({"what": "omen"})
	if time < at:
		return
	struck += 1
	events.append({"what": "strike", "on": power and fuel > 0.0})
	ground.strike()
	if power:
		power = false
		out_at = time if out_at < 0.0 else out_at


## Seconds until the lightning strikes once it is in the air, else -1.
func omen() -> float:
	if kind != Kinds.STORM or phase != NIGHT or struck >= Kinds.STRIKES.size():
		return -1.0
	var left_ := Kinds.strikes(fortune(), night)[struck] - time
	return left_ if left_ < Kinds.OMEN else -1.0


## The strays of the first day.
func _by_day() -> void:
	if horde.count == 0:
		return
	if noises.fresh:
		noises.fresh = false
		echo.begin(noises.targets(grid))
	if echo.busy:
		echo.work(900, grid, horde.crowd)
	horde.step(STEP, self)


# --- the light ---

## Are the lamps on?
func lit() -> bool:
	return power and fuel > 0.0 and phase != BUS and phase != LOST


## With friends: seconds until the block falls because there is no light. As long as it burns, all of them.
func dark_left() -> float:
	if players.size() < 2 or phase != NIGHT or out_at < 0.0 or lit() or immortal:
		return DARK_SHARED
	return DARK_SHARED - (time - out_at)


## Writes down when it was dark. A guest does so too, from what it sees.
func note_light() -> void:
	if phase != NIGHT or lit():
		return
	if blackouts and time - blackouts[-1].y < 0.3:
		blackouts[-1].y = time
	else:
		blackouts.append(Vector2(time, time))


func _light() -> void:
	note_light()
	rush = move_toward(rush, 0.0 if lit() or phase == DAY or phase == DAWN else 1.0, STEP * 1.2)
	if phase == NIGHT and not lit():
		dark += STEP
	if phase != NIGHT or not power or fuel <= 0.0:
		return
	var was := fuel
	fuel -= STEP * (1.0 + ground.draw)  # every body in live water eats some
	if fuel < LOW and was >= LOW and NIGHT_TIME - time > fuel:
		events.append({"what": "low"})
	if fuel <= 0.0:
		fuel = 0.0
		out_at = time
		events.append({"what": "dry"})


func _pour(p: Fighter) -> void:
	var dark := not lit()
	var fits := clampi(ceili(tank() - fuel), 0, p.carrying)
	fuel += minf(fits, tank() - fuel)
	events.append({"what": "poured", "who": p.id, "at": p.pos, "kind": fits})
	# what the small tank has no room for in the night stays in the can
	p.carrying = p.carrying - fits if phase == NIGHT and players.size() > 1 else 0
	if dark and lit():
		out_at = -1.0
		events.append({"what": "power", "on": true})


func put_down(p: Fighter) -> void:
	if p.carrying:
		cans.append(Vector3(p.pos.x, p.pos.y, p.carrying))
		p.left_can = p.pos
		p.left_wait = CAN_BACK
		p.carrying = 0


# --- where the horde goes ---

## One slice of one field per step: a new noise first, else the two by turns.
func _flow() -> void:
	hunting = not (lit() and phase == NIGHT)
	if noises.fresh:
		noises.fresh = false
		echo.begin(noises.targets(grid))
	elif not flow.busy and not echo.busy:
		_by_turns = not _by_turns and not noises.list.is_empty()
		if _by_turns:
			echo.begin(noises.targets(grid))
		else:
			flow.begin(_targets())
	(echo if echo.busy else flow).work(420, grid, horde.crowd)


## Pairs of cell and head start in tenths of a metre. While the generator runs its hum drowns the players' steps.
func _targets() -> PackedInt32Array:
	var out := PackedInt32Array()
	if hunting:
		for p in players:
			if p.alive:
				out.append_array([Block.cell_of(p.pos), 150 if p.down else 0])
		return out
	# the ground around it, since the machine itself is solid
	for z in 4:
		for x in 4:
			if x == 0 or x == 3 or z == 0 or z == 3:
				out.append_array([(22 + z) * Block.W + 28 + x, 0])
	return out


## Can a body there see a player here? Never through a house; past a car only from close by.
func sees(from: Vector2, to: Vector2) -> bool:
	var far := from.distance_to(to)
	var by := (to - from) / maxf(far, 0.01) * 0.6
	var at := from
	for i in int(far / 0.6):
		at += by
		var what := grid[int(at.y) * Block.W + int(at.x)]
		if what == Block.WALL or (what == Block.LOW and far > Horde.CLOSE):
			return false
	return true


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


# --- players ---

func _player(p: Fighter, order: Order) -> void:
	p.crowding = crowding(p.pos)
	var did := move_player(p, order)
	show_hands(p, did)
	if p.standing():
		if phase == DAY:
			if order.fire and not p.last.fire:
				var spot := Plan.snap(self, order.aim, order.turn)
				if spot and near_enough(p.pos, order.aim, spot[0] as Vector2):
					place(spot[0] as Vector2, spot[1] as int, p)
				else:
					events.append({"what": "no", "who": p.id, "at": order.aim})
			if order.shove and not p.last.shove:
				if strays.beside(p.pos, order.aim):
					_set_off(strays.car, p)
					strays.car = -1
				elif not (order.aim.distance_to(p.pos) <= REACH and take_back(order.aim)):
					ground.shove(p.pos, order.aim)
			if order.ready and not p.last.ready:
				p.ready = players.size() == 1 or not p.ready
				events.append({"what": "ready", "who": p.id, "on": p.ready})
		elif order.throw and not p.last.throw and p.crackers > 0:
			p.crackers -= 1
			var l := Lure.new()
			l.from = p.pos
			l.at = _landing(p.pos, order.aim)
			lures.append(l)
			events.append({"what": "throw", "who": p.id, "at": p.pos, "to": l.at})
		_use(p, order)
		_left_can(p, order)
		_pick_up(p)
	p.last = order


## Bodies on their feet touching someone there.
func crowding(at: Vector2) -> int:
	var n := 0
	for i in horde.count:
		var dx := horde.x[i] - at.x
		var dz := horde.z[i] - at.y
		if dx * dx + dz * dz < 0.8 and horde.down[i] <= 0.0:
			n += 1
	return n


## All that only depends on a player's own orders and the street: walking, the magazine, the waits. A guest
## works this out ahead of the host and gets the same. Returns what the hands did.
func move_player(p: Fighter, order: Order) -> int:
	p.gun_wait -= STEP
	p.shove_wait -= STEP
	p.safe -= STEP
	p.mark = order.aim
	var aim := order.aim - p.pos
	if aim.length_squared() > 0.04:
		p.aim = aim.normalized()
	var pace := Fighter.SPEED * maxf(0.4, 1.0 - 0.13 * p.crowding)
	if p.carrying:
		pace *= Fighter.LOADED
	if p.down:
		pace = Fighter.CRAWL
	if grid[Block.cell_of(p.pos)] == Block.BOARDS:
		pace *= 0.45
	p.velocity = p.velocity.lerp(order.move.limit_length(1.0) * pace, 0.35)
	_walk(p, p.velocity * STEP)
	if p.down:
		return 0

	var did := 0
	if order.gun != p.gun:
		p.gun = order.gun
		p.gun_wait = maxf(p.gun_wait, SWAP)
		p.reload_wait = 0.32 if p.gun == Fighter.SHOTGUN else NAIL_RELOAD
		did |= SWAPPED
	if phase != DAY:
		if order.fire and p.carrying:
			did |= DROPPED
		if order.fire and p.gun_wait <= 0.0:
			if p.gun == Fighter.NAILER:
				if p.nails > 0:
					did |= NAILED
					p.nails -= 1
					p.gun_wait = NAIL_WAIT
			elif p.shells > 0:
				did |= SHOT
				p.shells -= 1
				p.gun_wait = 0.65
				p.velocity -= p.aim * 2.2
			elif not p.last.fire:
				did |= EMPTY
		if order.shove and p.shove_wait <= 0.0:
			did |= SHOVED
			p.shove_wait = 1.5
	if p.gun == Fighter.NAILER:
		# a new magazine when it is empty, or after a moment without firing
		if p.nails >= Fighter.NAILS or (p.nails > 0 and p.gun_wait > -0.8):
			p.reload_wait = NAIL_RELOAD
		else:
			p.reload_wait -= STEP
			if p.reload_wait <= 0.0:
				p.nails = Fighter.NAILS
				did |= SHELL
	elif p.gun_wait > 0.0 or p.shells >= Fighter.SHELLS or p.reserve <= 0:
		p.reload_wait = 0.32
	else:
		p.reload_wait -= STEP
		if p.reload_wait <= 0.0:
			p.reload_wait = 0.30
			p.shells += 1
			p.reserve -= 1
			did |= SHELL
	return did


func show_hands(p: Fighter, did: int) -> void:
	if did & DROPPED and not mirror:
		put_down(p)
		events.append({"what": "dropped", "who": p.id, "at": p.pos})
	if did & SWAPPED:
		events.append({"what": "swap", "who": p.id, "at": p.pos})
	if did & SHOT:
		_shoot(p)
	if did & NAILED:
		_nail(p)
	if did & EMPTY:
		events.append({"what": "empty", "who": p.id, "at": p.pos})
	if did & SHOVED:
		_shove(p)
	if did & SHELL:
		events.append({"what": "shell", "who": p.id, "at": p.pos, "full": p.gun == Fighter.NAILER or p.shells == Fighter.SHELLS})


## The can put down to shoot comes back into the arms by itself a moment after the last shot, or at once with E.
func _left_can(p: Fighter, order: Order) -> void:
	if not p.left_can:
		return
	p.left_wait = CAN_BACK if order.fire else p.left_wait - STEP
	if p.left_can.distance_squared_to(p.pos) > 3.0:
		p.left_can = Vector2.ZERO
	elif order.use or p.left_wait <= 0.0:
		var at := p.left_can
		p.left_can = Vector2.ZERO
		for i in cans.size():
			if at.distance_squared_to(Vector2(cans[i].x, cans[i].y)) < 0.1:
				_take_can(p, i)
				return


func _take_can(p: Fighter, i: int) -> void:
	p.carrying = int(cans[i].z)
	p.spilt = 0
	_shows(p, Fighter.PETROL)
	waiting = false
	events.append({"what": "can", "who": p.id, "at": Vector2(cans[i].x, cans[i].y)})
	cans.remove_at(i)


func _pick_up(p: Fighter) -> void:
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
			events.append({"what": "crate", "who": p.id, "at": at, "kind": what})
			waiting = false
			crates.remove_at(i)
	if p.carrying or p.left_can or (phase == DAY and fuel >= tank() - 1.0):
		return
	for i in cans.size():
		var at := Vector2(cans[i].x, cans[i].y)
		if at.distance_squared_to(p.pos) < 1.2:
			_take_can(p, i)
			return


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


## Holding E: a friend on the ground comes first, then the generator, the bell and the hammer. A can is poured
## in without a key.
func _use(p: Fighter, order: Order) -> void:
	var friend := fallen_near(p)
	var task := ""
	var need := 1.0
	var by_machine := p.pos.distance_to(Block.GENERATOR) < 2.6
	var worn: Boards = null
	var car := -1
	if p.carrying and by_machine and fuel < tank() - 1.0 and phase <= NIGHT and not swarmed():
		task = "pour"
		need = POUR
	elif p.carrying and by_machine and phase == DAY:
		# no room left: it stays here for the night
		put_down(p)
		p.left_can = Vector2.ZERO
	elif order.use and p.carrying and not friend and not by_machine and phase <= NIGHT and not (phase == DAY and p.task != "spill" and not p.ready and p.pos.distance_to(Block.BELL) < 2.2):
		# only a fresh press: E also takes a can up, and pours
		if p.task == "spill" or not p.last.use:
			_spill(p)
			return
	elif order.use:
		if friend:
			task = "friend%d" % friend.id
			need = REVIVE
		elif not power and by_machine and phase == NIGHT:
			task = "power"
			need = restart_time()
		elif phase == DAY and not p.ready and p.pos.distance_to(Block.BELL) < 2.2:
			task = "bell"
		elif not order.fire:
			worn = worn_near(p)
			if worn:
				task = "hammer"
				need = 0.4
			else:
				car = dead_car(p.pos)
				if car >= 0:
					task = "wire%d" % car
					need = WIRE
	if task != p.task or task == "":
		p.task = task
		p.using = 0.0
		return
	p.using += STEP
	if p.using < need:
		return
	p.using = 0.0
	if task == "pour":
		_pour(p)
	elif task == "hammer":
		var all := wall_of(worn)
		for b in all:
			b.health = minf(BOARDS_HEALTH, b.health + HAMMER * need / all.size())
		events.append({"what": "hammer", "who": p.id, "at": worn.at})
	elif friend:
		_get_up(friend, 40.0, p)
	elif car >= 0:
		noises.cars.append(car)
		noises.wired.append(car)
		_shows(p, Fighter.NOISE)
		waiting = false
		events.append({"what": "wired", "who": p.id, "at": Noises.car_middle(car)})
	elif task == "power":
		power = true
		generator = GENERATOR_HEALTH * 0.7
		if fuel > 0.0:
			out_at = -1.0
			events.append({"what": "power", "on": true})
			if kind == Kinds.STORM:
				_flare()
	else:
		p.ready = true
		events.append({"what": "ready", "who": p.id, "on": true})


## Holding E with a can: a metre of petrol for each metre walked.
func _spill(p: Fighter) -> void:
	if p.task != "spill":
		p.task = "spill"
		p.using = 0.0
		p.spilt_at = Vector2.ZERO
	p.using += STEP
	if p.using < 0.15 or p.spilt_at.distance_to(p.pos) < 0.9 or ground.spill(p.pos) == 0:
		return
	p.spilt_at = p.pos
	p.spilt += 1
	p.carrying -= int(p.spilt % 2 == 0)  # see Ground.METRE
	waiting = false
	events.append({"what": "spill", "who": p.id, "at": p.pos})
	if p.carrying == 0:
		p.task = ""


## With friends nobody can pour while they are all over the generator: somebody has to call them away first.
func swarmed() -> bool:
	if players.size() < 2 or phase != NIGHT or kind == Kinds.STORM:  # there thunder drowns every call
		return false
	var n := 0
	for i in horde.count:
		# those on their way to a noise only pass by
		if horde.heard[i] <= 0.0 and horde.down[i] <= 0.0 and Block.GENERATOR.distance_squared_to(Vector2(horde.x[i], horde.z[i])) < 12.0:
			n += 1
	return n > SWARM


## Holding E at the generator takes longer the longer it has stood in the rain.
func restart_time() -> float:
	if kind != Kinds.STORM or out_at < 0.0:
		return RESTART
	if sheltered():
		return Kinds.CRANK
	return Kinds.CRANK + clampf((time - out_at - 2.6) * Kinds.WET, 0.0, Kinds.WET_MOST)


## Boards all around the generator keep the rain off, too.
func sheltered() -> bool:
	return Plan.gaps(self, Plan.SHELTER).is_empty()


## All lamps at once, out of the black: whoever is near is blinded and falls over.
func _flare() -> void:
	events.append({"what": "flare", "at": Block.GENERATOR})
	for i in horde.count:
		var to := Vector2(horde.x[i], horde.z[i]) - Block.GENERATOR
		if to.length() < Kinds.FLARE:
			horde.knock(i, to.normalized(), 13.0 - to.length(), Kinds.FLARE_DOWN)
			hurt_body(i, Kinds.FLARE_HURTS * (1.0 - to.length() / 13.0), to.normalized(), 3.0, null, "blast")


## A car within reach whose alarm could be wired: not one that is ready to howl, or howling.
func dead_car(at: Vector2) -> int:
	if phase != DAY and phase != NIGHT:
		return -1
	for car in Block.CARS.size():
		if Noises.car_away(car, at) < 1.3 and not car in noises.cars and not noises.howling(car) and not car in ground.wrecks:
			return car
	return -1


## Somebody has made a car howl.
func _set_off(car: int, p: Fighter) -> void:
	noises.howl(car, self, p.id)
	_shows(p, Fighter.NOISE)


## That is their job now, everybody has seen it. If nobody is left for the other one, whoever has done nothing yet gets it.
func _shows(p: Fighter, job: int) -> void:
	p.job = job
	p.shown = true
	if players.any(func(other: Fighter) -> bool: return other.job != job):
		return
	for other in players:
		if not other.shown:
			other.job = 1 - job
			return


## The damaged barricade within reach of a hammer.
func worn_near(p: Fighter) -> Boards:
	for b in boards:
		if b.health < BOARDS_HEALTH - 1.0:
			for c in b.cells:
				if Block.centre(c).distance_to(p.pos) < 1.9:
					return b
	return null


## The friend on the ground within reach.
func fallen_near(p: Fighter) -> Fighter:
	var near := 2.6
	var out: Fighter = null
	for other in players:
		if other.down and other != p and other.pos.distance_to(p.pos) < near:
			near = other.pos.distance_to(p.pos)
			out = other
	return out


## Those on the ground bleed, except while somebody is getting them up.
func _fallen() -> void:
	for p in players:
		p.saving = 0.0
		if not p.down:
			continue
		for other in players:
			if other.standing() and other.task == "friend%d" % p.id:
				p.saving = maxf(p.saving, other.using / REVIVE)
		if p.saving <= 0.0 and phase < WON:
			p.bleed -= STEP
		if p.bleed <= 0.0:
			p.down = false
			p.alive = false
			events.append({"what": "died", "who": p.id, "at": p.pos})


func _get_up(p: Fighter, health: float, by: Fighter = null) -> void:
	p.alive = true
	p.down = false
	p.health = health
	p.safe = 1.5
	events.append({"what": "up", "who": p.id, "at": p.pos, "by": by.id if by else -1})
	if not by:
		return
	# both get a moment of room
	for i in horde.count:
		var to := Vector2(horde.x[i], horde.z[i]) - p.pos
		if to.length() < 3.2:
			horde.knock(i, to.normalized(), 11.0 - to.length() * 2.0, 0.9)


static func bleed_time(downs: int) -> float:
	return BLEED / (1.0 + 0.5 * maxi(0, downs - 1))


func bite_player(p: Fighter, much: float, way: Vector2) -> void:
	if p.sore <= 0.0:
		# in a storm it is dark five times: there the dark must leave time to hold E
		p.sore = SORE_DARK if phase == NIGHT and not lit() and kind != Kinds.STORM and not ground.bright[Block.cell_of(p.pos)] else SORE
		hurt_player(p, much, way)


func hurt_player(p: Fighter, much: float, way: Vector2) -> void:
	if not p.alive or phase >= WON or immortal or p.safe > 0.0:
		return
	events.append({"what": "hurt", "who": p.id, "at": p.pos, "way": way})
	if p.down:
		p.bleed -= much * 0.07
		return
	if phase == DAY:
		much = clampf(p.health - Strays.LEAST, 0.0, much)
	p.health -= much
	if p.health > 0.0:
		return
	p.health = 0.0
	put_down(p)
	p.using = 0.0
	p.task = ""
	if players.size() > 1:
		p.down = true
		p.downs += 1
		p.bleed = bleed_time(p.downs)
		events.append({"what": "down", "who": p.id, "at": p.pos})
	else:
		p.alive = false
		events.append({"what": "fall", "who": p.id, "at": p.pos})


# --- the gun and the kick ---

## Every pellet has so much to give. A body takes what it needs to fall and the rest flies on into the next, so the
## thicker the crowd, the better the shell. Whoever else is in the way is thrown down and aside: a lane opens.
func _shoot(p: Fighter) -> void:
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
	var walls := PackedFloat32Array()
	for n in PELLETS:
		var way := p.aim.rotated(((n + 0.5) / PELLETS - 0.5) * SPREAD + random.randf_range(-0.02, 0.02))
		var reach := _ray(from, way, RANGE)
		walls.append(reach)
		var left_ := PELLET
		for r in row:
			var i := int(r.y)
			if r.x > reach:
				break
			var wants := horde.health[i] - hurt[i]
			if wants <= 0.0:
				continue
			var to := Vector2(horde.x[i], horde.z[i]) - from
			if absf(to.cross(way)) > (0.75 if horde.kind[i] == Horde.BIG else 0.4) or to.dot(way) < -0.4:
				continue
			left_ = minf(left_, PELLET * clampf(1.3 - r.x * 0.045, 0.3, 1.0))
			var takes := minf(left_, wants)
			hurt[i] += takes
			left_ -= takes
			if left_ < 6.0:
				reach = r.x
				break
		for b in barrels:
			var to := b - from
			if to.dot(way) > 0.0 and to.length() < reach and absf(to.cross(way)) < 0.55 and not fuses.has(b) and not mirror:
				fuses[b] = 0.12
		ends.append(from + way * reach)
	for r in row:
		var i := int(r.y)
		var to := Vector2(horde.x[i], horde.z[i]) - p.pos
		var side := to.cross(p.aim)
		var wide := 0.9 + r.x * 0.2
		var column := clampi(int((0.5 + p.aim.angle_to(to) / SPREAD) * PELLETS), 0, PELLETS - 1)
		if hurt[i] <= 0.0 and (absf(side) > wide or r.x > walls[column] + 0.3):
			continue
		var close := clampf(1.35 - r.x / RANGE, 0.35, 1.1)
		# away from the gun, and out of the middle to both sides
		var aside := p.aim.orthogonal() * signf(side) * (1.0 - 0.5 * minf(absf(side) / wide, 1.0))
		var way := (to.normalized() + aside * THROW_ASIDE).normalized()
		horde.knock(i, way, THROW * close, (Horde.RISE + 0.25 if mirror else 0.75 + 0.55 * close + 0.3 * fposmod(horde.uid[i] * 0.618, 1.0)))
		if hurt[i] > 0.0:
			# the dead fly back down the lane and stay lying in it
			if hurt_body(i, hurt[i], (to.normalized() + aside * 0.25).normalized(), 5.5 * close, p) or (mirror and hurt[i] >= horde.health[i]):
				kills += 1
	events.append({"what": "shot", "who": p.id, "at": from, "way": p.aim, "ends": ends, "kills": kills})
	_hit_mark(p, RANGE)
	if not mirror:
		for far: float in [1.0, 1.9, 2.7, 3.5]:
			if _ray(p.pos, p.aim, far) >= far:
				ground.light(p.pos + p.aim * far, 0.6)  # a can only bursts when it is aimed at
		noises.make(Noises.SHOT, p.pos, p.id)


## The quiet gun: one nail, one body. It pins those it does not kill and calls nobody.
func _nail(p: Fighter) -> void:
	var from := p.pos + p.aim * 0.4
	var reach := _ray(from, p.aim, NAIL_RANGE)
	var hit := -1
	if not _hit_mark(p, NAIL_FAR):
		for i in horde.count:
			var to := Vector2(horde.x[i], horde.z[i]) - from
			var ahead := to.dot(p.aim)
			if ahead > -0.3 and ahead < reach and absf(to.cross(p.aim)) < (0.8 if horde.kind[i] == Horde.BIG else 0.42) and horde.health[i] > 0.0:
				reach = ahead
				hit = i
	else:
		reach = from.distance_to(p.mark)
	events.append({"what": "nail", "who": p.id, "at": from, "way": p.aim, "long": maxf(reach, 0.0), "on": hit >= 0})
	if hit >= 0:
		horde.push(hit, p.aim, 1.2, 0.55)
		hurt_body(hit, NAIL * (1.0 if horde.sees[hit] else UNAWARE), p.aim, 0.5, p)


## A barrel or a car with a battery right under the mouse is hit over everybody's heads.
func _hit_mark(p: Fighter, reach: float) -> bool:
	var far := p.pos.distance_to(p.mark)
	if far > reach or _ray(p.pos, p.pos.direction_to(p.mark), far) < far - 0.5:
		return false
	if not mirror:
		ground.spark(self, p.mark, 0.8, p.pos)
	for b in barrels:
		if b.distance_to(p.mark) < 0.8:
			if not fuses.has(b) and not mirror:
				fuses[b] = 0.12
			return true
	var car := noises.car_at(p.mark, 0.4, true)
	if car >= 0 and not mirror:
		_set_off(car, p)
	return car >= 0


## The ends of a friend's shot, which are not sent: only for the eye.
func spread(from: Vector2, way: Vector2) -> PackedVector2Array:
	var out := PackedVector2Array()
	for n in PELLETS:
		var one := way.rotated(((n + 0.5) / PELLETS - 0.5) * SPREAD)
		out.append(from + one * _ray(from, one, RANGE))
	return out


## How far a pellet flies before a wall stops it.
func _ray(from: Vector2, way: Vector2, far: float) -> float:
	var d := 0.0
	while d < far:
		if grid[Block.cell_of(from + way * d)] == Block.WALL:
			return d
		d += 0.3
	return far


## Returns true when that killed it. The body stays in the list until the end of the step.
func hurt_body(i: int, much: float, way: Vector2, power_: float, by: Fighter = null, how := "") -> bool:
	if horde.health[i] <= 0.0:
		return false
	horde.health[i] -= 0.0 if mirror else much
	horde.flash[i] = 1.0
	var at := Vector2(horde.x[i], horde.z[i])
	if horde.health[i] > 0.0:
		events.append({"what": "hit", "at": at, "way": way, "by": by.id if by else -1})
		return false
	if by:
		by.kills += 1
		how = "gun"
	if deeds.has(how):
		deeds[how] += 1
	events.append({"what": "kill", "at": at, "way": way, "power": power_, "uid": horde.uid[i], "kind": horde.kind[i], "how": DEEDS.find(how) + 1})
	return true


func _shove(p: Fighter) -> void:
	var n := 0
	for i in horde.count:
		var to := Vector2(horde.x[i], horde.z[i]) - p.pos
		var d := to.length()
		if d < 2.7 and (d < 0.9 or to.normalized().dot(p.aim) > 0.2):
			var way := (to.normalized() + p.aim * 0.6).normalized()
			horde.knock(i, way, 13.0 - d * 2.0, 0.7)
			hurt_body(i, 9.0, way, 5.0, p)
			n += 1
	events.append({"what": "shove", "who": p.id, "at": p.pos, "way": p.aim, "hits": n})
	if mirror:
		return
	var car := noises.car_at(p.pos + p.aim * 0.8, 0.8)
	if car >= 0:
		_set_off(car, p)
	else:
		ground.shove(p.pos, p.mark)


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
		var before := lures[i].age
		lures[i].age += STEP
		if before <= LURE_FLIGHT and lures[i].age > LURE_FLIGHT and not mirror:
			noises.make(Noises.CRACKER, lures[i].at)
		if lures[i].age > LURE_FLIGHT and not mirror:
			ground.spark(self, lures[i].at, 1.0)  # it spits as long as it cracks
		if lures[i].age > LURE_TIME:
			lures.remove_at(i)


func _fuses() -> void:
	for b: Vector2 in fuses.keys():
		fuses[b] -= STEP
		if fuses[b] <= 0.0:
			fuses.erase(b)
			barrels.erase(b)
			explode(b)


## A barrel, or a car: that one throws them over much further out, and kills about as far.
func explode(at: Vector2, big_ := false) -> void:
	var kills := 0
	var wide := BLAST_CAR if big_ else BLAST
	events.append({"what": "boom", "at": at, "big": big_})
	for i in horde.count:
		var to := Vector2(horde.x[i], horde.z[i]) - at
		var d := to.length()
		if d < wide:
			var close := 1.0 - d / wide
			horde.knock(i, to.normalized(), 6.0 + 14.0 * close, 1.0 + close)
			if hurt_body(i, (10.0 + 170.0 * close) if big_ else (30.0 + 260.0 * close), to.normalized(), 6.0 + 9.0 * close, null, "blast"):
				kills += 1
	ground.blast(self, at, wide)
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
	noises.make(Noises.BOOM, at)


func hurt_generator(much: float) -> void:
	if not lit() or phase != NIGHT:
		return
	generator -= much * Kinds.HARM[kind]
	events.append({"what": "clang", "at": Block.GENERATOR})
	if generator <= 0.0:
		generator = 0.0
		power = false
		out_at = time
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
		events.append({"what": "no", "who": p.id, "at": at})
		return false
	planks -= 1
	var b := stand(at, turn, cells, BOARDS_HEALTH)
	events.append({"what": "built", "at": b.at})
	_brace()
	_plan()
	return true


## The last gap of a wall is shut: from now on all of it is one.
func _brace() -> void:
	for wall in Plan.walls(self):
		if not Plan.gaps(self, wall).is_empty():
			continue
		var all: Array[Boards] = []
		var health := 0.0
		for spot: Array in wall:
			for cell in Plan.cells(spot):
				var b := boards_at(cell)
				if not b in all:
					all.append(b)
					health += b.health
		if all.all(func(b: Boards) -> bool: return b.wall > 0 and b.wall == all[0].wall):
			continue
		for b in all:
			b.wall = _made
			b.health = health / all.size()
		events.append({"what": "braced", "id": _made, "at": all[all.size() / 2].at})


## How much of the weakest whole wall is left, 0 to 1. Below 0 when there is none.
func holding() -> float:
	var least := -1.0
	for b in boards:
		if b.wall and (least < 0.0 or b.health / BOARDS_HEALTH < least):
			least = b.health / BOARDS_HEALTH
	return least


## All that hold together with these boards, themselves too.
func wall_of(b: Boards) -> Array[Boards]:
	if b.wall == 0:
		return [b]
	return boards.filter(func(other: Boards) -> bool: return other.wall == b.wall)


## To build: the mouse, or the outline it is on.
static func near_enough(from: Vector2, mouse: Vector2, spot: Vector2) -> bool:
	return minf(from.distance_to(mouse), from.distance_to(spot)) <= REACH


## Puts one there, whoever built it.
func stand(at: Vector2, turn: int, cells: PackedInt32Array, health: float) -> Boards:
	var b := Boards.new()
	_made += 1
	b.id = _made
	b.at = Block.centre(Block.cell_of(at))
	b.turn = turn
	b.cells = cells
	b.health = health
	for c in cells:
		grid[c] = Block.BOARDS
	boards.append(b)
	return b


func clear_boards() -> void:
	for b in boards.duplicate():
		_remove(b)


func take_back(at: Vector2) -> bool:
	var b := boards_at(Block.cell_of(at))
	if not b:
		return false
	planks += 1
	for other in wall_of(b):
		other.wall = 0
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


## `wild` is false for what doesn't care how dark it is.
func hurt_boards(cell: int, much: float, way: Vector2, wild := true) -> void:
	var b := boards_at(cell)
	if not b:
		return
	if phase == NIGHT and wild:
		much *= (Kinds.TRAMPLE if kind == Kinds.HERD else 1.0) * (1.0 if lit() or ground.bright[cell] else WILD)
	var all := wall_of(b)
	if b.wall:
		much /= BRACED * all.size()
	events.append({"what": "crack", "at": b.at, "id": b.id, "way": way})
	for one in all:
		one.health -= much
		if one.health <= 0.0:
			_remove(one)
			broken += 1
			events.append({"what": "broken", "at": one.at, "way": way, "turn": one.turn})


func _clear_dead() -> void:
	for i in range(horde.count - 1, -1, -1):
		if horde.health[i] <= 0.0:
			horde.remove(i)
			if phase < WON:
				killed += 1
				all_killed += 1
