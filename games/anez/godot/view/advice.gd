class_name Advice
extends RefCounted
## The single most important thing to do right now, by danger first. No nodes and no memory: Voice decides whether it
## is said. Everything points at one place in the street and at one key.

const TAUGHT := 2  # on so many days somebody has done it: then they know
const CROWD := 7  # bodies around a can, up to which it is quiet there
const QUIET := 28.0  # seconds a trip may take while it is quiet
const LAST := 66.0  # by then the last wave is there: nobody is sent far any more unless the light dies
const STRAYED := 13.0  # metres from the generator
const SPARE := 6.0  # seconds of light one wants to come home with
const LULL := 14.0  # metres in which hardly anybody may be before it is called quiet
const TRICK := 9.0  # metres: a hydrant or a lamp this near is worth a word
const LIGHT_FIRST := 30.0  # seconds in the tank before petrol is good for anything else
const WEAK := 0.45  # a wall with less left than this needs a hammer, not praise


## what, text, at (in the street), key ("" is to walk there), urgent, lesson, and for boards the turn, and still when it says not to shoot.
## Empty: nothing.
## `before` is what was said last, so that it doesn't jump from one can to another.
static func now(world: World, me: int, learned: Dictionary, before := {}) -> Dictionary:
	var i := world.player(me)
	if not i or not i.standing():
		return {}
	var out := {}
	if world.phase == World.DAY:
		out = _day(world, i, learned, before)
	elif world.phase == World.NIGHT:
		out = _night(world, i, learned, before)
	return out


static func knows(learned: Dictionary, lesson: String) -> bool:
	return learned.get(lesson, 0) >= TAUGHT


static func _say(what: String, text: String, at: Vector2, key: String, urgent: bool, lesson: String) -> Dictionary:
	return {"what": what, "text": text, "at": at, "key": key, "urgent": urgent, "lesson": lesson}


## This line says not to shoot: whoever does drops the can.
static func _still(say: Dictionary) -> Dictionary:
	say.still = true
	return say


static func _paces(n: int) -> String:
	return "1 STEP" if n < 2 else "%d STEPS" % n


# --- the night ---

static func _night(world: World, i: Fighter, learned: Dictionary, before: Dictionary) -> Dictionary:
	var left := World.NIGHT_TIME - world.time
	var dark := not world.lit()
	var mine := Jobs.mine(world, i.id, Fighter.PETROL)
	var can := _can(world, i, before, left) if mine and not i.carrying else Vector3.ZERO
	var there := Vector2(can.x, can.y)
	var steps := maxi(1, roundi(Steps.between(i.pos, there))) if can else 0
	var trip := steps / Fighter.SPEED + Steps.between(there, Block.GENERATOR) / (Fighter.SPEED * Fighter.LOADED) + World.POUR if can else 0.0
	if i.crowding >= 3 and i.shove_wait <= 0.0 and not knows(learned, "shove"):
		return _say("shove", "RIGHT CLICK: SHOVE THEM OFF", i.pos, "RIGHT", true, "shove")
	if not world.power and world.fuel > 0.0:
		return _say("fix", "HOLD E HERE: START THE LIGHT", Block.GENERATOR, "E", true, "fix")
	if i.carrying and world.fuel < world.tank() - 1.0:
		if world.swarmed() or (world.fuel > world.tank() - 6.0 and i.pos.distance_to(Block.GENERATOR) < 4.0):
			return {}  # the job's own note says so, or it is pouring by itself
		return _still(_say("pour", "POUR IT IN. DON'T SHOOT NOW", Block.GENERATOR, "", dark or world.fuel < World.LOW or not knows(learned, "petrol"), "petrol"))
	if can and steps <= 3 and (dark or world.fuel < left - 1.0) and before.get("what", "") == "can":
		return _still(_say("can", "TAKE IT, AND DON'T SHOOT", there, "", before.urgent as bool, "petrol"))
	if dark and left < (trip if can else 12.0):
		return _say("run", "HOLD OUT: DAWN IN %d" % ceili(left), i.pos, "", true, "")
	if dark and can:
		return _say("can", "PETROL, %s: RUN" % _paces(steps), there, "", true, "petrol")
	var call_ := _calls(world, i, dark) if not mine and not i.carrying else {}
	if call_:
		return call_
	if dark and world.cans.is_empty() and world.players.size() < 2:
		return _say("run", "NO PETROL LEFT: KEEP MOVING", i.pos, "", true, "")
	var omen := world.omen()
	if omen >= 0.0 and world.power:
		return _say("omen", "LIGHTNING IN %d: BE AT THE GENERATOR" % ceili(omen), Block.GENERATOR, "", true, "")
	var worn := world.worn_near(i)
	if worn and worn.wall and worn.health < World.BOARDS_HEALTH * WEAK and i.crowding == 0 and not i.carrying:
		return _say("hammer", "THE WALL GIVES WAY. HOLD E: HAMMER", worn.at, "E", true, "hammer")
	if can and world.fuel < left - 1.0 and trip < left:
		if world.fuel < (trip + SPARE if not knows(learned, "petrol") else maxf(World.LOW, trip)):
			return _say("can", "THE LIGHT DIES. PETROL, %s" % _paces(steps), there, "", true, "petrol")
		if not knows(learned, "petrol") and trip < QUIET and world.time + trip < LAST and _around(world, there, 7.0) <= CROWD and _around(world, i.pos, 5.0) <= CROWD:
			return _say("can", _why(world, i) + "PETROL, %s" % _paces(steps), there, "", false, "petrol")
	if i.crowding >= 2 and i.shove_wait <= 0.0 and not knows(learned, "shove"):
		return _say("shove", "RIGHT CLICK: SHOVE THEM OFF", i.pos, "RIGHT", false, "shove")
	if not dark and i.pos.distance_to(Block.GENERATOR) > STRAYED and world.kind != Kinds.HERD and not knows(learned, "petrol"):
		return _say("back", "COME BACK INTO THE LIGHT", Block.GENERATOR + Vector2(0, 3), "", false, "petrol")
	if worn and worn.health < World.BOARDS_HEALTH * 0.8 and _around(world, i.pos, 4.0) == 0 and not knows(learned, "hammer"):
		return _say("hammer", "HOLD E: HAMMER IT UP AGAIN", worn.at, "E", false, "hammer")
	if not knows(learned, "shoot") and _around(world, i.pos, 10.0) > 0:
		return _say("shoot", "LEFT CLICK: SHOOT", i.pos + Vector2(0, 3.4), "LEFT", false, "shoot")
	return {}


