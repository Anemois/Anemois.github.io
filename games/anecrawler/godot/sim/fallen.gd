class_name Fallen
extends RefCounted
# What somebody on the floor can still do: crawl, and catch whoever stands too near by the ankle. That foe stands still for a
# moment, so that a friend can hit it, and a kill from down here is a gulp for the flame. How a party lifts its fallen is in
# bond.gd; alone it is here.

# how long a caught foe stands still, and how much harder others hit it meanwhile
const HOLD := 1.5
const EASY := 1.5
const REACH := 70.0
const WOUND := 5
const REST := 0.55
# what each grip costs of the ring around whoever has a friend to wait for
const GRIP := 0.05
# what a kill from the floor adds to the ember. It also lights a flame that is out.
const SPARK := 16.0
# alone: how fast one crawls, seconds until the dark has them, and how much less each time
const CRAWL := 80.0
const RING := 9.0
const SHORTER := 1.0
const SHORTEST := 5.0
const RISE := 1.1
# when no foe is left near, embers are enough
const EMBERS := 10.0
const BOWL := 120.0
# when nobody of a party stands any more, so long after the last fell
const LAST := 5.0
# even an ember lifts whoever lies this near it
const WARMTH := 105.0


# One step of lying on the floor, on the fallen hero's own screen.
static func act(world: World, hero: Hero, pad: Pad, dt: float) -> void:
	hero.grip_t = maxf(0.0, hero.grip_t - dt)
	if hero.swing > 0:
		hero.swing_t += dt
		if hero.swing_t >= hero.shape()[1]:
			hero.swing = 0
	hero.vel = Vector2.ZERO
	if Bond.party(world):
		Bond.crawl(world, hero, pad, dt)
	elif hero.down_t > 0.5:
		hero.vel = pad.move.limit_length(1.0) * CRAWL
		if pad.move != Vector2.ZERO:
			hero.aim = pad.move.angle()
	if (hero.want_strike > 0.0 or hero.held & Pad.STRIKE) and hero.grip_t <= 0.0 and hero.down_t > 0.5:
		_grab(world, hero, pad.aim)


static func _grab(world: World, hero: Hero, aim: Vector2) -> void:
	hero.want_strike = 0.0
	hero.grip_t = REST
	var foe := ankle(world, hero, aim)
	hero.aim = (aim if foe == null else foe.pos).angle_to_point(hero.pos) + PI
	hero.swing = 1
	hero.swing_t = 0.0
	hero.swing_dir = hero.aim
	hero.swing_side = -hero.swing_side
	world.emit("swing", hero.pos, {"id": hero.id, "kind": 1})
	if foe != null:
		foe.hurt(world, WOUND, hero.pos.direction_to(foe.pos), 0.0, hero.id)


# The foe whose ankle is in reach, the one nearest to the pointer. null: none.
static func ankle(world: World, hero: Hero, aim: Vector2) -> Foe:
	var best: Foe = null
	for foe in world.foes:
		if foe.hp <= 0 or foe.pos.distance_to(hero.pos) > REACH + foe.radius or not world.dungeon.clear_line(hero.pos, foe.pos):
			continue
		if best == null or foe.pos.distance_to(aim) < best.pos.distance_to(aim):
			best = foe
	return best


# It hangs on to a foe that it has just hurt. The host's world only.
static func hold(world: World, foe: Foe) -> void:
	var hero := world.heroes[foe.struck]
	if world.bosses.has(foe) or foe.weight < 0.5:
		return
	foe.go("held")
	if Bond.party(world):
		hero.chill += GRIP
	world.emit("held", foe.pos, {"foe": foe.id, "id": hero.id})


# Felled from the floor. When nobody stands any more the flame comes to that ember, wherever it lies, and a party has its
# mercy once again.
static func fed(world: World, foe: Foe) -> void:
	var flame := world.flame
	var hero := world.heroes[foe.struck]
	if flame.burning:
		flame.feed(world, SPARK, foe.pos)
	else:
		flame.light(world, SPARK + foe.ember)
	if not world.here.any(func(one: Hero) -> bool: return not one.down):
		world.mercy = true
		if flame.state == Flame.LYING and not (hero.pos.distance_to(flame.pos) < reach(flame) and world.dungeon.clear_line(flame.pos, hero.pos)):
			call_flame(world, hero)
	world.emit("spark", foe.pos, {"id": foe.struck})


