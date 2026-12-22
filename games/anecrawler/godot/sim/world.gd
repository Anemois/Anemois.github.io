class_name World
extends RefCounted
# The whole game state and its rules, stepped 60 times a second. Knows nothing of nodes, input or drawing.

const DT := 1.0 / 60.0
const LAST_DEPTH := 3
const KINDLE_REACH := 66.0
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
var heroes: Array[Hero] = []
var flame := Flame.new()
var foes: Array[Foe] = []
# {pos, vel, t, by}
var bolts: Array[Dictionary] = []
# growing circles of cold: {pos, r, hit}
var rings: Array[Dictionary] = []
# relics on offer: {id, pos, relic, room}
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
var _next_id := 1


func _init(world_seed: int, players := 1, start_depth := 1) -> void:
	rng.seed = world_seed
	for i in players:
		var hero := Hero.new()
		hero.id = i
		heroes.append(hero)
	depth = start_depth
	_build()


func _build() -> void:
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
	for hero in heroes:
		hero.pos = start.center() + Vector2(-90 + 36 * (hero.id % 2), 76 + 30 * (hero.id / 2))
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
		(boss as Drinker).scale_to(depth)
		if heroes.size() > 1:
			boss.max_hp = int(boss.max_hp * (1.0 + 0.6 * (heroes.size() - 1)))
			boss.hp = boss.max_hp
		return
	var table: Array = SPAWNS[mini(depth, LAST_DEPTH) - 1]
	var kinds: Array = (table[4] if room.kind == "side" else table[room.id - 1]).duplicate()
	for i in heroes.size() - 1:
		kinds.append("husk" if rng.randf() < 0.6 else "shade")
	for kind: String in kinds:
		spawn(kind, _spot(room), room.id)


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
	foe.id = _next_id
	_next_id += 1
	foe.pos = pos
	foe.room = room
	foe.face = PI * 0.5
	foes.append(foe)
	return foe


func emit(name: String, pos: Vector2, extra := {}) -> void:
	extra["name"] = name
	extra["x"] = pos.x
	extra["y"] = pos.y
	events.append(extra)


func step(pads: Array[Pad]) -> void:
	for hero in heroes:
		hero.listen(pads[hero.id], DT)
	if over != "":
		end_t += DT
		return
	if freeze > 0:
		freeze -= 1
		return
	tick += 1
	time += DT
	for hero in heroes:
		hero.step(self, pads[hero.id], DT)
	flame.step(self, DT)
	for foe in foes.duplicate():
		if foe.hp > 0:
			foe.step(self, DT)
	_step_bolts()
	_step_rings()
	_step_rooms()
	_step_fallen()
	foes = foes.filter(func(foe: Foe) -> bool: return foe.hp > 0)


# ---- Light ----

func is_lit(p: Vector2) -> bool:
	var room := dungeon.room_at(p)
	if room != null and room.lit:
		return true
	if flame.burning:
		var reach := flame.radius()
		if p.distance_squared_to(flame.pos) < reach * reach and dungeon.clear_line(flame.pos, p):
			return true
	for hero in heroes:
		if hero.edge_t > 0.0 and hero.pos.distance_to(p) < 120.0:
			return true
	return false


# ---- Helpers for heroes and foes ----

func nearest(p: Vector2) -> Hero:
	var best: Hero = null
	for hero in heroes:
		if not hero.down and (best == null or hero.pos.distance_squared_to(p) < best.pos.distance_squared_to(p)):
			best = hero
	return best


# A foe's blow in the direction it aimed at.
func claw(foe: Foe, reach: float, half: float, damage: int) -> void:
	for hero in heroes:
		var way := hero.pos - foe.pos
		if way.length() < reach + Hero.RADIUS and absf(angle_difference(foe.strike, way.angle())) < half:
			hero.hurt(self, damage, way.normalized(), foe.kind)


# Fire bursting outward: wounds and shoves every foe near.
func burst(p: Vector2, reach: float, damage: int, shove: float, by: int) -> void:
	emit("burst", p, {"r": reach})
	for foe in foes:
		if foe.pos.distance_to(p) < reach + foe.radius and dungeon.clear_line(p, foe.pos):
			foe.hurt(self, damage, p.direction_to(foe.pos), shove, by)


