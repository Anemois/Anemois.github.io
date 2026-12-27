class_name Arms
extends RefCounted
## What the towers do: one function for each kind of shot, and what becomes of it in the air.

## Balloons this far from a straight line are still hit by a dart on it.
const LINE := 20.0
## Seconds between two shared wounds of a whirl. Only the heaviest hit in between is felt.
const ECHO_REST := 0.2
const ECHO_MOST := 14
## Seconds between two leaps of lightning from the same arc.
const FORK_REST := 0.18
## The time between two bursts of a walking or rolling firework.
const WALK_BEAT := 0.24
const ROLL_BEAT := 0.15
## How a fire grows with each pop inside it, and where that ends.
const FED_SIZE := 1.6
const FED_TIME := 0.14
const FED_MOST := 30


static func use(battle: Battle, tower: Tower) -> void:
	var targets := battle.in_reach(tower)
	if targets.is_empty():
		# look again soon, not every step
		tower.wait = 0.08
		return
	tower.wait = tower.stats.cooldown
	tower.busy = battle.time
	tower.crowd = targets.size()
	tower.kick = 1.0
	match tower.kind:
		"needler":
			_shoot(battle, tower, targets)
		"bellows":
			if tower.stats.whirl > 0.0:
				_throw_whirl(battle, tower, targets)
			else:
				_puff(battle, tower, targets)
		"mortar":
			_lob(battle, tower, targets)
		"lantern":
			_strike(battle, tower, targets[0])


## Moves everything that is in the air.
static func fly(battle: Battle, dt: float) -> void:
	move_darts(battle, dt)
	_move_shells(battle, dt)
	_burn_embers(battle, dt)
	_echo_wounds(battle, dt)


# ---------------------------------------------------------------- Needler

## The direction in which a dart, carried by the wind, meets this balloon.
static func lead(battle: Battle, tower: Tower, b: Balloon) -> Vector2:
	var speed: float = tower.stats.speed
	var carried := tower.drift_speed(battle.wind)
	var pace := b.pace * (b.slow if b.chill > 0.0 else 1.0)
	var flight := tower.pos.distance_to(b.pos) / speed
	var way := b.pos - tower.pos
	for i in 2:
		way = battle.route.at(battle.route.ahead(b.d, pace * flight, b.ride), b.lane) - carried * flight - tower.pos
		flight = way.length() / speed
	return way.normalized()


static func _shoot(battle: Battle, tower: Tower, targets: Array[Balloon]) -> void:
	var stats := tower.stats
	var way := lead(battle, tower, targets[0])
	if int(stats.pierce) > 2 and targets.size() > 1:
		# of a few balloons, aim at the one with the most others behind or before it
		var most := -1
		var tries := mini(9 if stats.far else 5, targets.size())
		for i in tries:
			# a far one tries balloons all over the sky
			var tried := way if i == 0 else lead(battle, tower, targets[i * targets.size() / tries if stats.far else i])
			var count := 0
			for b in targets:
				var to := b.pos - tower.pos
				if absf(to.cross(tried)) < LINE and to.dot(tried) > 0.0:
					# a harpoon likes them where it can pull them back
					count += 2 if stats.drag > 0.0 and _pull(battle, b, tried) > 0.1 else 1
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
		dart.by = tower
		dart.pos = tower.pos
		dart.velocity = way.rotated(turn) * float(stats.speed) + tower.drift_speed(battle.wind)
		dart.angle = dart.velocity.angle()
		dart.left = 9.0 if stats.far else float(stats.range) / float(stats.speed)
		var tail := Pennants.tail(battle, dart.velocity)
		dart.damage = stats.damage * tail
		dart.grow = stats.grow * tail
		dart.pierce = stats.pierce
		dart.breaks = stats.breaks
		dart.drag = stats.drag
		dart.gifts = tower.gifts
		battle.darts.append(dart)
	battle.events.append(["fire", tower])