static func call_flame(world: World, hero: Hero) -> void:
	var flame := world.flame
	flame.state = Flame.FLYING
	flame.cast = true
	flame.lock = -1
	flame.nest = false
	flame.thief = -1
	flame.to = world.dungeon.slide(hero.pos, Vector2(16, 8), 6.0)
	# a throw ends at a wall, so it comes out of the last one on the way
	var way := flame.to.direction_to(flame.pos)
	var far := 0.0
	while far < flame.to.distance_to(flame.pos) and not world.dungeon.is_wall(flame.to + way * (far + 12.0)):
		far += 12.0
	flame.from = flame.to + way * far
	flame.pos = flame.from
	flame.flight = 0.55
	flame.t = 0.0
	world.emit("called", flame.pos, {"id": hero.id})


# ---- Alone ----

# The last one here lies on the floor. True while there is still hope.
static func step(world: World) -> bool:
	var hero := world.here[0]
	if not hero.down:
		return true
	if lifts(world, hero):
		hero.rise += World.DT / RISE
		if hero.rise >= 1.0:
			var flame := world.flame
			if not by_bowl(world, hero):
				flame.fuel -= price(world, hero)
			hero.stand(world)
			if flame.state == Flame.LYING and flame.thief < 0 and not flame.nest and hero.pos.distance_to(flame.pos) < Flame.SMALL:
				flame.take(world, hero)
			world.burst(hero.pos, World.RISE_REACH, World.RISE_WOUND, World.RISE_SHOVE, hero.id)
		return true
	hero.rise = 0.0
	if world.flame.state == Flame.FLYING or world.quiet:
		return true
	hero.chill += World.DT / ring(hero)
	return hero.chill < 1.0


# Seconds in the dark, fewer with every fall of this run.
static func ring(hero: Hero) -> float:
	return maxf(SHORTEST, RING - SHORTER * (hero.falls - 1))


static func lifts(world: World, hero: Hero) -> bool:
	var flame := world.flame
	return by_bowl(world, hero) or strong(world, hero) and flame.state != Flame.FLYING \
		and hero.pos.distance_to(flame.pos) < reach(flame) and world.dungeon.clear_line(flame.pos, hero.pos)


# How far from the flame it can still lift somebody.
static func reach(flame: Flame) -> float:
	return maxf(WARMTH, flame.radius())


# Has the flame enough in it to lift them, wherever it is?
static func strong(world: World, hero: Hero) -> bool:
	return world.flame.burning and world.flame.fuel >= price(world, hero)


# Can they crawl into its light before the ring runs out?
static func near_enough(world: World, hero: Hero) -> bool:
	var flame := world.flame
	var far := hero.pos.distance_to(flame.pos) - reach(flame) * 0.85
	return Rift.between(world, hero.pos, flame.pos) == null and far < CRAWL * ring(hero) * (1.0 - hero.chill)


static func price(world: World, hero: Hero) -> float:
	return Flame.REVIVE if foe_near(world, hero) != null else EMBERS


static func by_bowl(world: World, hero: Hero) -> bool:
	var room := world.dungeon.room_at(hero.pos)
	return room != null and room.lit and hero.pos.distance_to(room.brazier) < BOWL


# The nearest that is awake and in this room.
static func foe_near(world: World, hero: Hero) -> Foe:
	var room := world.dungeon.room_at(hero.pos)
	var best: Foe = null
	for foe in world.foes:
		if foe.hp <= 0 or not foe.awake or foe.pos.distance_to(hero.pos) > 420.0 and (room == null or foe.room != room.id):
			continue
		if best == null or foe.pos.distance_to(hero.pos) < best.pos.distance_to(hero.pos):
			best = foe
	return best


# With nobody left on their feet they come and stand over whoever lies there, slowly.
static func loom(world: World, foe: Foe, dt: float) -> void:
	if foe.state != "chase":
		foe.go("chase")
	var under: Hero = null
	for hero in world.here:
		if hero.down and (under == null or hero.pos.distance_to(foe.pos) < under.pos.distance_to(foe.pos)):
			under = hero
	if under == null:
		return
	# each at a side of its own
	var goal := under.pos + Vector2.from_angle(foe.id * 2.4) * 46.0
	if world.dungeon.is_solid(goal):
		goal = under.pos
	if foe.pos.distance_to(goal) > 10.0 and (goal != under.pos or foe.pos.distance_to(goal) > 46.0):
		foe.walk(world, goal, 84.0, dt)
	foe.face = foe.pos.angle_to_point(under.pos)