func kill(foe: Foe, dir: Vector2) -> void:
	kills += 1
	freeze = maxi(freeze, 7 if foe != boss else 24)
	emit("kill", foe.pos, {"kind": foe.kind, "angle": dir.angle()})
	flame.feed(self, foe.ember, foe.pos)
	if foe == boss:
		_beat_boss()


func _beat_boss() -> void:
	stairs_open = true
	rings.clear()
	for foe in foes:
		if foe != boss and foe.hp > 0:
			foe.hp = 0
			emit("kill", foe.pos, {"kind": foe.kind, "angle": 0.0})
	flame.light(self, Flame.FULL)
	light_room(dungeon.rooms[boss.room])
	emit("stairs", dungeon.stairs)


# ---- Rooms ----

func _step_rooms() -> void:
	for hero in heroes:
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
	for hero in heroes:
		if not hero.down:
			hero.hp = mini(hero.max_hp, hero.hp + 1)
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
			emit("crumble", foe.pos)
	if room.gift:
		_offer(room)


func _offer(room: Room) -> void:
	var pool: Array[String] = []
	for relic in Relics.ALL:
		var taken := false
		for hero in heroes:
			taken = taken or hero.relics.has(relic)
		for gift in gifts:
			taken = taken or gift.relic == relic
		if not taken:
			pool.append(relic)
	var picks: Array[String] = []
	while picks.size() < (3 if depth == 1 else 2) and not pool.is_empty():
		picks.append(pool.pop_at(rng.randi_range(0, pool.size() - 1)))
	if picks.size() < 2:
		picks.append(Relics.BLOOD)
	for i in picks.size():
		var p := room.brazier + Vector2((i - (picks.size() - 1) * 0.5) * 104.0, 88.0 + (18.0 if picks.size() == 3 and i == 1 else 0.0))
		gifts.append({"id": _next_id, "pos": p, "relic": picks[i], "room": room.id})
		_next_id += 1
		emit("gift", p)


func gift_near(p: Vector2) -> int:
	var best := -1
	var gap := 46.0
	for i in gifts.size():
		var away := p.distance_to(gifts[i].pos)
		if away < gap:
			gap = away
			best = i
	return best


func take_gift(i: int, hero: Hero) -> void:
	var gift := gifts[i]
	if gift.relic == Relics.BLOOD:
		hero.max_hp += 1
		hero.hp = hero.max_hp
	else:
		hero.relics.append(gift.relic)
	emit("relic", gift.pos, {"relic": gift.relic, "id": hero.id})
	gifts = gifts.filter(func(other: Dictionary) -> bool: return other.room != gift.room)


func _step_stairs() -> void:
	var there := false
	for hero in heroes:
		there = there or (not hero.down and hero.pos.distance_to(dungeon.stairs) < 40.0)
	var carried := flame.state == Flame.HELD or flame.state == Flame.ORBIT or flame.pos.distance_to(dungeon.stairs) < 90.0
	leave_t = leave_t + DT if there and carried else 0.0
	if leave_t < 0.55:
		return
	if depth >= LAST_DEPTH:
		over = "won"
		emit("won", dungeon.stairs)
		return
	depth += 1
	flame.state = Flame.HELD
	for hero in heroes:
		hero.hp = mini(hero.max_hp, hero.hp + 1)
	_build()


# ---- The fallen ----

# A fallen hero stands up again when the flame's light reaches them and it has enough to give.
func _step_fallen() -> void:
	var hope := false
	for hero in heroes:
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
				burst(hero.pos, 150.0, 4, 520.0, hero.id)
		else:
			hero.rise = 0.0
			hope = hope or hero.down_t < 1.5
	if not hope:
		over = "dead"
		emit("dead", heroes[0].pos)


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
				foe.hurt(self, 2, bolt.vel.normalized(), 120.0, bolt.by)
				bolt.t = 9.0
				break
	bolts = bolts.filter(func(bolt: Dictionary) -> bool: return bolt.t < 0.5)


func _step_rings() -> void:
	for ring in rings:
		ring.r += 330.0 * DT
		for hero in heroes:
			var off: float = hero.pos.distance_to(ring.pos) - ring.r
			if absf(off) < 14.0 and not ring.hit.has(hero.id):
				if hero.hurt(self, 1, ring.pos.direction_to(hero.pos), "ring"):
					ring.hit.append(hero.id)
	rings = rings.filter(func(ring: Dictionary) -> bool: return ring.r < 430.0)
