class_name Battle
extends RefCounted
## The rules of a running game, without any drawing. Call step() 60 times per game second.
## What the player should see or hear is added to `events`, which the view reads and empties.

enum Phase {WAIT, BREAK, FIGHT}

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
## Winds that differ from the usual ones, by wave number (for tests).
var forecast := {}
var towers: Array[Tower] = []
## Counts up whenever towers, their plans or the winds change, so that others know when to look again.
var changes := 0
var balloons: Array[Balloon] = []
var darts: Array[Dart] = []
## Whirls on the route: {d, radius, left, tear, held}
var whirls: Array[Dictionary] = []
## Firework shells on their way: {from, to, left, flight, damage, blast, breaks, pieces, ember, ember_time}
var shells: Array[Dictionary] = []
## Embers hanging over the route: {pos, radius, left, damage, tick}
var embers: Array[Dictionary] = []
var events: Array[Array] = []
var time := 0.0

var _late: Array[Array] = [[], []]
var _late_at := -1
var _spawns: Array = []
var _spawn_at := 0
var _fight_time := 0.0
## What got through in this wave: lives lost by kind.
var _leaked := {}
var _next_id := 0
## Parts of a gold piece not paid out yet.
var _purse := 0.0
var _grid: Array[Array] = []
var _used_cells: Array[int] = []
## Bursts of brittle balloons, handled one step later so that they can set each other off.
var _cracks: Array[Array] = []
var _random := RandomNumberGenerator.new()


func _init() -> void:
	for i in GRID_W * GRID_H:
		_grid.append([])


# ---------------------------------------------------------------- the loop

## The towers that hardly touch the route in this wave's wind (0) or, with their plans, in the next (1).
func late(which: int) -> Array:
	if _late_at != changes:
		_late_at = changes
		_late = [outlook.missing(0, towers), outlook.missing(1, towers)]
	return _late[which]


func wind_of(number: int) -> Vector2:
	return forecast.get(number, Wind.vector(number))


## Goes to a wave: the short breath before it, while the wind turns.
func enter_wave(number: int) -> void:
	wave = maxi(1, number)
	best = maxi(best, wave)
	lives = Tuning.LIVES
	balloons.clear()
	whirls.clear()
	shells.clear()
	embers.clear()
	_cracks.clear()
	_spawns = Waves.make(wave)
	_spawn_at = 0
	_leaked.clear()
	wind_from = wind
	break_time = Tuning.LOST_TIME if tries > 0 else Tuning.BREAK_TIME
	break_left = break_time
	phase = Phase.WAIT if towers.is_empty() else Phase.BREAK
	if phase == Phase.WAIT:
		wind = wind_of(wave)
		route.build(wind)
	outlook.turn_to(wind_of(wave), wind_of(wave + 1))
	changes += 1
	events.append(["wave", wave])


func step() -> void:
	var dt := Tuning.STEP
	time += dt
	if phase == Phase.WAIT:
		return
	_sail_towers(dt)
	if phase == Phase.BREAK:
		break_left -= dt
		var turned := smoothstep(0.0, 0.8, 1.0 - break_left / break_time)
		var now := wind_from.lerp(wind_of(wave), turned)
		if now != wind:
			wind = now
			route.build(wind)
		for tower in towers:
			tower.wait = maxf(0.0, tower.wait - dt)
		_move_darts(dt)
		if break_left <= 0.0:
			_start_fight()
		return

	_fight_time += dt
	while _spawn_at < _spawns.size() and _spawns[_spawn_at][0] <= _fight_time:
		_spawn(_spawns[_spawn_at][1], _spawns[_spawn_at][2], 0.0)
		_spawn_at += 1
	_move_whirls(dt)
	_move_balloons(dt)
	if phase != Phase.FIGHT:
		return
	_fill_grid()
	for tower in towers:
		tower.wait -= dt * (1.0 + tower.haste)
		if tower.wait <= 0.0 and tower.sail >= 1.0:
			_use(tower)
	_move_darts(dt)
	_move_shells(dt)
	_burst_cracks()
	_sweep()
	if balloons.is_empty() and _spawn_at >= _spawns.size():
		var bonus := Tuning.clear_bonus(wave)
		gold += bonus
		tries = 0
		events.append(["clear", wave, bonus])
		enter_wave(wave + 1)
		_turn_fleet()


