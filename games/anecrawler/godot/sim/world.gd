class_name World
extends RefCounted
# The whole game state and its rules, stepped 60 times a second. Knows nothing of nodes, input or drawing.
#
# With friends, one player's world is the real one. The others run a mirror of it (net/guest.gd fills it in), in which
# only their own hero acts. Whoever's screen it is decides what that hero hits and what hits it; the rest is the host's.

const DT := 1.0 / 60.0
const LAST_DEPTH := 3
const KINDLE_REACH := 66.0
# the burst of a hero who stands up again
const RISE_REACH := 150.0
const RISE_WOUND := 4
const RISE_SHOVE := 520.0
const LEAVE_TIME := 1.1
const BITE_EVERY := 4.0

var rng := RandomNumberGenerator.new()
var tick := 0
var time := 0.0
var depth := 1
# what kind of floor this is, see place.gd
var place := Place.HALLS
# the floors so far, this one last
var passed: Array[String] = []
# where the stairs lead, in the order of dungeon.ways
var ways: Array[String] = []
# which boss waits on each floor
var bosses_of: Array[String] = ["pair", "bell", "drinker"]
var dungeon: Dungeon
# by id. Who leaves keeps the place in this list and is only gone from here.
var heroes: Array[Hero] = []
var here: Array[Hero] = []
# how many this floor was made for
var crowd := 1
var flame := Flame.new()
var foes: Array[Foe] = []
# {pos, vel, t, by}
var bolts: Array[Dictionary] = []
# growing circles of cold: {pos, r, hit, gap, wide}: nobody is hurt within wide of the angle gap
var rings: Array[Dictionary] = []
# {pos, room, left}: seconds a candle still burns
var candles: Array[Dictionary] = []
# burning brush, and which tiles are on fire right now and for how long (blaze.gd)
var blazes: Array[Dictionary] = []
var hot := {}
# what relics leave on the floor: {pos, left, full, reach, burn, by}
var coals: Array[Dictionary] = []
# true while fire, not a blade, does the wounding
var by_fire := false
var wind_was := -1
# how long the flame has been out since the cold last bit
var out_t := 0.0
# the flame burns half as fast on this floor
var oiled := false
# relics on offer: {id, pos, relic, room}. Each hero takes one from each room.
var gifts: Array[Dictionary] = []
# what lies beside lit bowls for the flame to eat: {id, pos, feed, room}, and the lightning between two friends: {a, b, left} or {}
var dishes: Array[Dictionary] = []
var rope := {}
# {name, x, y, ...}: what the view turns into sparks, shaking and sound. The view empties it.
var events: Array[Dictionary] = []
# steps the world still stands still for the weight of a hit
var freeze := 0
# the boss, or the one of a pair that still stands
var boss: Foe = null
var bosses: Array[Foe] = []
var stairs_open := false
var leave_t := 0.0
# the stairs someone stands on with the flame, or -1
var leave_way := -1
var end_t := 0.0
var kills := 0
# "", "dead" or "won"
var over := ""
# when a husk last struck, see its turns (foes/husk.gd)
var clawed := -9.0
# the flame can still lift the last who fell, when nobody stands: once in a run (bond.gd)
var mercy := true
var god := false
# nobody and nothing can come to harm just now, see Rift.quiet
var quiet := false
# the hero of this screen
var mine := 0
# friends on other screens are in it
var shared := false
# this is a guest's picture of the host's world
var mirror := false
# in a mirror: what my hero did that the host has to carry out
var reports: Array[Array] = []
# in the host's world: what happened to heroes who live on other screens: [hero id, what, value]
var orders: Array[Array] = []
# what the floor grew from, so that a guest can grow the same one
var seed_state := 0
var seed_id := 1
var _next_id := 1


