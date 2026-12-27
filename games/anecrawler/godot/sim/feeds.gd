class_name Feeds
extends RefCounted
# What the flame can eat. It burns in the way of the last two things it was fed, the older first; a third drives the older out.
# Each feed only says what it does at a few moments: in the light of the hand, to whoever is struck, where the flame comes
# down, and on the way to a friend. Two of them meet in those moments, so no pair has rules of its own.
# The host's world judges all of it, but for the quick blows, which are the hero's own.

const RIME := "rime"
const PITCH := "pitch"
const THUNDER := "thunder"

const ALL: Array[String] = [RIME, PITCH, THUNDER]

const NAMES := {RIME: "Rime", PITCH: "Pitch", THUNDER: "Thunder"}
const COLORS := {RIME: Color("8fd8ff"), PITCH: Color("ff2f1c"), THUNDER: Color("b98cff")}
const TEXT := {
	RIME: "Thrown, it freezes.  Strike before they thaw.",
	PITCH: "It drips fire, and leaves a burning pool.",
	THUNDER: "Thrown, it leaps on and on.  Far throws leap most.",
}
# on a door, where there is only room for two or three words
const HINTS := {RIME: "freezes them", PITCH: "burns the floor", THUNDER: "leaps on"}
# in the order of ALL
const PAIRS := {
	"rime rime": "Deep Winter", "pitch pitch": "The Black Tide", "thunder thunder": "The Storm",
	"rime pitch": "Black Ice", "rime thunder": "Hail", "pitch thunder": "Wildfire",
}

# how near a dish the flame has to be, in a hand and lying
const BITE := 98.0
const FALLS := 46.0
# seconds in the ice, and until it can take the same foe again by touching
const ICE := 2.2
const THAWED := 2.5
# so young that fire does not break it yet, or the burst of a catch would undo what the same catch has frozen
const FRESH := 0.35
# a boss is only slowed
const NUMB := 2.5
const CATCH_REACH := 125.0
# what a blow does more to someone frozen, and what the splinters do around
const SHATTER := 12
const SPLINTER := 4
# fire breaks the ice too, but not as well as a blow
const MELT := 3
const SPLINTER_MELT := 2
const SPLINTER_REACH := 96.0
# burning pitch: what it does each time (blaze.gd), how wide a pool is after the nearest and the furthest throw, and how
# long it stays. It gives light, so a blade stays warm in it.
const SCORCH := 2
const POOL := [48.0, 92.0]
const POOL_TIME := 5.0
const SPOT := 46.0
const DRIP_TIME := 2.6
# the ice holds for so long before the pool under it burns through
const FUSE := 0.9
# lightning: from where it lands to the first, from one to the next, how many after the furthest throw, and the least it does
const FIRST := 135.0
const LEAP := 215.0
const LEAPS := 4
const JOLT := 4
# a plain burst is shared out, lightning is not: from as far off each of them gets this part of all of it
const SPREAD := 0.8
# it stops on each foe for a beat, so that the eye can follow it
const BEAT := 0.13
const ARC := 155.0
const ARC_WOUND := 3
const ROPE_TIME := 3.0
const ROPE_REACH := 500.0
const ROPE_WIDE := 18.0
const ROPE_WOUND := 3
const ROPE_EVERY := 0.55


# How often the flame has eaten this: 0, 1 or 2.
static func depth(world: World, feed: String) -> int:
	return world.flame.fed.count(feed) if world.flame.burning else 0


# The name of a flame that ate this, "" for one that ate nothing.
static func title(fed: Array[String]) -> String:
	if fed.is_empty():
		return ""
	if fed.size() == 1:
		return NAMES[fed[0]]
	var two := [fed[0], fed[1]]
	two.sort_custom(func(a: String, b: String) -> bool: return ALL.find(a) < ALL.find(b))
	return PAIRS["%s %s" % two]


# What eating one thing more would drive out, or "".
static func driven(fed: Array[String]) -> String:
	return fed[0] if fed.size() > 1 else ""


# ---- Beside the bowl ----