## Why one can go for petrol now, said only when it is so.
static func _why(world: World, i: Fighter) -> String:
	if world.holding() > WEAK:
		return "THE WALL HOLDS: "
	return "QUIET NOW: " if _around(world, i.pos, LULL) <= CROWD and _around(world, Block.GENERATOR, LULL) <= CROWD else ""


## For whoever is NOISE while a friend sees to the petrol: a car that is ready, when it is dark or petrol is on its way.
static func _calls(world: World, i: Fighter, dark: bool) -> Dictionary:
	if world.quiet > 0 or not (dark or world.players.any(func(p: Fighter) -> bool: return p != i and p.carrying)):
		return {}
	for m in Jobs.marks(world, i.id):  # the nearest first
		if m[1] and m[2]:
			var steps := roundi(Steps.between(i.pos, m[0] as Vector2))
			return _say("car", "RIGHT CLICK THAT CAR: IT CALLS THEM" if steps <= 5 else "CALL THEM OFF: A CAR, %s" % _paces(steps), m[0] as Vector2, "RIGHT", dark, "")
	return {}


# --- the day ---

static func _day(world: World, i: Fighter, learned: Dictionary, before: Dictionary) -> Dictionary:
	var left := world.day_time - world.time
	var room := world.fuel < world.tank() - 1.0
	var trick := _trick(world, i, learned, left)
	if trick:
		return trick
	if i.carrying:
		if i.task == "spill":
			return {}
		return _say("pour", "BRING IT TO THE GENERATOR", Block.GENERATOR, "", false, "petrol") if room and not knows(learned, "petrol") else {}
	var shared := world.players.size() > 1
	var petrol := Jobs.mine(world, i.id, Fighter.PETROL)
	var can := Plan.can(world, i, before.at as Vector2 if before.get("what", "") == "can" else Vector2.ZERO) if room and petrol else Vector3.ZERO  # it glows in the street
	if can and not knows(learned, "petrol"):
		var there := Vector2(can.x, can.y)
		if there == world.strays.can and world.strays.guarded(world):
			return _say("car", "RIGHT CLICK THE CAR: THEY FOLLOW ITS ALARM", Noises.car_middle(world.strays.car), "RIGHT", false, "petrol")
		return _say("can", "PETROL, %s: WALK OVER IT" % _paces(roundi(Steps.between(i.pos, there))), there, "", false, "petrol")
	if shared and not petrol and not knows(learned, "wire") and not world.waiting:
		var car := _dead_car(world, i)
		if car >= 0:
			return _say("wire", "HOLD E AT THE CAR: WIRE ITS ALARM", Noises.car_middle(car), "E", false, "wire")
	if world.planks > 0 and not knows(learned, "build"):
		var gap := _gap(world, i.pos)
		if gap:
			var say := _say("build", "LEFT CLICK THERE: BOARDS IN THEIR WAY", gap[0] as Vector2, "LEFT", false, "build")
			say.turn = gap[1]
			return say
	if world.flow.busy and before.get("what", "") == "build":
		return before  # the chevrons are just looking for another way
	if not i.ready and not knows(learned, "bell") and (not room or (world.cans.is_empty() and world.fuel >= World.NIGHT_TIME / 3.0)):
		# only when nothing is left to fetch: while there is, the day is worth more than an early night
		return _say("bell", "%s. ENTER: %s" % ["ALL PETROL IS IN" if room else "TANK FULL", "READY FOR THE NIGHT" if shared else "START THE NIGHT"], Block.BELL, "ENTER", false, "bell")
	return {}


