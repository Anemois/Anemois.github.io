extends SceneTree
## The game's rules, tested without drawing: kit.py check runs this.

const CURRENT := 7  # see plans.gd

var failed := 0


func _initialize() -> void:
	reroute()
	break_in()
	blast()
	lure()
	generator()
	idle_dies()
	bus()
	nobody_stuck()
	speed()
	places()
	petrol()
	dark()
	hammer()
	planks_buy_time()
	same_night()
	plough()
	lane()
	load("res://test/screen.gd").all(expect)
	load("res://test/noise.gd").all(expect)
	load("res://test/kinds.gd").all(expect)
	load("res://test/ground.gd").all(expect)
	load("res://test/friends.gd").all(expect)
	load("res://test/jobs.gd").all(expect)
	load("res://test/roads.gd").all(expect)
	load("res://test/told.gd").all(expect)
	load("res://test/plan.gd").all(expect)
	load("res://test/volume.gd").all(expect)
	days()
	quit(1 if failed else 0)


func expect(ok: bool, what: String) -> void:
	print(("ok    " if ok else "WRONG ") + what)
	if not ok:
		failed += 1
		push_error(what)


func run(world: World, seconds: float, bot: Bot = null) -> void:
	for i in int(seconds * 30.0):
		world.step({0: bot.order(world, world.players[0])} if bot else {})
		world.events.clear()


func night(which := 1, luck := 7) -> World:
	var world := World.new(1, luck)
	world.night = which
	world._begin_day()
	world._begin_night()
	world.horde = Horde.new()  # no strays
	world.spawned = 0
	world.fuel = World.TANK
	return world


func wall(world: World, x: int, z0: int, z1: int) -> void:
	world.planks = 20
	for z in range(z0, z1 + 1, 3):
		world.place(Vector2(x + 0.5, z + 1.5), 1, world.players[0])


func crosses(path: PackedVector2Array, x: int, z0: int, z1: int) -> bool:
	for p in path:
		if int(p.x) == x and p.y >= z0 and p.y <= z1:
			return true
	return false


func reroute() -> void:
	var world := World.new(1, 3)
	run(world, 1.0)
	expect(world.routes.size() == 6 and crosses(world.routes[1], 22, 20, 28), "the horde's way leads along main street")
	wall(world, 22, 20, 27)
	run(world, 1.0)
	expect(not crosses(world.routes[1], 22, 20, 28) and world.routes[1].size() > 30, "a closed street sends them another way")
	world.take_back(Vector2(22.5, 22.5))
	run(world, 1.0)
	expect(crosses(world.routes[1], 22, 20, 28), "taking a barricade back opens the way again")


func break_in() -> void:
	var world := night()
	world.immortal = true
	world.players[0].pos = Vector2(24.5, 24)
	wall(world, 20, 20, 27)
	world.place(Vector2(10.5, 15.5), 0, world.players[0])
	world.place(Vector2(16.5, 32.5), 0, world.players[0])
	var before := world.boards.size()
	var first := [0]
	for i in 30 * 60:
		world.step({})
		for e in world.events:
			if e.what == "broken" and first[0] == 0:
				first[0] = e.at.x
		world.events.clear()
	expect(world.boards.size() < before, "with every way shut they tear a barricade down (first at x=%s)" % first[0])


func blast() -> void:
	var world := night()
	var p := world.players[0]
	p.pos = Vector2(28, 21)
	for i in 30:
		world.horde.add(Vector2(24.0 - i % 6 * 0.6, 20.6 + i / 6 * 0.5), Horde.WALKER, 0.0)
	var o := Order.new()
	o.aim = Vector2(20, 21.4)
	o.fire = true
	var before := world.horde.x[10]
	world.step({0: o})
	var kills := 30 - world.horde.count
	expect(kills >= 2, "one blast into a crowd kills %d" % kills)
	var moved := 0
	for i in 10:
		world.step({0: Order.new()})
	for i in world.horde.count:
		if world.horde.x[i] < 20.7:
			moved += 1
	expect(moved > 3, "and pushes the rest back (%d)" % moved)


