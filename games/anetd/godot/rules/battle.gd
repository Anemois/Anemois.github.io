class_name Battle
extends RefCounted
## The rules of a running game, without any drawing. Call step() 60 times per game second.
## What the player should see or hear is added to `events`, which the view reads and empties.

enum Phase {WAIT, BREAK, FIGHT}

## A plan goes ahead after a loss when all towers together do so much more with it.
const BETTER := 1.01
const CELL := 64.0
const GRID_W := 24
const GRID_H := 14

var wave := 1
var best := 1
var gold := Tuning.START_GOLD
var lives := Tuning.LIVES
var phase := Phase.WAIT
## Times this wave was lost.
var tries := 0
var break_left := 0.0
var break_time := Tuning.BREAK_TIME
var wind := Vector2.ZERO
var wind_from := Vector2.ZERO
var route := Route.new()
var outlook := Outlook.new()
## Winds that differ from the usual ones, by wave number: the course of a ship, or a test.
var forecast := {}
## What a won wave has paid lately, smoothed. 0: not known yet.
var income := 0.0
## Any number, different for every player: it decides what the ships and the rises offer.
var luck := 0
## When the player was last here, as the clock of the computer tells it.
var seen := 0
## The ships waiting at the pier: none or three, see Courses.
var ships: Array[Dictionary] = []
## The course taken last: {course, cargo, first, last} with the waves it blows in, or empty.
var course := {}
var free_levels := 0
var free_towers := 0
## Standing rules, how often the harbour rose, and the wave it last rose from, see Pennants and Ascent.
var pennants: Array[String] = []
var height := 0
var summit := 0
## A new sky: no balloon comes before the player says so.
var resting := false
## The player's own gust, one for every wave, see Gust.
var breath := true
## The still air it made: from where to where along the river, and for how many seconds more.
var still := Vector2(-1, -1)
var still_left := 0.0
## The player has called this wave early.
var called := false
## The wave that was left behind by calling the next one while it still flew: {wave, tries, pay, earned}, or empty.
var behind := {}
## What a wave has paid, by its number: it holds its gold once. {paid, over all tries; now, what this try would have
## paid by itself; called, that its early call was paid}. Goes when the wave is won.
var ledger := {}
var towers: Array[Tower] = []
## Counts up whenever towers, their plans or the winds change, so that others know when to look again.
var changes := 0
var balloons: Array[Balloon] = []
var darts: Array[Dart] = []
## Whirls on the route (made in Arms, like the next three).
var whirls: Array[Dictionary] = []
var next_whirl := 0
## Firework shells on their way.
var shells: Array[Dictionary] = []
## Fireworks that still have bursts to come: where, and how many went off.
var fuses: Array[Dictionary] = []
## Embers hanging over the route, or riding along.
var embers: Array[Dictionary] = []
## Breath that hangs in the air, the smoke of fireworks, and how many darts ride the river now: see Carry.
var breaths: Array[Dictionary] = []
var clouds: Array[Dictionary] = []
var riders := 0
## What the player has seen towers make together, see Carry.FINDS.
var found: Array[String] = []
var found_at := -INF
var events: Array[Array] = []
var time := 0.0
## Only for test/judge.gd: how much tougher everything is, to find out by how much a layout wins.
var trial := 1.0
## The tower whose hit is being dealt, for its tally. Null: nobody's.
var striker: Tower = null
## True while a whirl shares a wound, so that a shared wound is not shared again.
var echoing := false
var _knocking := false

var _late: Array[Array] = [[], []]
var _late_at := -1
var _fences: Array[Dictionary] = []
var _fences_at := -1
var _lights: Array[Dictionary] = []
var _lights_at := -1
var _spawns: Array = []
var _spawn_at := 0
var _fight_time := 0.0
## What got through in this wave: lives lost by kind.
var _leaked := {}
var _next_id := 0
## Parts of a gold piece not paid out yet.
var _purse := 0.0
## What this wave has paid so far, and what the course and the lamp make of a pop and of a hit.
var _earned := 0.0
var _pay := 1.0
var _lamp := 1.0
## Last light: where the last part of the route begins.
var _last_light := false
var _last_from := 0.0
var _grid: Array[Array] = []
var _used_cells: Array[int] = []
## Bursts of brittle balloons. Each waits a moment, so that one sees the frost run from balloon to balloon.
var _cracks: Array[Dictionary] = []
## How many bursts led to the hit that is being dealt.
var _depth := 0
var _ticks := 0
var _random := RandomNumberGenerator.new()


func _init() -> void:
	for i in GRID_W * GRID_H:
		_grid.append([])
	luck = randi() % 1000000


func flies(pennant: String) -> bool:
	return pennant in pennants


