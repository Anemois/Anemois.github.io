class_name Bond
extends RefCounted
# What two heroes can do for each other: throw the flame so that it is caught, lift the fallen, call for the light.
# With only one hero here none of this happens.

# how near a friend the aim has to be, and how far from them a throw may pass that is aimed beyond them
const NEAR := 90.0
const NEAR_FALLEN := 120.0
const PASSING := 34.0
const REACH := 520.0
# the flame has to be in the same hands for so many seconds of fighting until it longs for others. Then a catch bursts and
# feeds it, mends its wick, and gives both a life back; before that it is only a catch.
const RIPE := 9.0
# how much longer it bears the same hands before it burns down its wick in them, and seconds for each piece
const PATIENCE := 5.0
const FRET := 3.0
const GULP := 14.0
const CATCH_REACH := 135.0
const CATCH_WOUND := 5
const CATCH_SHOVE := 430.0
# the thrown flame's own burn on the way to a friend
const CROSS_WOUND := 9
const CROSS_WEAK := 4
const HOT_TIME := 3.0
# nothing hurts whoever has just caught it
const CATCH_SAFE := 0.5
const CRAWL := 45.0
# how fast a husk shuffles through the light when it is after a friend's bearer; alone 62
const EAGER := 132.0
# seconds in the dark until the cold takes a life, and the fewest it leaves
const RING := 18.0
const LEAST := 2
const HAND_REACH := 70.0
const HAND_TIME := 1.4
# the burst around someone who catches the flame lying down
const SAVED_REACH := 210.0
const SAVED_WOUND := 6
const CALL_REST := 1.0
const CALL_TIME := 1.5
# another hero has to be this much closer than the bearer to be hunted instead
const CLOSER := 0.6


static func party(world: World) -> bool:
	return world.here.size() > 1


static func bearer(world: World) -> Hero:
	var flame := world.flame
	var hero := world.heroes[flame.holder]
	return hero if flame.state in [Flame.HELD, Flame.ORBIT] and not hero.down and not hero.gone else null


static func can_lift(world: World) -> bool:
	return world.flame.burning and world.flame.fuel >= Flame.REVIVE


static func ripe(world: World, hero: Hero) -> bool:
	var flame := world.flame
	return flame.burning and (flame.yearn >= RIPE or hero.relics.has(Relics.CATCH))


# While something fights them, the flame tires of hands that keep it. Alone it never does.
static func long_for(world: World, dt: float) -> void:
	var flame := world.flame
	if world.mirror or world.quiet or not flame.burning or not party(world):
		return
	if not world.foes.any(func(foe: Foe) -> bool: return foe.awake and foe.hp > 0 and foe.pos.distance_squared_to(flame.pos) < 520.0 * 520.0):
		return
	var was := flame.yearn
	flame.yearn += dt
	if was < RIPE and flame.yearn >= RIPE:
		world.emit("yearn", flame.pos, {"id": flame.holder})
	elif flame.yearn > RIPE and not _wanted(world):
		# nobody there to take it: it waits
		flame.yearn = was
	elif flame.yearn >= RIPE + PATIENCE:
		flame.yearn -= FRET
		Wick.blacken(world, Wick.PIECE, "hands")
	if was < RIPE + PATIENCE - FRET and flame.yearn >= RIPE + PATIENCE - FRET:
		world.emit("fret", flame.pos, {"id": flame.holder})


# Is there somebody up who could take it now? A boss it fears more than any hands.
static func _wanted(world: World) -> bool:
	var flame := world.flame
	var room := world.dungeon.room_at(flame.pos)
	if room == null or room.lit or room.kind == "boss":
		return false
	return world.here.any(func(hero: Hero) -> bool: return hero.id != flame.holder and not hero.down and hero.pos.distance_to(flame.pos) < REACH and world.dungeon.clear_line(hero.pos, flame.pos))


# 0 until its patience begins to run out, 1 when the next piece of the wick goes.
static func frets(flame: Flame) -> float:
	return clampf((flame.yearn - RIPE - PATIENCE + FRET) / FRET, 0.0, 1.0)


# ---- The pass ----

