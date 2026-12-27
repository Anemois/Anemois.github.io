extends RefCounted
## Order 1: how many bodies are truly in the picture at one moment, what a shell does to a crowd, and whether a
## newcomer gets through the first night. run.gd plays a little of it, seen_table.gd prints more.


## Night `which` with the bot after a good day. `far`: a camera that always stands there, for old builds.
static func night(which: int, luck: int, far := 0.0) -> Dictionary:
	var days: GDScript = load("res://test/days.gd")
	var world := World.new(1, luck)
	world.night = which
	world.wish = Kinds.PLAIN
	world._begin_day()
	var bots: Array[Bot] = [Bot.new()]
	bots[0].plan = Bot.USUAL  # this is about the camera and the gun: whole walls would keep the crowd out of the picture
	var p := world.players[0]
	var look := Vector3(30, 0, 27)
	var back := Eye.NEAR
	var out := {"cans": 0, "seen": 0, "alive": 0, "shots": 0, "kills": 0, "best": 0, "peak_at": 0.0}
	var t := 0
	while world.phase == World.DAY or world.phase == World.NIGHT:
		var thick := ahead(world, p) if world.phase == World.NIGHT else 0
		var shells := p.shells
		var before := world.killed
		days.step(world, bots, out)
		if thick >= 20 and p.shells < shells:
			var kills := world.killed - before
			out.shots += 1
			out.kills += kills
			out.best = maxi(out.best, kills)
		look = look.lerp(Eye.goal(p.pos, p.aim * 5.0), 1.0 - exp(-World.STEP * 6.0))
		t += 1
		if world.phase != World.NIGHT:
			continue
		var want := far if far > 0.0 else Eye.distance(Eye.around(world.horde, p.pos))
		back = lerpf(back, want, 1.0 - exp(-World.STEP * Eye.PACE))
		if t % 6 == 0:
			var n := seen(world, look, back)
			out.alive = maxi(out.alive, world.horde.count)
			if n > out.seen:
				out.seen = n
				out.peak_at = snappedf(world.time, 0.1)
	out.held = world.phase == World.DAWN
	out.health = roundi(p.health)
	out.total = world.total
	return out


static func seen(world: World, look: Vector3, back: float) -> int:
	var n := 0
	for i in world.horde.count:
		n += int(Eye.sees(look, back, Vector3(world.horde.x[i], 0.8, world.horde.z[i])))
	return n


## Bodies in front of the gun, in the wedge a shell flies through.
static func ahead(world: World, p: Fighter) -> int:
	var n := 0
	for i in world.horde.count:
		var to := Vector2(world.horde.x[i], world.horde.z[i]) - p.pos
		n += int(to.length() < 12.0 and absf(to.angle_to(p.aim)) < 0.3)
	return n


## A packed street: the front rank `away` metres from the gun, everybody walking towards it. One shell. Returns
## the kills, and the bodies on their feet in the lane before, half a second after, and three seconds after.
static func shell(away: float, luck: int, people := 260) -> Dictionary:
	var world := World.new(1, luck)
	world._begin_night()
	world.immortal = true
	world.fuel = World.TANK
	world.total = 0
	world.spawned = -1
	world.barrels = []
	world.generator = 1e6
	var p := world.players[0]
	p.pos = Vector2(25, 24)
	var r := RandomNumberGenerator.new()
	r.seed = luck
	for i in people:
		world.horde.add(Vector2(25.0 - away - 0.6 - r.randf() * 13.0, r.randf_range(20.4, 27.6)), Horde.WALKER, r.randf_range(1.8, 2.6))
	for i in 24:
		world.step({0: Order.new()})
	# they have packed and walked: put the gun as far from the front rank as asked
	var front := 0.0
	for i in world.horde.count:
		if absf(world.horde.z[i] - 24.0) < 1.2:
			front = maxf(front, world.horde.x[i])
	p.pos = Vector2(front + away, 24)
	p.before = p.pos
	var o := Order.new()
	o.aim = p.pos + Vector2(-9, 0)
	var out := {"before": lane(world, p.pos, away)}
	o.fire = true
	world.step({0: o})
	out.kills = world.killed
	o.fire = false
	var at := p.pos
	for i in 15:
		world.step({0: o})
	out.after = lane(world, at, away)
	for i in 75:
		world.step({0: o})
	out.closed = lane(world, at, away)
	return out