func most_lives() -> int:
	return Tuning.LIVES + (Courses.MORE_LIVES if Courses.now(self).get("cargo") == "lives" else 0)


## What a won wave pays: lately, or as far as one can tell.
func usual() -> float:
	return income if income > 0.0 else Away.worth(wave)


## A pop pays only what its wave has not paid before: after a loss that is what lies beyond the best try so far.
func _earn(amount: int, which: int) -> void:
	var page := _page(which)
	page.now += amount
	var due := maxi(0, page.now - page.paid)
	page.paid += due
	gold += due
	_earned += amount


func _page(which: int) -> Dictionary:
	if not ledger.has(which):
		ledger[which] = {"paid": 0, "now": 0, "called": false}
	return ledger[which]


func pack_ledger() -> Dictionary:
	var pages := {}
	for which: int in ledger:
		pages[str(which)] = [ledger[which].paid, ledger[which].called]
	return pages


func unpack_ledger(data: Variant) -> void:
	for which: Variant in data if data is Dictionary else {}:
		var page: Variant = data[which]
		if str(which).is_valid_int() and page is Array and page.size() == 2 and page[0] is float and is_finite(page[0]) and page[1] is bool:
			ledger[int(which)] = {"paid": clampi(int(page[0]), 0, 1000000000), "now": 0, "called": page[1]}


## Which wind a moved tower is moved for: 0 this one, 1 the next.
func moves_for() -> int:
	return 1 if phase == Phase.FIGHT and late_enough() and not flies("loose") else 0


func late_enough() -> bool:
	return _fight_time >= Tuning.LATE_START


## Whether a tower may sail at all: not in a storm.
func chained() -> bool:
	return Courses.chained(self)


# ---------------------------------------------------------------- the loop

## The towers that hardly touch the route in this wave's wind (0) or, with their plans, in the next (1).
func late(which: int) -> Array:
	if _late_at != changes:
		_late_at = changes
		_late = [outlook.missing(0, towers), outlook.missing(1, towers)]
	return _late[which]


## The arcs between lanterns, with the places where they cross the route.
func fences() -> Array[Dictionary]:
	if _fences_at != changes:
		_fences_at = changes
		_fences = Bonds.fences(self)
	return _fences


## The lights of the lanterns, see Carry.
func lights() -> Array[Dictionary]:
	if _lights_at != changes:
		_lights_at = changes
		_lights = Carry.lights(self)
	return _lights


## Whether the weak place of a kind that leads that wave is pointed out: at the first meeting, and once the wave was lost.
## After that the river itself shows it.
func shows_weak(number: int, kind: String) -> bool:
	return number == wave and tries > 0 or height == 0 and Waves.is_lesson(number, kind)


func wind_of(number: int) -> Vector2:
	return forecast.get(number, Wind.vector(number))


## Goes to a wave: the short breath before it, while the wind turns.
func enter_wave(number: int) -> void:
	wave = maxi(1, number)
	best = maxi(best, wave)
	lives = most_lives()
	breath = true
	still_left = 0.0
	called = false
	behind = {}
	_earned = 0.0
	_pay = Courses.rule(self, "pay", 1.0)
	_lamp = Ascent.lamp(summit)
	balloons.clear()
	whirls.clear()
	shells.clear()
	fuses.clear()
	embers.clear()
	breaths.clear()
	clouds.clear()
	_cracks.clear()
	for tower in towers:
		tower.glanced(-INF)
	_muster()
	if towers.is_empty():
		# nobody is left with nothing: there is always enough for a first tower
		gold = maxi(gold, cost_of("needler"))
	_leaked.clear()
	wind_from = wind
	break_time = Tuning.REST if resting else Tuning.LOST_TIME if tries > 0 else Tuning.BREAK_TIME
	break_left = break_time
	phase = Phase.WAIT if towers.is_empty() else Phase.BREAK
	_look_out()
	Pennants.apply(self)
	events.append(["wave", wave])


## Who comes in a wave. Calm air brings more plain ones, between the others.
func coming(number: int) -> Array:
	var spawns := Waves.make(number)
	var blows := Courses.blowing(self, number)
	var more: float = Courses.LIST[blows.course].get("more", 0.0) if blows else 0.0
	if more > 0.0:
		var due := 0.0
		for spawn: Array in spawns.duplicate():
			if spawn[1] != "airship":
				due += more
				if due >= 1.0:
					due -= 1.0
					spawns.append([spawn[0] + 0.3, "plain", spawn[2]])
		spawns.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	return spawns


func _muster() -> void:
	_spawns = coming(wave)
	if wave < summit:
		for spawn: Array in _spawns:
			spawn[0] *= Ascent.KNOWN_SPAN
	_spawn_at = 0


