class_name Rift
extends RefCounted
# A room that a chasm splits in two, with a plate on each bank. The sun plate wants the flame, the moon plate somebody with
# empty hands. Only while both have what they want does the fire in the rift grow. After each part the plates change places,
# so the flame has to cross: thrown to a friend over there, or carried round by the causeway.

# from plate to plate: dark to each other, and still a throw to a friend
const APART := 450.0
const PLATE := 48.0
# seconds of holding both in each part
const PART := 6.0
const PART_DEEP := 5.0
# the plates begin to turn so long before they have
const WARN := 1.5
# a flame that nobody holds warms its plate less than half as much, so that doing it alone takes twice as long
const UNHELD := 0.45
# how much of the whole fire is lost each second. What earlier parts gave stays.
const SINK := 0.025
# a throw that lands so near a plate settles on it
const SETTLE := 66.0
# when foes come, in parts of a part, and how much of the room's worth each time
const WAVES := [0.06, 0.55]
const SHARE := 0.36
# deeper down: for more than one, and for whoever is alone
const SHARE_DEEP := 0.17
const SHARE_ALONE := 0.52
# what a dip into the dark costs the flame
const DIP := 4.0
const HOP := 0.38
# a foe that slides over the lip faster than this falls
const OVER := 110.0
# in here heavy blows and bursts throw them further, and so many of them climb out over the lip, where a blow sends them back
const THROWS := 1.35
const CLIMB := 0.6


static func parts(world: World) -> int:
	return 2 if world.depth == 1 else 3


static func sun(room: Room) -> Vector2:
	return room.plates[room.sun]


static func moon(room: Room) -> Vector2:
	return room.plates[1 - room.sun]


# How well the sun plate is warmed: 0, 1, or something between by a flame that lies on it.
static func warmth(world: World, room: Room) -> float:
	var flame := world.flame
	if not flame.burning or flame.thief >= 0 or room.turning > 0.0:
		return 0.0
	if flame.state in [Flame.HELD, Flame.ORBIT]:
		return float(world.heroes[flame.holder].pos.distance_to(sun(room)) < PLATE)
	return UNHELD if flame.state == Flame.LYING and flame.pos.distance_to(sun(room)) < PLATE else 0.0


# Who holds the moon plate, or null.
static func watcher(world: World, room: Room) -> Hero:
	if room.turning > 0.0:
		return null
	var flame := world.flame
	for hero in world.here:
		var bare := flame.state not in [Flame.HELD, Flame.ORBIT] or flame.holder != hero.id
		if bare and not hero.down and hero.pos.distance_to(moon(room)) < PLATE:
			return hero
	return null


static func step(world: World, room: Room) -> void:
	var all := parts(world)
	if room.turning > 0.0:
		room.turning -= World.DT
		if room.turning <= 0.0:
			room.turning = 0.0
			room.sun = 1 - room.sun
			world.emit("turned", sun(room), {"room": room.id})
		return
	var warm := warmth(world, room)
	var guard := watcher(world, room)
	var kept := float(room.turns) / all
	if warm == 0.0 or guard == null:
		room.kindle = maxf(kept, room.kindle - World.DT * SINK)
		return
	if room.kindle == 0.0:
		world.emit("rift", room.brazier)
	room.kindle += World.DT * warm / (all * (PART if world.depth == 1 else PART_DEEP))
	var done := room.kindle * all - room.turns
	var due := room.turns * WAVES.size() + WAVES.filter(func(at: float) -> bool: return done > at).size()
	if room.wave < due:
		room.wave = due
		_wave(world, room, guard)
	if done < 1.0:
		return
	room.turns += 1
	if room.turns >= all:
		world.light_room(room)
		return
	room.kindle = float(room.turns) / all
	room.turning = WARN
	world.emit("turning", room.center(), {"room": room.id})


