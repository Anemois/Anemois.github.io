class_name Packs
extends RefCounted
# Groups of enemies that belong together. Each asks for one thing to be done with the flame, and no two fights in a row
# ask for the same.

const HOLD := "hold"
const THROW := "throw"
const SET := "set"
# first one way, then another
const MOVE := "move"

const HUDDLE := "huddle"
const GUARD := "guard"
const RING := "ring"
const THIEVES := "thieves"
const SWARM := "swarm"
const ECLIPSE := "eclipse"
const BARGAIN := "bargain"
# what comes to a vigil
const WATCH := "watch"

# what an enemy counts against a room's budget
const PRICE := {"husk": 1.0, "shade": 1.25, "warden": 1.9, "snuffer": 0.75, "daw": 1.3}

# use: what to do with the flame.   at: how common it is in each place.   core: who comes first, one for every so much
# budget and at most so many (more in a party).   rest: who fills it up, in turn.   more: worth more than it looks.
const ALL := {
	# shoulder to shoulder in the dark: one throw into the middle
	HUDDLE: {"use": THROW, "at": {"halls": 3, "cistern": 2, "bellows": 4, "tinder": 3}, "core": [], "rest": ["husk"], "more": 1.3},
	# stone round the bowl: the light has to go far away
	GUARD: {"use": THROW, "at": {"halls": 4, "cistern": 2, "bellows": 3, "tinder": 2}, "core": [["warden", 2.6, 2]], "rest": ["husk"]},
	# they circle the light: set it down and strike with both hands
	RING: {"use": SET, "at": {"halls": 3, "cistern": 4, "bellows": 2, "tinder": 4}, "core": [], "rest": ["shade"]},
	# whatever lies on the floor is gone
	THIEVES: {"use": HOLD, "at": {"halls": 3, "cistern": 2, "bellows": 4, "tinder": 3}, "core": [["daw", 2.2, 3]], "rest": ["husk", "shade"], "more": 1.25},
	# they come to the flame, wherever it is: quick swings
	SWARM: {"use": HOLD, "at": {"halls": 2, "cistern": 4, "bellows": 2, "tinder": 2}, "core": [["snuffer", 0.8, 8]], "rest": ["husk"]},
	# one needs light, the other the dark
	ECLIPSE: {"use": MOVE, "at": {"halls": 3, "cistern": 3, "bellows": 1, "tinder": 3}, "core": [["warden", 4.5, 2]], "rest": ["shade"], "more": 1.15},
	# the light must leave your hand, and someone waits for that
	BARGAIN: {"use": MOVE, "at": {"halls": 3, "cistern": 2, "bellows": 3, "tinder": 2}, "core": [["warden", 3.0, 2], ["daw", 3.0, 2]], "rest": ["husk"]},
	WATCH: {"use": SET, "at": {}, "core": [], "rest": ["shade", "husk"]},
}
# what more friends add to a room for two, by floor
const CROWD := [5.0, 8.5, 8.0]


static func use(pack: String) -> String:
	return ALL[pack].use if ALL.has(pack) else ""


# How much a room for one is worth when more have come.
static func worth(budget: float, depth: int, crowd: int, share := 1.0) -> float:
	return budget * (1.0 + 0.5 * (crowd - 1)) + CROWD[mini(depth, World.LAST_DEPTH) - 1] * pow(crowd - 1, 0.6) * share


# The enemies of a group that are together worth this much. At least two, if there is more than one to it.
static func foes(pack: String, budget: float, crowd := 1) -> Array[String]:
	var out: Array[String] = []
	budget *= ALL[pack].get("more", 1.0)
	var left := budget
	for one: Array in ALL[pack].core:
		var most: int = one[2] + ceili(one[2] * 0.5) * (crowd - 1)
		for i in clampi(roundi(budget / one[1]), 1, most):
			out.append(one[0])
			left -= PRICE[one[0]]
	var rest: Array = ALL[pack].rest
	var i := 0
	while left > PRICE[rest[i % rest.size()]] * 0.5 and out.size() < 20:
		out.append(rest[i % rest.size()])
		left -= PRICE[out[-1]]
		i += 1
	return out


