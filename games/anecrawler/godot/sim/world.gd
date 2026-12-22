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
const SPAWNS := [
	[["husk", "husk"], ["shade", "husk", "husk"], ["warden", "shade", "snuffer", "snuffer"], [], ["husk", "husk", "snuffer", "snuffer"]],
	[["husk", "husk", "shade"], ["warden", "shade", "shade"], ["husk", "husk", "husk", "snuffer", "snuffer"], ["warden", "husk", "husk", "shade"],
		["shade", "shade", "snuffer", "husk"]],
	[["warden", "husk", "husk", "shade"], ["shade", "shade", "shade", "husk"], ["warden", "warden", "husk", "snuffer", "snuffer"],
		["husk", "husk", "husk", "shade", "snuffer", "snuffer"], ["warden", "shade", "shade", "husk"]],
]

var rng := RandomNumberGenerator.new()
var tick := 0
var time := 0.0
var depth := 1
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
# growing circles of cold: {pos, r, hit}
var rings: Array[Dictionary] = []
# relics on offer: {id, pos, relic, room}. Each hero takes one from each room.
var gifts: Array[Dictionary] = []
# {name, x, y, ...}: what the view turns into sparks, shaking and sound. The view empties it.
var events: Array[Dictionary] = []
# steps the world still stands still for the weight of a hit
var freeze := 0
var boss: Foe = null
var stairs_open := false
var leave_t := 0.0
var end_t := 0.0
var kills := 0
# "", "dead" or "won"
var over := ""
var god := false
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
func _init(world_seed: int, players := 1, start_depth := 1) -> void:
	rng.seed = world_seed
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
	seed_state = rng.state
	seed_id = _next_id
	grow()


# Makes the floor from depth, crowd, rng.state and _next_id.
func grow() -> void:
	dungeon = Dungeon.new()
	dungeon.generate(rng, depth)
	foes.clear()
	bolts.clear()
	rings.clear()
	gifts.clear()
	boss = null
	stairs_open = false
	leave_t = 0.0
	var start := dungeon.rooms[0]
	for hero in here:
		hero.pos = start.center() + Vector2(-90 + 36 * (hero.id % 2), 76 + 30 * (hero.id / 2))
		hero.told = hero.pos
		hero.vel = Vector2.ZERO
		hero.push = Vector2.ZERO
		hero.down = false
		hero.swing = 0
		hero.dash_t = 0.0
	flame.state = Flame.HELD
	flame.fuel = maxf(flame.fuel, 55.0)
	flame.burning = true
	flame.pos = heroes[flame.holder].pos
	start.seen = true
	for room in dungeon.rooms:
		_fill(room)
	emit("floor", start.center(), {"depth": depth})


func _fill(room: Room) -> void:
	if room.kind == "start":
		return
	if room.kind == "boss":
		boss = spawn("drinker", room.center() + Vector2(0, -110), room.id)
		_toughen_boss()
		return
	var table: Array = SPAWNS[mini(depth, LAST_DEPTH) - 1]
	var kinds: Array = (table[4] if room.kind == "side" else table[room.id - 1]).duplicate()
	for i in crowd - 1:
		kinds.append("husk" if rng.randf() < 0.6 else "shade")
	for kind: String in kinds:
		spawn(kind, _spot(room), room.id)


func _toughen_boss() -> void:
	(boss as Drinker).scale_to(depth)
	boss.max_hp = int(boss.max_hp * (1.0 + 0.6 * (maxi(crowd, here.size()) - 1)))
	boss.hp = boss.max_hp


# A free place in a room, away from its entrance.
func _spot(room: Room) -> Vector2:
	var best := room.center() + Vector2(0, 60)
	for i in 40:
		var tile := Vector2i(rng.randi_range(room.rect.position.x + 1, room.rect.end.x - 2),
			rng.randi_range(room.rect.position.y + 1, room.rect.end.y - 2))
		var p := (Vector2(tile) + Vector2(0.5, 0.5)) * Dungeon.TILE
		var free := p.distance_to(room.entry) > 250.0 and p.distance_to(room.brazier) > 60.0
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
	for hero in here:
		if not hero.remote:
			hero.step(self, pads[hero.id], DT)
	flame.step(self, DT)
	for foe in foes.duplicate():
		if foe.hp > 0:
			if mirror:
				foe.reflect(self, DT)
			else:
				foe.step(self, DT)
	_step_bolts()
	_step_rings()
	if mirror:
		return
	_step_rooms()
	_step_fallen()
	foes = foes.filter(func(foe: Foe) -> bool: return foe.hp > 0)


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
	return false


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


# Fire bursting outward: wounds and shoves every foe near.
func burst(p: Vector2, reach: float, damage: int, shove: float, by: int) -> void:
	emit("burst", p, {"r": reach, "id": by})
	if heroes[by].remote:
		return
	for foe in foes:
		if foe.pos.distance_to(p) < reach + foe.radius and dungeon.clear_line(p, foe.pos):
			foe.hurt(self, damage, p.direction_to(foe.pos), shove, by)


func kill(foe: Foe, dir: Vector2, by := -1) -> void:
	kills += 1
	stop(7, by)
	if foe == boss:
		freeze = 24
	emit("kill", foe.pos, {"kind": foe.kind, "angle": dir.angle(), "foe": foe.id})
	flame.feed(self, foe.ember, foe.pos)
	if foe == boss:
		_beat_boss()


