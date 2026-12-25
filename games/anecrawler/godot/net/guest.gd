class_name Guest
extends RefCounted
# A guest's end. Keeps a mirror of the host's world a moment behind it, between two pieces of news, and lets my own hero
# live in it right now. What that hero does shows at once and is reported; until the host's answer is back, the guess stays.

const GAP := 0.031
# how long to wait for an answer before giving up on it
const DOUBT := 1.2
const FRICTION := 1700.0

var world: World
var line: Line
var clock := NetClock.new()
# since the last word from the host
var quiet := 0.0
var away := false
var refused := ""
# a new run began, or I just came: the view has to start over
var fresh := false
# the host's time that the mirror shows, in seconds
var shown := 0.0
var _floor := 0
# parsed news, oldest first
var _news: Array[Dictionary] = []
var _events: Array[Array] = []
var _orders: Array[Array] = []
var _obeyed := 0
var _dead := {}
# my blows that the host has yet to answer, by foe: {push, age, back, heavy, damage}. back runs once the answer is there.
var _shoves := {}
var _out: Array[Array] = []
var _reported := 0
# the number of my last report about the flame
var _flame_at := 0
var _since := 0.0


func _init(over: Line) -> void:
	line = over


func greet() -> void:
	line.send("", JSON.stringify({"hi": Wire.VERSION}))


func hear(news: Array) -> void:
	if news[0] != "text":
		return
	quiet = 0.0
	var text: String = news[2]
	if not (text.begins_with("F") or text.begins_with("S")):
		var word: Variant = Wire.read(text)
		if word != null:
			refused = word.get("no", refused)
			away = word.get("away", away)
		return
	var cut := text.find("\n")
	var mine: Variant = Wire.read(text.substr(1, cut - 1))
	var all: Variant = Wire.read(text.substr(cut + 1))
	if mine == null or all == null:
		return
	all["at"] = all.t * 0.001
	var foes := {}
	for row: Array in all.f:
		foes[int(row[0])] = row
	all["foes"] = foes
	var asleep := {}
	for id: float in all.z:
		asleep[int(id)] = true
	all["asleep"] = asleep
	if text[0] == "F":
		_new_floor(mine, all)
	elif world != null:
		all["heard"] = int(mine.k)
		for one: Array in mine.e:
			_events.append([all.at - one[0] * 0.001, Wire.put_event(one[1])])
		for order: Array in mine.o:
			_orders.append([all.at, order])
		_news.append(all)
		clock.heard(all.at)


func _new_floor(start: Dictionary, all: Dictionary) -> void:
	if start.fresh or world == null:
		world = World.new(0, 0)
		world.mirror = true
		world.shared = true
		fresh = true
	while world.heroes.size() < int(start.n):
		world.add_hero()
	world.mine = int(start.you)
	for hero in world.heroes:
		hero.remote = hero.id != world.mine
	world.god = start.god
	world.depth = int(start.depth)
	world.crowd = int(start.crowd)
	world.place = start.place
	world.bosses_of.assign(start.bosses)
	world.passed.assign(start.passed)
	world.ways.assign(start.ways)
	world.rng.state = str(start.seed).to_int()
	world.seed_id = int(start.first)
	world._next_id = world.seed_id
	world.grow()
	_floor = int(start.w)
	_events.clear()
	_orders.clear()
	_obeyed = 0
	_dead.clear()
	_shoves.clear()
	_out.clear()
	_reported = 0
	_flame_at = 0
	world.reports.clear()
	world.flame.ahead = false
	all["heard"] = 0
	_news.assign([all])
	clock.restart(all.at)
	shown = clock.now
	_enter(all)
	for row: Array in all.h:
		if int(row[0]) == world.mine:
			var hero := world.heroes[world.mine]
			hero.pos = Wire.hero_pos(row)
			Wire.put_hero(hero, row)
			Wire.put_life(hero, row)
			Wire.put_relics(hero, row)
	_place()


# ---- Showing the host's world ----

# Before each step. left: how many steps this frame still has, so that they share the time evenly.
func before_step(left: int) -> void:
	_take_reports()
	if world.freeze > 0:
		return
	var gap := clock.now - shown
	if absf(gap) > 0.6:
		shown = clock.now
	else:
		shown += clampf(gap / left, 0.0, World.DT * 2.0)
	while _news.size() > 1 and _news[1].at <= shown:
		_news.pop_front()
		_enter(_news[0])
	while not _orders.is_empty() and _orders[0][0] <= shown:
		_obey(_orders.pop_front()[1])
	while not _events.is_empty() and _events[0][0] <= shown:
		_play(_events.pop_front()[1])
	for id: int in _shoves:
		for shove: Dictionary in _shoves[id]:
			shove.age += World.DT
			if shove.back >= 0.0:
				shove.back += World.DT
			elif shove.age > DOUBT:
				shove.back = 0.0
	_place()