# Gives every room on the way a group, so that no two in a row have the same best use of the flame. Tasks come first:
# a vigil is always a flame set down, among candles it is always carried.
static func deal(rng: RandomNumberGenerator, rooms: Array[Room], place: String, depth: int) -> void:
	var used := {}
	for room in rooms:
		if room.task == Tasks.VIGIL:
			room.pack = WATCH
	for room in rooms:
		if room.kind not in ["fight", "side"] or room.pack != "":
			continue
		if room.id == 1 and depth == 1:
			# the first fight of a run is an easy one
			room.pack = HUDDLE
			used[HUDDLE] = 1
			continue
		var shut: Array[String] = [use(rooms[room.parent].pack)]
		# a side room lies between the room it hangs from and the next on the way
		var next := room.parent + 1 if room.kind == "side" else room.id + 1
		if rooms[next].kind == "fight":
			shut.append(HOLD if rooms[next].task == Tasks.CANDLES else use(rooms[next].pack))
		room.pack = _pick(rng, room, place, shut, used)
		used[room.pack] = used.get(room.pack, 0) + 1


static func _pick(rng: RandomNumberGenerator, room: Room, place: String, shut: Array[String], used: Dictionary) -> String:
	var bag: Array[String] = []
	for pack: String in ALL:
		var now := use(pack)
		if shut.has(now) or room.task == Tasks.CANDLES and now != HOLD:
			continue
		# nothing made of stone steps out of the dark
		if room.task == Tasks.AMBUSH and pack in [GUARD, ECLIPSE, BARGAIN]:
			continue
		# rather one that this floor has not seen yet
		for i in ALL[pack].at.get(place, 0) * (1 if used.has(pack) else 6):
			bag.append(pack)
	return bag[rng.randi_range(0, bag.size() - 1)]


# Where they stand: a group can be told by its shape.
static func stand(world: World, room: Room, kinds: Array[String]) -> Array[Vector2]:
	var out: Array[Vector2] = []
	var stones := kinds.count("warden")
	var ring := kinds.count("shade")
	var turn := world.rng.randf() * TAU
	var heart := _heart(world, room) if room.pack in [HUDDLE, SWARM] else Vector2.ZERO
	var n := {}
	for kind in kinds:
		var i: int = n.get(kind, 0)
		n[kind] = i + 1
		var p := Vector2.INF
		if kind == "warden":
			p = room.brazier + Vector2.from_angle(PI * 0.5 + (i + 0.5) * TAU / stones) * 62.0
		elif kind == "daw":
			p = _corner(world, room, i)
		elif kind == "shade" and room.pack in [RING, ECLIPSE]:
			p = room.center() + Vector2.from_angle(turn + i * TAU / ring) * Vector2(250, 165)
		elif room.pack in [HUDDLE, SWARM]:
			# one in the middle, the next six round it, and so on
			var row := 0 if i == 0 else (1 if i < 7 else 2)
			var angle := i * TAU / 6.0 if row < 2 else i * TAU / 12.0
			p = heart + Vector2.from_angle(angle) * row * 33.0
		out.append(p if _free(world, room, p, kind == "warden" or kind == "daw") else world.spot(room))
	return out


static func _free(world: World, room: Room, p: Vector2, near := false) -> bool:
	return p != Vector2.INF and room.area().grow(-20.0).has_point(p) and world.dungeon.slide(p, Vector2.ZERO, 14.0).distance_to(p) < 6.0 and not world.dungeon.is_solid(p) \
		and (near or p.distance_to(room.entry) > 190.0)


# An open place for a crowd, far from the door.
static func _heart(world: World, room: Room) -> Vector2:
	var best := world.spot(room)
	var most := -1.0
	for i in 12:
		var p := world.spot(room)
		var open := 0.0
		for j in 6:
			open += float(_free(world, room, p + Vector2.from_angle(j * TAU / 6.0) * 36.0))
		open += minf(p.distance_to(room.entry), 420.0) / 420.0
		if open > most:
			most = open
			best = p
	return best


# A daw sits as far from the door as it can, each in a corner of its own.
static func _corner(world: World, room: Room, i: int) -> Vector2:
	var area := room.area().grow(-40.0)
	var corners: Array[Vector2] = [area.position, Vector2(area.end.x, area.position.y), Vector2(area.position.x, area.end.y), area.end]
	corners.sort_custom(func(a: Vector2, b: Vector2) -> bool: return a.distance_to(room.entry) > b.distance_to(room.entry))
	return corners[i % 4] if not world.dungeon.is_solid(corners[i % 4]) else Vector2.INF