## The winds ahead are known anew.
func _look_out() -> void:
	if phase == Phase.WAIT:
		wind = wind_of(wave)
	_build_route()
	outlook.headwind = flies("headwind")
	outlook.summit = summit
	for which in 2:
		outlook.standings[which].pennants = pennants
		Courses.tell(self, wave + which, outlook.standings[which])
	outlook.turn_to(wind_of(wave), wind_of(wave + 1), wave)
	changes += 1


func _build_route() -> void:
	route.headwind = flies("headwind")
	route.build(wind)


## A course was taken. Before a wave its first wind comes at once, with time to move the towers.
func change_wind() -> void:
	if phase == Phase.BREAK:
		wind_from = wind
		break_time = Tuning.REST if resting else Tuning.SHIP_TIME
		break_left = break_time
		called = false
		if behind.is_empty():
			lives = most_lives()
		_pay = Courses.rule(self, "pay", 1.0)
		_muster()
	_look_out()
	Pennants.apply(self)


## A new sky: nothing stands there yet, and nothing comes before the player is ready.
func begin_again(number: int, purse: int) -> void:
	towers.clear()
	darts.clear()
	forecast.clear()
	course = {}
	ledger.clear()
	tries = 0
	income = 0.0
	gold = purse
	_purse = 0.0
	resting = true
	enter_wave(number)


func step() -> void:
	var dt := Tuning.STEP
	time += dt
	if phase == Phase.WAIT:
		return
	var hurried := dt * Tuning.CALL_PACE if phase == Phase.BREAK and called else dt
	_sail_towers(hurried)
	if phase == Phase.BREAK:
		break_left -= hurried
		var turned := smoothstep(0.0, 0.8 * Tuning.BREAK_TIME, break_time - break_left)
		var now := wind_from.lerp(wind_of(wave), turned)
		if now != wind:
			wind = now
			# who is still in the sky rides along with the river
			var long := route.length
			_build_route()
			for b in balloons:
				b.d *= route.length / long
		if not behind.is_empty():
			if not _fight(dt):
				return
			_settle()
		else:
			for tower in towers:
				tower.wait = maxf(0.0, tower.wait - dt)
			Arms.move_darts(self, dt)
		if break_left <= 0.0:
			_start_fight()
		return

	_fight_time += dt
	while _spawn_at < _spawns.size() and _spawns[_spawn_at][0] <= _fight_time:
		_spawn(_spawns[_spawn_at][1], _spawns[_spawn_at][2], 0.0)
		_spawn_at += 1
	if not _fight(dt):
		return
	_settle()
	if balloons.is_empty() and _spawn_at >= _spawns.size():
		_win(wave, _earned)
		enter_wave(wave + 1)
		_turn_fleet()
		# whoever stays and plays meets the ships too
		if wave % 10 == 1:
			Courses.arrive(self)


## Balloons fly and towers shoot. False when the harbour fell.
func _fight(dt: float) -> bool:
	var before := tries
	_ticks += 1
	Arms.move_whirls(self, dt)
	_move_balloons(dt)
	if tries != before:
		return false
	_fill_grid()
	for tower in towers:
		var quick := 1.0 + tower.haste + tower.zeal
		if tower.kind == "needler" and tower.stats.spin > 0.0:
			var busy: bool = time - tower.busy < 0.3 + float(tower.stats.cooldown)
			tower.heat = move_toward(tower.heat, minf(1.0, tower.crowd / Tuning.SPIN_CROWD) if busy else 0.0, dt / Tuning.SPIN_UP)
			quick *= 1.0 + tower.heat * float(tower.stats.spin)
		tower.wait -= dt * quick
		if tower.glancing > 0.0:
			tower.glanced(-Tower.FORGETS * dt)
		if tower.sail >= 1.0:
			if tower.wait <= 0.0:
				Arms.use(self, tower)
			if _ticks % 6 == 0 and tower.kind == "lantern" and tower.stats.beam > 0.0:
				Arms.sweep(self, tower)
	Arms.cross_fences(self, dt)
	Arms.fly(self, dt)
	Carry.drift(self, dt)
	if _ticks % 30 == 0:
		_smoulder()
	_burst_cracks(dt)
	striker = null
	_sweep()
	return true


func _win(which: int, earned: float, more := 0) -> void:
	var earners := Courses.earners(self, which)
	var dues: int = earners.size() * int(course.get("dues", 0))
	if dues > 0:
		events.append(["dues", earners, int(course.dues)])
	var bonus := Tuning.clear_bonus(which) + more + dues
	gold += bonus
	income = lerpf(income, earned + bonus, 0.35) if income > 0.0 else earned + bonus
	tries = 0
	for wave_paid: int in ledger.keys():
		if wave_paid <= which:
			ledger.erase(wave_paid)
	for tower in towers:
		tower.still += 1
	Tally.report(self, which)
	Tally.clear(self, which)
	events.append(["clear", which, bonus])