# The friend a throw at this point is meant for, or null for a throw at the floor.
static func target(world: World, hero: Hero, aim: Vector2) -> Hero:
	if not party(world):
		return null
	var best: Hero = null
	var least := INF
	var way := aim - hero.pos
	for friend in world.here:
		if friend == hero or friend.down and not can_lift(world):
			continue
		var to := friend.pos - hero.pos
		if to.length() > REACH or not world.dungeon.clear_line(hero.pos, friend.pos):
			continue
		var gap := aim.distance_to(friend.pos)
		var far := to.dot(way.normalized())
		# aimed at them, or beyond them and past them
		var past := far > 40.0 and way.length() >= far and absf(to.cross(way.normalized())) < PASSING
		if gap > (NEAR_FALLEN if friend.down else NEAR) and not past:
			continue
		if not friend.down and _meant_for_else(world, aim, gap):
			continue
		if gap < least:
			least = gap
			best = friend
	return best


# The pointer is on an enemy, an unlit candle or a waiting bowl, and not as much on the friend.
static func _meant_for_else(world: World, aim: Vector2, gap: float) -> bool:
	if gap < 26.0:
		return false
	for foe in world.foes:
		var off := foe.pos.distance_to(aim)
		if foe.hp > 0 and foe.awake and off < foe.radius + 16.0 and off < gap:
			return true
	for candle in world.candles:
		if candle.left <= 0.0 and candle.pos.distance_to(aim) < minf(gap, 36.0) and not world.dungeon.rooms[candle.room].lit:
			return true
	var room := world.dungeon.room_at(aim)
	return room != null and room.task == Tasks.VIGIL and not room.lit and room.brazier.distance_to(aim) < minf(gap, 50.0)


# The flame reaches a friend. The host's world only.
static func caught(world: World, hero: Hero, was_ripe: bool) -> void:
	var flame := world.flame
	var by := flame.holder
	if hero.down:
		_saved(world, hero, by)
		return
	flame.take(world, hero, true, was_ripe)
	if flame.gift:
		flame.gift = false
		Wick.mend(world, Wick.PASS, "pass")
		flame.feed(world, GULP, hero.pos)
		# and it warms them both, whoever threw it and whoever caught it: a life back for each
		hero.heal(world)
		if not world.heroes[by].gone and not world.heroes[by].down:
			world.heroes[by].heal(world)
		world.emit("glad", hero.pos, {"id": hero.id, "by": by})
	_turn_heads(world, hero)


# Around who caught it. Runs on the screen where that hero lives.
static func burst(world: World, hero: Hero) -> void:
	var palm := hero.relics.has(Relics.CATCH)
	hero.hot_t = HOT_TIME * (2.0 if palm else 1.0)
	hero.safe_t = maxf(hero.safe_t, CATCH_SAFE)
	world.burst(hero.pos, CATCH_REACH * (1.5 if palm else 1.0), CATCH_WOUND + (Flame.PALM_WOUND if palm else 0), CATCH_SHOVE, hero.id, true)


# Caught lying down: up at once, with the flame in the hand.
static func _saved(world: World, hero: Hero, by: int) -> void:
	var flame := world.flame
	flame.fuel -= Flame.REVIVE
	flame.state = Flame.HELD
	flame.nest = false
	flame.thief = -1
	flame.poise = 0
	flame.holder = hero.id
	flame.keeper = hero.id
	flame.yearn = 0.0
	flame.t = 0.0
	hero.leap(world)
	saved_burst(world, hero)
	world.freeze = maxi(world.freeze, 14)
	world.emit("saved", hero.pos, {"id": hero.id, "by": by})
	_turn_heads(world, hero)


static func saved_burst(world: World, hero: Hero) -> void:
	hero.hot_t = HOT_TIME
	world.burst(hero.pos, SAVED_REACH, SAVED_WOUND, World.RISE_SHOVE, hero.id, true)


# ---- The hunt ----

# Whom a foe at p goes for: whoever carries the flame, unless another is clearly closer.
static func prey(world: World, p: Vector2) -> Hero:
	var near := world.nearest(p)
	if near == null or not party(world):
		return near
	var hunted := bearer(world)
	if hunted != null and Rift.between(world, p, hunted.pos) != null:
		# whoever stands on this side of a rift comes first
		for hero in world.here:
			if not hero.down and Rift.between(world, p, hero.pos) == null and hero.pos.distance_to(p) < hunted.pos.distance_to(p):
				return hero
	if hunted == null or near.pos.distance_to(p) < hunted.pos.distance_to(p) * CLOSER:
		return near
	return hunted


# Foes that leave someone else for the new bearer stop short for a moment, and show it.
static func _turn_heads(world: World, hero: Hero) -> void:
	var turned: Array[int] = []
	for foe in world.foes:
		if foe.hp > 0 and foe.awake and foe.state == "chase" and foe.pos.distance_to(hero.pos) < 560.0 and prey(world, foe.pos) == hero:
			foe.t = minf(foe.t, -0.35)
			turned.append(foe.id)
	if not turned.is_empty():
		world.emit("turn", hero.pos, {"id": hero.id, "foes": turned})