## Ends the breath before a wave.
func hurry_up() -> void:
	if phase == Phase.BREAK:
		break_left = minf(break_left, 0.05)


func _start_fight() -> void:
	phase = Phase.FIGHT
	wind = wind_of(wave)
	route.build(wind)
	_random.seed = wave
	_fight_time = 0.0
	events.append(["start", wave])


func _spawn(kind: String, layers: int, d: float) -> Balloon:
	var b := Balloon.new()
	_next_id += 1
	b.id = _next_id
	b.kind = kind
	b.layers = layers
	b.weight = Tuning.KINDS[kind].weight
	b.hp = Tuning.airship_health(wave) if kind == "airship" else Tuning.layer_health(wave)
	b.hp_max = b.hp
	b.armour = Tuning.armour(wave) if kind == "plated" else 0.0
	b.lane = 0.0 if kind == "airship" else _random.randf_range(-13.0, 13.0)
	b.phase = _random.randf() * TAU
	b.d = d
	b.pos = route.at(d, b.lane)
	b.haste = Tuning.hurry(wave)
	b.refresh_pace()
	balloons.append(b)
	return b


func _move_balloons(dt: float) -> void:
	var points := route.points
	var normals := route.normals
	var flow := route.flow
	var last := points.size() - 2
	var goal := route.length - 6.0
	for b in balloons:
		var pace := b.pace
		if b.chill > 0.0:
			b.chill -= dt
			pace *= b.slow
		if b.frozen > 0.0:
			b.frozen -= dt
			pace = 0.0
		if b.held:
			pace = 0.0
			b.held = false
		if b.push > 1.0:
			b.d = maxf(0.0, b.d - b.push * dt)
			b.push *= 1.0 - 5.0 * dt
			pace *= maxf(0.0, 1.0 - b.push / 120.0)
		if b.tired > 0.0:
			b.tired -= dt * 0.22
		if b.squash > 0.0:
			b.squash -= dt * 5.0
		b.d += pace * flow[mini(int(b.d / Route.GAP), last)] * dt
		var spot := b.d / Route.GAP
		var i := mini(int(spot), last)
		b.pos = points[i].lerp(points[i + 1], minf(spot - i, 1.0)) + normals[i] * b.lane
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
## The event also says why: how many towers hardly touched the route, and which kind did the most harm.
func _lose() -> void:
	tries += 1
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
	events.append(["lost", wave, lent, last, late(0).size(), worst])
	darts.clear()
	enter_wave(wave)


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
	var found := near(tower.reach_center(wind), tower.stats.range)
	found.sort_custom(func(a: Balloon, b: Balloon) -> bool: return a.d > b.d)
	return found


# ---------------------------------------------------------------- towers

func _use(tower: Tower) -> void:
	var targets := in_reach(tower)
	if targets.is_empty():
		# look again soon, not every step
		tower.wait = 0.08
		return
	tower.wait = tower.stats.cooldown
	tower.kick = 1.0
	match tower.kind:
		"needler":
			_shoot(tower, targets)
		"bellows":
			if tower.stats.whirl > 0.0:
				_throw_whirl(tower, targets)
			else:
				_puff(tower, targets)
		"mortar":
			_lob(tower, targets)
		"lantern":
			for i in mini(int(tower.stats.bolts), targets.size()):
				_strike(tower, targets[i * (targets.size() / 2)])


## The direction in which a dart, carried by the wind, meets this balloon.
func lead(tower: Tower, b: Balloon) -> Vector2:
	var speed: float = tower.stats.speed
	var carried := drift_speed(tower)
	var pace := b.pace * (b.slow if b.chill > 0.0 else 1.0)
	var flight := tower.pos.distance_to(b.pos) / speed
	var way := b.pos - tower.pos
	for i in 2:
		way = route.at(route.ahead(b.d, pace * flight), b.lane) - carried * flight - tower.pos
		flight = way.length() / speed
	return way.normalized()


## Pixels per second the wind moves this tower's shots.
func drift_speed(tower: Tower) -> Vector2:
	return wind * float(tower.stats.drift) * float(tower.stats.speed) / float(tower.stats.range)