# With no players it stays empty, for a guest to fill.
# start_place "" draws one.
func _init(world_seed: int, players := 1, start_depth := 1, start_place := Place.HALLS, first_boss := "") -> void:
	rng.seed = world_seed
	if rng.randf() < 0.5:
		bosses_of = ["bell", "pair", "drinker"]
	if first_boss != "":
		bosses_of.erase(first_boss)
		bosses_of.insert(clampi(start_depth, 1, LAST_DEPTH) - 1, first_boss)
	place = start_place if start_place != "" else Place.ALL[rng.randi_range(0, Place.ALL.size() - 1)]
	for i in players:
		add_hero()
	depth = start_depth
	if players > 0:
		_build()


func add_hero() -> Hero:
	var hero := Hero.new()
	hero.id = heroes.size()
	heroes.append(hero)
	count_heroes()
	return hero


func count_heroes() -> void:
	here = heroes.filter(func(hero: Hero) -> bool: return not hero.gone)


func _build() -> void:
	crowd = here.size()
	passed.append(place)
	ways.clear()
	var left := Place.ALL.filter(func(one: String) -> bool: return not passed.has(one))
	while depth < LAST_DEPTH and ways.size() < 2:
		ways.append(left.pop_at(rng.randi_range(0, left.size() - 1)))
	seed_state = rng.state
	seed_id = _next_id
	grow()


# Makes the floor from depth, place, bosses_of, crowd, rng.state and _next_id.
func grow() -> void:
	dungeon = Dungeon.new()
	dungeon.generate(rng, depth, place, boss_kind())
	foes.clear()
	bolts.clear()
	rings.clear()
	gifts.clear()
	dishes.clear()
	rope = {}
	blazes.clear()
	hot.clear()
	coals.clear()
	candles.clear()
	for spot in dungeon.candles:
		candles.append({"pos": spot.pos, "room": spot.room, "left": 0.0})
	oiled = false
	wind_was = -1
	bosses = []
	boss = null
	stairs_open = false
	leave_t = 0.0
	leave_way = -1
	var start := dungeon.rooms[0]
	for hero in here:
		hero.pos = start.center() + Vector2(-90 + 36 * (hero.id % 2), 76 + 30 * (hero.id / 2))
		hero.told = hero.pos
		hero.vel = Vector2.ZERO
		hero.push = Vector2.ZERO
		hero.down = false
		hero.rise = 0.0
		hero.chill = 0.0
		hero.swing = 0
		hero.dash_t = 0.0
		hero.oath = true
	flame.nest = false
	flame.thief = -1
	flame.lock = -1
	flame.far = 0.0
	flame.state = Flame.HELD
	flame.fuel = maxf(flame.fuel, 55.0)
	flame.burning = true
	flame.pos = heroes[flame.holder].pos
	start.seen = true
	Packs.deal(rng, dungeon.rooms, place, depth)
	for room in dungeon.rooms:
		_fill(room)
	emit("floor", start.center(), {"depth": depth})


func boss_kind() -> String:
	return bosses_of[clampi(depth, 1, LAST_DEPTH) - 1]


func _fill(room: Room) -> void:
	if room.kind == "start":
		return
	if room.kind == "boss":
		match boss_kind():
			"pair":
				bosses = [spawn("dusk", room.center() + Vector2(-150, -90), room.id), spawn("glare", room.center() + Vector2(150, -90), room.id)]
			"bell":
				bosses = [spawn("bell", room.center() + Vector2(0, -100), room.id)]
			_:
				bosses = [spawn("drinker", room.center() + Vector2(0, -110), room.id)]
		boss = bosses[0]
		_toughen_boss()
		return
	var step := 2.0 if room.kind == "side" else float(room.step)
	room.budget = [2.4, 5.0, 7.8][mini(depth, LAST_DEPTH) - 1] + 0.3 * step
	var share := 1.0
	match room.task:
		Tasks.VIGIL, Tasks.AMBUSH, Tasks.RIFT:
			share = 0.0
		Tasks.CANDLES:
			share = 0.55
	if room.kind == "side":
		share = 1.25
	if share > 0.0:
		# the first fight of a run is an easy one, for a party too
		people(room, share, 0.4 if room.step == 1 and depth == 1 and room.kind == "fight" else share)