func lure() -> void:
	var world := night()
	world.immortal = true
	world.total = 0
	world.spawned = -1
	world.players[0].pos = Vector2(28, 21)
	for i in 40:
		world.horde.add(Vector2(20.0 + i % 8 * 0.6, 21.0 + i / 8 * 0.6), Horde.WALKER, 2.0)
	var o := Order.new()
	o.throw = true
	o.aim = Vector2(16, 24)
	world.step({0: o})
	for i in 30 * 4:
		world.step({0: Order.new()})
	var near := 0
	for i in world.horde.count:
		if Vector2(world.horde.x[i], world.horde.z[i]).distance_to(Vector2(16, 24)) < 4.0:
			near += 1
	expect(near > 24, "a firecracker pulls them (%d of 40)" % near)


func generator() -> void:
	var world := night()
	world.hurt_generator(1000.0)
	expect(not world.power, "the generator breaks")
	world.players[0].pos = Vector2(28, 24)
	var o := Order.new()
	o.use = true
	for i in 90:
		world.step({0: o})
	expect(world.power, "holding E starts it again")


func bus() -> void:
	var world := World.new(1, 4)
	world._begin_bus()
	world.immortal = true
	world.players[0].pos = Block.BUS + Vector2(0, -2)
	run(world, World.BUS_COMES - 1.0)
	expect(world.phase == World.BUS, "the bus has to arrive first")
	run(world, 3.0)
	expect(world.phase == World.WON, "reaching the bus wins")


## The bus drives through whoever stands at the stop, and throws those around it aside.
func plough() -> void:
	var world := World.new(1, 4)
	world._begin_bus()
	world.immortal = true
	world.players[0].pos = Vector2(33, 41)
	world.time = World.BUS_COMES - 4.1
	for i in 60:
		world.horde.add(Vector2(28.0 + i % 8 * 0.6, 40.5 + i / 8 * 0.7), Horde.WALKER, 0.5)
	var kills := 0
	var lying := 0
	for i in 30 * 4:
		world.step({0: Order.new()})
		for e in world.events:
			kills += e.kills if e.what == "plough" else 0
		world.events.clear()
		var n := 0
		for d in world.horde.down:
			n += int(d > 0.0)
		lying = maxi(lying, n)
	expect(kills > 8 and lying > 8, "the bus runs over %d and throws %d aside" % [kills, lying])


## Order 1: one shell into a packed street kills at least eight and opens a lane, which closes while you reload.
func lane() -> void:
	var seen: GDScript = load("res://test/seen.gd")
	for away: float in [5.0, 7.0, 10.0]:
		var least := 99
		var sums := {"before": 0, "after": 0, "closed": 0}
		for luck in 4:
			var r: Dictionary = seen.shell(away, 100 + luck)
			least = mini(least, r.kills)
			for k: String in sums:
				sums[k] += r[k]
		expect(least >= 8 and sums.after < sums.before * 0.35 and sums.closed > sums.before * 0.8,
			"a shell from %d m kills at least %d; on their feet in the lane %d, half a second later %d, after reloading %d" % [away, least, sums.before / 4, sums.after / 4, sums.closed / 4])


## Bodies must find their way out of every corner: all of them reach a player in the far yard.
func nobody_stuck() -> void:
	var world := night(3)
	world.immortal = true
	world.power = false
	world.players[0].pos = Vector2(56, 43)
	for i in 120:
		world._add_body(i % 4, 0.0)
	world.spawned = world.total - 1
	world.time = -60.0
	run(world, 55.0)
	var lost := 0
	var where := ""
	for i in world.horde.count:
		var at := Vector2(world.horde.x[i], world.horde.z[i])
		if at.distance_to(Vector2(56, 43)) > 14.0:
			lost += 1
			where += " %.1f,%.1f" % [at.x, at.y]
	expect(lost < 4, "nobody gets stuck on the way (%d of %d:%s)" % [lost, world.horde.count, where.left(120)])


func idle_dies() -> void:
	var world := World.new(1, 5)
	var bot := Bot.new()
	bot.idle = true
	while world.phase < World.WON and world.night < 3:
		run(world, 1.0, bot)
	expect(world.phase == World.LOST, "standing still loses on night %d" % world.night)