func _shoot(tower: Tower, targets: Array[Balloon]) -> void:
	var stats := tower.stats
	var way := lead(tower, targets[0])
	if int(stats.pierce) > 2 and targets.size() > 1:
		# of the first few balloons, aim at the one with the most others behind or before it
		var most := -1
		for i in mini(5, targets.size()):
			var tried := way if i == 0 else lead(tower, targets[i])
			var count := 0
			for b in targets:
				var to := b.pos - tower.pos
				if absf(to.cross(tried)) < 20.0 and to.dot(tried) > 0.0:
					count += 1
			if count > most:
				most = count
				way = tried
	tower.aim = way.angle()
	var amount: int = stats.darts
	for i in amount:
		var turn := 0.0
		if amount > 1:
			# a full circle would put the last dart on the first one
			var parts := float(amount) if stats.fan > 6.0 else amount - 1.0
			turn = float(stats.fan) * (i / parts - (0.0 if stats.fan > 6.0 else 0.5))
		var dart := Dart.new()
		dart.pos = tower.pos
		dart.velocity = way.rotated(turn) * float(stats.speed) + drift_speed(tower)
		dart.angle = dart.velocity.angle()
		dart.left = float(stats.range) / float(stats.speed)
		dart.damage = stats.damage + tower.lift
		dart.pierce = stats.pierce
		dart.breaks = stats.breaks
		dart.drag = stats.drag
		dart.spark = tower.spark
		darts.append(dart)
	events.append(["fire", tower])


func _puff(tower: Tower, targets: Array[Balloon]) -> void:
	var stats := tower.stats
	var center := tower.reach_center(wind)
	tower.aim = (targets[0].pos - tower.pos).angle()
	var way := Vector2.from_angle(tower.aim)
	for b in targets:
		if stats.cone < PI and absf(way.angle_to(b.pos - tower.pos)) > float(stats.cone) \
				and b.pos.distance_to(tower.pos) > 34.0:
			continue
		var near_part := 1.0 - 0.4 * b.pos.distance_to(center) / float(stats.range)
		b.push = maxf(b.push, float(stats.push) * 5.0 * near_part / (b.weight * (1.0 + maxf(0.0, b.tired))))
		b.tired = maxf(0.0, b.tired) + 0.55
		if stats.chill > 0.0:
			b.chill = stats.chill
			b.slow = stats.slow if b.kind != "airship" else 0.8
			b.crack = stats.crack
			b.crack_count = stats.crack_count
			if b.kind != "airship" and b.tired < 2.5:
				b.frozen = maxf(b.frozen, stats.freeze)
	events.append(["puff", tower])


func _throw_whirl(tower: Tower, targets: Array[Balloon]) -> void:
	# in the thick of them, not on the first
	var middle := targets[targets.size() / 2]
	tower.aim = (middle.pos - tower.pos).angle()
	whirls.append({
		"d": middle.d, "radius": float(tower.stats.whirl), "left": float(tower.stats.whirl_time),
		"tear": float(tower.stats.tear) + (tower.lift if tower.stats.tear > 0.0 else 0.0),
	})
	events.append(["whirl", tower, middle.pos, tower.stats.whirl, tower.stats.whirl_time])


func _move_whirls(dt: float) -> void:
	for whirl in whirls:
		whirl.left -= dt
		var at: float = whirl.d
		var radius: float = whirl.radius
		var over: bool = whirl.left <= 0.0
		for b in balloons:
			if absf(b.d - at) > radius or b.kind == "airship" or b.tired > 3.0:
				continue
			b.d = move_toward(b.d, at, 130.0 * dt)
			b.held = true
			b.tired = maxf(0.0, b.tired) + dt * 0.8
			if over and whirl.tear > 0.0:
				hurt(b, whirl.tear, true)
	whirls = whirls.filter(func(whirl: Dictionary) -> bool: return whirl.left > 0.0)


## Lightning: hits a balloon, then the nearest one it has not hit, and so on.
func _strike(tower: Tower, first: Balloon) -> void:
	var stats := tower.stats
	tower.aim = (first.pos - tower.pos).angle()
	var line := PackedVector2Array([tower.pos + Vector2(0, -26)])
	_jump(first, line, stats.jumps, stats.jump, stats.damage + tower.lift, stats.cold_bonus)
	events.append(["bolt", line, tower])