static func move_darts(battle: Battle, dt: float) -> void:
	if battle.darts.is_empty():
		return
	var gone := false
	var wide := Tuning.HIT_RADIUS if battle.balloons.is_empty() or battle.balloons[0].kind != "airship" else 44.0
	battle.riders = 0
	for dart in battle.darts:
		if dart.riding > 0.0:
			battle.riders += 1
			Carry.ride(battle, dart, dt)
		else:
			dart.pos += dart.velocity * dt
			dart.left -= dt
		if not Tuning.SKY.has_point(dart.pos):
			dart.left = 0.0
		elif battle.phase == Battle.Phase.FIGHT:
			Carry.take(battle, dart)
			for b in battle.near(dart.pos, wide):
				if b.id in dart.seen:
					continue
				if b.kind != "airship" and b.pos.distance_squared_to(dart.pos) > Tuning.HIT_RADIUS * Tuning.HIT_RADIUS:
					continue
				_pierce(battle, dart, b)
				if dart.pierce <= 0:
					dart.left = 0.0
					break
		if dart.left <= 0.0:
			gone = true
	if gone:
		battle.darts = battle.darts.filter(func(dart: Dart) -> bool: return dart.left > 0.0)


static func _pierce(battle: Battle, dart: Dart, b: Balloon) -> void:
	var spot := b.pos
	if dart.drag > 0.0:
		# towards the tower, but never closer to the harbour
		var pull := _pull(battle, b, Vector2.from_angle(dart.angle))
		if pull > 0.1:
			b.blow(dart.drag * pull)
			battle.events.append(["drag", spot, dart.angle])
	battle.striker = dart.by
	battle.hurt(b, dart.damage + dart.grow * mini(dart.seen.size(), 8), dart.breaks, dart.gifts)
	dart.seen.append(b.id)
	dart.pierce -= 1
	if not dart.charge.is_empty():
		_leap(battle, dart, b, spot)


## The lightning in a live dart leaps on to others close by.
static func _leap(battle: Battle, dart: Dart, b: Balloon, spot: Vector2) -> void:
	for other in battle.near(spot, dart.charge.reach):
		if other.id not in dart.seen:
			var line := PackedVector2Array([spot])
			jump(battle, other, line, dart.charge.jumps, dart.charge.reach, dart.charge.damage, dart.charge.cold, dart.gifts, b.id)
			battle.events.append(["leap", line])
			Carry.find(battle, "live", spot)
			Carry.touch(battle, line, dart.charge)
			dart.leaps -= 1
			if dart.leaps <= 0:
				dart.charge = {}
			return


## How far a pull against this direction leads back up the route: 1 straight back, below 0 on towards the harbour.
static func _pull(battle: Battle, b: Balloon, way: Vector2) -> float:
	return (battle.route.at(b.d + 8.0) - battle.route.at(b.d - 8.0)).normalized().dot(way)


# ---------------------------------------------------------------- Bellows

static func _puff(battle: Battle, tower: Tower, targets: Array[Balloon]) -> void:
	var stats := tower.stats
	var center := tower.reach_center(battle.wind)
	tower.aim = (targets[0].pos - tower.pos).angle()
	battle.striker = tower
	var way := Vector2.from_angle(tower.aim)
	for b in targets:
		if stats.cone < PI and absf(way.angle_to(b.pos - tower.pos)) > float(stats.cone) \
				and b.pos.distance_to(tower.pos) > 34.0:
			continue
		tower.tally(b.wave).reached[b.id] = true
		if b.armour > 0.0:
			tower.tally(b.wave).shut[b.id] = true
		var near_part := 1.0 - 0.4 * b.pos.distance_to(center) / float(stats.range)
		b.blow(float(stats.push) * near_part)
		if stats.chill > 0.0:
			b.cool(stats.chill, stats.slow, stats.crack, stats.crack_count, stats.catching)
			if b.kind != "airship" and b.tired < 2.5:
				b.frozen = maxf(b.frozen, stats.freeze)
		battle.touch(b, tower.gifts)
	battle.events.append(["puff", tower])
	var breath := Carry.breathe(battle, tower.pos, tower.aim, stats.cone, float(stats.range) + 12.0, Carry.BREATH_TIME, stats.chill > 0.0)
	if not breath.charge.is_empty():
		# through a lantern's light the breath itself takes lightning along
		var line := PackedVector2Array([tower.pos])
		jump(battle, targets[0], line, breath.charge.jumps, breath.charge.reach, breath.charge.damage, breath.charge.cold, tower.gifts)
		battle.events.append(["leap", line])


