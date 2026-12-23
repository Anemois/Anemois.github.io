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


## Somebody playing for the first time: slow to react, an aim that lags and wobbles, one gun, no hammer, no tricks.
class Newcomer extends Bot:
	var _aim := Vector2(1, 0)
	var _old: Array[Order] = []
	var _t := 0

	func order(world: World, me: Fighter) -> Order:
		var o := super(world, me)
		if world.phase != World.NIGHT:
			return o
		_t += 1
		o.gun = Fighter.SHOTGUN
		o.throw = false
		o.use = o.use and (not world.power)
		o.shove = o.shove and _t % 60 < 8
		# their eyes are a third of a second behind, and the hand never quite follows
		var want := (o.aim - me.pos).normalized().rotated(sin(_t * 0.11) * 0.22 + sin(_t * 0.043) * 0.15)
		_aim = _aim.lerp(want, 0.10).normalized()
		o.aim = me.pos + _aim * 6.0
		o.fire = o.fire and _t % 40 < 24
		_old.append(o)
		return _old.pop_front() if _old.size() > 10 else Order.new()


static func newcomer(luck: int, good := true) -> Dictionary:
	var days: GDScript = load("res://test/days.gd")
	var world := World.new(1, luck)
	var bot := Newcomer.new()
	bot.wastes = not good
	var bots: Array[Bot] = [bot]
	var out := {"cans": 0}
	while world.phase == World.DAY or world.phase == World.NIGHT:
		days.step(world, bots, out)
	return {"held": world.phase == World.DAWN, "health": roundi(world.players[0].health), "at": roundi(world.lost_at if world.phase == World.LOST else World.NIGHT_TIME)}
