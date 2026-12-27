class_name Courses
extends RefCounted
## The ships that come in, each on another wind. Taking one sets the winds of the next waves (its course)
## and gives its cargo. An offer is {course, cargo, winds}.

const WAVES := 5
const OFFERS := 3
## The cargo of gold, in waves' worth of what the player earns.
const GOLD_WAVES := 1.0
const MORE_LIVES := 10
## A free level is the first or the second of a path: the third alone would be worth more than any other cargo.
const FREE_UP_TO := 2
## A kit makes all towers of its kind hit this much harder while the course blows.
const KIT_MORE := 0.5
## What a tower is paid by the courses that pay for a place or a trip, as a part of what a wave pays.
const DUES := 0.06

## Each course gives and takes, and what both are worth follows from the towers one has and where they stand.
## pay: for pops. chained: no tower sails once it blows. more: part of the crowd that comes on top. level, tower: what
## they cost. dues: who is paid when a wave is won. others: how much slower the rest fires. tired: how much weaker one
## that sailed far hits.
const LIST := {
	"trade": {"name": "Trade wind", "text": "The same wind for 5 waves.",
		"gift": "Upgrades cost a fifth less.", "price": "New towers cost half as much again.", "level": 0.8, "tower": 1.5},
	"storm": {"name": "Storm front", "text": "Gales from every side.",
		"gift": "Pops pay 60% more.", "price": "Once it blows, no tower can sail.", "pay": 1.6, "chained": true},
	"calm": {"name": "Calm air", "text": "No wind at all for 5 waves.",
		"gift": "Half as many more balloons drift in, all paying.", "price": "No rapids to rattle their plates open.", "more": 0.5},
	"swing": {"name": "Swinging wind", "text": "Two winds, turn by turn.",
		"gift": "%d gold a wave per tower on both rivers (%d now).", "price": "All others fire 30% slower.", "dues": "both", "others": 0.3},
	"veer": {"name": "Turning wind", "text": "A little further every wave.",
		"gift": "%d gold for each tower that sails far, 4 a wave.", "price": "It hits 25% weaker for that wave.", "dues": "far", "most": 4, "tired": 0.25},
}

const CARGO := {
	"gold": "%d gold",
	"level": "A free first or second level",
	"tower": "Your next tower is free",
	"lives": "10 more lives a wave",
	"thread": "Needlers hit 50% harder",
	"powder": "Mortars hit 50% harder",
	"oil": "Lanterns hit 50% harder",
}
const KITS := {"thread": "needler", "powder": "mortar", "oil": "lantern"}


## Three ships moor, unless some already wait. Each differs from the others in course, cargo and first wind.
static func arrive(battle: Battle) -> void:
	if not battle.ships.is_empty():
		return
	var random := RandomNumberGenerator.new()
	random.seed = hash([battle.luck, battle.wave, battle.height, battle.gold])
	var courses := _shuffled(LIST.keys(), random)
	# no kit for a kind that nobody has
	var cargo := _shuffled(CARGO.keys().filter(func(key: String) -> bool: return not KITS.has(key) or count_of(battle, KITS[key]) > 0), random)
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


static func count_of(battle: Battle, kind: String) -> int:
	return battle.towers.filter(func(tower: Tower) -> bool: return tower.kind == kind).size()


## The towers that would hardly touch the route in one of its winds, if nobody moved them.
static func missing(battle: Battle, offer: Dictionary, which := 0) -> Array[Tower]:
	var outlook := Outlook.new()
	outlook.headwind = battle.flies("headwind")
	outlook.turn_to(offer.winds[which], offer.winds[which])
	return outlook.missing(1, battle.towers)


## The towers that touch both rivers of a Swinging wind from where they will stand.
static func on_both(battle: Battle, winds: Array) -> Array[Tower]:
	var rivers := two_rivers(winds, battle.flies("headwind"))
	return battle.towers.filter(func(tower: Tower) -> bool:
		return rivers.all(func(river: Route) -> bool: return Outlook.touches(river, tower.stats, tower.plan)))


