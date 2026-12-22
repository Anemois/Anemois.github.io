extends SceneTree
## The game's rules, tested without drawing: kit.py check runs this.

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
	bots()
	load("res://test/friends.gd").all(expect)
	pairs()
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
	expect(world.routes.size() == 3 and crosses(world.routes[1], 22, 20, 28), "the horde's way leads along main street")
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
	world.phase = World.BUS
	world.players[0].pos = Block.BUS + Vector2(0, -2)
	run(world, 2.0)
	expect(world.phase == World.BUS, "the bus has to arrive first")
	run(world, 3.0)
	expect(world.phase == World.WON, "reaching the bus wins")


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
	for i in 250:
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


func bots() -> void:
	var lived := 0
	var won := 0
	var text := ""
	var tries := 5
	var most := 0
	for luck in tries:
		var world := World.new(1, 100 + luck)
		var bot := Bot.new()
		var limit := 0
		while world.phase < World.WON and limit < 420:
			run(world, 1.0, bot)
			limit += 1
			most = maxi(most, world.horde.count)
		lived += 1 if world.night > 1 or world.phase == World.WON else 0
		won += 1 if world.phase == World.WON else 0
		text += " night %d (%s, %d kills, %d hp, %d shells)" % [world.night, "won" if world.phase == World.WON else "lost", world.all_killed, world.players[0].health, world.players[0].reserve]
	print("bots:" + text + ", most alive at once %d" % most)
	expect(lived >= tries - 2, "a simple bot survives night 1 (%d of %d)" % [lived, tries])
	expect(won >= 1, "the whole run can be won (%d of %d)" % [won, tries])


## Two bots together, in one world: it can be won, and the crowd is really bigger.
func pairs() -> void:
	var won := 0
	var most := 0
	var text := ""
	for luck in 4:
		var world := World.new(2, 200 + luck)
		var both := [Bot.new(), Bot.new()]
		both[1].home = Vector2(33, 27)
		var ups := 0
		for i in 30 * 420:
			world.step({0: both[0].order(world, world.players[0]), 1: both[1].order(world, world.players[1])})
			ups += world.events.filter(func(e: Dictionary) -> bool: return e.what == "up" and e.by >= 0).size()
			world.events.clear()
			most = maxi(most, world.horde.count)
			if world.phase >= World.WON:
				break
		won += 1 if world.phase == World.WON else 0
		text += " night %d (%s, %d kills, %d rescues)" % [world.night, "won" if world.phase == World.WON else "lost", world.all_killed, ups]
	print("pairs:" + text)
	expect(won >= 1 and most >= 280, "two can win it together (%d of 4), with up to %d alive at once" % [won, most])
