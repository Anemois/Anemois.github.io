extends RefCounted
## A host and its guests over a wire made of two arrays, with delay and jitter. Run by run.gd.

var expect: Callable
var host: Host
var time := 0.0
var bots := {}  # player id -> Bot, 0 is the host
var lines: Array[Line] = []
var trail := {}  # the host's step -> uid -> place
var told := {}  # uid of every kill on the host -> its step
var delay := 0.06
var jitter := 0.05
var host_pace := 1.0
var _host_behind := 0.0


class Line:
	var key := ""
	var mirror := Mirror.new()
	var down: Array[Array] = []  # when it arrives, text
	var up: Array[Array] = []
	var behind := 0.0
	var kills := {}
	var counts := {}  # events seen, by name
	var apart := PackedFloat32Array()  # metres between every body here and on the host, at the same step
	var jump := 0.0  # the largest correction of my own place
	var ticks := 0
	var first := 0  # the first step shown


func _init(expect_: Callable, luck := 5, night := 0) -> void:
	expect = expect_
	seed(luck)
	var world := World.new(1, luck)
	if night:
		world.night = night
		world._begin_day()
		world._begin_night()
	host = Host.new(world)


func join(id: int) -> Line:
	var l := Line.new()
	l.key = "g%d" % id
	lines.append(l)
	host.arrive(l.key)
	l.mirror.hello()
	return l


func _late(queue: Array[Array]) -> float:
	var at := time + delay + randf() * jitter
	return maxf(at, queue[-1][0] as float) if queue.size() else at


func run(seconds: float) -> void:
	for frame in int(seconds * 60.0):
		time += 1.0 / 60.0
		_host_behind += host_pace / 60.0
		if _host_behind >= World.STEP:
			_host_behind -= World.STEP
			_host_step()
		for l in lines:
			_guest_frame(l)


func _host_step() -> void:
	for l in lines:
		while l.up.size() and l.up[0][0] <= time:
			host.take(l.key, l.up.pop_front()[1] as String)
	var orders := host.orders()
	var me := host.world.player(0)
	orders[0] = (bots[0] as Bot).order(host.world, me) if bots.has(0) else Order.new()
	host.world.step(orders)
	host.stepped()
	host.send()
	for e in host.world.events:
		if e.what == "kill":
			told[e.uid] = host.step
	host.world.events = []
	var places := {}
	var h := host.world.horde
	for i in h.count:
		places[h.uid[i]] = Vector2(h.x[i], h.z[i])
	trail[host.step] = places
	for one in host.out:
		for l in lines:
			if l.key == one[0]:
				l.down.append([_late(l.down), one[1]])
	host.out = []


func _guest_frame(l: Line) -> void:
	var m := l.mirror
	m.now = time
	while l.down.size() and l.down[0][0] <= time:
		m.take(l.down.pop_front()[1] as String)
	if m.ready():
		l.behind += m.pace() / 60.0
		while l.behind >= World.STEP:
			l.behind -= World.STEP
			_guest_step(l)
	m.send()
	for text in m.out:
		l.up.append([_late(l.up), text])
	m.out = []


func _guest_step(l: Line) -> void:
	var m := l.mirror
	var me := m.world.player(m.me)
	var before := m.shown
	l.jump = maxf(l.jump, me.off.length())
	m.tick((bots[m.me] as Bot).order(m.world, me) if bots.has(m.me) else Order.new())
	l.ticks += 1
	if not l.first:
		l.first = m.shown
	for e in m.world.events:
		l.counts[e.what] = l.counts.get(e.what, 0) + 1
		if e.what == "kill":
			l.kills[e.uid] = l.kills.get(e.uid, 0) + 1
	m.world.events = []
	if m.shown == before or not trail.has(m.shown):
		return
	var places: Dictionary = trail[m.shown]
	var h := m.world.horde
	for i in h.count:
		if places.has(h.uid[i]):
			l.apart.append((places[h.uid[i]] as Vector2).distance_to(Vector2(h.x[i], h.z[i])))


