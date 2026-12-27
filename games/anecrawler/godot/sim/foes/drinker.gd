class_name Drinker
extends Foe
# The boss. Smoke in the dark, a shell in the light, and thirsty: while it drinks the flame its heart lies open.

var depth := 1
var thirst := 5.0
var cold := 7.0
var drunk := 0.0
var wounds := 0
var spawned := 0
var last := ""
var speed := 1.0


func _init() -> void:
	kind = "drinker"
	radius = 32.0
	weight = 0.05
	ember = 60.0


func scale_to(floor_depth: int) -> void:
	depth = floor_depth
	max_hp = 150 + 65 * (depth - 1)
	hp = max_hp
	speed = 1.0 + 0.12 * (depth - 1)


func step(world: World, dt: float) -> void:
	super(world, dt)
	pos = home(world, pos)


func open() -> bool:
	return state == "drink" or state == "reel"


# The fire in its heart, while the ribs stand open.
func shines() -> float:
	return 150.0 if open() and hp > 0 else 0.0


func mind(world: World, dt: float) -> void:
	_act(world, dt)
	_step_off(world.flame)


func _act(world: World, dt: float) -> void:
	var prey := Bond.prey(world, pos)
	if prey == null:
		return
	var flame := world.flame
	var gap := pos.distance_to(prey.pos)
	thirst -= dt
	cold -= dt
	match state:
		"chase":
			if t < 1.1 and last == "":
				face = (prey.pos - pos).angle()
				return
			_choose(world, prey, gap, dt)
		"seek":
			walk(world, flame.pos, 190.0 * speed, dt)
			if not _can_drink(flame) or t > 3.0:
				go("chase")
			elif pos.distance_to(flame.pos) < 84.0:
				go("drink")
				drunk = 0.0
				wounds = 0
				world.emit("drink", pos)
		"drink":
			face = (flame.pos - pos).angle()
			if not _can_drink(flame) or pos.distance_to(flame.pos) > 130.0:
				_after(world, 0.6)
				return
			flame.hurt(world, 8.0 * dt)
			drunk += 8.0 * dt
			if wounds >= max_hp * 0.2:
				flame.feed(world, drunk * 0.7, pos)
				go("reel")
				world.emit("break", pos)
			elif t > 3.4:
				_ring(world)
		"reel":
			if t > 2.0:
				_after(world, 0.1)
		"windup":
			if t > 0.68 / speed:
				go("strike")
				world.emit("sweep", pos, {"angle": strike})
		"strike":
			blow(world)
			if t > 0.7 / speed:
				_after(world, 0.0)
		"aim":
			if t < 0.45:
				strike = (prey.pos - pos).angle()
			face = strike
			if t > 0.75 / speed:
				go("charge")
				world.emit("charge", pos, {"angle": strike})
		"charge":
			vel = Vector2.from_angle(strike) * 620.0
			blow(world)
			if t > 0.08 and _blocked(world):
				world.emit("crash", pos)
				wounds = 0
				go("reel")
				t = 0.6
			elif t > 0.75:
				_after(world, 0.3)
		"gather":
			if t > 0.85:
				_ring(world)
		"rest":
			if t > 0.0:
				go("chase")


# Never stands on the lying flame, or nobody would see it.
func _step_off(flame: Flame) -> void:
	if flame.state == Flame.LYING and state != "charge" and pos.distance_to(flame.pos) < 78.0:
		vel += (flame.pos.direction_to(pos) if pos.distance_to(flame.pos) > 1.0 else Vector2.UP) * 130.0


func _can_drink(flame: Flame) -> bool:
	return flame.burning and flame.state == Flame.LYING


func _choose(world: World, prey: Hero, gap: float, dt: float) -> void:
	if spawned < depth and hp < max_hp * (0.66 - 0.3 * spawned) and depth > 1:
		spawned += 1
		for i in 2:
			world.spawn("snuffer", pos + Vector2(40 - 80 * i, 10), room).awake = true
		world.emit("call", pos)
	if thirst <= 0.0 and _can_drink(world.flame) and pos.distance_to(world.flame.pos) < 420.0:
		thirst = 4.5
		last = "drink"
		go("seek")
	elif cold <= 0.0 and gap < 300.0:
		cold = 9.0 - depth
		last = "ring"
		go("gather")
		world.emit("telegraph", pos, {"kind": kind})
	elif gap > 190.0 and gap < 460.0 and last != "charge" and world.dungeon.clear_line(pos, prey.pos):
		last = "charge"
		strike = (prey.pos - pos).angle()
		go("aim")
		world.emit("telegraph", pos, {"kind": kind})
	elif gap < 118.0:
		last = "sweep"
		strike = (prey.pos - pos).angle()
		face = strike
		go("windup")
		world.emit("telegraph", pos, {"kind": kind})
	else:
		walk(world, prey.pos, (112.0 if lit else 150.0) * speed, dt)


func _after(_world: World, pause: float) -> void:
	go("rest")
	t = -pause - 0.35


func _ring(world: World) -> void:
	world.ring(pos)
	_after(world, 0.5)


func _blocked(world: World) -> bool:
	var ahead := pos + Vector2.from_angle(strike) * (radius + 10.0)
	if world.dungeon.is_solid(ahead):
		return true
	for pillar in world.dungeon.pillars:
		if pillar.distance_to(pos) < radius + Dungeon.PILLAR + 6.0:
			return true
	return false


func can_stagger() -> bool:
	return false


func blow(world: World) -> void:
	if state == "strike" and t < 0.14:
		world.claw(self, 142.0, 1.25, 1)
	elif state == "charge":
		world.claw(self, 44.0, 3.2, 1)


func wake_alone(world: World) -> void:
	super(world)
	depth = world.depth
	speed = 1.0 + 0.12 * (depth - 1)
	last = "rest"
	while spawned < depth and hp < max_hp * (0.66 - 0.3 * spawned):
		spawned += 1


func wound(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy: bool) -> void:
	var before := hp
	wounds += damage
	super(world, damage, dir, shove, by, heavy)
	bleed(world, before, 7.0)


func hurt(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy := false) -> bool:
	if not world.is_lit(pos):
		world.emit("smoke", pos, {"angle": dir.angle()})
		return false
	if not open():
		world.emit("clang", pos, {"angle": dir.angle()})
	return super(world, damage if open() else maxi(1, damage / 3), dir, shove, by, heavy)
