class_name Carry
extends RefCounted
## One law, for every tower and every shot: whatever flies through something takes it along.
## A lantern's light gives its lightning, a Bellows' breath carries up the river, embers give fire.
## A burst leaves smoke, and smoke obeys the law too: with lightning in it, it is a thunderhead.

## The three that are celebrated the first time and kept on the shelf.
const FINDS := {
	"live": {"name": "Live dart", "kinds": ["needler", "lantern"], "words": "darts pass the lantern",
		"tells": "A dart flew through the lantern's light and took its lightning along.",
		"hint": "A dart, and a light on its way?",
		"how": "Live dart: through a lantern's light a dart takes lightning along. It leaps on from all it hits."},
	"ride": {"name": "River dart", "kinds": ["needler", "bellows"], "words": "darts meet the breath",
		"tells": "A dart flew into the Bellows' breath and rides the river, against the balloons.",
		"hint": "A dart, and a breath of air?",
		"how": "River dart: in a Bellows' breath a dart turns and rides up the river, around every bend."},
	"thunder": {"name": "Thunderhead", "kinds": ["mortar", "lantern"], "words": "lightning wakes the smoke",
		"tells": "Lightning woke the smoke of a firework. It strikes while the wind carries it.",
		"hint": "Smoke, and a spark?",
		"how": "Thunderhead: lightning wakes a Mortar's smoke. The wind decides whether it stays over the river."},
}

## What a shell takes along for its smoke: lightning, and the push of a breath.
const NOTHING := {"charge": {}, "back": false}
## Seconds between two finds.
const BETWEEN := 7.0
## How far a plain lantern's light goes. A Beacon's goes as far as its aura.
const LIGHT := 48.0
## Spread so wide it is weaker. A lantern strong enough for arcs gives a part of their force too.
const THIN := 0.5
const ARC_PART := 0.25
## A live dart is spent after so many leaps.
const LEAPS := 4
## How long a breath hangs in the air, how far a dart rides on it and how fast, and how many more it goes through.
const BREATH_TIME := 1.4
const RIDE_FAR := 420.0
const RIDE_SPEED := 520.0
const RIDE_PIERCE := 2
## On the river even a lance goes through no more than so many: it meets them all head on.
const RIDE_MOST := 7
const RIDERS := 30
## Smoke: how long it hangs, how fast a gale carries it, how big it is by its burst, how many there can be.
const SMOKE_TIME := 6.0
const SMOKE_DRIFT := 46.0
const SMOKE_SIZE := 0.95
const SMOKE_MOST := 6
## A breath carries it back so far and so fast.
const BACK_FAR := 170.0
const BACK_SPEED := 150.0
## Awake: how long, and the time between two strikes.
const STORM_TIME := 4.6
const STORM_BEAT := 0.4
## How high above the river it hangs, and how far around itself it strikes, by its size.
const HIGH := 34.0
## What a thunderhead's strikes have of the force of the burst it came from.
const BURST_PART := 0.5
const STORM_WIDE := 1.3


## The lightning that something takes along from a lantern with these stats: only a part of it.
static func charge(stats: Dictionary) -> Dictionary:
	return {"jumps": clampi(int(stats.jumps) / 2, 1, 3), "reach": stats.jump, "cold": stats.cold_bonus,
		"damage": (stats.damage + ARC_PART * stats.fence_damage) * (THIN if stats.aura > 0.0 else 1.0)}


static func light(stats: Dictionary) -> float:
	return maxf(LIGHT, stats.aura)


## All lights that burn now. Battle.lights remembers them.
static func lights(battle: Battle) -> Array[Dictionary]:
	var found: Array[Dictionary] = []
	for tower in battle.towers:
		if tower.kind == "lantern" and tower.sail >= 1.0:
			found.append({"pos": tower.pos, "far": light(tower.stats), "charge": charge(tower.stats)})
	return found


## The lightning in the light at this spot, or nothing.
static func lit(battle: Battle, spot: Vector2) -> Dictionary:
	for each in battle.lights():
		if spot.distance_squared_to(each.pos) < each.far * each.far:
			return each.charge
	return {}


## One at a time, so that each has its moment. What waits happens again soon.
static func find(battle: Battle, which: String, spot: Vector2) -> void:
	if which not in battle.found and battle.time - battle.found_at > BETWEEN:
		battle.found_at = battle.time
		battle.found.append(which)
		battle.events.append(["found", which, spot])


# ---------------------------------------------------------------- breath

static func breathe(battle: Battle, spot: Vector2, aim: float, cone: float, far: float, time: float, cold: bool) -> Dictionary:
	var breath := {"pos": spot, "aim": aim, "cone": cone, "far": far, "left": time, "life": time, "cold": cold, "charge": {}}
	for each in battle.lights():
		if inside(breath, each.pos):
			breath.charge = each.charge
	battle.breaths.append(breath)
	return breath


static func inside(breath: Dictionary, spot: Vector2) -> bool:
	var way: Vector2 = spot - breath.pos
	return way.length_squared() < breath.far * breath.far and (breath.cone >= PI or absf(angle_difference(breath.aim, way.angle())) < breath.cone)