func leave(l: Line) -> void:
	lines.erase(l)
	host.leave(l.key)


# --- the tests ---

static func all(expect_: Callable) -> void:
	var new := func(luck: int, night := 0) -> RefCounted: return load("res://test/friends.gd").new(expect_, luck, night)
	new.call(5, 2)._same_fight()
	new.call(6, 3)._three_hundred()
	new.call(7, 1)._down_and_up()
	new.call(8, 1)._leaving()
	new.call(9)._first_day()
	new.call(10, 1)._junk()
	new.call(11)._too_late()
	new.call(12)._petrol()


func _same_fight() -> void:
	bots = {0: Bot.new(), 1: Bot.new()}
	(bots[1] as Bot).home = Vector2(34, 22)
	host.world.immortal = true
	run(12.0)
	var l := join(1)
	run(30.0)
	expect.call(l.mirror.ready() and host.world.players.size() == 2, "a friend drops in during the night")
	l.apart.sort()
	var n := l.apart.size()
	# the worst are bodies in the middle of an explosion, thrown one way and back between two snapshots
	expect.call(n > 5000 and l.apart[n / 2] < 0.03 and l.apart[n * 99 / 100] < 0.3, "both see the bodies in the same places (half within %.3f m, 99 %% within %.2f, worst %.2f, %d compared)" % [l.apart[n / 2], l.apart[n * 99 / 100], l.apart[-1], n])
	# standing still, or what the guest walks while the host is stopped would count as a difference
	var walker: Bot = bots[1]
	bots.erase(1)
	run(0.7)
	host_pace = 0.0
	run(1.0)
	bots[1] = walker
	var once := l.kills.values().all(func(n: int) -> bool: return n == 1)
	var missing := 0
	for uid: int in told:
		if told[uid] > l.first and not l.kills.has(uid):
			missing += 1
	expect.call(once and missing == 0 and l.kills.size() > 20, "every kill arrives exactly once (%d, %d missing)" % [l.kills.size(), missing])
	var hidden := host.world.player(1)
	var own := l.mirror.world.player(1)
	expect.call(hidden.pos.distance_to(own.pos) < 0.6, "the guest is where the host has them (%.2f m)" % hidden.pos.distance_to(own.pos))
	expect.call(hidden.kills > 3 and l.jump < 1.6, "a guest's shots kill (%d), and their own place is corrected by %.2f m at most" % [hidden.kills, l.jump])
	# a host at a third of the speed looks slow, but the guest's picture does not run dry
	host_pace = 0.35
	run(4.0)
	l.ticks = 0
	var shown := l.mirror.shown
	run(4.0)
	expect.call(absf((l.mirror.shown - shown) / 120.0 - 0.35) < 0.08 and l.ticks - (l.mirror.shown - shown) < 12, "a slow host looks slow and smooth (%.2f, %d dry steps)" % [(l.mirror.shown - shown) / 120.0, l.ticks - (l.mirror.shown - shown)])


func _three_hundred() -> void:
	bots = {0: Bot.new(), 1: Bot.new(), 2: Bot.new()}
	host.world.immortal = true
	join(1)
	join(2)
	run(1.0)
	while host.world.horde.count < World.MOST:
		host.world._add_body(host.world.random.randi() % 3, 1.0)
	run(3.0)
	var from := lines[0].mirror.bytes
	var most := 0
	var sum := 0.0
	for i in 10:
		while host.world.horde.count < World.MOST:
			host.world._add_body(host.world.random.randi() % 3, 1.0)
		run(1.0)
		sum += host.world.horde.count
		most = maxi(most, host.world.horde.count)
	var rate := (lines[0].mirror.bytes - from) / 10000.0
	expect.call(rate < 35.0, "a guest gets %.1f KB/s with %d alive" % [rate, roundi(sum / 10.0)])
	var at := Time.get_ticks_usec()
	for i in 30:
		host._due = 0
		host.send()
	host.out = []
	print("a snapshot for two guests with %d alive: %.2f ms" % [host.world.horde.count, (Time.get_ticks_usec() - at) / 30000.0])