# What does not glide but changes from one piece of news to the next.
func _enter(all: Dictionary) -> void:
	for foe in world.foes.duplicate():
		if not all.foes.has(foe.id) and not all.asleep.has(foe.id):
			_remove(foe)
	for id: int in all.foes:
		if _dead.has(id):
			continue
		var row: Array = all.foes[id]
		var foe := world.foe_by(id)
		if foe == null:
			foe = World.make(Wire.KINDS[int(row[1])])
			foe.id = id
			foe.pos = Vector2(row[2], row[3]) * 0.1
			var room := world.dungeon.room_at(foe.pos)
			foe.room = room.id if room != null else 0
			world.foes.append(foe)
		foe.awake = true
		foe.hp = int(row[5])
		foe.max_hp = int(row[6])
	var there := {}
	for row: Array in all.h:
		var id := int(row[0])
		there[id] = true
		while world.heroes.size() <= id:
			world.add_hero().remote = true
		var hero := world.heroes[id]
		if id == world.mine:
			hero.rise = row[9] * 0.01
			hero.chill = row[20] * 0.01
			continue
		if hero.gone:
			hero.gone = false
			hero.pos = Wire.hero_pos(row)
		Wire.put_hero(hero, row)
		Wire.put_life(hero, row)
		Wire.put_relics(hero, row)
		hero.rise = row[9] * 0.01
		hero.chill = row[20] * 0.01
	for hero in world.heroes:
		if hero.id != world.mine:
			hero.gone = not there.has(hero.id)
	world.count_heroes()
	_enter_rooms(all)
	world.over = Wire.ENDS[int(all.q[0])]
	world.stairs_open = all.q[1] > 0
	world.leave_t = all.q[2] * 0.001
	world.kills = int(all.q[3])
	world.leave_way = int(all.q[4])
	world.oiled = all.q[5] > 0
	for i in world.candles.size():
		world.candles[i].left = all.n[i] * 0.1
	for row: Array in all.b:
		if not world.blazes.any(func(one: Dictionary) -> bool: return one.patch == int(row[0])):
			world.blazes.append({"patch": int(row[0]), "from": int(row[1]), "at": row[2] * 0.001, "done": false})


func _enter_rooms(all: Dictionary) -> void:
	for room in world.dungeon.rooms:
		room.lit = all.r[room.id] > 100
		room.kindle = minf(1.0, all.r[room.id] * 0.01)
		room.seen = int(all.s) & (1 << room.id) > 0
	for row: Array in all.v:
		var room := world.dungeon.rooms[int(row[0])]
		room.sun = int(row[1])
		room.turning = row[2] * 0.001
		room.wave = int(row[3])
		# the fire comes in whole hundredths
		room.turns = floori(room.kindle * Rift.parts(world) + 0.025)
	for i in world.dungeon.forks.size():
		Forks.put(world, i, int(all.k[i][0]), int(all.k[i][1]))
	for i in world.dungeon.doors.size():
		if int(all.d) & (1 << i) and not world.dungeon.doors[i].open:
			world.dungeon.open_door(i)
	world.gifts.assign(all.g.map(func(row: Array) -> Dictionary:
		return {"id": int(row[0]), "pos": Vector2(row[1], row[2]), "relic": Wire.RELICS[int(row[3])], "room": int(row[4])}))
	world.dishes.assign(all.m.map(func(row: Array) -> Dictionary:
		return {"id": int(row[0]), "pos": Vector2(row[1], row[2]), "feed": Feeds.ALL[int(row[3])], "room": int(row[4])}))
	world.rope = {} if all.o.is_empty() else {"a": int(all.o[0]), "b": int(all.o[1]), "left": all.o[2] * 0.001}
	for one: Array in all.y:
		world.dungeon.rooms[int(one[0])].took.assign(one[1].map(func(id: float) -> int: return int(id)))


func _remove(foe: Foe) -> void:
	foe.hp = 0
	_dead[foe.id] = true
	world.foes.erase(foe)
	if foe == world.boss:
		world.mourn(foe)