func speed() -> void:
	var world := night(3)
	world.immortal = true
	world.players[0].pos = Vector2(24, 27)
	for i in 420:
		world._add_body(i % 3, 1.0)
	run(world, 6.0)
	var alive := world.horde.count
	var start := Time.get_ticks_usec()
	var worst := 0
	for i in 150:
		var at := Time.get_ticks_usec()
		world.step({})
		worst = maxi(worst, Time.get_ticks_usec() - at)
	var each := (Time.get_ticks_usec() - start) / 150000.0
	print("step with %d alive: %.2f ms, slowest %.2f ms" % [alive, each, worst / 1000.0])
	expect(each < 8.0, "a step is quick enough")


## A can: slower with it, poured in without a key, put down by shooting.
func petrol() -> void:
	var world := World.new(1, 3)
	var p := world.players[0]
	expect(world.cans.size() == 5 and world.fuel == World.MORNING, "a day begins with little petrol and five cans around")
	world.cans = [Vector3(20, 24, 26)]
	p.pos = Vector2(20, 24)
	var o := Order.new()
	o.move = Vector2.RIGHT
	run_order(world, o, 1.0)
	expect(p.carrying == 26 and world.cans.is_empty(), "walking over a can takes it up")
	var from := p.pos.x
	run_order(world, o, 1.0)
	expect(absf(p.pos.x - from - Fighter.SPEED * Fighter.LOADED) < 0.3, "a can makes slow (%.1f m/s)" % (p.pos.x - from))
	run_order(world, o, 3.0)
	expect(p.carrying == 0 and is_equal_approx(world.fuel, World.MORNING + 26.0), "at the generator it is poured in")
	world._begin_night()
	p.carrying = 14
	p.pos = Vector2(20, 24)
	o = Order.new()
	o.aim = Vector2(25, 24)
	o.fire = true
	run_order(world, o, 0.2)
	expect(p.carrying == 0 and world.cans.size() == 1 and p.shells == Fighter.SHELLS - 1, "shooting puts it down")
	run_order(world, Order.new(), 0.5)
	expect(p.carrying == 0, "and it stays there for a moment")


func run_order(world: World, o: Order, seconds: float) -> void:
	for i in int(seconds * 30.0):
		world.step({0: o})


func dark() -> void:
	var world := night()
	world.immortal = true
	world.total = 0
	world.spawned = -1
	world.players[0].pos = Vector2(54, 24)
	world.fuel = 4.0
	for i in 20:
		world.horde.add(Vector2(4.0, 21.0 + i % 5), Horde.WALKER, 2.0)
	var far := func() -> float:
		var sum := 0.0
		for i in world.horde.count:
			sum += world.horde.x[i] / world.horde.count
		return sum
	run(world, 1.0)
	var a: float = far.call()
	run(world, 2.0)
	var slow: float = (far.call() - a) / 2.0
	run(world, 3.0)
	expect(not world.lit() and world.out_at > 0.0, "an empty tank puts the light out")
	a = far.call()
	run(world, 2.0)
	var fast: float = (far.call() - a) / 2.0
	expect(fast > slow * 1.6 and fast < Fighter.SPEED, "in the dark they run (%.1f instead of %.1f m/s)" % [fast, slow])
	world.players[0].pos = Vector2(28, 24)
	world.players[0].carrying = 14
	run(world, 3.0)
	expect(world.lit() and world.out_at < 0.0 and world.rush < 0.1, "a can brings the light back and they slow down")


func hammer() -> void:
	var world := night()
	world.planks = 1
	world.place(Vector2(22.5, 22.5), 1, world.players[0])
	world.hurt_boards(world.boards[0].cells[0], World.BOARDS_HEALTH * 0.6, Vector2.RIGHT)
	world.players[0].pos = Vector2(24, 22.5)
	var o := Order.new()
	o.use = true
	run_order(world, o, 3.0)
	expect(world.boards[0].health > World.BOARDS_HEALTH * 0.7, "holding E hammers a barricade up again")


## Four planks in the right street: how long until ten bodies are at the crossroads?
func planks_buy_time() -> void:
	var when := [0.0, 0.0]
	for with: int in 2:
		var world := night()
		world.immortal = true
		world.players[0].pos = Vector2(30, 21)
		if with:
			world.planks = 4
			for b: Array in Plan.SHUT[0] + Plan.SHUT[3]:
				world.place(b[0], b[1], world.players[0])
		while world.time < 80.0:
			run(world, 0.5)
			var there := 0
			for i in world.horde.count:
				there += int(world.horde.x[i] > 22.0)
			if there >= 10:
				break
		when[with] = world.time
	expect(when[1] > when[0] + 12.0, "planks across the street hold them back (%.0f s instead of %.0f s)" % [when[1], when[0]])