# Puts the group of a room in its place. share: this much of what the room is worth, and of what a party adds to it.
func people(room: Room, share := 1.0, more := 1.0) -> void:
	var kinds := Packs.foes(room.pack, Packs.worth(room.budget * share, depth, crowd, more), crowd)
	var spots := Packs.stand(self, room, kinds)
	for i in kinds.size():
		spawn(kinds[i], spots[i], room.id)


func _toughen_boss() -> void:
	for one in bosses:
		one.scale_to(depth)
		one.max_hp = int(one.max_hp * (1.0 + 0.6 * (maxi(crowd, here.size()) - 1)))
		one.hp = one.max_hp


# Candles only catch once their boss is awake, or its room would be solved before it begins.
func boss_minds_candles(room: Room) -> bool:
	return room.kind != "boss" or boss.awake and boss.hp > 0 and boss.state != "open"


func some_tile(room: Room) -> Vector2:
	for i in 30:
		var tile := Vector2i(rng.randi_range(room.rect.position.x + 1, room.rect.end.x - 2), rng.randi_range(room.rect.position.y + 1, room.rect.end.y - 2))
		var p := (Vector2(tile) + Vector2(0.5, 0.5)) * Dungeon.TILE
		if not dungeon.is_solid(p) and p.distance_to(room.brazier) > 50.0:
			return p
	return room.brazier + Vector2(0, 50)


# A free place in a room, away from its entrance.
func spot(room: Room) -> Vector2:
	var best := room.brazier + Vector2(0, 60)
	for i in 40:
		var tile := Vector2i(rng.randi_range(room.rect.position.x + 1, room.rect.end.x - 2),
			rng.randi_range(room.rect.position.y + 1, room.rect.end.y - 2))
		var p := (Vector2(tile) + Vector2(0.5, 0.5)) * Dungeon.TILE
		var free := not dungeon.is_solid(p) and room.from_entry(p) > 250.0 and p.distance_to(room.brazier) > 60.0
		for pillar in dungeon.pillars:
			free = free and p.distance_to(pillar) > 50.0
		for foe in foes:
			free = free and p.distance_to(foe.pos) > 60.0
		if free:
			return p
	return best


func spawn(kind: String, pos: Vector2, room: int) -> Foe:
	var foe := make(kind)
	foe.id = _next_id
	_next_id += 1
	foe.pos = pos
	foe.room = room
	foe.face = PI * 0.5
	foes.append(foe)
	return foe


static func make(kind: String) -> Foe:
	var foe: Foe
	match kind:
		"husk":
			foe = Husk.new()
		"shade":
			foe = Shade.new()
		"warden":
			foe = Warden.new()
		"snuffer":
			foe = Snuffer.new()
		"daw":
			foe = Daw.new()
		"dusk", "glare":
			foe = Twin.new(kind)
		"bell":
			foe = Bell.new()
		_:
			foe = Drinker.new()
	return foe


func foe_by(id: int) -> Foe:
	for foe in foes:
		if foe.id == id:
			return foe
	return null


func emit(name: String, pos: Vector2, extra := {}) -> void:
	extra["name"] = name
	extra["x"] = pos.x
	extra["y"] = pos.y
	events.append(extra)