## From the second day on, once, where it lies on tonight's way: what the street did last night by accident, now on purpose.
static func _trick(world: World, i: Fighter, learned: Dictionary, left: float) -> Dictionary:
	if world.night < 2 or left < 16.0 or world.routes.is_empty():
		return {}
	var g := world.ground
	if i.carrying:
		if learned.get("fire", 0) > 0 or world.fuel < LIGHT_FIRST or i.task == "spill" or not _on_their_way(world, i.pos, 2.5) or i.pos.distance_to(Block.GENERATOR) < 7.0:
			return {}
		return _say("fire", ("FIRE KILLED %d: " % world.deeds.fire if world.deeds.fire > 0 else "") + "HOLD E, SPILL IT ACROSS THEIR WAY", i.pos + Vector2(0, 1.5), "E", false, "fire")
	if learned.get("water", 0) > 0:
		return {}
	var why := "CURRENT KILLED %d: " % world.deeds.current if world.deeds.current > 0 else ""
	for id in g.open:
		if not id in g.cracked and not g.wires(g.pool_of(PackedInt32Array([Block.cell_of(Block.HYDRANTS[id])]))):
			var lamp := lamp_by(g, id)
			if lamp >= 0 and i.pos.distance_to(Block.LAMPS[lamp]) < TRICK:
				return _say("lamp", "NOW A LAMP: SHOVE IT INTO THE WATER", Block.LAMPS[lamp], "RIGHT", false, "water")
	for id in Block.HYDRANTS.size():
		if not id in g.open and i.pos.distance_to(Block.HYDRANTS[id]) < TRICK and _on_their_way(world, Block.HYDRANTS[id], 4.0):
			return _say("water", why + ("OPEN THIS HYDRANT: LIGHTNING GOES INTO WATER" if world.kind == Kinds.STORM else "OPEN THIS HYDRANT, ON THEIR WAY"), Block.HYDRANTS[id], "RIGHT", false, "water")
	return {}


## The nearest lamp that would reach the water of that hydrant, or -1.
static func lamp_by(g: Ground, id: int) -> int:
	var best := -1
	var near := Ground.FLOODS + 1.0
	for lamp in Block.LAMPS.size():
		var far := Block.LAMPS[lamp].distance_to(Block.HYDRANTS[id])
		if far < near and not g.lamps.has(lamp):
			near = far
			best = lamp
	return best


static func _on_their_way(world: World, at: Vector2, near: float) -> bool:
	for way in world.routes:
		for spot in way:
			if spot.distance_squared_to(at) < near * near:
				return true
	return false


# --- what lies where ---

## The can worth going for at night: the nearest, and rather one with nobody around it. A little stays with the one named
## before. By day: Plan.can.
static func _can(world: World, i: Fighter, before: Dictionary, left: float) -> Vector3:
	var best := Vector3.ZERO
	var most := -INF
	for c in world.cans:
		var at := Vector2(c.x, c.y)
		var there := Steps.between(i.pos, at)
		if there / Fighter.SPEED + Steps.between(at, Block.GENERATOR) / (Fighter.SPEED * Fighter.LOADED) + World.POUR > left or Plan.taken(world, i, at):
			continue
		var worth := -there - 0.6 * _around(world, at, 5.0)
		if before.get("what", "") == "can" and at.distance_to(before.at as Vector2) < 0.5:
			worth += 5.0
		if worth > most:
			most = worth
			best = c
	return best


## The nearest empty outline.
static func _gap(world: World, from: Vector2) -> Array:
	var best := []
	var near := INF
	for spot in Plan.missing(world):
		if from.distance_to(spot[0] as Vector2) < near:
			near = from.distance_to(spot[0] as Vector2)
			best = spot
	return best


static func _dead_car(world: World, i: Fighter) -> int:
	var best := -1
	var near := INF
	for car in Block.CARS.size():
		var at := Noises.car_middle(car)
		if not car in world.noises.cars and at.distance_to(Block.GENERATOR) >= 11.0 and at.distance_to(i.pos) < near:
			near = at.distance_to(i.pos)
			best = car
	return best


static func _around(world: World, at: Vector2, far: float) -> int:
	var n := 0
	var h := world.horde
	for k in h.count:
		var dx := h.x[k] - at.x
		var dz := h.z[k] - at.y
		n += int(dx * dx + dz * dz < far * far)
	return n
