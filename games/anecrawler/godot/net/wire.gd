class_name Wire
extends RefCounted
# How the world is written into messages. Numbers go as whole ones (tenths of a pixel, hundredths of a radian,
# thousandths of a second), which keeps a message short.
#
# guest -> host   {"hi": VERSION}    then about 30 times a second
#                 {"w": floor, "o": orders carried out, "h": hero, "r": reports}
# host -> guest   {"no": reason}     refused
#                 {"away": bool}     the host looks at another tab
#                 F{who you are and what the floor grows from}\n{world}
#                 S{"e": events, "o": orders, "k": reports heard}\n{world}     about 20 times a second

# raise it whenever older and newer pages would not understand each other
const VERSION := 13
const KINDS: Array[String] = ["husk", "shade", "warden", "snuffer", "drinker", "dusk", "glare", "bell", "daw"]
const STATES: Array[String] = ["idle", "chase", "windup", "strike", "spent", "reel", "stone", "drink", "seek", "aim", "charge", "gather", "rest",
	"swap", "toll", "snuff", "slam", "open", "cry", "dive", "carry", "brood", "flee", "peer", "held", "frozen"]
const ENDS: Array[String] = ["", "dead", "won"]
const RELICS: Array[String] = [Relics.RETURN, Relics.CATCH, Relics.EDGE, Relics.ORBIT, Relics.SPIT, Relics.SHROUD, Relics.BLOOD,
	Relics.GOLF, Relics.TRAIL, Relics.BANK, Relics.OATH, Relics.PROWL, Relics.FEAST]
# what a hero does at once on its own screen, so that screen needs no telling
const OWN: Array[String] = ["dash", "swing", "clang", "smoke", "shroud", "edge", "hurt", "down", "throw", "take", "recall", "orbit", "spit",
	"burst", "land", "thud", "stand", "hiss", "putt", "bank", "oath", "prowl", "beckon", "lay", "jump", "opens", "hop", "arc"]
# what every screen works out by itself
const LOCAL: Array[String] = ["floor", "far", "breath", "gust", "warmed", "watched", "amiss", "shut", "cooled", "heated"]
# of those, what a guest passes on for the others to see. The rest follows from its reports.
const SHOWN: Array[String] = ["dash", "swing", "clang", "smoke", "shroud", "edge", "hurt", "down", "spit", "oath", "prowl", "beckon", "arc"]


# Null for anything that is not a message.
static func read(text: String) -> Variant:
	var json := JSON.new()
	return json.data if json.parse(text) == OK and json.data is Dictionary else null


static func _ms(seconds: float) -> int:
	return roundi(seconds * 1000.0)


static func hero_row(hero: Hero) -> Array:
	var relics := 0
	for relic in hero.relics:
		relics |= 1 << RELICS.find(relic)
	return [hero.id, roundi(hero.pos.x * 10.0), roundi(hero.pos.y * 10.0), roundi(hero.vel.x), roundi(hero.vel.y), roundi(hero.aim * 100.0),
		hero.hp, hero.max_hp, int(hero.down), roundi(hero.rise * 100.0), hero.swing, _ms(hero.swing_t), roundi(hero.swing_dir * 100.0), hero.swing_side,
		_ms(hero.dash_t), _ms(hero.hurt_t), _ms(hero.safe_t), _ms(hero.edge_t), relics, _ms(hero.hot_t), roundi(hero.chill * 100.0), _ms(hero.reach_t)]


static func hero_pos(row: Array) -> Vector2:
	return Vector2(row[1], row[2]) * 0.1


static func put_hero(hero: Hero, row: Array) -> void:
	hero.vel = Vector2(row[3], row[4])
	hero.aim = row[5] * 0.01
	hero.swing = int(row[10])
	hero.swing_t = row[11] * 0.001
	hero.swing_dir = row[12] * 0.01
	hero.swing_side = int(row[13])
	hero.dash_t = row[14] * 0.001
	hero.hurt_t = row[15] * 0.001
	hero.safe_t = row[16] * 0.001
	hero.edge_t = row[17] * 0.001
	hero.hot_t = row[19] * 0.001
	hero.reach_t = row[21] * 0.001


static func put_life(hero: Hero, row: Array) -> void:
	hero.hp = int(row[6])
	hero.max_hp = int(row[7])
	if hero.down != (row[8] > 0):
		hero.down = row[8] > 0
		hero.down_t = 0.0
		hero.rise = 0.0
		hero.chill = 0.0