# A room is lit: what it holds rises on small dishes.
static func serve(world: World, room: Room) -> void:
	var n := room.feeds.size()
	for i in n:
		var p := _place(world, room, i, n)
		world.dishes.append({"id": world._next_id, "pos": p, "feed": room.feeds[i], "room": room.id})
		world._next_id += 1
		world.emit("dish", p, {"feed": room.feeds[i]})


static func _place(world: World, room: Room, i: int, n: int) -> Vector2:
	var side := -1.0 if i == 0 and n > 1 else 1.0
	for far: float in [104.0, 84.0, 130.0]:
		for turn: float in [0.0, -0.4, 0.4, -0.8, 0.8, -1.2, 1.2, -1.5, 1.5]:
			for flip: float in ([side] if n > 1 else [side, -side]):
				var p := room.brazier + Vector2(cos(turn) * flip, sin(turn)) * far
				var free := world.dungeon.soil_at(p) != Dungeon.WATER
				for off: Vector2 in [Vector2.ZERO, Vector2(22, 0), Vector2(-22, 0), Vector2(0, 20), Vector2(0, -20)]:
					free = free and not world.dungeon.is_solid(p + off)
				for other: Array[Dictionary] in [world.gifts, world.dishes]:
					for one in other:
						free = free and one.pos.distance_to(p) > 58.0
				if free:
					return p
	return world.dungeon.slide(room.brazier + Vector2(70.0 * side, 30), Vector2.ZERO, 14.0)


# The dish next to this point, or {}.
static func dish_near(world: World, p: Vector2, reach := BITE) -> Dictionary:
	var best := {}
	for dish in world.dishes:
		if dish.pos.distance_to(p) < reach and (best.is_empty() or dish.pos.distance_to(p) < best.pos.distance_to(p)):
			best = dish
	return best


# The flame drinks it. The other one of the choice crumbles.
static func eat(world: World, dish: Dictionary, by: int) -> void:
	if world.mirror:
		world.reports.append(["eat", dish.id])
		return
	var flame := world.flame
	if not flame.burning:
		return
	var out := driven(flame.fed)
	flame.fed.append(dish.feed)
	if out != "":
		flame.fed.pop_front()
	for other in world.dishes:
		if other.room == dish.room and other.id != dish.id:
			world.emit("dust", other.pos, {"feed": other.feed})
	world.dishes = world.dishes.filter(func(one: Dictionary) -> bool: return one.room != dish.room)
	world.freeze = maxi(world.freeze, 14 if world.shared else 32)
	world.emit("fed", dish.pos, {"feed": dish.feed, "out": out, "id": by, "to": title(flame.fed)})


# ---- Each step ----

static func step(world: World) -> void:
	var flame := world.flame
	_drip(world)
	if world.mirror:
		return
	# only one that has just come down: one that lay there when the dishes rose has chosen nothing
	if flame.burning and flame.state == Flame.LYING and flame.t < 0.1 and flame.thief < 0 and not world.dishes.is_empty():
		var dish := dish_near(world, flame.pos, FALLS)
		if not dish.is_empty():
			eat(world, dish, flame.holder)
	_swing_rope(world)


# Pitch drips from the hand: the way of the bearer burns on behind them.
static func _drip(world: World) -> void:
	var flame := world.flame
	var n := depth(world, PITCH)
	if n == 0 or world.quiet or flame.state not in [Flame.HELD, Flame.ORBIT]:
		return
	var p := world.heroes[flame.holder].pos
	var room := world.dungeon.room_at(p)
	if p.distance_to(flame.dripped) < 27.0 or room != null and room.lit:
		return
	flame.dripped = p
	burn(world, p, DRIP_TIME * (1.7 if n > 1 else 1.0), 24.0, flame.holder)


# Burning pitch on the floor. On water it does not hold. wait: so long it only glows.
static func burn(world: World, p: Vector2, seconds: float, wide: float, by: int, wait := 0.0, creeps := false) -> void:
	if world.dungeon.is_solid(p) or world.dungeon.soil_at(p) == Dungeon.WATER:
		return
	Blaze.lay(world, p, seconds, maxf(62.0, wide * 1.7), true, by)
	world.coals[-1].merge({"wide": wide, "bite": SCORCH, "wait": seconds - wait, "creeps": creeps, "pitch": true,
		# every third one lends its light, always the same ones
		"glows": wide > 30.0 or int(p.x / 27.0 + p.y / 27.0) % 3 == 0})


