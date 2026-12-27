class_name Rift
extends RefCounted
# A room that a chasm splits in two, with a plate on each bank. The sun plate wants the flame, the moon plate somebody with
# empty hands. Only while both have what they want does the fire in the rift grow. After each part the plates change places,
# so the flame has to cross: thrown to a friend over there, or carried round by the causeway.
# Until the fire has once begun to grow, nothing in here costs or hunts anything: see quiet().

# from plate to plate: dark to each other, and still a throw to a friend
const APART := 450.0
# as far as a plate is drawn, rim and all, and how far from its middle somebody still has a foot on it
const PLATE := 54.0
const STAND := 64.0
# seconds of holding both in each part
const PART := 6.0
const PART_DEEP := 5.0
# the plates begin to turn so long before they have
const WARN := 1.5
# a flame that nobody holds warms its plate less than half as much, so that doing it alone takes twice as long
const UNHELD := 0.45
# a flame that comes to lie so near the middle of a plate rolls onto it: also one thrown from plate to plate, which is as
# far as a throw goes and falls a little short
const SETTLE := 135.0
const ROLL := 320.0
# somebody who stands still so near a plate means to stand on it
const NEARLY := 100.0
# seconds until something wrong is said, and how long after a turn nothing is
const TOLD := 0.3
const GRACE := 7.0
# a foe so near comes for them
const PRESSED := 230.0
# when foes come, in parts of a part, and how much of the room's worth each time. In the first part everybody sees the fire
# grow before anything comes.
const FIRST := [0.3, 0.8]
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


# ---- Before the dark notices ----

# Has nobody made the fire grow in here yet?
static func asleep(room: Room) -> bool:
	return room.task == Tasks.RIFT and not room.lit and room.wave == 0


# While somebody is in such a room the flame does not burn down, no wound counts and no cold bites, for anybody (World.quiet).
# A fight in another dark room goes on all the same.
static func quiet(world: World) -> bool:
	var lies := world.dungeon.room_at(world.flame.pos)
	if lies != null and not lies.lit and lies.task != Tasks.RIFT:
		return false
	return world.here.any(func(hero: Hero) -> bool:
		var room := world.dungeon.room_at(hero.pos)
		return room != null and asleep(room))


# Whatever followed them here loses their trail. The host's world only.
static func hush(world: World) -> void:
	for foe in world.foes:
		var room := world.dungeon.room_at(foe.pos)
		if foe.awake and foe.hp > 0 and (room == null or room.lit or room.task == Tasks.RIFT):
			foe.hp = 0
			world.emit("hushed", foe.pos, {"foe": foe.id})


# ---- The plates ----

# How well the sun plate is warmed: 0, 1, or something between by a flame that lies on it.
static func warmth(world: World, room: Room) -> float:
	var flame := world.flame
	if not flame.burning or flame.thief >= 0 or room.turning > 0.0:
		return 0.0
	if flame.state in [Flame.HELD, Flame.ORBIT]:
		return float(world.heroes[flame.holder].pos.distance_to(sun(room)) < STAND)
	return UNHELD if flame.state == Flame.LYING and flame.pos.distance_to(sun(room)) < PLATE else 0.0


# Who holds the moon plate, or null.
static func watcher(world: World, room: Room) -> Hero:
	if room.turning > 0.0:
		return null
	var flame := world.flame
	for hero in world.here:
		var bare := flame.state not in [Flame.HELD, Flame.ORBIT] or flame.holder != hero.id
		if bare and not hero.down and hero.pos.distance_to(moon(room)) < STAND:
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
	# the fire waits for them: whoever has to step off and fight loses nothing
	if warm == 0.0 or guard == null:
		return
	if room.kindle == 0.0:
		world.emit("rift", room.brazier)
	room.kindle += World.DT * warm / (all * (PART if world.depth == 1 else PART_DEEP))
	var done := room.kindle * all - room.turns
	var due := room.turns * WAVES.size() + (FIRST if room.turns == 0 else WAVES).filter(func(at: float) -> bool: return done > at).size()
	if room.wave < due:
		if room.wave == 0:
			world.emit("woken", room.center(), {"room": room.id})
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