func _down_and_up() -> void:
	var l := join(1)
	run(1.0)
	host.world.total = 0
	host.world.spawned = -1
	host.world.horde = Horde.new()
	host.world.fuel = World.NIGHT_TIME  # without light the block would fall before anybody has bled out
	var w := host.world
	var friend := w.player(1)
	w.hurt_player(friend, 500.0, Vector2.RIGHT)
	run(1.0)
	expect.call(friend.down and l.mirror.world.player(1).down and w.phase == World.NIGHT, "a friend goes down instead of dying, and knows")
	w.player(0).pos = friend.pos + Vector2(1, 0)
	var helper := HoldE.new()
	bots[0] = helper
	run(1.5)
	expect.call(l.mirror.world.player(1).saving > 0.3, "both see the rescue coming on (%.2f)" % l.mirror.world.player(1).saving)
	run(2.0)
	expect.call(friend.standing() and friend.health > 30.0 and l.counts.get("up", 0) == 1, "holding E gets them up")
	bots.erase(0)
	run(1.0)
	w.hurt_player(friend, 500.0, Vector2.RIGHT)
	var second := friend.bleed
	w.player(0).pos = Vector2(8, 24)
	expect.call(second < World.BLEED * 0.8, "the second time bleeds faster (%.0f s)" % second)
	run(second + 1.0)
	expect.call(not friend.alive and w.phase == World.NIGHT, "nobody comes: bled out, the night goes on")
	w.spawned = w.total
	run(1.0)
	expect.call(w.phase == World.DAWN and friend.standing() and l.mirror.world.player(1).standing(), "back on their feet at dawn")
	w.phase = World.NIGHT
	w.total = w.spawned + 5
	friend.safe = 0.0
	w.player(0).safe = 0.0
	w.hurt_player(friend, 500.0, Vector2.RIGHT)
	w.hurt_player(w.player(0), 500.0, Vector2.RIGHT)
	run(1.0)
	expect.call(w.phase == World.LOST and l.mirror.world.phase == World.LOST, "everybody down is the end, for both")


func _leaving() -> void:
	host.world.immortal = true
	bots = {0: Bot.new(), 1: Bot.new(), 2: Bot.new()}
	var one := join(1)
	var two := join(2)
	run(12.0)
	leave(one)
	run(3.0)
	expect.call(host.world.players.size() == 2 and two.mirror.world.players.size() == 2 and two.counts.get("left", 0) == 1, "one leaves, the others go on")
	var there := two.mirror.world.horde.count
	var alone := two.mirror.carry_on()
	alone.immortal = true
	var before := alone.killed
	var bot := Bot.new()
	for i in 30 * 25:
		alone.step({two.mirror.me: bot.order(alone, alone.player(two.mirror.me))})
		alone.events = []
	expect.call(alone.players.size() == 1 and there > 5 and alone.killed > before + 5, "the host leaves, and the fight goes on alone (%d alive, %d more killed)" % [there, alone.killed - before])
	# somebody lying there must not keep a game going that everybody else has left
	var w := host.world
	w.immortal = false
	w.hurt_player(w.player(0), 500.0, Vector2.RIGHT)
	expect.call(w.player(0).down, "the host is down")
	leave(two)
	run(0.2)
	expect.call(w.phase == World.LOST, "and lost when the last one standing leaves")