static func pool(world: World, p: Vector2, wide: float, seconds: float, by: int) -> void:
	var how := {"r": wide, "s": seconds, "id": by, "wait": FUSE if depth(world, RIME) > 0 else 0.0, "creeps": depth(world, PITCH) > 1}
	burn(world, p, how.s, how.r, by, how.wait, how.creeps)
	world.emit("pool", p, how)


# ---- In the light of the hand ----

# How fast this foe lives now: 1 is as always.
static func pace(world: World, foe: Foe) -> float:
	if foe.state == "frozen":
		return 1.0
	var slow := 0.5 if foe.numb > 0.0 else 1.0
	var flame := world.flame
	var n := depth(world, RIME)
	if n > 0 and flame.state in [Flame.HELD, Flame.ORBIT]:
		var gap := foe.pos.distance_to(flame.pos)
		var reach := flame.radius()
		if gap < reach and foe.lit:
			slow = minf(slow, lerpf(0.3 if n == 1 else 0.12, 0.85, clampf((gap - 60.0) / maxf(1.0, reach - 60.0), 0.0, 1.0)))
	return maxf(slow, 0.65) if world.bosses.has(foe) and foe.numb <= 0.0 else slow


# A quick blow with the flame in the hand struck these: lightning goes on to the next.
static func quick(world: World, hero: Hero, struck: Array[Foe]) -> void:
	var n := depth(world, THUNDER)
	if n == 0 or struck.is_empty():
		return
	var done := struck.duplicate()
	var from := struck[0].pos
	for i in n:
		var foe := _next(world, from, ARC, done)
		if foe == null:
			return
		done.append(foe)
		world.emit("arc", from, {"tx": foe.pos.x, "ty": foe.pos.y, "id": hero.id})
		foe.hurt(world, ARC_WOUND, from.direction_to(foe.pos), 90.0, hero.id)
		from = foe.pos


# ---- Whoever is struck ----

# What the thrown flame or its lightning does to one foe.
static func touch(world: World, foe: Foe, from: Vector2, wound: int, by: int) -> void:
	if depth(world, RIME) > 0:
		freeze(world, foe)
	elif foe.kind == "shade":
		# only smoke, but it is thrown back by the light
		foe.awake = true
		foe.stagger()
		world.emit("smoke", foe.pos, {"angle": from.angle_to_point(foe.pos)})
	else:
		foe.hurt(world, wound, from.direction_to(foe.pos), 60.0, by, true)
	if depth(world, PITCH) > 0 and depth(world, THUNDER) > 0:
		pool(world, foe.pos, SPOT, POOL_TIME * 0.7, by)


static func freeze(world: World, foe: Foe) -> void:
	# stone does not freeze, and what is frozen stays as it is
	if foe.hp <= 0 or foe.state in ["frozen", "stone"] or foe.kind == "warden" and world.is_lit(foe.pos):
		return
	foe.awake = true
	if world.bosses.has(foe):
		foe.numb = NUMB
	else:
		foe.go("frozen")
		foe.push = Vector2.ZERO
	world.emit("frozen", foe.pos, {"foe": foe.id})


static func freeze_round(world: World, p: Vector2, reach: float, by: int) -> void:
	world.emit("ice", p, {"r": reach, "id": by})
	for foe in world.foes:
		if foe.pos.distance_to(p) < reach + foe.radius and world.dungeon.clear_line(p, foe.pos):
			freeze(world, foe)


# One step in the ice. Deep rime goes over to whoever touches it.
static func thaw(world: World, foe: Foe) -> void:
	if foe.t > ICE:
		foe.thawed = THAWED
		foe.go("chase")
		world.emit("thaw", foe.pos, {"foe": foe.id})
		return
	if depth(world, RIME) < 2:
		return
	for other in world.foes:
		if other != foe and other.thawed <= 0.0 and other.pos.distance_to(foe.pos) < foe.radius + other.radius + 12.0:
			freeze(world, other)


