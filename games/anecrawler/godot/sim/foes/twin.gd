class_name Twin
extends Foe
# Half of a pair of bosses. Dusk is smoke in the dark and can be hurt only in light. Glare is a mirror in light and can be
# hurt only in the dark. Each keeps to the side where it is safe, now and then they trade places, and who is left rages.

const REACH := 98.0
const SWAP_TIME := 0.95

var speed := 1.0
var alone := false
var swap := 9.0
var side := 1.0
var wait := 2.0
var spot := Vector2.ZERO


func _init(which: String) -> void:
	kind = which
	radius = 22.0
	weight = 0.12
	ember = 45.0
	scale_to(1)


func scale_to(depth: int) -> void:
	max_hp = 54 + 27 * (depth - 1)
	speed = 0.94 + 0.05 * depth
	hp = max_hp


func open() -> bool:
	return lit == (kind == "dusk")


func minds_cold() -> bool:
	return kind == "dusk"


func _other(world: World) -> Twin:
	for foe in world.bosses:
		if foe != self and foe.hp > 0:
			return foe as Twin
	return null


func mind(world: World, dt: float) -> void:
	var prey := Bond.prey(world, pos)
	if prey == null:
		return
	var twin := _other(world)
	if twin == null and not alone:
		alone = true
		speed += 0.18
		go("chase")
		t = -1.0
		world.emit("call", pos)
	swap -= dt
	if state == "chase":
		if kind == "glare" and twin != null and swap <= 0.0 and twin.state == "chase":
			swap = 11.0
			go("swap")
			twin.go("swap")
			world.emit("telegraph", pos, {"kind": kind})
			return
	if kind == "dusk":
		_dusk(world, prey, dt)
	else:
		_glare(world, prey, dt)
	if state == "swap" and t >= SWAP_TIME and kind == "glare":
		go("chase")
		t = -0.6
		if twin != null and twin.state == "swap":
			var here := pos
			pos = twin.pos
			twin.pos = here
			twin.go("chase")
			twin.t = -0.6
			world.emit("swap", pos)
			world.emit("swap", here)


func _trading(world: World) -> bool:
	var twin := _other(world)
	return twin != null and twin.swap <= 0.0


func _dusk(world: World, prey: Hero, dt: float) -> void:
	match state:
		"chase":
			var flame := world.flame
			var hub := flame.pos if flame.burning else prey.pos
			var ring := (flame.radius() if flame.burning else 150.0) + 34.0
			var angle := (pos - hub).angle() + side * 0.45
			var goal := hub + Vector2.from_angle(angle) * ring
			if world.dungeon.is_solid(goal):
				side = -side if fmod(t, 1.0) < dt else side
				goal = world.dungeon.toward(pos, prey.pos)
			walk(world, goal, 165.0 * speed, dt)
			face = (prey.pos - pos).angle()
			if t > wait and not _trading(world) and pos.distance_to(prey.pos) < 460.0 and world.dungeon.clear_line(pos, prey.pos):
				go("windup")
				strike = face
				world.emit("telegraph", pos, {"kind": kind})
		"windup":
			if t < 0.5:
				strike = (prey.pos - pos).angle()
			face = strike
			if t > 0.78 / speed:
				go("strike")
				world.emit("lunge", pos, {"angle": strike})
		"strike":
			vel = Vector2.from_angle(strike) * 640.0
			blow(world)
			if t > 0.62 or world.dungeon.is_solid(pos + vel.normalized() * 34.0):
				go("spent")
		"spent":
			if t > (1.7 if not alone else 1.3):
				wait = 0.5 if alone and wait > 1.0 else 1.6
				side = -side
				go("chase")


func _glare(world: World, prey: Hero, dt: float) -> void:
	var flame := world.flame
	match state:
		"chase":
			var goal := prey.pos
			# it goes where the light is
			if flame.burning and flame.state == Flame.LYING and prey.pos.distance_to(pos) > 130.0:
				goal = flame.pos + flame.pos.direction_to(pos) * 64.0
			if pos.distance_to(goal) > 8.0:
				walk(world, goal, (104.0 if lit else 82.0) * speed, dt)
			if pos.distance_to(prey.pos) < 104.0 and t > 0.4 and (swap > 0.0 or alone):
				strike = (prey.pos - pos).angle()
				face = strike
				spot = pos + Vector2.from_angle(strike) * 58.0
				go("windup")
				world.emit("telegraph", pos, {"kind": kind})
		"windup":
			if t > 0.95 / speed:
				go("strike")
				world.emit("slam", spot)
				blow(world)
				if alone:
					world.ring(spot, strike + PI, 0.7)
		"strike":
			blow(world)
			if t > 1.35:
				go("chase")


func step(world: World, dt: float) -> void:
	super(world, dt)
	pos = home(world, pos)


func wound(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy: bool) -> void:
	var before := hp
	super(world, damage, dir, shove, by, heavy)
	bleed(world, before, 8.0)


func blow(world: World) -> void:
	if state != "strike":
		return
	if kind == "dusk":
		world.claw(self, 34.0, 3.2, 1)
	elif t < 0.05:
		for hero in world.here:
			if hero.pos.distance_to(spot) < REACH:
				hero.hurt(world, 1, spot.direction_to(hero.pos), kind)


func extra() -> Array:
	return [roundi(spot.x), roundi(spot.y), int(alone)]


func set_extra(row: Array) -> void:
	spot = Vector2(row[0], row[1])
	alone = row[2] > 0


func wake_alone(world: World) -> void:
	super(world)
	speed = 0.94 + 0.05 * world.depth + (0.18 if alone else 0.0)


func can_stagger() -> bool:
	return false


func hurt(world: World, damage: int, dir: Vector2, shove: float, by: int, heavy := false) -> bool:
	if world.is_lit(pos) != (kind == "dusk"):
		world.emit("smoke" if kind == "dusk" else "clang", pos, {"angle": dir.angle()})
		return false
	return super(world, damage, dir, shove, by, heavy)