# What glides: everything between two pieces of news.
func _place() -> void:
	var a := _news[0]
	var b := _news[1] if _news.size() > 1 else a
	var part := clampf(inverse_lerp(a.at, b.at, shown), 0.0, 1.0) if b.at > a.at else 0.0
	world.time = lerpf(a.c, b.c, part) * 0.001
	for foe in world.foes:
		if a.foes.has(foe.id):
			_place_foe(foe, a, b, part)
	for row: Array in a.h:
		var hero := world.heroes[int(row[0])]
		if hero.id == world.mine:
			continue
		var next := row
		for other: Array in b.h:
			if other[0] == row[0]:
				next = other
		var from := Wire.hero_pos(row)
		var to := Wire.hero_pos(next)
		hero.pos = from.lerp(to, part) if from.distance_to(to) < 200.0 else from
		hero.vel = Vector2(row[3], row[4]).lerp(Vector2(next[3], next[4]), part)
		hero.aim = lerp_angle(row[5] * 0.01, next[5] * 0.01, part)
	_place_flame(a, b, part)


func _place_foe(foe: Foe, a: Dictionary, b: Dictionary, part: float) -> void:
	var row: Array = a.foes[foe.id]
	var next: Array = b.foes.get(foe.id, row)
	var at := (Vector2(row[2], row[3]) * 0.1).lerp(Vector2(next[2], next[3]) * 0.1, part)
	foe.face = lerp_angle(row[4] * 0.01, next[4] * 0.01, part)
	# a state that begins between the two begins at its own moment
	var begun: float = a.at - row[8] * 0.001
	var begins: float = b.at - next[8] * 0.001
	if begins > begun + 0.03 and shown >= clampf(begins, a.at, b.at):
		row = next
		begun = begins
	foe.state = Wire.STATES[int(row[7])]
	foe.t = shown - begun
	foe.strike = row[9] * 0.01
	if row.size() > 10:
		foe.set_extra(row.slice(10))
	if _shoves.has(foe.id):
		at = _shoved(foe, at)
	foe.pos = at


# My blow throws a foe back at once. When the host's own version of it arrives, that much is taken off again.
func _shoved(foe: Foe, at: Vector2) -> Vector2:
	var off := Vector2.ZERO
	var open := 0
	var reels := -1.0
	var list: Array = _shoves[foe.id]
	for shove: Dictionary in list:
		off += shove.push * (_way(shove.push.length(), shove.age) - _way(shove.push.length(), shove.back))
		if shove.back < 0.0:
			open += shove.damage
			if shove.heavy or open >= foe.hp:
				reels = shove.age
	if reels >= 0.0 and foe.can_stagger():
		foe.state = "reel"
		foe.t = reels
	list = list.filter(func(shove: Dictionary) -> bool: return shove.back < 0.4)
	_shoves[foe.id] = list
	if list.is_empty():
		_shoves.erase(foe.id)
	return world.dungeon.slide(at, off, foe.radius, foe.flies)


# How far something pushed at this speed has slid, as a part of a second at full speed.
func _way(speed: float, age: float) -> float:
	if speed <= 0.0 or age <= 0.0:
		return 0.0
	var t := minf(age, speed / FRICTION)
	return t - 0.5 * FRICTION * t * t / speed


func _place_flame(a: Dictionary, b: Dictionary, part: float) -> void:
	var flame := world.flame
	var row: Array = a.l
	flame.fuel = lerpf(row[5], b.l[5], part) * 0.1
	flame.wick = row[18] * 0.1
	flame.burning = row[6] > 0
	flame.fed.assign(row[19].map(func(i: float) -> String: return Feeds.ALL[int(i)]))
	var state := int(row[0])
	var holder := int(row[1])
	var moves := state in [Flame.FLYING, Flame.RETURNING, Flame.ROLLING]
	if flame.ahead:
		# not heard there yet, or my throw is still in the air there
		if a.heard < _flame_at or moves and holder == world.mine:
			if flame.state == Flame.HELD and flame.holder != world.mine:
				flame.pos = world.heroes[flame.holder].pos + Vector2(20, 2)
			return
		flame.ahead = false
	flame.loose = row[16] * 0.001
	flame.yearn = row[17] * 0.001
	flame.keeper = holder
	var mine := holder == world.mine and state != Flame.LYING and state != Flame.FLYING and state != Flame.ROLLING and state != Flame.LEAPING
	flame.led = mine
	if mine and flame.state == state and flame.holder == holder:
		return
	flame.state = state
	flame.holder = holder
	flame.t = row[7] * 0.001
	flame.from = Vector2(row[8], row[9])
	flame.to = Vector2(row[10], row[11])
	flame.flight = row[12] * 0.001
	flame.lock = int(row[13])
	flame.poise = int(row[14])
	flame.thief = int(row[15])
	flame.pos = (Vector2(row[2], row[3]) * 0.1).lerp(Vector2(b.l[2], b.l[3]) * 0.1, part)
	flame.z = lerpf(row[4], b.l[4], part)
	if state == Flame.FLYING and flame.lock == world.mine:
		# to where I am by now, not to where the host last saw me
		var gone := clampf((flame.t + shown - a.at) / flame.flight, 0.0, 1.0)
		flame.pos = flame.from.lerp(world.heroes[world.mine].pos, gone)