static func put_relics(hero: Hero, row: Array) -> void:
	hero.relics.clear()
	for i in RELICS.size():
		if int(row[18]) & (1 << i):
			hero.relics.append(RELICS[i])


static func foe_row(foe: Foe) -> Array:
	var row := [foe.id, KINDS.find(foe.kind), roundi(foe.pos.x * 10.0), roundi(foe.pos.y * 10.0), roundi(foe.face * 100.0), foe.hp, foe.max_hp,
		STATES.find(foe.state), _ms(foe.t), roundi(foe.strike * 100.0)]
	row.append_array(foe.extra())
	return row


static func flame_row(flame: Flame) -> Array:
	return [flame.state, flame.holder, roundi(flame.pos.x * 10.0), roundi(flame.pos.y * 10.0), roundi(flame.z), roundi(flame.fuel * 10.0), int(flame.burning),
		_ms(flame.t), roundi(flame.from.x), roundi(flame.from.y), roundi(flame.to.x), roundi(flame.to.y), _ms(flame.flight), flame.lock, int(flame.nest), flame.thief,
		roundi(flame.far * 100.0), _ms(flame.yearn),
		flame.fed.map(func(feed: String) -> int: return Feeds.ALL.find(feed))]


# Everything a guest can't work out alone, at one moment. Foes still asleep stand where the floor put them.
# whole: also the brush that has burned down long ago, for someone who has only just come.
static func world_row(world: World, stamp: float, whole := false) -> Dictionary:
	var rooms := []
	var seen := 0
	var took := []
	for room in world.dungeon.rooms:
		rooms.append(200 if room.lit else mini(99, roundi(room.kindle * 100.0)))
		seen |= int(room.seen) << room.id
		if world.gifts.any(func(gift: Dictionary) -> bool: return gift.room == room.id):
			took.append([room.id, room.took])
	var doors := 0
	for i in world.dungeon.doors.size():
		doors |= int(world.dungeon.doors[i].open) << i
	return {
		"t": _ms(stamp), "c": _ms(world.time),
		"f": world.foes.filter(func(foe: Foe) -> bool: return foe.awake and foe.hp > 0).map(foe_row),
		"z": world.foes.filter(func(foe: Foe) -> bool: return not foe.awake).map(func(foe: Foe) -> int: return foe.id),
		"h": world.here.map(hero_row),
		"l": flame_row(world.flame),
		"r": rooms, "s": seen, "d": doors,
		"k": world.dungeon.forks.map(func(fork: Dictionary) -> Array: return [fork.way, fork.state]),
		"g": world.gifts.map(func(gift: Dictionary) -> Array: return [gift.id, roundi(gift.pos.x), roundi(gift.pos.y), RELICS.find(gift.relic), gift.room]),
		"y": took,
		"m": world.dishes.map(func(dish: Dictionary) -> Array: return [dish.id, roundi(dish.pos.x), roundi(dish.pos.y), Feeds.ALL.find(dish.feed), dish.room]),
		"o": [] if world.rope.is_empty() else [world.rope.a, world.rope.b, _ms(world.rope.left)],
		"q": [ENDS.find(world.over), int(world.stairs_open), _ms(world.leave_t), world.kills, world.leave_way, int(world.oiled)],
		"v": world.dungeon.rooms.filter(func(room: Room) -> bool: return room.task == Tasks.RIFT).map(func(room: Room) -> Array: return [room.id, room.sun, _ms(room.turning), room.wave]),
		"n": world.candles.map(func(candle: Dictionary) -> int: return ceili(candle.left * 10.0)),
		"b": world.blazes.filter(func(one: Dictionary) -> bool: return whole or not one.done).map(func(one: Dictionary) -> Array: return [one.patch, one.from, _ms(one.at)]),
	}


# Shortens the numbers of an event.
static func event(e: Dictionary) -> Dictionary:
	var out := {}
	for key: String in e:
		out[key] = snappedf(e[key], 0.1 if key == "x" or key == "y" else 0.01) if e[key] is float else e[key]
	return out


# Numbers come out of JSON as fractions; ids and counts have to be whole again.
static func put_event(e: Dictionary) -> Dictionary:
	for key: String in e:
		if e[key] is float and e[key] == floorf(e[key]) and key != "x" and key != "y" and key != "angle":
			e[key] = int(e[key])
	return e