# Struck with both hands, or by fire, the ice bursts. With deep rime the splinters break the ice of others too.
static func shatter(world: World, foe: Foe, by: int) -> void:
	world.emit("shatter", foe.pos, {"foe": foe.id, "by": by})
	foe.thawed = THAWED
	var fire := world.by_fire
	world.by_fire = false
	var wound := SPLINTER_MELT if fire else SPLINTER
	for other in world.foes.duplicate():
		if other != foe and other.hp > 0 and other.pos.distance_to(foe.pos) < SPLINTER_REACH + other.radius:
			other.hurt(world, wound, foe.pos.direction_to(other.pos), 150.0, by, depth(world, RIME) > 1 and other.state == "frozen")
	world.by_fire = fire


# ---- Where the flame comes down ----

# Lands a thrown flame that has eaten something. power: see cast.gd. False: it bursts as any flame does.
static func lands(world: World, power: float) -> bool:
	var flame := world.flame
	var by := flame.holder
	if depth(world, THUNDER) > 0:
		var foes := chain_from(world, flame.pos, power)
		if not foes.is_empty():
			if not world.mirror:
				_go_on(world, foes, maxi(JOLT, roundi(Cast.wound(power) * SPREAD)))
			return true
	var ice := depth(world, RIME) > 0
	var tar := depth(world, PITCH) > 0
	if ice and not world.mirror:
		freeze_round(world, flame.pos, Cast.reach(power), by)
	if tar:
		var wide := lerpf(POOL[0], POOL[1], power)
		if not world.mirror:
			pool(world, flame.pos, wide, POOL_TIME, by)
		if not ice:
			world.burst(flame.pos, wide, ceili(Cast.wound(power) * 0.5), 130.0, by, false, true)
	return ice or tar


# Whom a flame of thunder that comes down here leaps to, one after the other. What is drawn before the throw is this too.
static func chain_from(world: World, p: Vector2, power: float) -> Array[Foe]:
	var out: Array[Foe] = []
	var most := (1 + roundi((LEAPS - 1) * power)) * depth(world, THUNDER)
	var reach := FIRST
	while out.size() < most:
		var foe := _next(world, p, reach, out)
		if foe == null:
			break
		out.append(foe)
		p = foe.pos
		reach = LEAP
	return out


# Nobody has to run after it from a bowl it must lie in, or from the plates of a rift: there only the lightning leaps.
static func _stays(world: World) -> bool:
	var room := world.dungeon.room_at(world.flame.pos)
	return room != null and not room.lit and (room.task == Tasks.RIFT or Tasks.nested(world, room))


static func _go_on(world: World, foes: Array[Foe], wound: int) -> void:
	var flame := world.flame
	flame.jolt = wound
	if _stays(world):
		var from := flame.pos
		for i in foes.size():
			var to := foes[i].pos
			world.emit("leap", from, {"tx": to.x, "ty": to.y, "n": i + 1})
			touch(world, foes[i], from, wound, flame.holder)
			from = to
		return
	flame.burned.clear()
	flame.chain.assign(foes.map(func(foe: Foe) -> int: return foe.id))
	_aim(world)


# On to the next one of the chain that still lives. False: there is none.
static func _aim(world: World) -> bool:
	var flame := world.flame
	while not flame.chain.is_empty():
		var foe := world.foe_by(flame.chain[0])
		if foe != null and foe.hp > 0:
			flame.state = Flame.LEAPING
			flame.from = flame.pos
			flame.to = foe.pos
			flame.flight = 0.14 + flame.pos.distance_to(foe.pos) / 1150.0
			flame.t = 0.0
			flame.beat = 0.0
			return true
		flame.chain.pop_front()
	return false


# From foe to foe, with a beat on each. By the last one it comes to lie.
static func leap(world: World) -> void:
	var flame := world.flame
	if flame.beat > 0.0:
		flame.beat -= World.DT
		if flame.beat <= 0.0 and not _aim(world):
			flame.rest(world)
		return
	if flame.chain.is_empty():
		# a guest whose host has just gone knows nothing of the rest
		flame.rest(world)
		return
	var foe := world.foe_by(flame.chain[0])
	if foe != null and foe.hp > 0:
		flame.to = foe.pos
	var part := minf(flame.t / flame.flight, 1.0)
	flame.pos = flame.from.lerp(flame.to, part)
	flame.z = 22.0 + 30.0 * sin(part * PI)
	if part < 1.0:
		return
	flame.burned.append(flame.chain.pop_front())
	flame.beat = BEAT
	world.emit("leap", flame.from, {"tx": flame.pos.x, "ty": flame.pos.y, "n": flame.burned.size()})
	if foe != null and foe.hp > 0:
		touch(world, foe, flame.from, flame.jolt, flame.holder)


