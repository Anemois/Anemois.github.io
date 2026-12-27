class_name Husk
extends Foe
# Runs in the dark. In the light it covers its eyes and shuffles, unless others push it on. Into the light of a burning brazier
# it follows nobody.

# with two more at its shoulders it dares the light
const DARING := 134.0
const SHOULDER := 84.0
const RUN := 190.0
# They take turns: so many swing at once on each floor, one more for each friend, and so long after the last blow. The others
# wait at arm's length, where each can be seen.
const TURNS := [1, 2, 3]
const BREATH := [0.8, 0.3, 0.0]
const WAIT := 112.0
# around somebody who stands in the dark they hold back less: one more at a time, and this much of the breath
const BOLD := 1
const BOLD_BREATH := 0.25
# while its prey is in there it keeps to its own dark: so far from them, and so far from the way out, so that nobody can be struck
# from inside or pinned on the step
const CLEAR := 172.0
const DOORSTEP := 150.0
# how long the arm goes back, on each floor, and at least so long in the light
const WINDUP := [0.75, 0.5, 0.38]
const WINDUP_LIT := 0.52


func _init() -> void:
	kind = "husk"
	hp = 14
	max_hp = 14


func mind(world: World, dt: float) -> void:
	var prey := _prey(world)
	if prey == null:
		Fallen.loom(world, self, dt)
		return
	if sheltered(world, prey) and state in ["chase", "windup"]:
		_keep_out(world, prey, dt)
		return
	var gap := pos.distance_to(prey.pos)
	match state:
		"chase":
			var speed := _shuffle(world, prey) if lit else RUN
			if gap < WAIT + 24.0 and world.dungeon.clear_way(pos, prey.pos) and not _my_turn(world, prey, gap):
				_wait(world, prey, speed, dt)
				return
			walk(world, prey.pos, speed if gap > 44.0 else 0.0, dt)
			if gap < 56.0 and t > 0.0 and world.time - world.clawed >= of_floor(world, BREATH) * (1.0 if prey.lit else BOLD_BREATH):
				strike = (prey.pos - pos).angle()
				face = strike
				go("windup")
				world.emit("telegraph", pos, {"kind": kind})
		"windup":
			if t > windup(world):
				push = Vector2.from_angle(strike) * 260.0
				go("strike")
				world.clawed = world.time
				world.emit("claw", pos, {"angle": strike})
		"strike":
			blow(world)
			if t > 0.5:
				go("chase")
		"reel":
			if t > 0.38:
				go("chase")


# Is this hero in the light of a brazier that is not this husk's own?
func sheltered(world: World, hero: Hero) -> bool:
	var where := world.dungeon.room_at(hero.pos)
	return where != null and where.lit and not world.dungeon.rooms[room].lit


# Somebody out here comes before anybody in there.
func _prey(world: World) -> Hero:
	var prey := Bond.prey(world, pos)
	if prey == null or not sheltered(world, prey):
		return prey
	for hero in world.here:
		if not hero.down and not sheltered(world, hero) and (sheltered(world, prey) or hero.pos.distance_to(pos) < prey.pos.distance_to(pos)):
			prey = hero
	return prey


# Back into its own dark, and from there it only looks.
func _keep_out(world: World, prey: Hero, dt: float) -> void:
	if state != "chase":
		go("chase")
	var own := world.dungeon.rooms[room]
	face = pos.angle_to_point(prey.pos)
	var seen := world.dungeon.clear_line(pos, prey.pos)
	var short := maxf(CLEAR - pos.distance_to(prey.pos) if seen else 0.0, DOORSTEP - own.from_entry(pos))
	if world.dungeon.room_at(pos) == own and short <= 0.0:
		return
	# inward, each to a place of its own
	var door := own.entry
	for one in own.entries:
		door = one if one.distance_to(prey.pos) < door.distance_to(prey.pos) else door
	var goal := door + door.direction_to(own.center()).rotated((id % 5 - 2) * 0.34) * (DOORSTEP + 40.0 + 14.0 * (id % 4))
	if world.dungeon.is_solid(goal) or world.dungeon.room_at(goal) != own:
		goal = own.center()
	walk(world, goal, RUN, dt)
	face = pos.angle_to_point(prey.pos)


static func of_floor(world: World, list: Array) -> float:
	return list[mini(world.depth, World.LAST_DEPTH) - 1]


# How long its arm is back before the blow.
func windup(world: World) -> float:
	var time := of_floor(world, WINDUP)
	return maxf(time, WINDUP_LIT) if lit and not daring(world) else time


# May it step in now? Those that are nearest go first.
func _my_turn(world: World, prey: Hero, gap: float) -> bool:
	var before := 0
	for other in world.foes:
		if other == self or other.kind != kind or other.hp <= 0 or not other.awake:
			continue
		if other.state == "windup" or other.state == "strike" and other.t < 0.3:
			before += 1
		elif other.state == "chase":
			var theirs := other.pos.distance_to(prey.pos)
			before += int((theirs < gap or theirs == gap and other.id < id) and world.dungeon.clear_way(other.pos, prey.pos))
	return before < int(of_floor(world, TURNS)) + world.here.size() - 1 + (0 if prey.lit else BOLD)


# Round the prey at arm's length, away from the shoulders of the others.
func _wait(world: World, prey: Hero, speed: float, dt: float) -> void:
	var angle := (pos - prey.pos).angle()
	var side := 1.0 if id % 2 == 0 else -1.0
	for other in world.foes:
		if other != self and other.kind == kind and other.hp > 0 and other.pos.distance_to(pos) < 64.0:
			side = signf(angle_difference((other.pos - prey.pos).angle(), angle) + 0.001 * (id - other.id))
	walk(world, prey.pos + Vector2.from_angle(angle + side * 0.45) * WAIT, minf(speed, 105.0), dt)
	face = pos.angle_to_point(prey.pos)


# In a party they push through the light to get at whoever carries it.
func _shuffle(world: World, prey: Hero) -> float:
	if Bond.party(world) and Bond.bearer(world) == prey:
		return Bond.EAGER
	return DARING if daring(world) else 62.0


func daring(world: World) -> bool:
	var beside := 0
	for other in world.foes:
		beside += int(other != self and other.kind == kind and other.hp > 0 and other.pos.distance_squared_to(pos) < SHOULDER * SHOULDER)
	return beside >= 2


# They hold each other up: a quick blow hardly moves one, a heavy one or a burst throws them apart.
func wound(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy: bool) -> void:
	super(world, damage, dir, shove * (0.25 if not heavy and daring(world) else 1.0), by, heavy)


func blow(world: World) -> void:
	if state == "strike" and t < 0.12:
		world.claw(self, 62.0, 1.0, 1)