func step(pads: Array[Pad]) -> void:
	for hero in here:
		if hero.remote:
			hero.glide(self, DT)
		else:
			hero.listen(pads[hero.id], DT)
	if over != "":
		end_t += DT
		return
	if freeze > 0:
		freeze -= 1
		return
	tick += 1
	time += DT
	quiet = Rift.quiet(self)
	if quiet and not mirror:
		Rift.hush(self)
	for hero in here:
		if not hero.remote:
			hero.step(self, pads[hero.id], DT)
	Wind.step(self)
	flame.step(self, DT)
	for foe in foes.duplicate():
		if foe.hp > 0:
			if mirror:
				foe.reflect(self, DT)
			else:
				foe.step(self, DT)
	Blaze.step(self)
	Feeds.step(self)
	_step_bolts()
	_step_rings()
	Tasks.tolls(self)
	Rift.watch(self)
	_bite()
	if mirror:
		return
	_step_rooms()
	_step_fallen()
	foes = foes.filter(func(foe: Foe) -> bool: return foe.hp > 0)


# While the flame is out, the cold bites everyone who stands in the dark. On each screen it bites the hero who lives there.
func _bite() -> void:
	out_t = 0.0 if flame.burning or quiet else out_t + DT
	if out_t < BITE_EVERY:
		return
	out_t = 0.0
	for hero in here:
		if not hero.remote and not hero.down and not is_lit(hero.pos) and hero.hurt(self, 1, Vector2.ZERO, "cold"):
			emit("frost", hero.pos, {"id": hero.id, "bite": true})


# The weight of a hit: the world stands still. With friends in it, only for the one who struck, and shorter.
func stop(steps: int, by: int) -> void:
	if not shared or mirror and by == mine:
		freeze = maxi(freeze, steps)
	elif by == mine:
		freeze = maxi(freeze, mini(steps, 3))


# ---- Light ----

func is_lit(p: Vector2) -> bool:
	var room := dungeon.room_at(p)
	if room != null and room.lit:
		return true
	if flame.burning:
		var reach := flame.radius()
		if p.distance_squared_to(flame.pos) < reach * reach and dungeon.clear_line(flame.pos, p):
			return true
	for hero in here:
		if hero.edge_t > 0.0 and hero.pos.distance_to(p) < 120.0:
			return true
	for foe in bosses:
		var shine := foe.shines()
		if shine > 0.0 and foe.pos.distance_to(p) < shine:
			return true
	return Blaze.lights(self, p)


# ---- Helpers for heroes and foes ----

func nearest(p: Vector2) -> Hero:
	var best: Hero = null
	for hero in here:
		if not hero.down and (best == null or hero.pos.distance_squared_to(p) < best.pos.distance_squared_to(p)):
			best = hero
	return best


# A foe's blow in the direction it aimed at.
func claw(foe: Foe, reach: float, half: float, damage: int) -> void:
	for hero in here:
		var way := hero.pos - foe.pos
		if way.length() < reach + Hero.RADIUS and absf(angle_difference(foe.strike, way.angle())) < half:
			hero.hurt(self, damage, way.normalized(), foe.kind)


# Fire bursting outward: wounds and shoves every foe near. through: that of a thrown flame, to which a shade is only smoke
# and which the others share among them (Cast.share).
# how: "burst", or "opens" for the light that comes back to a hand, which only shoves and burns no brush.
func burst(p: Vector2, reach: float, damage: int, shove: float, by: int, stuns := false, through := false, how := "burst") -> void:
	if how == "burst":
		if heroes[by].relics.has(Relics.FEAST) and flame.fuel > 70.0:
			reach *= 1.6
			damage += 3
		Blaze.light(self, p, reach * 0.6)
	emit(how, p, {"r": reach, "id": by})
	if heroes[by].remote:
		return
	by_fire = true
	var near := foes.filter(func(foe: Foe) -> bool: return foe.pos.distance_to(p) < reach + foe.radius and dungeon.clear_line(p, foe.pos))
	near.sort_custom(func(a: Foe, b: Foe) -> bool: return a.pos.distance_squared_to(p) < b.pos.distance_squared_to(p))
	var nth := 0
	for foe: Foe in near:
		if through and foe.kind == "shade":
			emit("smoke", foe.pos, {"angle": p.angle_to_point(foe.pos)})
			continue
		var way := p.direction_to(foe.pos)
		if through:
			way = (way + flame.from.direction_to(p) * Cast.ONWARD).normalized()
		if foe.hurt(self, Cast.share(damage, nth) if through else damage, way, shove, by, stuns):
			nth += 1
	by_fire = false