## The wave left behind is down: only now it counts as won, and the call is paid.
func _settle() -> void:
	if behind.is_empty() or balloons.any(func(b: Balloon) -> bool: return b.wave == behind.wave):
		return
	_win(behind.wave, behind.earned, behind.pay)
	behind = {}
	if wave % 10 == 1:
		Courses.arrive(self)


## All of this wave is in the sky, and the one before it is down.
func can_call_next() -> bool:
	return phase == Phase.FIGHT and behind.is_empty() and _spawn_at >= _spawns.size() and not balloons.is_empty()


## What it pays to let the next wave come while these still fly: half their gold once more, and the break that is skipped.
func next_pay() -> int:
	var layers := 0
	for b in balloons:
		layers += b.layers + (20 if b.kind == "airship" else 0)
	return _skipped(Tuning.BREAK_TIME) + int(layers * Tuning.layer_gold(wave) * Tuning.CALL_PART)


## The next wave comes now, with its own wind, and nobody mends the harbour in between. It is paid once those left
## behind are down. When the harbour falls before that, it is their wave that comes again.
func call_next() -> bool:
	if not can_call_next():
		return false
	var flying := balloons.duplicate()
	var kept := lives
	var left := {"wave": wave, "tries": tries, "pay": next_pay(), "earned": _earned}
	tries = 0
	enter_wave(wave + 1)
	balloons.assign(flying)
	lives = kept
	behind = left
	called = true
	_turn_fleet()
	events.append(["next", wave, left.pay])
	return true


## What it pays to call the wave now, in the usual break before it: about what the skipped seconds are worth.
func call_pay() -> int:
	return _skipped(break_left)


func _skipped(seconds: float) -> int:
	return maxi(1, int(usual() * seconds * (1.0 - 1.0 / Tuning.CALL_PACE) / Tuning.WAVE_SECONDS))


func can_call() -> bool:
	return phase == Phase.BREAK and not called and behind.is_empty() and not resting and tries == 0 and break_time == Tuning.BREAK_TIME and break_left > 1.0 \
		and not ledger.get(wave, {}).get("called", false)


## The player calls the wave: wind and towers hurry, but the wind still comes round before the first balloon.
func call_early() -> int:
	if not can_call():
		return 0
	var pay := call_pay()
	called = true
	_page(wave).called = true
	gold += pay
	events.append(["called", wave, pay])
	return pay


## Ends the breath before a wave.
func hurry_up() -> void:
	if phase == Phase.BREAK:
		break_left = minf(break_left, 0.05)


func _start_fight() -> void:
	phase = Phase.FIGHT
	resting = false
	wind = wind_of(wave)
	_build_route()
	changes += 1
	_random.seed = wave
	_fight_time = 0.0
	if Courses.now(self):
		course.begun = true
	_last_light = flies("last")
	_last_from = route.length * Pennants.LAST_PART
	events.append(["start", wave])


func _spawn(kind: String, layers: int, d: float) -> Balloon:
	var b := Balloon.new()
	_next_id += 1
	b.id = _next_id
	b.kind = kind
	b.wave = wave
	b.ride = Route.RIDES.get(kind, Route.DRIFTS)
	b.layers = layers
	b.weight = Tuning.KINDS[kind].weight
	b.hp = (Tuning.airship_health(wave) if kind == "airship" else Tuning.layer_health(wave)) * trial * Tuning.weary(tries)
	b.hp_max = b.hp
	b.armour = Tuning.armour(wave) * trial * Tuning.weary(tries) if kind == "plated" else 0.0
	b.lane = 0.0 if kind == "airship" else _random.randf_range(-13.0, 13.0)
	b.phase = _random.randf() * TAU
	b.d = d
	b.was = d
	b.pos = route.at(d, b.lane)
	b.haste = Ascent.hurry(wave, summit)
	b.refresh_pace()
	balloons.append(b)
	return b