static func _throw_whirl(battle: Battle, tower: Tower, targets: Array[Balloon]) -> void:
	# in the thick of them, not on the first
	var middle := targets[targets.size() / 2]
	var stats := tower.stats
	tower.aim = (middle.pos - tower.pos).angle()
	battle.next_whirl += 1
	battle.whirls.append({
		"id": battle.next_whirl, "by": tower, "d": middle.d, "radius": float(stats.whirl), "left": float(stats.whirl_time),
		"tear": float(stats.tear), "fling": float(stats.fling), "share": float(stats.share),
		"felt": 0.0, "breaks": false, "from": 0, "rest": 0.0, "gifts": tower.gifts,
	})
	Carry.breathe(battle, middle.pos, 0.0, TAU, 48.0, stats.whirl_time, false)
	battle.events.append(["whirl", tower, middle.pos, stats.whirl, stats.whirl_time])


static func move_whirls(battle: Battle, dt: float) -> void:
	if battle.whirls.is_empty():
		return
	for whirl in battle.whirls:
		whirl.left -= dt
		var at: float = whirl.d
		var radius: float = whirl.radius
		var over: bool = whirl.left <= 0.0
		var flung := false
		for b in battle.balloons:
			if absf(b.d - at) > radius or b.kind == "airship" or b.tired > 3.0:
				continue
			b.d = move_toward(b.d, at, 130.0 * dt)
			b.held = true
			if b.bound != whirl.id:
				whirl.by.tally(b.wave).reached[b.id] = true
			b.bound = whirl.id
			b.tired = maxf(0.0, b.tired) + dt * 0.8
			if over and whirl.tear > 0.0:
				b.bound = 0
				battle.striker = whirl.by
				battle.hurt(b, whirl.tear * b.hp_max, true, whirl.gifts)
			if over and whirl.fling > 0.0:
				b.held = false
				# far, even when it was held for long
				b.push = whirl.fling * 5.0 / (b.weight * (1.0 + 0.35 * b.tired))
				b.tired += 1.0
				flung = true
		if flung:
			battle.events.append(["fling", at, whirl.fling])
	battle.whirls = battle.whirls.filter(func(whirl: Dictionary) -> bool: return whirl.left > 0.0)


## Remembers the heaviest hit on what a whirl holds.
static func wound(battle: Battle, b: Balloon, damage: float, breaks: bool) -> void:
	for whirl in battle.whirls:
		if whirl.id == b.bound and whirl.share > 0.0:
			whirl.breaks = whirl.breaks or breaks
			if damage > whirl.felt:
				whirl.felt = damage
				whirl.from = b.id


## The others in the whirl feel a part of it.
static func _echo_wounds(battle: Battle, dt: float) -> void:
	for whirl in battle.whirls:
		whirl.rest -= dt
		if whirl.felt <= 0.0 or whirl.rest > 0.0:
			continue
		var damage: float = whirl.felt * whirl.share
		var breaks: bool = whirl.breaks
		var ends := PackedVector2Array()
		var spot: Vector2 = battle.route.at(whirl.d)
		battle.echoing = true
		battle.striker = whirl.by
		for b in battle.balloons:
			if b.bound == whirl.id and b.id != whirl.from and b.layers > 0:
				ends.append(b.pos)
				battle.hurt(b, damage, breaks)
				if ends.size() >= ECHO_MOST:
					break
		battle.echoing = false
		whirl.felt = 0.0
		whirl.breaks = false
		whirl.rest = ECHO_REST
		if not ends.is_empty():
			battle.events.append(["echo", spot, ends])


# ---------------------------------------------------------------- Storm lantern

## Lightning: hits a balloon, then the nearest one it has not hit, and so on.
static func _strike(battle: Battle, tower: Tower, first: Balloon) -> void:
	var stats := tower.stats
	tower.aim = (first.pos - tower.pos).angle()
	var line := PackedVector2Array([tower.pos + Vector2(0, -26)])
	battle.striker = tower
	jump(battle, first, line, stats.jumps, stats.jump, stats.damage, stats.cold_bonus, tower.gifts)
	battle.events.append(["bolt", line, tower])
	Carry.touch(battle, line, Carry.charge(stats))