# What somebody does wrong with the plates at this moment, and where: ["beside" the plate lies the flame, or on the "cold" one,
# "bare" hands stand on the burning one, or somebody at the "edge" of one]. Empty: nothing.
static func amiss(world: World, room: Room) -> Array:
	var flame := world.flame
	if room.turning > 0.0 or not flame.burning or flame.thief >= 0:
		return []
	# right after a turn everything is on the wrong side, and that is nobody's mistake
	var settled := room.since > GRACE
	var held := flame.state in [Flame.HELD, Flame.ORBIT]
	if flame.state == Flame.LYING and world.dungeon.room_at(flame.pos) == room:
		if flame.pos.distance_to(moon(room)) < PLATE and flame.t < room.since:
			return ["cold", moon(room)]
		if settle(world, flame.pos) == flame.pos and not cradled(world):
			return ["beside", flame.pos]
	for hero in world.here:
		if hero.down or hero.vel.length() > 30.0 or pressed(world, hero):
			continue
		var bears := held and flame.holder == hero.id
		var lacks := warmth(world, room) == 0.0
		if bears and settled and hero.pos.distance_to(moon(room)) < STAND:
			return ["cold", moon(room)]
		# with the flame on the other bank they are right to wait for it here
		if not bears and lacks and settled and hero.pos.distance_to(sun(room)) < STAND and (room.bank(flame.pos) == room.sun or not Bond.party(world)):
			return ["bare", sun(room)]
		if short_of(world, room, hero):
			return ["edge", hero.pos]
	return []


# Does this hero stand still just beside the plate that wants them?
static func short_of(world: World, room: Room, hero: Hero) -> bool:
	if hero.down or hero.vel.length() > 30.0 or room.turning > 0.0 or pressed(world, hero):
		return false
	var bears := world.flame.in_hand(hero)
	var far := hero.pos.distance_to(sun(room) if bears else moon(room))
	return far >= STAND and far < NEARLY and (warmth(world, room) == 0.0 if bears else watcher(world, room) == null)


# Is a foe coming at this hero?
static func pressed(world: World, hero: Hero) -> bool:
	return world.foes.any(func(foe: Foe) -> bool: return foe.awake and foe.hp > 0 and foe.pos.distance_to(hero.pos) < PRESSED and between(world, foe.pos, hero.pos) == null)


# Every screen sees for itself what happens to the plates, and says it once.
static func watch(world: World) -> void:
	for room in world.dungeon.rooms:
		if room.task != Tasks.RIFT or room.lit:
			continue
		room.since = 0.0 if room.turning > 0.0 else room.since + World.DT
		var warm := warmth(world, room) > 0.0
		var guard := watcher(world, room) != null
		if warm and not room.warmed:
			world.emit("warmed", sun(room))
		if guard and not room.watched:
			world.emit("watched", moon(room))
		room.warmed = warm
		room.watched = guard
		var wrong := amiss(world, room)
		var why: String = "" if wrong.is_empty() else wrong[0]
		room.wrong_t = room.wrong_t + World.DT if why == room.wrong else 0.0
		room.wrong = why
		if why == "":
			continue
		room.wrong_at = wrong[1]
		if room.wrong_t >= TOLD and room.wrong_t - World.DT < TOLD:
			world.emit("amiss", room.wrong_at, {"why": why})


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
	foe.peer(world, Vector2.INF)
	world.emit("rise", best, {"kind": kind})


# ---- The banks ----

# The room whose chasm lies between these two places, or null.
static func between(world: World, a: Vector2, b: Vector2) -> Room:
	var room := world.dungeon.room_at(a)
	if room == null or room.plates.is_empty() or world.dungeon.room_at(b) != room or room.bank(a) == room.bank(b):
		return null
	return room


# The plate that a flame lying here rolls onto, or the place itself.
static func settle(world: World, p: Vector2) -> Vector2:
	var room := world.dungeon.room_at(p)
	if room != null and not room.lit:
		for plate in room.plates:
			if plate.distance_to(p) < SETTLE:
				return plate
	return p


# A flame that lies on a plate burns there as in a bowl, and out of the wind.
static func cradled(world: World) -> bool:
	var room := world.dungeon.room_at(world.flame.pos)
	return room != null and not room.lit and not room.plates.is_empty() \
		and (world.flame.pos.distance_to(room.plates[0]) < PLATE or world.flame.pos.distance_to(room.plates[1]) < PLATE)


# The moon plate gives no light, but whoever stands guard on it keeps a blade that bites.
static func moonlit(world: World, p: Vector2) -> bool:
	var room := world.dungeon.room_at(p)
	return room != null and not room.lit and not room.plates.is_empty() and p.distance_to(moon(room)) < STAND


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
	world.flame.feed(world, foe.ember, foe.pos)
	if foe.struck >= 0:
		world.heroes[foe.struck].killed(world)