static func breath_at(battle: Battle, spot: Vector2) -> Dictionary:
	for breath in battle.breaths:
		if inside(breath, spot):
			return breath
	return {}


# ---------------------------------------------------------------- darts

## What a dart takes along from where it is now.
static func take(battle: Battle, dart: Dart) -> void:
	if dart.charge.is_empty() and dart.leaps > 0:
		_charge(battle, dart, lit(battle, dart.pos))
	if not dart.rode and not battle.breaths.is_empty():
		var breath := breath_at(battle, dart.pos)
		if not breath.is_empty() and battle.riders < RIDERS:
			_turn(battle, dart, breath)
	for ember in battle.embers:
		if dart.pos.distance_squared_to(ember.pos) < ember.radius * ember.radius:
			dart.gifts |= Bonds.BURN
	if not dart.charge.is_empty():
		for cloud in battle.clouds:
			if cloud.charge.is_empty() and dart.pos.distance_squared_to(cloud.pos) < cloud.size * cloud.size:
				wake(battle, cloud, dart.charge)


static func _charge(battle: Battle, dart: Dart, from: Dictionary) -> void:
	if not from.is_empty() and dart.charge.is_empty():
		dart.charge = from
		battle.events.append(["charged", dart.pos])


static func _turn(battle: Battle, dart: Dart, breath: Dictionary) -> void:
	dart.rode = true
	dart.d = battle.route.nearest(dart.pos)
	dart.off = dart.pos - battle.route.at(dart.d)
	dart.riding = RIDE_FAR
	dart.from_d = dart.d
	dart.pierce = mini(dart.pierce + RIDE_PIERCE, RIDE_MOST)
	if breath.cold:
		dart.gifts |= Bonds.CHILL
	_charge(battle, dart, breath.charge)
	battle.riders += 1
	battle.events.append(["turned", dart.pos])
	find(battle, "ride", dart.pos)


## A dart on the river: against the balloons, around every bend.
static func ride(battle: Battle, dart: Dart, dt: float) -> void:
	var before := dart.pos
	dart.d -= RIDE_SPEED * dt
	dart.riding -= RIDE_SPEED * dt
	dart.off *= 1.0 - 7.0 * dt
	dart.pos = battle.route.at(dart.d) + dart.off
	dart.velocity = (dart.pos - before).normalized() * RIDE_SPEED
	dart.angle = dart.velocity.angle()
	if dart.d <= 0.0:
		dart.left = 0.0
	elif dart.riding <= 0.0:
		# it flies off the river, straight on
		dart.left = maxf(dart.left, 0.12)


# ---------------------------------------------------------------- smoke

## A burst leaves smoke. took: what its shell flew through, see NOTHING.
static func smoke(battle: Battle, spot: Vector2, stats: Dictionary, gifts: int, took: Dictionary, by: Tower = null) -> void:
	var cloud := {}
	for other in battle.clouds:
		if other.pos.distance_squared_to(spot) < 900.0:
			cloud = other
			cloud.left = maxf(cloud.left, SMOKE_TIME if cloud.charge.is_empty() else 0.0)
	if cloud.is_empty():
		if battle.clouds.size() >= SMOKE_MOST:
			# the oldest one that sleeps makes room
			var gone := 0
			for i in battle.clouds.size():
				if battle.clouds[i].charge.is_empty():
					gone = i
					break
			battle.clouds.remove_at(gone)
		cloud = {"by": by, "pos": spot, "size": stats.blast * SMOKE_SIZE, "left": SMOKE_TIME, "age": 0.0, "charge": {}, "rest": 0.0, "struck": 0,
			"force": BURST_PART * stats.damage, "gifts": gifts | (Bonds.BREAK if stats.breaks else 0), "back": 0.0, "d": 0.0, "off": Vector2.ZERO}
		battle.clouds.append(cloud)
	if took.back:
		_push(battle, cloud)
	if not took.charge.is_empty():
		wake(battle, cloud, took.charge)


static func wake(battle: Battle, cloud: Dictionary, lightning: Dictionary) -> void:
	if not cloud.charge.is_empty():
		return
	cloud.charge = lightning
	cloud.left = STORM_TIME
	cloud.rest = 0.12
	battle.events.append(["woken", cloud.pos])
	find(battle, "thunder", cloud.pos)


## Lightning along this line wakes the smoke it touches.
static func touch(battle: Battle, line: PackedVector2Array, lightning: Dictionary) -> void:
	for cloud in battle.clouds:
		if cloud.charge.is_empty():
			for i in line.size() - 1:
				if Geometry2D.get_closest_point_to_segment(cloud.pos, line[i], line[i + 1]).distance_squared_to(cloud.pos) < cloud.size * cloud.size:
					wake(battle, cloud, lightning)
					break


static func _push(battle: Battle, cloud: Dictionary) -> void:
	cloud.d = battle.route.nearest(cloud.pos)
	cloud.off = cloud.pos - battle.route.at(cloud.d)
	cloud.back = BACK_FAR