static func jump(battle: Battle, first: Balloon, line: PackedVector2Array, jumps: int, reach: float, damage: float, cold: float, gifts := 0, skip := 0) -> void:
	var seen: Array[int] = [skip]
	var b := first
	for i in jumps:
		line.append(b.pos)
		seen.append(b.id)
		var spot := b.pos
		battle.hurt(b, damage * (cold if b.chill > 0.0 else 1.0), false, gifts)
		var next: Balloon = null
		var closest := INF
		for other in battle.near(spot, reach):
			var away := other.pos.distance_squared_to(spot)
			if away < closest and not other.id in seen:
				closest = away
				next = other
		if next == null:
			return
		b = next


## Strikes the balloons that crossed an arc in this step, forwards or blown back.
static func cross_fences(battle: Battle, dt: float) -> void:
	var fences := battle.fences()
	for fence in fences:
		fence.rest -= dt
	for b in battle.balloons:
		if not fences.is_empty() and b.layers > 0:
			for fence in fences:
				for cut: float in fence.cuts:
					if (b.d >= cut) != (b.was >= cut):
						_shock(battle, fence, b)
		b.was = b.d


static func _shock(battle: Battle, fence: Dictionary, b: Balloon) -> void:
	var spot := b.pos
	battle.events.append(["fence", spot, fence.a.pos, fence.b.pos])
	# it is the work of both
	fence.turn = not fence.turn
	battle.striker = fence.a if fence.turn else fence.b
	battle.hurt(b, fence.damage * (fence.cold if b.chill > 0.0 else 1.0), false, fence.gifts)
	if fence.fork <= 0 or fence.rest > 0.0:
		return
	for other in battle.near(spot, 90.0):
		if other != b:
			var line := PackedVector2Array([spot])
			jump(battle, other, line, fence.fork, 90.0, fence.fork_damage, fence.cold, fence.gifts, b.id)
			battle.events.append(["fork", line])
			Carry.touch(battle, line, {"jumps": 1, "reach": 90.0, "damage": fence.fork_damage, "cold": fence.cold})
			fence.rest = FORK_REST
			return


## Where the beam of a Beacon looks now.
static func beam_angle(battle: Battle, tower: Tower) -> float:
	return battle.time * TAU / Tuning.BEAM_TURN + tower.pos.x


## Lights up what the beam is on.
static func sweep(battle: Battle, tower: Tower) -> void:
	var way := Vector2.from_angle(beam_angle(battle, tower))
	for b in battle.near(tower.pos, tower.stats.beam):
		if absf(way.angle_to(b.pos - tower.pos)) < Tuning.BEAM_WIDE:
			if b.lit <= 0.0:
				battle.events.append(["lit", b.pos])
			b.lit = Tuning.LIT_TIME


# ---------------------------------------------------------------- Mortar

## A shell for the thickest group, where that will be when it comes down.
static func _lob(battle: Battle, tower: Tower, targets: Array[Balloon]) -> void:
	var stats := tower.stats
	var best_target := targets[0]
	var most := -1
	for i in mini(6, targets.size()):
		var tried := targets[i * targets.size() / mini(6, targets.size())]
		var count := 0
		for spot in bursts(battle.route, battle.wind, stats, tower.pos, tried.d):
			count += battle.near(spot, stats.blast).size()
		if count > most:
			most = count
			best_target = tried
	var pace := best_target.pace * (best_target.slow if best_target.chill > 0.0 else 1.0)
	var center := tower.reach_center(battle.wind)
	var d := battle.route.ahead(best_target.d, pace * float(stats.flight), best_target.ride)
	var to := battle.route.at(d)
	to = center + (to - center).limit_length(stats.range)
	tower.aim = (to - tower.pos).angle()
	if battle.flies("tail"):
		stats = stats.duplicate()
		stats.damage *= Pennants.tail(battle, to - tower.pos)
	battle.shells.append({
		"by": tower, "from": tower.pos, "to": to, "left": stats.flight, "flight": stats.flight, "stats": stats,
		"d": d, "pace": pace, "ride": best_target.ride, "gifts": tower.gifts, "took": Carry.NOTHING.duplicate(),
	})
	battle.events.append(["lob", tower])