## Whatever a day was used for, the same bodies come at the same moment.
func same_night() -> void:
	var seen: Array[String] = []
	for used: int in [0, 500]:
		var world := World.new(1, 77)
		for i in used:
			world.random.randf()
		world._begin_night()
		world.immortal = true
		world.fuel = World.TANK if used else 1.0
		var text := str(world.cans)
		var from := 0
		for i in 30 * 12:
			world.step({})
			while from < world.spawned:
				from += 1
			text += str(world.spawned)
		text += str(world.fate.state)
		seen.append(text)
	expect(seen[0] == seen[1], "the same luck brings the same night, however the day was used")


func places() -> void:
	var flow := Flow.new(Block.grid())
	var none := PackedInt32Array()
	none.resize(Block.W * Block.H)
	flow.begin(PackedInt32Array([Block.cell_of(Vector2(30, 27)), 0]))
	flow.work(1 << 20, Block.grid(), none)
	var bad := (Block.CANS_NEAR + Block.CANS_FAR + Block.CRATES).filter(func(p: Vector2) -> bool: return flow.dist[Block.cell_of(p)] >= Flow.FAR)
	expect(bad.is_empty(), "every can and crate can be reached %s" % (str(bad) if bad else ""))


## The proof of order 3, see days.gd: a table of nights held after a good day and after a wasted one, and whole runs.
## Fewer lucks than days_table.gd can play, on all cores at once, or every check would take minutes.
func days() -> void:
	var play: GDScript = load("res://test/days.gd")
	var jobs: Array[Dictionary] = []
	# the slowest first, so that no core is left with one at the end
	for luck in 3:
		jobs.append({"people": 2, "luck": 100 + luck})
	for people: int in [2, 1]:
		for luck in (4 if people == 1 else 0):  # about half of them win
			jobs.append({"people": people, "luck": 100 + luck})
		for n: int in [3, 2, 1]:
			for luck in ([5, 5, 5][n - 1] if people == 1 else [1, 6, 6][n - 1]):
				for good: bool in [true, false]:
					jobs.append({"people": people, "luck": (200 if people == 2 and n > 1 else 100) + luck, "night": n, "good": good})
	var seen: GDScript = load("res://test/seen.gd")
	for n: int in [3, 1]:
		for luck in 3:
			jobs.append({"people": 0, "luck": 110 + luck, "night": n, "seen": true})
	for luck in 4:
		jobs.append({"people": 0, "luck": 110 + luck, "new": true})
	# a little of kinds_table.gd: the lucks are the first eight from 9100, whatever they say
	var plans: GDScript = load("res://test/plans.gd")
	for kind in range(Kinds.ROAD, Kinds.HERD + 1):
		for luck in 8 if kind == Kinds.HERD else 4:
			for plan: int in ([Bot.LAZY, CURRENT] if kind != Kinds.HERD else ([Bot.LAZY, CURRENT, Bot.AUTO] if luck < 4 else [Bot.LAZY, Bot.AUTO])):
				jobs.append({"people": 0, "luck": 9100 + luck, "kind": kind, "plan": plan})
	# own threads: with two cores the engine's pool has only one worker
	var next := [0]
	var lock := Mutex.new()
	var work := func() -> void:
		while true:
			lock.lock()
			var i: int = next[0]
			next[0] += 1
			lock.unlock()
			if i >= jobs.size():
				return
			var j := jobs[i]
			if j.has("plan"):
				j.out = plans.play(2, j.luck, j.kind, j.plan)
				continue
			if j.people == 0:
				j.out = seen.night(j.night, j.luck) if j.has("seen") else seen.newcomer(j.luck)
				continue
			j.out = play.play(j.night, j.luck, j.good, j.people) if j.has("night") else play.whole(j.luck, j.people)
	var threads: Array[Thread] = []
	for i in OS.get_processor_count():
		threads.append(Thread.new())
		threads[-1].start(work)
	for t in threads:
		t.wait_to_finish()

	_plans(jobs.filter(func(j: Dictionary) -> bool: return j.has("plan")))
	for n: int in [1, 3]:
		var least := 9999
		var kills := 0
		var shots := 0
		for j in jobs:
			if j.has("seen") and j.night == n:
				least = mini(least, j.out.seen)
				kills += j.out.kills
				shots += j.out.shots
		expect(least >= [0, 100, 0, 300][n] and kills >= shots * 8, "night %d, alone: at least %d bodies in the picture at one moment, and %.1f fall to a shell into a crowd" % [n, least, kills / maxf(1.0, shots)])
	var new := jobs.filter(func(j: Dictionary) -> bool: return j.has("new"))
	expect(new.filter(func(j: Dictionary) -> bool: return j.out.held).size() >= 3, "a newcomer holds the first night (%s health left)" % ", ".join(new.map(func(j: Dictionary) -> String: return str(j.out.health))))

	for people: int in [1, 2]:
		var who := "alone" if people == 1 else "a pair"
		var both := {true: 0, false: 0}  # nights 2 and 3 of a pair, judged together: three of one night were a coin toss
		for n: int in [1, 2, 3]:
			var held := {true: 0, false: 0}
			var tries := 0
			var health := {true: 0, false: 0}
			for j in jobs:
				if j.people == people and j.get("night", 0) == n:
					tries += 1 if j.good else 0
					held[j.good] += int(j.out.held as bool)
					health[j.good] += j.out.health
			var text := "night %d, %s: held %d of %d after a good day (%d health), %d of %d after a wasted one (%d health)" % [
				n, who, held[true], tries, health[true] / tries, held[false], tries, health[false] / tries]
			if people == 2 and n > 1:
				print(text)
				both[true] += held[true]
				both[false] += held[false]
				if n == 3:
					expect(both[true] >= tries and both[true] >= both[false] + 2, "nights 2 and 3, a pair: held %d of %d after a good day, %d after a wasted one" % [both[true], tries * 2, both[false]])
				continue
			expect(held[true] >= ceili(tries * 0.6) and (n == 1 or held[false] <= 1), text)
			if n == 1 and people == 1:
				expect(health[false] < health[true] * 0.8, "even the first night hurts after a wasted day")
		var won := 0
		var tries := 0
		var text := ""
		for j in jobs:
			if j.people == people and not j.has("night"):
				var world: World = j.out
				tries += 1
				won += int(world.phase == World.WON)
				text += ", " + ("won" if world.phase == World.WON else ("lost at the bus" if world.last_run else "lost in night %d" % world.night))
		print("the whole run, %s: %d of %d won (%s)" % [who, won, tries, text.trim_prefix(", ")])
		expect(won >= 1, "the whole run can be won, %s" % who)