## Breath fades, smoke drifts, thunderheads strike.
static func drift(battle: Battle, dt: float) -> void:
	if not battle.breaths.is_empty():
		for breath in battle.breaths:
			breath.left -= dt
		battle.breaths = battle.breaths.filter(func(breath: Dictionary) -> bool: return breath.left > 0.0)
	if battle.clouds.is_empty():
		return
	for cloud in battle.clouds:
		cloud.left -= dt
		cloud.age += dt
		if cloud.back > 0.0:
			cloud.back -= BACK_SPEED * dt
			cloud.d = maxf(0.0, cloud.d - BACK_SPEED * dt)
			cloud.off *= 1.0 - 2.0 * dt
			cloud.pos = battle.route.at(cloud.d) + cloud.off
		else:
			cloud.pos += battle.wind * SMOKE_DRIFT * dt
			if not breath_at(battle, cloud.pos).is_empty():
				_push(battle, cloud)
		if cloud.charge.is_empty():
			var from := lit(battle, cloud.pos)
			if not from.is_empty():
				wake(battle, cloud, from)
				continue
			for fence in battle.fences():
				if Geometry2D.get_closest_point_to_segment(cloud.pos, fence.a.pos, fence.b.pos).distance_to(cloud.pos) < cloud.size:
					wake(battle, cloud, charge(fence.a.stats))
					break
		else:
			_strike(battle, cloud, dt)
	battle.clouds = battle.clouds.filter(func(cloud: Dictionary) -> bool: return cloud.left > 0.0)


static func _strike(battle: Battle, cloud: Dictionary, dt: float) -> void:
	cloud.rest -= dt
	if cloud.rest > 0.0:
		return
	var below := battle.near(cloud.pos, cloud.size * STORM_WIDE)
	if below.is_empty():
		cloud.rest = 0.1
		return
	cloud.rest = STORM_BEAT
	cloud.struck += 1
	var line := PackedVector2Array([cloud.pos + Vector2(0, 12.0 - HIGH)])
	battle.striker = cloud.by
	# not always the same one
	Arms.jump(battle, below[cloud.struck * 7 % below.size()], line, cloud.charge.jumps, cloud.charge.reach, cloud.charge.damage + cloud.force, cloud.charge.cold, cloud.gifts)
	battle.events.append(["strike", line])
	touch(battle, line, cloud.charge)


# ---------------------------------------------------------------- before it happens

## Which of the three a tower would bring about at a spot, in this wave (0) or the next (1), and with whom:
## [{find, line}], the line for the drawing. mover: the tower it is about, or null for a new one.
static func ahead(battle: Battle, which: int, kind: String, stats: Dictionary, spot: Vector2, mover: Tower) -> Array[Dictionary]:
	var found: Array[Dictionary] = []
	for name: String in FINDS:
		var kinds: Array = FINDS[name].kinds
		if kind not in kinds:
			continue
		var best := {}
		for other in battle.towers:
			if other == mover or other.kind != (kinds[1] if kind == kinds[0] else kinds[0]):
				continue
			var there := other.plan if which == 1 or other.sail < 1.0 else other.pos
			var chance := _chance(battle, which, name, stats, spot, other.stats, there) if kind == kinds[0] \
				else _chance(battle, which, name, other.stats, there, stats, spot)
			if chance.part > best.get("part", 0.22):
				best = chance
		if not best.is_empty():
			best.find = name
			found.append(best)
	return found


## How many of the shots from one spot would meet what the other tower gives: {part, line}.
static func _chance(battle: Battle, which: int, name: String, shoots: Dictionary, from: Vector2, gives: Dictionary, at: Vector2) -> Dictionary:
	var route := battle.outlook.routes[which]
	var wind := battle.outlook.winds[which]
	var center := from + wind * float(shoots.drift)
	var far: float = 1e6 if shoots.get("far", false) else shoots.range
	var met := 0.0
	var all := 0.0
	var line := PackedVector2Array()
	var spot := at
	var wide := 0.0
	match name:
		"live":
			wide = light(gives)
		"ride":
			# the breath hangs between the Bellows and the river
			var river := route.at(route.nearest(at + wind * float(gives.drift)))
			if river.distance_to(at) > float(gives.range):
				return {"part": 0.0, "line": line}
			spot = at.lerp(river, 0.75)
			wide = 50.0
		"thunder":
			wide = float(gives.range) if gives.aura <= 0.0 else light(gives)
	var least := INF
	for i in range(0, route.points.size(), 3):
		var point := route.points[i]
		if point.x < 6.0 or point.distance_to(center) > far:
			continue
		var time := 1.0 / route.flow[i]
		all += time
		var end := point if name != "thunder" else point + wind * SMOKE_DRIFT * 2.0
		var start := from if name != "thunder" else point
		var near := Geometry2D.get_closest_point_to_segment(spot, start, end).distance_to(spot)
		if near < wide:
			met += time
			if near < least:
				least = near
				line = PackedVector2Array([start, end if name != "thunder" else point + wind * SMOKE_DRIFT * 4.0])
	return {"part": met / all if all > 0.0 else 0.0, "line": line}