## Where a firework aimed at this place on the route goes off, one burst after another.
static func bursts(route: Route, wind: Vector2, stats: Dictionary, from: Vector2, d: float) -> PackedVector2Array:
	var spot := route.at(d)
	var spots := PackedVector2Array([spot])
	for i in range(1, int(stats.walk) + 1):
		# with the wind, and in calm air straight on
		var way := wind.normalized() if wind.length() > 0.05 else (spot - from).normalized()
		spots.append(spot + way * i * (float(stats.stride) + 26.0 * wind.length()))
	for i in range(1, int(stats.roll) + 1):
		if d - i * float(stats.stride) > 0.0:
			spots.append(route.at(d - i * float(stats.stride)))
	return spots


static func _move_shells(battle: Battle, dt: float) -> void:
	for i in range(battle.shells.size() - 1, -1, -1):
		var shell := battle.shells[i]
		shell.left -= dt
		if shell.left > 0.0:
			# what it flies through on its way, its smoke will have
			var over: Vector2 = shell.from.lerp(shell.to, 1.0 - shell.left / shell.flight)
			if shell.took.charge.is_empty():
				shell.took.charge = Carry.lit(battle, over)
			shell.took.back = shell.took.back or not Carry.breath_at(battle, over).is_empty()
			continue
		battle.shells.remove_at(i)
		_burst(battle, shell.to, shell.stats, shell.gifts, 0, shell.took, shell.by)
		var spots := bursts(battle.route, battle.wind, shell.stats, shell.from, shell.d)
		if spots.size() > 1:
			battle.fuses.append({"spots": spots, "at": 1, "left": 0.0, "beat": ROLL_BEAT if shell.stats.roll > 0 else WALK_BEAT,
				"stats": shell.stats, "gifts": shell.gifts, "took": shell.took, "by": shell.by})
		if shell.stats.ember > 0.0:
			battle.embers.append({
				"by": shell.by, "pos": shell.to, "radius": shell.stats.ember, "left": shell.stats.ember_time, "damage": shell.stats.damage, "tick": 0.6,
				"d": shell.d, "pace": shell.pace if shell.stats.rides else 0.0, "ride": shell.ride, "feeds": shell.stats.feeds, "fed": 0, "gifts": shell.gifts,
			})
	for i in range(battle.fuses.size() - 1, -1, -1):
		var fuse := battle.fuses[i]
		fuse.left -= dt
		if fuse.left <= -fuse.beat:
			fuse.left += fuse.beat
			_burst(battle, fuse.spots[fuse.at], fuse.stats, fuse.gifts, fuse.at, fuse.took, fuse.by)
			fuse.at += 1
			if fuse.at >= fuse.spots.size():
				battle.fuses.remove_at(i)


static func _burst(battle: Battle, spot: Vector2, stats: Dictionary, gifts: int, number: int, took: Dictionary, by: Tower = null) -> void:
	battle.events.append(["blast", spot, stats.blast, number])
	battle.striker = by
	for b in battle.near(spot, float(stats.blast) + 8.0):
		battle.hurt(b, stats.damage, stats.breaks, gifts)
	Carry.smoke(battle, spot, stats, gifts, took, by)


static func _burn_embers(battle: Battle, dt: float) -> void:
	if battle.embers.is_empty():
		return
	for ember in battle.embers:
		ember.left -= dt
		ember.tick -= dt
		if ember.pace > 0.0:
			ember.d = battle.route.ahead(ember.d, ember.pace * dt, ember.ride)
			ember.pos = battle.route.at(ember.d)
			if ember.d >= battle.route.length - 8.0:
				ember.left = 0.0
		if ember.tick <= 0.0:
			ember.tick = 0.6
			battle.striker = ember.by
			for b in battle.near(ember.pos, ember.radius):
				battle.hurt(b, ember.damage, false, ember.gifts)
	battle.embers = battle.embers.filter(func(ember: Dictionary) -> bool: return ember.left > 0.0)


## A pop here feeds the fires around it.
static func feed(battle: Battle, spot: Vector2) -> void:
	for ember in battle.embers:
		if ember.feeds and ember.fed < FED_MOST and spot.distance_to(ember.pos) < ember.radius:
			ember.fed += 1
			ember.radius += FED_SIZE
			ember.left += FED_TIME