## The player's own towers that a ship would serve: its gift, when that asks for a place, and its cargo.
static func served(battle: Battle, offer: Dictionary) -> Array:
	var both := []
	if LIST[offer.course].get("dues", "") == "both":
		both.assign(on_both(battle, offer.winds))
	return battle.towers.filter(func(tower: Tower) -> bool: return tower in both or KITS.get(offer.cargo, "") == tower.kind)


static func two_rivers(winds: Array, headwind: bool) -> Array[Route]:
	var rivers: Array[Route] = []
	for i in 2:
		var river := Route.new()
		river.headwind = headwind
		river.build(winds[i])
		rivers.append(river)
	return rivers


## What a tower is paid, for a course that pays towers.
static func dues(battle: Battle) -> int:
	return maxi(1, roundi(DUES * battle.usual()))


static func gift_text(battle: Battle, offer: Dictionary) -> String:
	var text: String = LIST[offer.course].gift
	if LIST[offer.course].get("dues", "") == "both":
		return text % [dues(battle), on_both(battle, offer.winds).size()]
	return text % dues(battle) if "%d" in text else text


## One thing that the course of this wave does, or `other` when none blows or it does nothing of the kind.
static func rule(battle: Battle, key: String, other: Variant) -> Variant:
	var blows := now(battle)
	return LIST[blows.course].get(key, other) if blows else other


## A storm holds every anchor from its first fight to its last: only then a plan for the wave after it counts.
static func chained(battle: Battle) -> bool:
	return rule(battle, "chained", false) and battle.course.get("begun", false) \
		and not (battle.wave == int(battle.course.last) and battle.phase == Battle.Phase.FIGHT and battle.late_enough())


static func gold(battle: Battle) -> int:
	return roundi(GOLD_WAVES * battle.usual() / 5.0) * 5


static func cargo_text(battle: Battle, offer: Dictionary) -> String:
	if KITS.has(offer.cargo):
		return "%s (%d of %d)" % [CARGO[offer.cargo], count_of(battle, KITS[offer.cargo]), battle.towers.size()]
	return CARGO.gold % gold(battle) if offer.cargo == "gold" else CARGO[offer.cargo]


static func take(battle: Battle, which: int) -> void:
	var offer: Dictionary = battle.ships[which]
	battle.ships = []
	var first := first_wave(battle)
	for i in WAVES:
		battle.forecast[first + i] = offer.winds[i]
	battle.course = {"course": offer.course, "cargo": offer.cargo, "first": first, "last": first + WAVES - 1,
		"dues": dues(battle), "begun": false}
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
	return blowing(battle, battle.wave)


static func blowing(battle: Battle, wave: int) -> Dictionary:
	return battle.course if wave >= int(battle.course.get("first", 1 << 30)) and wave <= int(battle.course.last) else {}


## What it does to towers in a wave, for Standing.
static func tell(battle: Battle, wave: int, standing: Standing) -> void:
	var blows := blowing(battle, wave)
	standing.rules = LIST[blows.course] if blows else {}
	standing.kit = KITS.get(blows.get("cargo", ""), "")
	standing.rivers.clear()
	if standing.rules.has("others"):
		standing.rivers = two_rivers([battle.wind_of(int(blows.first)), battle.wind_of(int(blows.first) + 1)], battle.flies("headwind"))


## The towers that are paid when a wave is won.
static func earners(battle: Battle, wave: int) -> Array:
	var blows := blowing(battle, wave)
	var kind: String = LIST[blows.course].get("dues", "") if blows else ""
	if kind == "":
		return []
	var paid := battle.towers.filter(func(tower: Tower) -> bool:
		return tower.fresh == wave if kind == "far" else battle.outlook.standings[0].on_both(tower.stats, tower.pos))
	return paid.slice(0, int(LIST[blows.course].get("most", 1000)))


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
