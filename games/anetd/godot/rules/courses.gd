class_name Courses
extends RefCounted
## The ships that come in, each on another wind. Taking one sets the winds of the next waves (its course)
## and gives its cargo. An offer is {course, cargo, winds}.

const WAVES := 5
const OFFERS := 3
## The cargo of gold, in waves' worth of what the player earns.
const GOLD_WAVES := 2.0
const MORE_LIVES := 10

const LIST := {
	"trade": {"name": "Trade wind", "text": "The same wind for 5 waves."},
	"storm": {"name": "Storm front", "text": "Gales from every side. Pops pay 60% more.", "pay": 1.6},
	"calm": {"name": "Calm air", "text": "No wind at all for 5 waves."},
	"swing": {"name": "Swinging wind", "text": "Back and forth between two winds."},
	"veer": {"name": "Turning wind", "text": "Turns a little further every wave."},
}

const CARGO := {
	"gold": "%d gold",
	"level": "your next upgrade is free",
	"tower": "your next tower is free",
	"lives": "10 more lives a wave",
}


## Three ships moor, unless some already wait. Each differs from the others in course, cargo and first wind.
static func arrive(battle: Battle) -> void:
	if not battle.ships.is_empty():
		return
	var random := RandomNumberGenerator.new()
	random.seed = hash([battle.luck, battle.wave, battle.height, battle.gold])
	var courses := _shuffled(LIST.keys(), random)
	var cargo := _shuffled(CARGO.keys(), random)
	var side := random.randi_range(0, 7)
	for i in OFFERS:
		battle.ships.append({"course": courses[i], "cargo": cargo[i], "winds": _winds(courses[i], side, random)})
		side += random.randi_range(2, 3)
	battle.events.append(["ships"])


static func _shuffled(keys: Array, random: RandomNumberGenerator) -> Array:
	for i in range(keys.size() - 1, 0, -1):
		var j := random.randi_range(0, i)
		var kept: Variant = keys[i]
		keys[i] = keys[j]
		keys[j] = kept
	return keys


static func _winds(course: String, side: int, random: RandomNumberGenerator) -> Array[Vector2]:
	var winds: Array[Vector2] = []
	var other := side + random.randi_range(3, 5)
	for i in WAVES:
		var force := 0.62
		match course:
			"storm":
				force = 0.95
				if i > 0:
					side += random.randi_range(2, 6)
			"calm":
				force = 0.0
			"swing":
				force = 0.66
		var at := side + i if course == "veer" else other if course == "swing" and i % 2 else side
		winds.append(Vector2.from_angle(posmod(at, 8) * TAU / 8.0) * force)
	return winds


## The wave its first wind blows in: this one, unless the balloons are already flying.
static func first_wave(battle: Battle) -> int:
	return battle.wave + 1 if battle.phase == Battle.Phase.FIGHT else battle.wave


## The towers that would hardly touch the route in its first wind, if nobody moved them.
static func missing(battle: Battle, offer: Dictionary) -> Array[Tower]:
	var outlook := Outlook.new()
	outlook.headwind = battle.flies("headwind")
	outlook.turn_to(offer.winds[0], offer.winds[0])
	return outlook.missing(1, battle.towers)


static func gold(battle: Battle) -> int:
	return roundi(GOLD_WAVES * battle.usual() / 5.0) * 5


static func cargo_text(battle: Battle, offer: Dictionary) -> String:
	return CARGO.gold % gold(battle) if offer.cargo == "gold" else CARGO[offer.cargo]


static func take(battle: Battle, which: int) -> void:
	var offer: Dictionary = battle.ships[which]
	battle.ships = []
	var first := first_wave(battle)
	for i in WAVES:
		battle.forecast[first + i] = offer.winds[i]
	battle.course = {"course": offer.course, "cargo": offer.cargo, "first": first, "last": first + WAVES - 1}
	match offer.cargo:
		"gold":
			battle.gold += gold(battle)
		"level":
			battle.free_levels += 1
		"tower":
			battle.free_towers += 1
	battle.change_wind()
	battle.events.append(["taken", offer])


## The course that blows in this wave, or {}.
static func now(battle: Battle) -> Dictionary:
	return battle.course if battle.wave >= int(battle.course.get("first", 1 << 30)) and battle.wave <= int(battle.course.last) else {}


# ---------------------------------------------------------------- in the save

static func pack(ships: Array[Dictionary]) -> Array:
	return ships.map(func(offer: Dictionary) -> Dictionary:
		return {"course": offer.course, "cargo": offer.cargo, "winds": pack_winds(offer.winds)})


static func pack_winds(winds: Array) -> Array:
	return winds.map(func(wind: Vector2) -> Array: return [snappedf(wind.x, 0.001), snappedf(wind.y, 0.001)])


## A list with anything odd in it gives no offers at all.
static func unpack(data: Variant) -> Array[Dictionary]:
	var ships: Array[Dictionary] = []
	for entry: Variant in data if data is Array else []:
		if not entry is Dictionary or not LIST.has(entry.get("course")) or not CARGO.has(entry.get("cargo")):
			return []
		var winds := unpack_winds(entry.get("winds"))
		if winds.size() != WAVES:
			return []
		ships.append({"course": entry.course, "cargo": entry.cargo, "winds": winds})
	if ships.size() != OFFERS:
		ships.clear()
	return ships


static func unpack_winds(data: Variant) -> Array[Vector2]:
	var winds: Array[Vector2] = []
	for entry: Variant in data if data is Array else []:
		if not entry is Array or entry.size() != 2 or not entry[0] is float or not entry[1] is float:
			return []
		var wind := Vector2(entry[0], entry[1])
		if not wind.is_finite():
			return []
		winds.append(wind.limit_length(1.0))
	return winds