# The nearest one that lightning can go to from here.
static func _next(world: World, p: Vector2, reach: float, done: Array[Foe]) -> Foe:
	var best: Foe = null
	var here := world.dungeon.room_at(p)
	for foe in world.foes:
		if foe.hp <= 0 or done.has(foe) or foe.kind in ["warden", "glare", "bell"]:
			continue
		var gap := foe.pos.distance_to(p)
		if gap < reach + foe.radius and (foe.awake or here != null and here.id == foe.room) and world.dungeon.clear_line(p, foe.pos):
			best = foe
			reach = gap - foe.radius
	return best


# ---- To a friend ----

# On its way.
static func crosses(world: World) -> void:
	if world.mirror or depth(world, RIME) == 0:
		return
	for foe in world.foes:
		if foe.pos.distance_to(world.flame.pos) < 40.0 + foe.radius:
			freeze(world, foe)


# In their hands. from: where it was thrown.
static func caught(world: World, hero: Hero, by: int, from: Vector2) -> void:
	if depth(world, RIME) > 0:
		freeze_round(world, hero.pos, CATCH_REACH, hero.id)
	if depth(world, PITCH) > 0:
		var how := {"tx": hero.pos.x, "ty": hero.pos.y, "id": by, "s": POOL_TIME * (1.6 if depth(world, PITCH) > 1 else 1.0), "wait": FUSE if depth(world, RIME) > 0 else 0.0}
		fence(world, from, hero.pos, how.s, by, how.wait)
		world.emit("fence", from, how)
	if depth(world, THUNDER) > 0 and by != hero.id:
		world.rope = {"a": by, "b": hero.id, "left": ROPE_TIME * depth(world, THUNDER)}
		world.emit("rope", hero.pos, {"id": hero.id})


static func fence(world: World, from: Vector2, to: Vector2, seconds: float, by: int, wait := 0.0) -> void:
	var n := maxi(1, int(from.distance_to(to) / 27.0))
	for i in n + 1:
		burn(world, from.lerp(to, float(i) / n), seconds, 24.0, by, wait)


# Are these two still joined by lightning?
static func _joined(world: World) -> bool:
	var a := world.heroes[world.rope.a]
	var b := world.heroes[world.rope.b]
	return not (a.down or b.down or a.gone or b.gone) and a.pos.distance_to(b.pos) < ROPE_REACH and world.dungeon.clear_line(a.pos, b.pos)


static func _swing_rope(world: World) -> void:
	if world.rope.is_empty():
		return
	world.rope.left -= World.DT
	if world.rope.left <= 0.0 or depth(world, THUNDER) == 0 or not _joined(world):
		world.rope = {}
		return
	var a := world.heroes[world.rope.a].pos
	var b := world.heroes[world.rope.b].pos
	for foe in world.foes.duplicate():
		var p := Geometry2D.get_closest_point_to_segment(foe.pos, a, b)
		if foe.hp > 0 and foe.shock <= 0.0 and p.distance_to(foe.pos) < ROPE_WIDE + foe.radius:
			foe.shock = ROPE_EVERY
			world.emit("jolt", foe.pos, {"foe": foe.id})
			touch(world, foe, p, ROPE_WOUND, world.rope.b)


# ---- On a guest's screen ----

# What an event from the host leaves behind there.
static func echo(world: World, e: Dictionary) -> void:
	var p := Vector2(e.x, e.y)
	match e.name:
		"pool":
			burn(world, p, e.s, e.r, e.id, e.wait, e.creeps)
		"fence":
			fence(world, p, Vector2(e.tx, e.ty), e.s, e.id, e.wait)
		"fed":
			world.freeze = 14
		"frozen":
			var foe := world.foe_by(e.foe)
			if foe != null and world.bosses.has(foe):
				foe.numb = NUMB