## The outlines, a plan of one's own, and none at all.
func _plans(jobs: Array) -> void:
	var held := func(plan: int, kind := -1, most := 4) -> int:
		return jobs.filter(func(j: Dictionary) -> bool: return j.plan == plan and (kind < 0 or j.kind == kind) and j.luck < 9100 + most and j.out.held).size()
	var each := PackedStringArray()
	for kind in range(Kinds.ROAD, Kinds.HERD + 1):
		each.append("%s %d" % [Kinds.NAMES[kind], held.call(CURRENT, kind)])
	expect(held.call(CURRENT) >= 10, "hydrants opened by day and a lamp in the water, no boards: %d of 16 nights held (of four each: %s)" % [held.call(CURRENT), ", ".join(each)])
	expect(held.call(Bot.LAZY) <= 6, "who only stands there and shoots holds %d of the same 16" % held.call(Bot.LAZY))
	var led := 0
	for j: Dictionary in jobs:
		led += int(j.out.led) if j.plan == Bot.AUTO else 0
	expect(held.call(Bot.AUTO, Kinds.HERD, 8) >= 5 and held.call(Bot.LAZY, Kinds.HERD, 8) < held.call(Bot.AUTO, Kinds.HERD, 8) and led / 8 > 300, "a herd is led away, %d of them: %d of 8 nights held, and %d by the gun alone" % [led / 8, held.call(Bot.AUTO, Kinds.HERD, 8), held.call(Bot.LAZY, Kinds.HERD, 8)])