func _first_day() -> void:
	var w := host.world
	w.waiting = true
	run(3.0)
	expect.call(w.phase == World.DAY and w.time < 0.1, "the first day waits for a friend")
	var l := join(1)
	run(2.0)
	expect.call(w.time > 1.0 and l.mirror.world.routes.size() > 0, "then it starts, and the guest sees the ways of the horde")
	w.place(Vector2(22.5, 22.5), 1, w.player(0))
	var o := Order.new()
	o.ready = true
	w.step({0: o, 1: []})
	host.stepped()
	run(1.0)
	expect.call(w.phase == World.DAY and l.mirror.world.player(0).ready, "one ready is not enough")
	expect.call(l.mirror.world.boards.size() == 1 and l.mirror.world.planks == w.planks and l.mirror.world.grid == w.grid, "the guest has the barricade and the same planks")
	w.player(1).ready = true
	run(0.5)
	expect.call(w.phase == World.NIGHT and l.mirror.world.phase == World.NIGHT and absf(l.mirror.world.total - Kinds.COUNTS[0][0] * (1.0 + World.MORE[0])) < 1.0, "both ready: the night begins, with more bodies (%d)" % l.mirror.world.total)


func _junk() -> void:
	var l := join(1)
	run(1.0)
	host.arrive("bad")
	for text: String in ["", "{", "{}", "[]", "{\"hello\":\"x\"}", "{\"hello\":{}}", "null", "AAAA", "!!!!", "////////////////", "A".repeat(4000), "{\"again\":[1]}"]:
		host.take("bad", text)
		host.take("g1", text)
		host.take("nobody", text)
		l.mirror.take(text)
	for i in 300:
		var data := PackedByteArray()
		for k in 1 + randi() % 200:
			data.append(randi() % 256)
		host.take("g1", Wire.to_text(data))
		l.mirror.take(Wire.to_text(data)) if i % 3 == 0 and data.size() < 60 else null
	expect.call(host.kick.has("bad") and host.world.players.size() == 2, "junk is ignored, another version is refused")
	run(2.0)
	var p := host.world.player(1)
	expect.call(p.pos.is_finite() and p.velocity.is_finite() and l.mirror.world.player(1).pos.is_finite(), "and nothing breaks")


class HoldE extends Bot:
	func order(_world: World, me: Fighter) -> Order:
		var o := Order.new()
		o.aim = me.pos + me.aim
		o.use = true
		return o


## Who joins when the bus has left must see that at once, because nobody tells them again.
func _too_late() -> void:
	host.world.phase = World.WON
	host.world.time = 9.0
	var l := join(1)
	for i in 60:
		run(0.05)
		if l.mirror.ready():
			break
	expect.call(l.mirror.ready() and l.mirror.world.phase == World.WON, "joining after the end shows the end")


class WalkRight extends Bot:
	func order(_world: World, me: Fighter) -> Order:
		var o := Order.new()
		o.aim = me.pos + Vector2.RIGHT
		o.move = Vector2.RIGHT
		return o


## A guest fetches a can: slower on both sides, and everybody sees the tank fill.
func _petrol() -> void:
	var l := join(1)
	run(1.0)
	var w := host.world
	w.cans = [Vector3(20, 24, 26), Vector3(50, 24, 14)]
	w.player(1).pos = Vector2(17, 24)
	run(1.0)
	bots[1] = WalkRight.new()
	l.jump = 0.0
	run(2.0)
	var there := l.mirror.world.player(1)
	expect.call(there.carrying == 26 and l.mirror.world.cans.size() == 1, "a guest has the can in their arms, and it is gone from the street")
	expect.call(l.jump < 0.6, "and walks as slowly as the host says (corrected by %.2f m at most)" % l.jump)
	run(4.0)
	expect.call(w.fuel > World.MORNING + 25.0 and absf(l.mirror.world.fuel - w.fuel) < 0.1 and there.carrying == 0, "both see the tank fill (%.0f)" % l.mirror.world.fuel)
	w._begin_night()
	w.fuel = 0.5
	w.place(Vector2(40.5, 23.5), 1, w.player(0))
	run(3.0)
	expect.call(not l.mirror.world.lit() and l.counts.get("dry", 0) == 1 and l.mirror.world.out_at >= 0.0, "the light goes out for both")