func _jump(first: Balloon, line: PackedVector2Array, jumps: int, reach: float, damage: float, cold: float) -> void:
	var seen: Array[int] = []
	var b := first
	for i in jumps:
		line.append(b.pos)
		seen.append(b.id)
		var spot := b.pos
		hurt(b, damage * (cold if b.chill > 0.0 else 1.0), false)
		var next: Balloon = null
		var closest := INF
		for other in near(spot, reach):
			var away := other.pos.distance_squared_to(spot)
			if away < closest and not other.id in seen:
				closest = away
				next = other
		if next == null:
			return
		b = next


func _move_darts(dt: float) -> void:
	if darts.is_empty():
		return
	var gone := false
	for dart in darts:
		dart.pos += dart.velocity * dt
		dart.left -= dt
		if phase == Phase.FIGHT:
			for b in near(dart.pos, Tuning.HIT_RADIUS if balloons.size() < 1 or balloons[0].kind != "airship" else 44.0):
				if b.id in dart.seen:
					continue
				if b.kind != "airship" and b.pos.distance_squared_to(dart.pos) > Tuning.HIT_RADIUS * Tuning.HIT_RADIUS:
					continue
				dart.seen.append(b.id)
				var spot := b.pos
				if dart.drag > 0.0:
					b.push = maxf(b.push, dart.drag * 5.0 / b.weight)
				hurt(b, dart.damage, dart.breaks)
				if dart.spark > 0:
					# the spark leaps on to others close by, once per dart
					for other in near(spot, 80.0):
						if other.id not in dart.seen:
							var line := PackedVector2Array([spot])
							_jump(other, line, dart.spark, 80.0, 1.0, 1.0)
							events.append(["spark", line])
							dart.spark = 0
							break
				dart.pierce -= 1
				if dart.pierce <= 0:
					dart.left = 0.0
					break
		if dart.left <= 0.0:
			gone = true
	if gone:
		darts = darts.filter(func(dart: Dart) -> bool: return dart.left > 0.0)


## A shell for the thickest group, where that will be when it comes down.
func _lob(tower: Tower, targets: Array[Balloon]) -> void:
	var stats := tower.stats
	var best_target := targets[0]
	var most := -1
	for i in mini(6, targets.size()):
		var tried := targets[i * targets.size() / mini(6, targets.size())]
		var count := near(tried.pos, stats.blast).size()
		if count > most:
			most = count
			best_target = tried
	var pace := best_target.pace * (best_target.slow if best_target.chill > 0.0 else 1.0)
	var center := tower.reach_center(wind)
	var to := route.at(route.ahead(best_target.d, pace * float(stats.flight)))
	to = center + (to - center).limit_length(stats.range)
	tower.aim = (to - tower.pos).angle()
	shells.append({
		"from": tower.pos, "to": to, "left": stats.flight, "flight": stats.flight, "damage": stats.damage + tower.lift,
		"blast": stats.blast, "breaks": stats.breaks, "pieces": stats.pieces, "ember": stats.ember, "ember_time": stats.ember_time,
	})
	events.append(["lob", tower])


func _move_shells(dt: float) -> void:
	for i in range(shells.size() - 1, -1, -1):
		var shell := shells[i]
		shell.left -= dt
		if shell.left > 0.0:
			continue
		shells.remove_at(i)
		events.append(["blast", shell.to, shell.blast])
		for b in near(shell.to, float(shell.blast) + 8.0):
			hurt(b, shell.damage, shell.breaks)
		if shell.ember > 0.0:
			embers.append({"pos": shell.to, "radius": shell.ember, "left": shell.ember_time, "damage": shell.damage, "tick": 0.6})
		for k in int(shell.pieces):
			var way := Vector2.from_angle(TAU * k / float(shell.pieces) + 0.5) * float(shell.blast) * 1.15
			shells.append({
				"from": shell.to, "to": shell.to + way, "left": 0.4 + 0.05 * k, "flight": 0.4 + 0.05 * k, "damage": shell.damage,
				"blast": float(shell.blast) * 0.7, "breaks": shell.breaks, "pieces": 0, "ember": 0.0, "ember_time": 0.0,
			})
	for ember in embers:
		ember.left -= dt
		ember.tick -= dt
		if ember.tick <= 0.0:
			ember.tick = 0.6
			for b in near(ember.pos, ember.radius):
				hurt(b, ember.damage, false)
	if not embers.is_empty():
		embers = embers.filter(func(ember: Dictionary) -> bool: return ember.left > 0.0)