# They come to both banks when there is somebody on both, and to each bank what fits it: into the dark a shade that only the
# next turn can answer, to the light moths. Whoever is alone would have no answer to a shade.
static func _wave(world: World, room: Room, guard: Hero) -> void:
	var both := world.crowd > 1
	var share := SHARE if world.depth == 1 else (SHARE_DEEP if both else SHARE_ALONE)
	var worth := Packs.worth(room.budget * share, world.depth, world.crowd, share)
	var shades := world.foes.filter(func(foe: Foe) -> bool: return foe.kind == "shade" and foe.room == room.id and foe.hp > 0).size()
	var dark := room.bank(guard.pos)
	var i := 0
	while worth > 0.45 and i < 12:
		var light := both and i % 2 == 1
		var kind := "husk"
		if world.depth > 1 and light and i % 4 == 3:
			kind = "snuffer"
		elif world.depth > 1 and both and not light and i == 0 and shades == 0 and room.wave % 2 == 1:
			kind = "shade"
		_rise(world, room, kind, 1 - dark if light else dark)
		worth -= Packs.PRICE[kind]
		i += 1


static func _rise(world: World, room: Room, kind: String, side: int) -> void:
	var best := room.plates[side]
	var far := -1.0
	var climbs := world.rng.randf() < CLIMB
	for i in 40:
		var p := world.some_tile(room)
		if climbs:
			# just beside the edge
			p.x = room.center().x + (Dungeon.TILE * 3.0 - 6.0) * (1.0 if side == 1 else -1.0)
		if room.bank(p) != side or climbs and (world.dungeon.is_solid(p) or not world.dungeon.over_rift(p + Vector2(40.0 if side == 0 else -40.0, 0))):
			continue
		var near := world.nearest(p)
		var gap := minf(240.0, near.pos.distance_to(p) if near != null else 240.0) + world.rng.randf() * 50.0
		if gap > far:
			far = gap
			best = p
	var foe := world.spawn(kind, best, room.id)
	foe.awake = true
	foe.go("chase")
	foe.t = -0.7
	world.emit("rise", best, {"kind": kind})


# ---- The banks ----

# The room whose chasm lies between these two places, or null.
static func between(world: World, a: Vector2, b: Vector2) -> Room:
	var room := world.dungeon.room_at(a)
	if room == null or room.plates.is_empty() or world.dungeon.room_at(b) != room or room.bank(a) == room.bank(b):
		return null
	return room


# A plate that a throw settles on, or the place itself.
static func settle(world: World, p: Vector2) -> Vector2:
	var room := world.dungeon.room_at(p)
	if room != null and not room.lit:
		for plate in room.plates:
			if plate.distance_to(p) < SETTLE:
				return plate
	return p


# The stone keeps a flame that lies on the sun plate from guttering, and out of the wind. Not from feet.
static func cradled(world: World) -> bool:
	var room := world.dungeon.room_at(world.flame.pos)
	return room != null and not room.lit and not room.plates.is_empty() \
		and (world.flame.pos.distance_to(room.plates[0]) < PLATE or world.flame.pos.distance_to(room.plates[1]) < PLATE)


static func throws(world: World, foe: Foe, heavy: bool) -> float:
	return THROWS if heavy and world.dungeon.rooms[foe.room].task == Tasks.RIFT else 1.0


# Whoever is shoved over the lip is gone. Stone and bosses are too heavy.
static func swallows(world: World, foe: Foe) -> bool:
	if foe.flies or foe.weight < 0.5 or foe.push.length() < OVER:
		return false
	return world.dungeon.over_rift(foe.pos + foe.push.normalized() * (foe.radius + 5.0))


static func plunge(world: World, foe: Foe) -> void:
	foe.hp = 0
	world.kills += 1
	world.stop(5, foe.struck)
	world.emit("plunge", foe.pos, {"kind": foe.kind, "foe": foe.id, "by": foe.struck, "angle": foe.push.angle(), "speed": foe.push.length()})
	Wick.fed(world)
	world.flame.feed(world, foe.ember * Loose.hunger(world), foe.pos)
	if foe.struck >= 0:
		world.heroes[foe.struck].killed(world)