func kill(foe: Foe, dir: Vector2, by := -1) -> void:
	kills += 1
	stop(7, by)
	var last := bosses.has(foe) and not bosses.any(func(one: Foe) -> bool: return one.hp > 0)
	if last:
		freeze = 24
	emit("kill", foe.pos, {"kind": foe.kind, "angle": dir.angle(), "foe": foe.id, "by": by})
	var ember := foe.ember
	if by_fire and by >= 0 and heroes[by].relics.has(Relics.FEAST):
		ember *= 2.0
	flame.feed(self, ember, foe.pos)
	if by >= 0:
		heroes[by].killed(self)
		if heroes[by].down:
			Fallen.fed(self, foe)
	if last:
		_beat_boss()
	elif bosses.has(foe):
		mourn(foe)


# One of a pair has fallen: the other is the boss now.
func mourn(foe: Foe) -> void:
	for one in bosses:
		if one != foe and one.hp > 0:
			boss = one


func _beat_boss() -> void:
	stairs_open = true
	rings.clear()
	for foe in foes:
		if foe != boss and foe.hp > 0:
			foe.hp = 0
			emit("kill", foe.pos, {"kind": foe.kind, "angle": 0.0, "foe": foe.id, "by": -1})
	flame.light(self, Flame.FULL)
	light_room(dungeon.rooms[boss.room])
	emit("stairs", dungeon.stairs)


# ---- Rooms ----

func _step_rooms() -> void:
	for hero in here:
		var room := dungeon.room_at(hero.pos)
		if room != null and not room.seen:
			room.seen = true
			emit("enter", room.center(), {"room": room.id, "kind": room.kind})
	if not mirror:
		Forks.step(self)
	Tasks.step(self)
	if stairs_open:
		_step_stairs()


func light_room(room: Room) -> void:
	Forks.choose(self, room)
	room.lit = true
	room.kindle = 1.0
	flame.nest = false
	if flame.burning and room.kind != "side":
		flame.fuel = Flame.FULL if room.kind == "start" else minf(Flame.FULL, flame.fuel + Flame.GIFT)
	for hero in here:
		if not hero.down:
			hero.heal(self)
	emit("lit", room.brazier, {"room": room.id})
	for i in dungeon.doors.size():
		var door := dungeon.doors[i]
		if not door.open and not door.toll and not door.shut and (door.a == room.id or door.b == room.id):
			open(i)
	for foe in foes:
		# a warden caught by a lit room never wakes again
		if foe.kind == "warden" and foe.room == room.id and foe.hp > 0:
			foe.hp = 0
			emit("crumble", foe.pos, {"foe": foe.id})
	match room.prize:
		"heart":
			for hero in here:
				hero.give(self, Relics.BLOOD)
			emit("heart", room.brazier)
		"oil":
			oiled = true
			flame.light(self, Flame.FULL)
			emit("oil", room.brazier)
	if room.gift:
		_offer(room)
	Feeds.serve(self, room)


func open(i: int) -> void:
	dungeon.open_door(i)
	emit("door", Dungeon.gate(dungeon.doors[i]), {"door": i, "toll": dungeon.doors[i].toll})