func _beat_boss() -> void:
	stairs_open = true
	rings.clear()
	for foe in foes:
		if foe != boss and foe.hp > 0:
			foe.hp = 0
			emit("kill", foe.pos, {"kind": foe.kind, "angle": 0.0, "foe": foe.id})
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
	var here := dungeon.room_at(flame.pos)
	for room in dungeon.rooms:
		if room.lit:
			if room == here and not flame.burning and flame.pos.distance_to(room.brazier) < 76.0:
				flame.light(self, 60.0)
			continue
		var near := room == here and room.kind != "boss" and flame.burning and flame.state != Flame.FLYING \
			and flame.pos.distance_to(room.brazier) < KINDLE_REACH
		if near:
			if room.kindle == 0.0:
				emit("kindle", room.brazier)
			room.kindle += DT / (0.5 if room.kind == "start" else 1.6)
			if room.kindle >= 1.0:
				light_room(room)
		else:
			room.kindle = maxf(0.0, room.kindle - DT * 0.7)
	if stairs_open:
		_step_stairs()


func light_room(room: Room) -> void:
	room.lit = true
	room.kindle = 1.0
	if flame.burning:
		flame.fuel = Flame.FULL if room.kind == "start" else minf(Flame.FULL, flame.fuel + Flame.GIFT)
	for hero in here:
		if not hero.down:
			hero.heal(self)
	emit("lit", room.brazier, {"room": room.id})
	for i in dungeon.doors.size():
		var door := dungeon.doors[i]
		if not door.open and (door.a == room.id or door.b == room.id):
			dungeon.open_door(i)
			var rect: Rect2i = door.rect
			emit("door", (Vector2(rect.position) + Vector2(rect.size) * 0.5) * Dungeon.TILE, {"door": i})
	for foe in foes:
		# a warden caught by a lit room never wakes again
		if foe.kind == "warden" and foe.room == room.id and foe.hp > 0:
			foe.hp = 0
			emit("crumble", foe.pos, {"foe": foe.id})
	if room.gift:
		_offer(room)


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
	var wanted := (3 if depth == 1 else 2) + here.size() - 1
	var picks: Array[String] = []
	for from: Array[String] in [pool, known]:
		while picks.size() < wanted and not from.is_empty():
			picks.append(from.pop_at(rng.randi_range(0, from.size() - 1)))
	while picks.size() < maxi(2, here.size()):
		picks.append(Relics.BLOOD)
	for i in picks.size():
		var p := room.brazier + Vector2((i - (picks.size() - 1) * 0.5) * 104.0, 88.0 + (18.0 if picks.size() > 2 and i % 2 == 1 else 0.0))
		gifts.append({"id": _next_id, "pos": p, "relic": picks[i], "room": room.id})
		_next_id += 1
		emit("gift", p)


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
	var there: Hero = null
	for hero in here:
		if not hero.down and hero.pos.distance_to(dungeon.stairs) < 40.0:
			there = hero
	var carried := flame.state == Flame.HELD or flame.state == Flame.ORBIT or flame.pos.distance_to(dungeon.stairs) < 90.0
	leave_t = leave_t + DT if there != null and carried else 0.0
	if leave_t < 0.55:
		return
	if depth >= LAST_DEPTH:
		over = "won"
		emit("won", dungeon.stairs)
		return
	depth += 1
	flame.state = Flame.HELD
	if heroes[flame.holder].gone:
		flame.holder = there.id
	for hero in here:
		hero.heal(self)
	_build()


# ---- The fallen ----

# A fallen hero stands up again when the flame's light reaches them and it has enough to give.
func _step_fallen() -> void:
	var hope := false
	for hero in here:
		if not hero.down:
			hope = true
			continue
		var reached := flame.burning and flame.fuel >= Flame.REVIVE and flame.state != Flame.FLYING \
			and hero.pos.distance_to(flame.pos) < flame.radius() and dungeon.clear_line(flame.pos, hero.pos)
		if reached:
			hope = true
			hero.rise += DT / 1.1
			if hero.rise >= 1.0:
				flame.fuel -= Flame.REVIVE
				hero.stand(self)
				burst(hero.pos, RISE_REACH, RISE_WOUND, RISE_SHOVE, hero.id)
		else:
			hero.rise = 0.0
			hope = hope or hero.down_t < 1.5
	if not hope:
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


# ---- Things in flight ----

func _step_bolts() -> void:
	for bolt in bolts:
		bolt.t += DT
		bolt.pos += bolt.vel * DT
		if dungeon.is_solid(bolt.pos):
			bolt.t = 9.0
			emit("fizz", bolt.pos)
			continue
		for foe in foes:
			if foe.hp > 0 and foe.pos.distance_to(bolt.pos) < foe.radius + 8.0:
				if not heroes[bolt.by].remote:
					foe.hurt(self, 2, bolt.vel.normalized(), 120.0, bolt.by)
				bolt.t = 9.0
				break
	bolts = bolts.filter(func(bolt: Dictionary) -> bool: return bolt.t < 0.5)


func _step_rings() -> void:
	for ring in rings:
		ring.r += 330.0 * DT
		for hero in here:
			var off: float = hero.pos.distance_to(ring.pos) - ring.r
			if absf(off) < 14.0 and not ring.hit.has(hero.id):
				if hero.hurt(self, 1, ring.pos.direction_to(hero.pos), "ring"):
					ring.hit.append(hero.id)
	rings = rings.filter(func(ring: Dictionary) -> bool: return ring.r < 430.0)