# ---- The fallen ----

# One step of lying on the floor, on the fallen hero's own screen.
static func crawl(world: World, hero: Hero, pad: Pad, dt: float) -> void:
	hero.vel = Vector2.ZERO
	if not party(world):
		return
	if hero.down_t > 0.5:
		hero.vel = pad.move.limit_length(1.0) * CRAWL
	if pad.move != Vector2.ZERO:
		hero.aim = pad.move.angle()
	if hero.want_throw > 0.0:
		hero.want_throw = 0.0
		beckon(world, hero)


# Who lies on the floor, in a party. True while someone can still go on.
static func step(world: World) -> bool:
	var flame := world.flame
	var standing := world.here.any(func(hero: Hero) -> bool: return not hero.down)
	# a flame on its way to someone may still save all
	var hope := standing or flame.state in [Flame.FLYING, Flame.RETURNING, Flame.LEAPING]
	var last := _last_hope(world) if not standing else null
	for hero in world.here:
		if not hero.down:
			continue
		if flame.state in [Flame.HELD, Flame.ORBIT] and flame.holder == hero.id:
			# a guest who had already fallen on their own screen when it was caught here
			if can_lift(world):
				_saved(world, hero, hero.id)
				return true
			flame.drop(world)
		var helped := lifter(world, hero) != null
		if helped or hero == last:
			hope = true
			hero.rise += World.DT / (HAND_TIME if helped else HAND_TIME * 1.3)
			if hero.rise >= 1.0:
				if not helped:
					world.mercy = false
				flame.fuel -= Flame.REVIVE
				hero.stand(world)
				world.burst(hero.pos, World.RISE_REACH, World.RISE_WOUND, World.RISE_SHOVE, hero.id)
				world.emit("lifted", hero.pos, {"id": hero.id, "by": flame.holder})
			continue
		hero.rise = maxf(0.0, hero.rise - World.DT * 0.22)
		hope = hope or hero.down_t < (1.5 if standing else Fallen.LAST)
		if hero.max_hp > LEAST and hero.down_t > 1.0 and not world.quiet and not world.is_lit(hero.pos):
			hero.chill += World.DT / RING
			if hero.chill >= 1.0:
				hero.chill = 0.0
				hero.freeze(world)
				world.emit("frost", hero.pos, {"id": hero.id})
	return hope


# The friend who is bringing this hero back by hand.
static func lifter(world: World, hero: Hero) -> Hero:
	var friend := bearer(world)
	if friend == null or friend == hero or not can_lift(world) or friend.pos.distance_to(hero.pos) > HAND_REACH or not world.dungeon.clear_line(friend.pos, hero.pos):
		return null
	return friend


# When nobody stands any more, the flame lifts whoever lies nearest in its light, once in a run.
static func _last_hope(world: World) -> Hero:
	var flame := world.flame
	var best: Hero = null
	if not world.mercy or not can_lift(world) or flame.state == Flame.FLYING:
		return null
	for hero in world.here:
		var gap := hero.pos.distance_to(flame.pos)
		if gap < flame.radius() and world.dungeon.clear_line(flame.pos, hero.pos) and (best == null or gap < best.pos.distance_to(flame.pos)):
			best = hero
	return best


# The last one here lies on the floor because the others left the game: the flame comes to them.
static func not_alone_in_the_dark(world: World) -> void:
	if world.here.size() != 1 or not world.here[0].down:
		return
	var hero := world.here[0]
	var flame := world.flame
	flame.state = Flame.LYING
	flame.lock = -1
	flame.nest = false
	flame.thief = -1
	flame.poise = 0
	flame.holder = hero.id
	flame.t = 0.0
	flame.z = 0.0
	flame.pos = world.dungeon.slide(hero.pos, Vector2(14, 6), 6.0)
	flame.burning = true
	flame.wick = maxf(flame.wick, Flame.REVIVE + 15.0)
	flame.fuel = maxf(flame.fuel, Flame.REVIVE + 15.0)


# ---- The call ----

static func beckon(world: World, hero: Hero) -> void:
	if hero.call_rest > 0.0:
		return
	hero.call_rest = CALL_REST
	hero.call_t = CALL_TIME
	world.emit("beckon", hero.pos, {"id": hero.id})
	Reach.call_out(world, hero)