# One more than there are heroes to choose, and first of all what nobody has yet.
func _offer(room: Room) -> void:
	var pool: Array[String] = []
	var known: Array[String] = []
	for relic in Relics.ALL:
		var owners := here.filter(func(hero: Hero) -> bool: return hero.relics.has(relic)).size()
		if gifts.any(func(gift: Dictionary) -> bool: return gift.relic == relic):
			owners += 1
		if owners == 0:
			pool.append(relic)
		elif owners < here.size():
			known.append(relic)
	var wanted := 2 + here.size()
	var picks: Array[String] = []
	for from: Array[String] in [pool, known]:
		while picks.size() < wanted and not from.is_empty():
			picks.append(from.pop_at(rng.randi_range(0, from.size() - 1)))
	while picks.size() < maxi(2, here.size()):
		picks.append(Relics.BLOOD)
	for i in picks.size():
		var p := _shelf(room, Vector2((i - (picks.size() - 1) * 0.5) * 104.0, 88.0 + (18.0 if picks.size() > 2 and i % 2 == 1 else 0.0)))
		gifts.append({"id": _next_id, "pos": p, "relic": picks[i], "room": room.id})
		_next_id += 1
		emit("gift", p)


# Where an offer stands: below the brazier, or above it when there is no room.
func _shelf(room: Room, off: Vector2) -> Vector2:
	for flip: float in ([-1.0, 1.0] if dungeon.over_rift(room.brazier + Vector2(0, 100)) else [1.0, -1.0]):
		var p := room.brazier + Vector2(off.x, off.y * flip)
		if not dungeon.is_solid(p) and not dungeon.is_solid(p + Vector2(20, 0)) and not dungeon.is_solid(p - Vector2(20, 0)):
			return p
	return dungeon.slide(room.brazier, Vector2.ZERO, 40.0) + Vector2(off.x * 0.3, 40.0)


func gift_near(hero: Hero) -> int:
	var best := -1
	var gap := 46.0
	for i in gifts.size():
		var away := hero.pos.distance_to(gifts[i].pos)
		if away < gap and may_take(gifts[i], hero):
			gap = away
			best = i
	return best


func may_take(gift: Dictionary, hero: Hero) -> bool:
	return not dungeon.rooms[gift.room].took.has(hero.id)


# The first relic this hero may still choose, or null.
func gift_for(hero: Hero) -> Variant:
	for gift in gifts:
		if may_take(gift, hero):
			return gift
	return null


func take_gift(i: int, hero: Hero) -> void:
	var gift := gifts[i]
	if mirror:
		reports.append(["gift", gift.id])
		return
	hero.give(self, gift.relic)
	emit("relic", gift.pos, {"relic": gift.relic, "id": hero.id})
	dungeon.rooms[gift.room].took.append(hero.id)
	gifts.remove_at(i)
	clear_gifts()


# An offer stays until everyone here has taken from it.
func clear_gifts() -> void:
	gifts = gifts.filter(func(gift: Dictionary) -> bool:
		return here.any(func(hero: Hero) -> bool: return may_take(gift, hero)))


func _step_stairs() -> void:
	# who carries the flame decides, and a flame on the steps belongs to whoever is there
	var there: Hero = null
	var way := -1
	for hero in here:
		if hero.down or flame.state in [Flame.HELD, Flame.ORBIT] and flame.holder != hero.id:
			continue
		for i in dungeon.ways.size():
			var p := dungeon.ways[i]
			if hero.pos.distance_to(p) < 46.0 and (flame.state in [Flame.HELD, Flame.ORBIT] or flame.pos.distance_to(p) < 90.0):
				there = hero
				way = i
	leave_t = leave_t + DT if there != null and way == leave_way else 0.0
	leave_way = way
	if leave_t < LEAVE_TIME:
		return
	if depth >= LAST_DEPTH:
		over = "won"
		emit("won", dungeon.stairs)
		return
	place = ways[way]
	depth += 1
	flame.state = Flame.HELD
	if heroes[flame.holder].gone:
		flame.holder = there.id
	for hero in here:
		hero.heal(self)
		hero.heal(self)
	_build()


# ---- The fallen ----

# A party lifts its fallen (bond.gd), and whoever is alone has the flame for that (fallen.gd).
func _step_fallen() -> void:
	if Bond.party(self):
		if not Bond.step(self):
			over = "dead"
			emit("dead", heroes[0].pos)
		return
	if not Fallen.step(self):
		over = "dead"
		emit("dead", heroes[0].pos)


