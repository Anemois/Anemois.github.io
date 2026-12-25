class_name Roads
extends RefCounted
## After the bus: two roads, each to the same crossing with another start and three other kinds of night. All of it
## follows from the luck and the way taken so far, so the same luck gives everybody the same roads.
## The way is one number: 1 at the first stop, then a further bit for each road taken (0 left, 1 right).

enum {USUAL, BOARDED, DEPOT, CARS, DUSK}

const NAMES: Array[String] = ["", "BOARDED UP", "FULL OF PETROL", "LIVE CARS", "NEARLY DARK"]
const GIVES: Array[String] = ["", "8 BARRICADES STAND", "8 CANS, 4 OF THEM NEAR", "6 CARS CAN HOWL EVERY NIGHT", "60 SECONDS IN THE TANK"]
const TAKES: Array[String] = ["", "EVERY CAN LIES FAR OUT", "NO PLANKS AND NO SHELLS", "PETROL FOR A THIRD OF A NIGHT", "ONLY 25 SECONDS OF DAY"]

const STANDING := 8  # barricades somebody else has left
const LIVE := 6  # cars that can howl, day after day
const LATE_TANK := 60.0
const LONGEST := 1 << 40  # a way: nobody gets that far
const FIRST: Array[float] = [600.0, 750.0, 320.0, 280.0, 850.0]  # of each kind on the first night
const MORE: Array[float] = [1.3, 1.45, 1.3, 0.9, 1.45]  # times as many of each kind at the second stop, and then a little more at each
const MOST_MORE := 3.5
const BARE: Array[float] = [1.0, 0.45, 0.8, 0.8, 1.0]  # and so many of them where there is nothing to build with
const UNLIT: Array[float] = [1.0, 0.4, 0.6, 0.8, 0.7]  # or where most of the night is dark
# what comes along on the bus: never so little that a stop is lost before it begins
const LEAST_HEALTH := 60.0
const REST := 25.0
const LEAST_SHELLS := 40


class Road:
	var start := USUAL
	var kinds: Array[int] = []  # of the three nights


static func on(way: int, which: int) -> int:
	return mini(way, LONGEST) * 2 + (which & 1)


static func stop(way: int) -> int:
	var n := 0
	while way > 0:
		way >>= 1
		n += 1
	return maxi(n, 1)


## Where that way has led.
static func here(luck: int, way: int) -> Road:
	if way > 1:
		return offered(luck, way >> 1)[way & 1]
	var first := Road.new()
	first.kinds = [Kinds.pick(luck, 1), Kinds.pick(luck, 2), Kinds.pick(luck, 3)]
	return first


## The two roads that lead on from there: never the same start, nor the one just had. Each misses another kind of
## night, and no night is of the same kind on both.
static func offered(luck: int, way: int) -> Array[Road]:
	var starts: Array[int] = [BOARDED, DEPOT, CARS, DUSK]
	starts.erase(here(luck, way).start)
	var dice := RandomNumberGenerator.new()
	dice.seed = hash([luck, way, "roads"])
	var out: Array[Road] = []
	for i in 2:
		var road := Road.new()
		road.start = starts.pop_at(dice.randi() % starts.size())
		out.append(road)
	for tries in 200:
		for road in out:
			road.kinds = _nights(road.start, dice)
		if _missing(out[0]) != _missing(out[1]) and range(World.NIGHTS).all(func(n: int) -> bool: return out[0].kinds[n] != out[1].kinds[n]):
			break
	return out


static func _nights(start: int, dice: RandomNumberGenerator) -> Array[int]:
	var kinds: Array[int] = [Kinds.ROAD, Kinds.RUNNERS, Kinds.STORM, Kinds.HERD]
	kinds.erase(NEVER[start])
	var out: Array[int] = []
	for i in World.NIGHTS:
		out.append(kinds.pop_at(dice.randi() % kinds.size()))
	return out


# around the crossing: where somebody else has begun to build
const AROUND: Array[Array] = [
	[Vector2(23.5, 21.5), 1], [Vector2(23.5, 24.5), 1], [Vector2(23.5, 27.5), 1], [Vector2(27.5, 17.5), 0], [Vector2(30.5, 17.5), 0], [Vector2(32.5, 17.5), 0],
	[Vector2(36.5, 21.5), 1], [Vector2(36.5, 24.5), 1], [Vector2(36.5, 26.5), 1], [Vector2(27.5, 30.5), 0], [Vector2(30.5, 30.5), 0], [Vector2(32.5, 30.5), 0],
]

# which kind doesn't go with a start, because it would be hopeless or free. -1: all of them do
const NEVER: Array[int] = [-1, -1, -1, Kinds.STORM, -1]


static func _missing(road: Road) -> int:
	return 10 - road.kinds[0] - road.kinds[1] - road.kinds[2]  # of 1 + 2 + 3 + 4


## Bodies on a night, for one player. From the second stop on the first night has a kind too, and each stop brings more.
static func crowd(stop_: int, night: int, kind: int, start := USUAL) -> float:
	if stop_ < 2:
		return Kinds.COUNTS[kind][night - 1]
	var usual := FIRST[kind] if night == 1 else float(Kinds.COUNTS[kind][night - 1])
	var few := BARE[kind] if planks(start) == 0 else (UNLIT[kind] if start == CARS else 1.0)
	return usual * few * minf(MORE[kind] + 0.15 * (stop_ - 2), MOST_MORE)


## Added to how wild a night is: more of them run, and some are big.
static func wild(stop_: int) -> float:
	return minf(1.0 * (stop_ - 1), 3.0)


## And all of them are a little faster, but never as fast as a player.
static func pace(stop_: int, usual: float) -> float:
	return minf(usual * minf(1.0 + 0.1 * (stop_ - 1), 1.4), maxf(usual, 4.55))


# --- what a start changes about the place, on each of its three days ---

static func day_time(start: int) -> float:
	return 25.0 if start == DUSK else World.DAY_TIME


## What is in the tank each morning at least.
static func morning(world: World) -> float:
	return minf(world.tank(), LATE_TANK) if world.start == DUSK else float(World.MORNING)


## Cans near and far for one player; each friend adds one of both, or two far ones where nothing lies near.
static func cans(start: int) -> Vector2i:
	match start:
		BOARDED: return Vector2i(0, 4)
		DEPOT: return Vector2i(4, 4)
		CARS: return Vector2i(2, 0)
	return Vector2i(2, 3)


## What the sign promises: friends find more cans, but their tank is smaller.
static func gives(start: int, people: int) -> String:
	if people > 1 and start == DEPOT:
		return "%d CANS, %d OF THEM NEAR" % [6 + 2 * people, 3 + people]
	return "A FULL TANK EVERY MORNING" if people > 1 and start == DUSK else GIVES[start]


static func planks(start: int) -> int:
	return [5, 3, 0, 5, 6][start]


## The barricades that stand there already: half of them around the crossing, half at the entrances, so there are
## gaps to find.
static func board_up(world: World, dice: RandomNumberGenerator) -> void:
	for spots: Array in [AROUND.duplicate(), Plan.SHUT[0] + Plan.SHUT[1] + Plan.SHUT[2] + Plan.SHUT[3]]:
		var many := 0
		while many < STANDING / 2 and not spots.is_empty():
			var b: Array = spots.pop_at(dice.randi() % spots.size())
			var cells := world.board_cells(b[0], b[1])
			if not cells.is_empty():
				world.stand(b[0], b[1], cells, World.BOARDS_HEALTH * dice.randf_range(0.6, 1.0))
				many += 1