func _move_balloons(dt: float) -> void:
	var points := route.points
	var normals := route.normals
	var rides := route.rides
	var last := points.size() - 2
	var goal := route.length - 6.0
	still_left -= dt
	for b in balloons:
		var pace := b.pace
		if b.lit > 0.0:
			b.lit -= dt
		if b.chill > 0.0:
			b.chill -= dt
			pace *= b.slow
		if b.frozen > 0.0:
			b.frozen -= dt
			pace = 0.0
		if b.blown > 0.0:
			Gust.carry(b, dt)
			pace = 0.0
		b.tumbling = still_left > 0.0 and Route.inside(still, b.d)
		if b.tumbling:
			pace *= Gust.CRAWL
		if b.held:
			pace = 0.0
			b.held = false
		else:
			b.bound = 0
		if b.push > 1.0:
			# slow air takes the force out of a gust too, or Bellows could hold a balloon there for ever
			var give := minf(1.0, rides[b.ride][mini(int(b.d / Route.GAP), last)]) if b.ride == Route.HANGS or route.headwind or Route.inside(route.lull, b.d) else 1.0
			b.d = maxf(0.0, b.d - b.push * give * dt)
			b.push *= 1.0 - 5.0 * dt
			pace *= maxf(0.0, 1.0 - b.push / 120.0)
		if b.tired > 0.0:
			b.tired -= dt * 0.22
		if b.squash > 0.0:
			b.squash -= dt * 5.0
		b.d += pace * rides[b.ride][mini(int(b.d / Route.GAP), last)] * dt
		var spot := b.d / Route.GAP
		var i := mini(int(spot), last)
		b.pos = points[i].lerp(points[i + 1], minf(spot - i, 1.0)) + normals[i] * b.lane
		b.caught = Mood.caught(self, b)
		if b.d >= goal:
			_leak(b)
			if lives <= 0:
				_lose()
				return


func _leak(b: Balloon) -> void:
	var cost: int = b.layers + int(Tuning.KINDS[b.kind].leak)
	lives = maxi(0, lives - cost)
	b.layers = 0
	_leaked[b.kind] = int(_leaked.get(b.kind, 0)) + cost
	events.append(["leak", b.pos, cost])


## The harbour goes dark: the same wave again, with everything the player has.
## The event also says why: how many towers hardly touched the route, which kind did the most harm, and see Tally.blame.
func _lose() -> void:
	if not behind.is_empty():
		wave = behind.wave
		tries = behind.tries
	tries += 1
	for page: Dictionary in ledger.values():
		page.now = 0
	_purse = 0.0
	var lent := Tuning.comfort(wave, tries)
	gold += lent
	var last: Array = []
	for b in balloons:
		if b.layers > 0:
			last.append([b.pos, b.layers, b.kind])
	var worst := "plain"
	for kind: String in _leaked:
		if _leaked[kind] > _leaked.get(worst, 0):
			worst = kind
	Tally.report(self, wave)
	events.append(["lost", wave, lent, last, late(0).size(), worst, Tally.blame(self, wave, worst)])
	# also of the next wave, which was called too early
	Tally.clear(self, wave + 1)
	darts.clear()
	enter_wave(wave)
	_rethink()


func _sweep() -> void:
	# keeps the order, and only builds a new list when something is gone
	for b in balloons:
		if b.layers <= 0:
			balloons = balloons.filter(func(other: Balloon) -> bool: return other.layers > 0)
			return


# ---------------------------------------------------------------- finding balloons

func _fill_grid() -> void:
	for cell in _used_cells:
		_grid[cell].clear()
	_used_cells.clear()
	for b in balloons:
		# still outside the picture: nothing can reach it yet
		if b.pos.x < 6.0:
			continue
		var cell := clampi(int(b.pos.y / CELL), 0, GRID_H - 1) * GRID_W + clampi(int(b.pos.x / CELL), 0, GRID_W - 1)
		if _grid[cell].is_empty():
			_used_cells.append(cell)
		_grid[cell].append(b)


## Living balloons within radius of a spot, nearest cells only.
func near(spot: Vector2, radius: float) -> Array[Balloon]:
	var found: Array[Balloon] = []
	var x1 := clampi(int((spot.x - radius) / CELL), 0, GRID_W - 1)
	var x2 := clampi(int((spot.x + radius) / CELL), 0, GRID_W - 1)
	var y1 := clampi(int((spot.y - radius) / CELL), 0, GRID_H - 1)
	var y2 := clampi(int((spot.y + radius) / CELL), 0, GRID_H - 1)
	var most := radius * radius
	for y in range(y1, y2 + 1):
		for x in range(x1, x2 + 1):
			for b: Balloon in _grid[y * GRID_W + x]:
				if b.layers > 0 and b.pos.distance_squared_to(spot) <= most:
					found.append(b)
	return found


func in_reach(tower: Tower) -> Array[Balloon]:
	var found := near(tower.reach_center(wind), tower.stats.range) if not tower.stats.get("far", false) \
		else balloons.filter(func(b: Balloon) -> bool: return b.layers > 0 and Tuning.FIELD.x > b.pos.x and b.pos.x > 6.0)
	# whoever is caught comes first, then the one that is furthest
	found.sort_custom(func(a: Balloon, b: Balloon) -> bool: return a.d > b.d if a.caught == b.caught else a.caught)
	return found


# ---------------------------------------------------------------- damage

