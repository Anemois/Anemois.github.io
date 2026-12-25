class_name Blaze
extends RefCounted
# Fire on the floor: dry brush that burns outward from where it was lit, and the coals that relics leave.
# A burning patch is only {patch, from, at}. Everything else follows from the clock, so guests need no more than that.

const SPREAD := 0.16
const BURNS := 3.0
# a tile glows this long before it hurts
const GRACE := 0.4
const WOUND := 3
const EVERY := 0.4


static func light(world: World, p: Vector2, reach: float) -> void:
	if world.mirror or world.dungeon.patches.is_empty():
		return
	for i in world.dungeon.patches.size():
		if world.blazes.any(func(one: Dictionary) -> bool: return one.patch == i):
			continue
		for tile: int in world.dungeon.patches[i]:
			if Dungeon.middle(tile).distance_to(p) < reach + 26.0:
				world.blazes.append({"patch": i, "from": tile, "at": world.time, "done": false})
				world.emit("ignite", Dungeon.middle(tile))
				break


static func step(world: World) -> void:
	world.hot.clear()
	for one in world.blazes:
		if one.done:
			continue
		var left := false
		var from := Dungeon.middle(one.from)
		for tile: int in world.dungeon.patches[one.patch]:
			var age: float = world.time - one.at - from.distance_to(Dungeon.middle(tile)) / Dungeon.TILE * SPREAD
			if age >= BURNS:
				world.dungeon.soil[tile] = Dungeon.ASH
				continue
			left = true
			if age >= 0.0:
				world.hot[tile] = age
		one.done = not left
	for hero in world.here:
		var age: float = world.hot.get(Dungeon.index(hero.pos), 0.0)
		if age > GRACE and hero.dash_t <= 0.0:
			hero.hurt(world, 1, -hero.vel.normalized(), "fire")
	_coals(world)
	if world.mirror:
		return
	world.by_fire = true
	for foe in world.foes:
		foe.scald = maxf(0.0, foe.scald - World.DT)
		if foe.scald > 0.0 or foe.hp <= 0 or not foe.awake:
			continue
		var bite := WOUND
		var burns: bool = world.hot.get(Dungeon.index(foe.pos), 0.0) > GRACE and foe.kind != "bell"
		var by := world.flame.holder
		for coal in world.coals:
			if coal.burn and coal.left <= coal.get("wait", INF) and coal.pos.distance_to(foe.pos) < wide(coal) + foe.radius:
				if not burns:
					bite = coal.get("bite", WOUND)
				burns = true
				by = coal.by
		if burns and (foe.kind != "warden" and foe.kind != "glare" or not world.is_lit(foe.pos)):
			foe.scald = EVERY
			foe.hurt(world, bite, Vector2.from_angle(foe.face + PI), 30.0, by)
	world.by_fire = false


# How far a coal burns. A deep pool of pitch creeps outward.
static func wide(coal: Dictionary) -> float:
	return coal.get("wide", 24.0) * (1.0 + 0.8 * (1.0 - coal.left / coal.full) if coal.get("creeps", false) else 1.0)


static func _coals(world: World) -> void:
	for coal in world.coals:
		coal.left -= World.DT
	world.coals = world.coals.filter(func(coal: Dictionary) -> bool: return coal.left > 0.0)


# burn: hurts enemies on it. reach: how far it lights the floor.
static func lay(world: World, p: Vector2, seconds: float, reach: float, burn: bool, by: int) -> void:
	world.coals.append({"pos": p, "left": seconds, "full": seconds, "reach": reach, "burn": burn, "by": by})
	if burn:
		light(world, p, 0.0)


# The Comet Heel's trail, along a dash.
static func trail(world: World, p: Vector2, angle: float, by: int) -> void:
	for i in 6:
		var q := p + Vector2.from_angle(angle) * (12.0 + i * 24.0)
		if world.dungeon.is_solid(q):
			return
		lay(world, q, 2.8, 60.0, true, by)


static func lights(world: World, p: Vector2) -> bool:
	for tile: int in world.hot:
		if Dungeon.middle(tile).distance_squared_to(p) < 11000.0:
			return true
	for coal in world.coals:
		if coal.pos.distance_to(p) < coal.reach:
			return true
	for candle in world.candles:
		if candle.left > 0.0 and candle.pos.distance_to(p) < 84.0:
			return true
	return false