# ---- Friends ----

# A friend comes in, into the first empty place, beside the flame.
func welcome() -> Hero:
	var hero: Hero = null
	for one in heroes:
		if one.gone:
			hero = one
			break
	if hero == null:
		hero = add_hero()
	hero.gone = false
	hero.down = false
	hero.rise = 0.0
	hero.chill = 0.0
	hero.hp = hero.max_hp
	hero.safe_t = 2.0
	count_heroes()
	var hub := flame.pos if flame.burning else heroes[mine].pos
	hero.pos = dungeon.slide(hub, Vector2.ZERO, Hero.RADIUS)
	for i in 8:
		var p := hub + Vector2.from_angle(PI * 0.5 + i * TAU / 8.0) * 46.0
		if not dungeon.is_solid(p) and dungeon.clear_line(hub, p):
			hero.pos = dungeon.slide(p, Vector2.ZERO, Hero.RADIUS)
			break
	if boss != null and not boss.awake and boss.hp > 0:
		_toughen_boss()
	emit("joined", hero.pos, {"id": hero.id})
	return hero


func farewell(hero: Hero) -> void:
	if hero.gone:
		return
	if flame.holder == hero.id:
		flame.drop(self)
	hero.gone = true
	count_heroes()
	clear_gifts()
	Bond.not_alone_in_the_dark(self)
	emit("left", hero.pos, {"id": hero.id})


# The host is no more: this mirror becomes a world of its own, with only my hero in it.
func wake_alone() -> void:
	mirror = false
	shared = false
	reports.clear()
	rng.randomize()
	_next_id += 100000
	for hero in heroes:
		if hero.id != mine:
			farewell(hero)
	for foe in foes:
		foe.wake_alone(self)
	for room in dungeon.rooms:
		if room.task == Tasks.VIGIL:
			room.wave = ceili(room.kindle * 3.0)
		elif room.task == Tasks.RIFT:
			room.turns = floori(room.kindle * Rift.parts(self) + 0.01)
		elif room.task == Tasks.AMBUSH:
			room.sprung = foes.any(func(foe: Foe) -> bool: return foe.room == room.id)


# ---- Things in flight ----

func _step_bolts() -> void:
	for bolt in bolts:
		bolt.t += DT
		bolt.pos += bolt.vel * DT
		if dungeon.is_wall(bolt.pos):
			bolt.t = 9.0
			emit("fizz", bolt.pos)
			continue
		Blaze.light(self, bolt.pos, 0.0)
		for foe in foes:
			if foe.hp > 0 and foe.pos.distance_to(bolt.pos) < foe.radius + 8.0:
				if not heroes[bolt.by].remote:
					foe.hurt(self, 2, bolt.vel.normalized(), 120.0, bolt.by)
				bolt.t = 9.0
				break
	bolts = bolts.filter(func(bolt: Dictionary) -> bool: return bolt.t < 0.5)


# A ring of cold, with a gap where gap points when wide is not 0.
func ring(p: Vector2, gap := 0.0, wide := 0.0) -> void:
	rings.append({"pos": p, "r": 30.0, "hit": [] as Array[int], "gap": gap, "wide": wide})
	emit("ring", p, {"gap": gap, "wide": wide})


func _step_rings() -> void:
	for ring in rings:
		ring.r += 330.0 * DT
		for hero in here:
			var off: float = hero.pos.distance_to(ring.pos) - ring.r
			if absf(off) < 14.0 and not ring.hit.has(hero.id):
				if ring.get("wide", 0.0) > 0.0 and absf(angle_difference(ring.gap, (hero.pos - ring.pos).angle())) < ring.wide:
					continue
				if hero.hurt(self, 1, ring.pos.direction_to(hero.pos), "ring"):
					ring.hit.append(hero.id)
	rings = rings.filter(func(ring: Dictionary) -> bool: return ring.r < 430.0)