## gifts: what a Beacon adds to this hit, see Bonds.
func hurt(b: Balloon, damage: float, breaks: bool, gifts := 0) -> void:
	if b.layers <= 0:
		return
	var tally := striker.tally(b.wave) if striker else null
	if not echoing:
		damage *= _lamp
		if _last_light:
			damage *= Pennants.LAST_MORE if b.d > _last_from else Pennants.LAST_LESS
		if route.headwind:
			damage *= route.exposed(b.d)
	if gifts > 0:
		touch(b, gifts)
		breaks = breaks or gifts & Bonds.BREAK
	if b.lit > 0.0:
		damage *= Tuning.LIT_MORE
	if b.tumbling:
		damage *= Gust.BARE
	if b.bound > 0 and not echoing:
		Arms.wound(self, b, damage, breaks)
	var full := Mood.caught(self, b)
	var weak := Route.inside(Mood.stretch(route, b.kind), b.d)
	damage *= Mood.grip(self, b)
	if b.kind == "plain" and not _knocking and _depth == 0 and not echoing and Route.inside(route.lull, b.d):
		_knock(b, damage)
	if b.armour > 0.0:
		# in the rapids the plates rattle open, and while it tumbles in the player's gust
		var loose := Route.inside(route.rapids, b.d) or b.tumbling
		breaks = breaks or loose
		b.armour = 0.0 if breaks else b.armour - damage * Tuning.CHIP
		if b.armour > 0.0:
			_glance(b, tally)
			return
		full = true
		b.squash = 1.0
		_lose_armour(b)
		if loose:
			# the clatter shakes loose the plates around it too
			for other in near(b.pos, Tuning.CLATTER):
				if other.armour > 0.0:
					_lose_armour(other)
		if not breaks:
			if tally:
				tally.hit(b.kind, weak)
				striker.glanced(-3.0)
			return
	if b.kind == "plated" and Route.inside(route.rapids, b.d):
		damage *= Mood.SHAKEN
	b.hp -= damage
	if not full and b.hp > 0.0:
		_glance(b, tally)
	else:
		b.squash = 1.0
		if tally:
			tally.hit(b.kind, weak)
			striker.glanced(-3.0)
		if full and weak and b.hp > 0.0:
			events.append(["bite", b.pos, b.kind])
	if b.kind == "airship":
		if b.hp <= 0.0:
			if tally:
				tally.pop(b.kind)
			_burst_airship(b)
		return
	while b.hp <= 0.0 and b.layers > 0:
		events.append(["pop", b.pos, b.layers, b.kind, weak])
		if tally:
			tally.pop(b.kind)
		_purse += Tuning.layer_gold(wave) * _pay * (Pennants.LAST_PAY if _last_light and b.d > _last_from else 1.0)
		_earn(int(_purse), b.wave)
		_purse -= int(_purse)
		if b.chill > 0.0 and b.crack_count > 0 and _depth < Tuning.FROST_CHAIN:
			_cracks.append({
				"pos": b.pos, "radius": b.crack, "count": b.crack_count, "from": b.id, "depth": _depth + 1,
				"left": Tuning.FROST_BEAT, "chill": b.chill if b.catching else 0.0, "slow": b.slow, "by": striker,
			})
		if not embers.is_empty():
			Arms.feed(self, b.pos)
		b.layers -= 1
		b.hp += b.hp_max
	if b.layers > 0:
		b.refresh_pace()


## A hit that does next to nothing: the balloon does not even flinch.
func _glance(b: Balloon, tally: Tally) -> void:
	b.squash = maxf(b.squash, 0.15)
	if tally:
		tally.glance(b.kind)
		striker.glanced(1.0)
	var way := (b.pos - striker.pos).angle() if striker else 0.0
	events.append(["graze", b.pos, b.kind, way, striker != null and striker.kind == "needler"])


## Shoulder to shoulder in the lull: a hit on one knocks into those that touch it.
func _knock(b: Balloon, damage: float) -> void:
	_knocking = true
	var most := Mood.KNOCK_MOST
	for other in near(b.pos, Mood.KNOCK_FAR):
		if other != b and other.kind == "plain" and most > 0:
			most -= 1
			events.append(["knock", b.pos, other.pos])
			hurt(other, damage * Mood.KNOCK, false)
	_knocking = false


func _lose_armour(b: Balloon) -> void:
	b.armour = 0.0
	if striker:
		striker.tally(b.wave).opened += 1
	_earn(2, b.wave)
	events.append(["break", b.pos])