# ---- What the host says ----

func _obey(order: Array) -> void:
	_obeyed += 1
	var hero := world.heroes[world.mine]
	match order[0]:
		"heal":
			hero.heal(world)
		"give":
			hero.give(world, order[1])
		"stand":
			hero.stand(world)
			world.burst(hero.pos, World.RISE_REACH, World.RISE_WOUND, World.RISE_SHOVE, hero.id)
		"leap":
			hero.leap(world)
			Bond.saved_burst(world, hero)
		"freeze":
			hero.freeze(world)


func _play(e: Dictionary) -> void:
	var p := Vector2(e.x, e.y)
	match e.name:
		"hit":
			if e.by == world.mine and _answered(e):
				return
			var foe := world.foe_by(e.foe)
			if foe != null:
				foe.flash = 0.12
		"kill", "crumble", "plunge", "hushed":
			var foe := world.foe_by(e.foe)
			if foe != null:
				_remove(foe)
			if e.get("by", -1) == world.mine:
				world.heroes[world.mine].killed(world)
		"dash":
			if e.get("heel", false):
				Blaze.trail(world, p, e.angle, e.id)
		"beckon":
			world.heroes[e.id].call_t = Bond.CALL_TIME
		"saved":
			world.freeze = 14
		"bank":
			Blaze.lay(world, p, 6.0, 135.0, false, e.id)
		"door":
			if not world.dungeon.doors[e.door].open:
				world.dungeon.open_door(e.door)
		"lit":
			world.dungeon.rooms[e.room].lit = true
			world.dungeon.rooms[e.room].kindle = 1.0
		"ring":
			world.rings.append({"pos": p, "r": 30.0, "hit": [] as Array[int], "gap": e.gap, "wide": e.wide})
		"stairs", "break":
			world.rings.clear()
		"spit":
			world.bolts.append({"pos": p, "vel": Vector2.from_angle(e.angle) * 560.0, "t": 0.0, "by": e.id})
		"take":
			if e.id == world.mine and e.get("ripe", false):
				Bond.burst(world, world.heroes[world.mine])
			elif e.id == world.mine and world.heroes[world.mine].relics.has(Relics.CATCH) and world.flame.burning:
				world.burst(world.heroes[world.mine].pos, Flame.PALM_REACH, Flame.PALM_WOUND, Flame.PALM_SHOVE, world.mine)
	Feeds.echo(world, e)
	e["told"] = true
	world.events.append(e)


# The host's answer to one of my blows, whose sparks I have seen already.
func _answered(e: Dictionary) -> bool:
	for shove: Dictionary in _shoves.get(e.foe, []):
		if shove.back < 0.0:
			shove.back = 0.0
			return true
	return false


# ---- What my hero did ----

func _take_reports() -> void:
	for report in world.reports:
		_reported += 1
		if report[0] == "hit":
			var foe := world.foe_by(report[1])
			if foe != null:
				if not _shoves.has(foe.id):
					_shoves[foe.id] = []
				_shoves[foe.id].append({"push": Vector2.from_angle(report[3]) * report[4] * foe.weight, "age": 0.0, "back": -1.0,
					"heavy": report[5], "damage": report[2]})
			_out.append(["hit", report[1], report[2], snappedf(report[3], 0.01), report[4], report[5], report[6]])
		elif report[0] in ["gift", "eat"]:
			_out.append(report)
		else:
			_flame_at = _reported
			_out.append([report[0], roundi(report[1].x), roundi(report[1].y), roundi(report[2].x), roundi(report[2].y), report[3], report[4]])
	world.reports.clear()


# After the steps of each frame, before the events are cleared.
func tell(dt: float) -> void:
	quiet += minf(dt, 1.0)
	clock.advance(dt)
	_take_reports()
	for e in world.events:
		if not e.has("told") and Wire.SHOWN.has(e.name):
			_reported += 1
			_out.append(["show", Wire.event(e)])
	_since += dt
	if _since < GAP and _out.is_empty():
		return
	_since = 0.0
	line.send("", JSON.stringify({"w": _floor, "o": _obeyed, "h": Wire.hero_row(world.heroes[world.mine]), "r": _out}))
	_out.clear()


# The host is gone. The mirror becomes the real world, and I play on in it.
func take_over() -> void:
	world.flame.led = true
	world.flame.ahead = false
	world.wake_alone()