# ---------------------------------------------------------------- damage

func hurt(b: Balloon, damage: float, breaks: bool) -> void:
	if b.layers <= 0:
		return
	b.squash = 1.0
	if b.armour > 0.0:
		b.armour = 0.0 if breaks else b.armour - damage * Tuning.CHIP
		if b.armour > 0.0:
			events.append(["chip", b.pos])
			return
		b.armour = 0.0
		gold += 2
		events.append(["break", b.pos])
		if not breaks:
			return
	b.hp -= damage
	if b.kind == "airship":
		if b.hp <= 0.0:
			_burst_airship(b)
		return
	while b.hp <= 0.0 and b.layers > 0:
		events.append(["pop", b.pos, b.layers, b.kind])
		_purse += Tuning.layer_gold(wave)
		gold += int(_purse)
		_purse -= int(_purse)
		if b.chill > 0.0 and b.crack_count > 0:
			_cracks.append([b.pos, b.crack, b.crack_count, b.id])
		b.layers -= 1
		b.hp += b.hp_max
	if b.layers > 0:
		b.refresh_pace()


func _burst_cracks() -> void:
	if _cracks.is_empty():
		return
	var now := _cracks
	_cracks = []
	for crack in now:
		events.append(["crack", crack[0], crack[1]])
		var count: int = crack[2]
		for b in near(crack[0], crack[1]):
			if b.id != crack[3]:
				hurt(b, 1.0, false)
				count -= 1
				if count <= 0:
					break


func _burst_airship(b: Balloon) -> void:
	b.layers = 0
	gold += 25 + wave * 2
	events.append(["burst", b.pos])
	for i in 6 + wave / 3:
		var small := _spawn("plain", clampi(wave / 7, 1, 5), clampf(b.d + _random.randf_range(-70, 50), 0, route.length - 60))
		small.push = _random.randf_range(0, 200)


# ---------------------------------------------------------------- buying

## Free of every tower, both where it stands and where it is going. A tower that moves is not in its own way.
func can_place(spot: Vector2, mover: Tower = null) -> bool:
	if not Tuning.BUILD_AREA.has_point(spot):
		return false
	var gap := Tuning.TOWER_GAP * Tuning.TOWER_GAP
	for tower in towers:
		if tower != mover and (tower.plan.distance_squared_to(spot) < gap
				or tower.sail >= 1.0 and tower.pos.distance_squared_to(spot) < gap):
			return false
	return true


## Moving is free. In a fight it is a plan for the next wind, before one the tower sails at once.
## Its own place as the spot takes a plan back.
func move(tower: Tower, spot: Vector2) -> bool:
	var under_way := tower.sail < 1.0
	if (spot != tower.pos or under_way) and not can_place(spot, tower):
		return false
	tower.plan = spot
	changes += 1
	if under_way or phase == Phase.BREAK and tower.waiting():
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
	return int(Tuning.TOWERS[kind].cost * (1.0 + Tuning.DEARER * count))


func place(kind: String, spot: Vector2) -> Tower:
	var cost := cost_of(kind)
	if gold < cost or not can_place(spot):
		return null
	gold -= cost
	var tower := add_tower(kind, spot, -1, 0, cost)
	events.append(["placed", tower])
	if phase == Phase.WAIT:
		phase = Phase.BREAK
		break_time = Tuning.BREAK_TIME
		break_left = 1.4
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


func upgrade(tower: Tower, path: int) -> bool:
	var cost := tower.price(path)
	if cost < 0 or gold < cost:
		return false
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


## What each tower gets from the strongest Beacon that reaches it.
func _share_light() -> void:
	changes += 1
	for tower in towers:
		tower.haste = 0.0
		tower.spark = 0
		tower.lift = 0.0
		for other in towers:
			if other != tower and other.kind == "lantern" and other.stats.aura > 0.0 \
					and other.pos.distance_to(tower.pos) <= other.stats.aura and other.stats.haste > tower.haste:
				tower.haste = other.stats.haste
				tower.spark = other.stats.spark
				tower.lift = other.stats.lift