## The shared gifts of a Beacon's light, on their own: also for a puff, which does no damage.
func touch(b: Balloon, gifts: int) -> void:
	if gifts & Bonds.CHILL and b.chill < Tuning.GIFT_CHILL:
		b.cool(Tuning.GIFT_CHILL, minf(b.slow, Tuning.GIFT_SLOW), b.crack, b.crack_count, b.catching)
	if gifts & Bonds.BURN:
		b.burn = Tuning.GIFT_BURN
	if gifts & Bonds.BREAK and b.armour > 0.0:
		_lose_armour(b)


## Twice a second: what caught fire in a Beacon's light burns on.
func _smoulder() -> void:
	striker = null
	for b in balloons:
		if b.burn > 0.0:
			b.burn -= 0.5
			hurt(b, Tuning.GIFT_BURN_HIT, false)


func _burst_cracks(dt: float) -> void:
	if _cracks.is_empty():
		return
	var now := _cracks
	_cracks = []
	var most := 24
	for crack in now:
		crack.left -= dt
		if crack.left > 0.0 or most <= 0:
			_cracks.append(crack)
			continue
		most -= 1
		var frozen := PackedVector2Array()
		var count: int = crack.count
		_depth = crack.depth
		striker = crack.by
		for b in near(crack.pos, crack.radius):
			if b.id == crack.from:
				continue
			if crack.chill > 0.4:
				if b.chill < crack.chill * 0.85:
					b.cool(crack.chill * 0.85, crack.slow, crack.radius, crack.count, true)
				frozen.append(b.pos)
			hurt(b, maxf(1.0, Tuning.FROST_HIT * b.hp_max), false)
			count -= 1
			if count <= 0:
				break
		_depth = 0
		events.append(["crack", crack.pos, crack.radius, frozen, crack.depth])


func _burst_airship(b: Balloon) -> void:
	b.layers = 0
	_earn(25 + wave * 2, b.wave)
	events.append(["burst", b.pos])
	for i in 6 + wave / 3:
		var small := _spawn("plain", clampi(wave / 7, 1, 5), clampf(b.d + _random.randf_range(-70, 50), 0, route.length - 60))
		small.wave = b.wave
		small.push = _random.randf_range(0, 200)


# ---------------------------------------------------------------- buying

## Free of every tower, both where it stands and where it is going. A tower that moves is not in its own way.
func can_place(spot: Vector2, mover: Tower = null) -> bool:
	return Tuning.BUILD_AREA.has_point(spot) and _is_free(spot, mover) and (mover == null or not chained())


## Why nothing may stand here, in a few words, or "" where it may.
func refusal(spot: Vector2, mover: Tower = null) -> String:
	var area := Tuning.BUILD_AREA
	if mover != null and chained():
		return "the storm holds its anchor until wave %d" % (int(course.last) + 1)
	if spot.x >= area.end.x:
		return "too close to the harbour"
	if spot.y < area.position.y:
		return "too high up"
	if spot.y >= area.end.y:
		return "too low down"
	if spot.x < area.position.x:
		return "too far out"
	return "" if _is_free(spot, mover) else "too close to another tower"


func _is_free(spot: Vector2, mover: Tower) -> bool:
	var gap := pow(Pennants.CLOSE_GAP if flies("close") else Tuning.TOWER_GAP, 2.0)
	for tower in towers:
		if tower != mover and (tower.plan.distance_squared_to(spot) < gap
				or tower.sail >= 1.0 and tower.pos.distance_squared_to(spot) < gap):
			return false
	return true


## The free place closest to a spot, also when the spot is outside: for towers from a save with other borders.
func nearest_free(spot: Vector2) -> Vector2:
	var area := Tuning.BUILD_AREA.grow(-1.0)
	spot = spot.clamp(area.position, area.end)
	for i in 400:
		# a spiral outwards
		var tried := (spot + Vector2.from_angle(i * 2.4) * 14.0 * sqrt(i)).round()
		if can_place(tried):
			return tried
	return spot


## Moving is free. In a fight it is a plan for the next wind, before one (or with Loose anchors) the tower sails at once.
## Its own place as the spot takes a plan back. begun: the drag began for this wave, so it still sails for it.
func move(tower: Tower, spot: Vector2, begun := false) -> bool:
	var under_way := tower.sail < 1.0
	if (spot != tower.pos or under_way) and not can_place(spot, tower):
		return false
	tower.plan = spot
	changes += 1
	if under_way or (begun or moves_for() == 0) and phase != Phase.WAIT and tower.waiting():
		_set_sail(tower, 0.0)
		events.append(["sail", [tower]])
	else:
		events.append(["planned", tower])
	return true


## The wind turns after a won wave: every tower with a plan goes, one just after the other.
func _turn_fleet() -> void:
	var fleet := towers.filter(func(tower: Tower) -> bool: return tower.waiting())
	for i in fleet.size():
		_set_sail(fleet[i], minf(0.08 * i, 0.6))
	if not fleet.is_empty():
		events.append(["sail", fleet])