## Bodies on their feet in the strip two metres wide in front of the gun, as far as the shell works.
static func lane(world: World, from: Vector2, away: float) -> int:
	var n := 0
	for i in world.horde.count:
		if absf(world.horde.z[i] - from.y) < 1.0 and world.horde.x[i] < from.x and world.horde.x[i] > from.x - away - 5.0:
			n += int(not ("down" in world.horde and world.horde.down[i] > 0.0))
	return n


## Somebody playing for the first time, with nobody's good head on their shoulders. The hands both have: they walk around
## bodies as well as they can, see everything a third of a second late, aim with a lag and a wobble, shoot in bursts at
## what is near, and know no hammer, no cracker, no second gun and no shove.
##
## Who IGNORES the screen (decided before the first number was seen, and not to be changed for one): strolls around the
## crossing by day, from one random place within 14 m to another and past the generator every second time, takes what
## lies within 6 m of the way (cans and crates look like something to take, and a can pours by itself when they come
## past the generator), and clicks every 4 s, which puts a barricade 3 m in front of their feet. Never starts the night.
## At night they stand under the lamps by the generator, shoot, and give way to what comes close; when it goes dark they
## go on doing that, and what lies within 6 m they still take.
##
## Who READS has the same hands and does that too as long as the voice is silent. When it says something, they need a
## second to read it (half of one for what they have read before) and then do that and nothing else: walk to the place
## it points at and press the key it names. They know nothing about cans, boards or the generator but `Voice.said`.
class Newcomer extends Bot:
	var reads := true
	var voice := Voice.new()
	var said := {}  # what they are doing about it
	var heard := {}  # what -> how often it has been read: for the tables
	var _aim := Vector2(1, 0)
	var _old: Array[Order] = []
	var _t := 0
	var _dice := RandomNumberGenerator.new()
	var _to := Vector2.ZERO  # strolling there
	var _walks := 0
	var _reading := ""
	var _since := 0.0

	func _init(reads_ := true, luck := 0) -> void:
		reads = reads_
		_dice.seed = hash([luck, "stroll"])

	func order(world: World, me: Fighter) -> Order:
		_t += 1
		var o := Order.new()
		o.aim = me.pos + me.aim
		if reads:
			voice.hear(world, me.id)
			_read(voice.said)
		if said and reads:
			_obey(world, me, o)
		elif world.phase == World.DAY:
			_stroll(world, me, o)
		else:
			_stand(world, me, o)
		_old.append(o)
		return _old.pop_front() if _old.size() > 10 else Order.new()

	func _read(line: Dictionary) -> void:
		var what: String = line.get("what", "")
		if what != _reading:
			_reading = what
			_since = 0.0
		_since += World.STEP
		if _since < (1.0 if not heard.has(what) else 0.5):
			return
		if what and said.get("what", "") != what:
			heard[what] = heard.get(what, 0) + 1
		said = line

	func _obey(world: World, me: Fighter, o: Order) -> void:
		var at: Vector2 = said.at
		var far := me.pos.distance_to(at)
		if world.phase == World.NIGHT and not said.has("still"):
			_shoot(world, me, o)
		match said.key:
			"":
				if far < 0.3:
					_stand(world, me, o)
				else:
					o.move = _walk(world, me, at, 1.4)
			"E":
				o.move = _walk(world, me, at, 1.4) if far > 2.0 else Vector2.ZERO
				o.use = far < 2.5
				o.fire = o.fire and not o.use
			"LEFT":
				if said.what == "build":
					o.move = _walk(world, me, at, 1.4) if far > 6.0 else Vector2.ZERO
					o.aim = at
					o.turn = said.turn
					o.fire = far < 8.0 and _t % 15 < 3
				else:
					_stand(world, me, o)
			"RIGHT":
				if said.what == "car":
					o.move = _walk(world, me, at, 1.4) if far > 2.6 else Vector2.ZERO
					o.aim = at
					o.shove = far < 4.0 and _t % 15 < 3
				else:
					_stand(world, me, o)
					o.shove = _t % 15 < 3
			"ENTER":
				o.ready = _t % 30 < 2

	func _stroll(world: World, me: Fighter, o: Order) -> void:
		var near := 6.0
		var to := Vector2.ZERO
		var things := world.crates.map(func(c: Array) -> Vector2: return c[0])
		if not me.carrying:
			things.append_array(world.cans.map(func(c: Vector3) -> Vector2: return Vector2(c.x, c.y)))
		for at: Vector2 in things:
			if at.distance_to(me.pos) < near:
				near = at.distance_to(me.pos)
				to = at
		if not to:
			if not _to or me.pos.distance_to(_to) < 1.5:
				_walks += 1
				_to = Block.GENERATOR + Vector2(0, 2) if _walks % 2 == 0 else Block.GENERATOR + Vector2.from_angle(_dice.randf() * TAU) * _dice.randf_range(6.0, 14.0)
				if _streets[Block.cell_of(_to)] != Block.OPEN:
					_to = Block.centre(_open_near(_to))
			to = _to
		o.move = me.pos.direction_to(_ahead(me.pos, to))
		o.aim = me.pos + (o.move if o.move else me.aim) * 3.0
		o.fire = _t % 120 < 3

	func _stand(world: World, me: Fighter, o: Order) -> void:
		_shoot(world, me, o)
		var to := Block.GENERATOR + Vector2(0, 3)
		var near := 6.0
		if not me.carrying:
			for c in world.cans:
				if me.pos.distance_to(Vector2(c.x, c.y)) < near:
					near = me.pos.distance_to(Vector2(c.x, c.y))
					to = Vector2(c.x, c.y)
		o.move = _walk(world, me, to, 0.5)

	func _shoot(world: World, me: Fighter, o: Order) -> void:
		var h := world.horde
		var near := 7.5
		for i in h.count:
			var at := Vector2(h.x[i], h.z[i])
			if at.distance_to(me.pos) < near:
				near = at.distance_to(me.pos)
				o.aim = at
		# the hand never quite follows
		var want := (o.aim - me.pos).normalized().rotated(sin(_t * 0.11) * 0.22 + sin(_t * 0.043) * 0.15)
		_aim = _aim.lerp(want, 0.10).normalized()
		o.aim = me.pos + _aim * 6.0
		o.fire = near < 7.5 and _t % 40 < 24

	## Twelve ways to go: the one that leads there and past the fewest bodies.
	func _walk(world: World, me: Fighter, to: Vector2, pull: float) -> Vector2:
		var toward := _ahead(me.pos, to) if me.pos.distance_to(to) > 1.5 else to
		if world.phase == World.DAY:
			return me.pos.direction_to(toward)  # the few of the day don't frighten anybody
		var bodies := PackedVector2Array()
		for i in world.horde.count:
			var at := Vector2(world.horde.x[i], world.horde.z[i])
			if at.distance_squared_to(me.pos) < 36.0:
				bodies.append(at)
		if bodies.is_empty():
			return me.pos.direction_to(toward) if me.pos.distance_to(to) > 0.5 else Vector2.ZERO
		var best := -INF
		var out := Vector2.ZERO
		for k in 12:
			var way := Vector2.from_angle(k * TAU / 12.0)
			var score := -(me.pos + way * 2.0).distance_to(toward) * pull
			for d: float in [0.7, 1.5, 2.5]:
				score -= 6.0 * float(not world._free(me.pos + way * d))
			for b in bodies:
				var d2 := (me.pos + way * 1.8).distance_squared_to(b)
				if d2 < 36.0:
					score -= 2.0 / (0.3 + d2)
			if score > best:
				best = score
				out = way
		return out


## Night 1 from its first morning, by one who reads the screen or one who doesn't.
## `hasty`: starts the night in the first second.
static func newcomer(luck: int, reads := true, hasty := false) -> Dictionary:
	var world := World.new(1, luck)
	if hasty:
		world._begin_night()
	var bot := Newcomer.new(reads, luck)
	var fuel := world.fuel
	while world.phase == World.DAY or world.phase == World.NIGHT:
		if world.phase == World.DAY:
			fuel = world.fuel
		world.step({0: bot.order(world, world.players[0])})
		for e in world.events:
			if Voice.TEACHES.has(e.what):
				bot.voice.done(Voice.TEACHES[e.what] as String, world)
		world.events.clear()
	return {"held": world.phase == World.DAWN, "health": roundi(world.players[0].health), "at": roundi(world.lost_at if world.phase == World.LOST else World.NIGHT_TIME),
		"fuel": roundi(fuel), "dark": roundi(world.dark), "boards": world.boards.size() + world.broken, "heard": bot.heard, "power": world.power, "cans": world.cans.size()}