## After a loss the same wind blows again. A tower with a plan goes at once where that does more in this wave too:
## the player wanted it there. Any other plan waits for the wave it was made for.
func _rethink() -> void:
	if chained():
		return
	var fleet: Array[Tower] = []
	for tower in towers:
		if tower.waiting() and _helps_now(tower):
			_set_sail(tower, minf(0.08 * fleet.size(), 0.6))
			fleet.append(tower)
	if not fleet.is_empty():
		events.append(["sail", fleet])


func _helps_now(tower: Tower) -> bool:
	if tower.stats.get("aura", 0.0) > 0.0:
		return Bonds.lit(self, tower.stats, tower.plan, false, tower).size() > Bonds.lit(self, tower.stats, tower.pos, false, tower).size()
	return outlook.gain(0, towers, tower, tower.plan) > BETTER


func _set_sail(tower: Tower, later: float) -> void:
	tower.sail_from = tower.pos
	tower.sail = -later / Tuning.SAIL_TIME


func _sail_towers(dt: float) -> void:
	for tower in towers:
		if tower.sail >= 1.0:
			continue
		tower.sail += dt / Tuning.SAIL_TIME
		tower.pos = tower.sail_from.lerp(tower.plan, smoothstep(0.0, 1.0, tower.sail))
		if tower.sail >= 1.0:
			tower.pos = tower.plan
			tower.still = 0
			if flies("old"):
				# Old anchors: one that sails loosens them all
				for other in towers:
					other.still = 0
			# with Loose anchors also in the middle of a fight: it is still this wave
			if tower.sail_from.distance_to(tower.pos) >= Pennants.FRESH_FAR:
				tower.fresh = wave
			tower.aim = (_nearest_route(tower.pos) - tower.pos).angle()
			_share_light()
			changes += 1
			events.append(["arrived", tower])


## What the next tower of this kind costs.
func cost_of(kind: String) -> int:
	var count := 0
	for tower in towers:
		if tower.kind == kind:
			count += 1
	return 0 if free_towers > 0 else int(Tuning.TOWERS[kind].cost * (1.0 + Tuning.DEARER * count) * Courses.rule(self, "tower", 1.0))


func place(kind: String, spot: Vector2) -> Tower:
	var cost := cost_of(kind)
	if gold < cost or not can_place(spot):
		return null
	gold -= cost
	if free_towers > 0:
		free_towers -= 1
	var tower := add_tower(kind, spot, -1, 0, cost)
	events.append(["placed", tower])
	if phase == Phase.WAIT:
		phase = Phase.BREAK
		break_time = Tuning.REST if resting else Tuning.BREAK_TIME
		break_left = Tuning.REST if resting else 1.4
		wind_from = wind
	return tower


## Puts a tower down without paying (a loaded save, a test).
func add_tower(kind: String, spot: Vector2, path := -1, level := 0, spent := 0) -> Tower:
	var tower := Tower.new()
	tower.kind = kind
	tower.pos = spot
	tower.plan = spot
	tower.path = path
	tower.level = level
	tower.spent = spent
	tower.aim = (_nearest_route(spot) - spot).angle()
	tower.shown_aim = tower.aim
	tower.refresh()
	towers.append(tower)
	_share_light()
	return tower


func _nearest_route(spot: Vector2) -> Vector2:
	var best_point := route.points[0]
	for point in route.points:
		if point.distance_squared_to(spot) < best_point.distance_squared_to(spot):
			best_point = point
	return best_point


## What the next level of a path costs: -1 when it can't be bought, 0 when a ship brought it.
func level_cost(tower: Tower, path: int) -> int:
	var price := tower.price(path)
	return price if price <= 0 else 0 if can_be_free(tower, path) else roundi(price * Courses.rule(self, "level", 1.0))


## Whether the free level from a ship can be this one.
func can_be_free(tower: Tower, path: int) -> bool:
	return free_levels > 0 and tower.price(path) > 0 and (tower.level if path == tower.path else 0) < Courses.FREE_UP_TO


func upgrade(tower: Tower, path: int) -> bool:
	var cost := level_cost(tower, path)
	if cost < 0 or gold < cost:
		return false
	if can_be_free(tower, path):
		free_levels -= 1
	gold -= cost
	tower.spent += cost
	tower.path = path
	tower.level += 1
	tower.refresh()
	_share_light()
	events.append(["upgraded", tower])
	return true


func sell(tower: Tower) -> void:
	gold += tower.sell_value()
	towers.erase(tower)
	_share_light()
	events.append(["sold", tower])


## After any change to the towers.
func _share_light() -> void:
	changes += 1
	Pennants.apply(self)
	Bonds.share_light(self)
