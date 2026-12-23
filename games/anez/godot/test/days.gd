extends RefCounted
## Nights 2 and 3 are whatever kind the luck deals, as in the game; one kind after the other: kinds_table.gd.
## The proof that the day decides the night: the same luck, the same night and the same bot in it, once after a day
## of work and once after a day of standing around. run.gd plays a part of it in every check; the whole table:
## godot --headless --path . --script res://test/days_table.gd -- 0 1 10 100


## Plays day and night `which` once.
static func play(which: int, luck: int, good: bool, how_many := 1) -> Dictionary:
	var world := World.new(how_many, luck)
	world.night = which
	world._begin_day()
	var bots: Array[Bot] = []
	for i in how_many:
		var bot := Bot.new()
		bot.wastes = not good
		bot.home += Vector2(4.5, -3) * i
		bots.append(bot)
	var out := {"cans": 0}  # poured in by night
	while world.phase == World.DAY or world.phase == World.NIGHT:
		step(world, bots, out)
		if world.phase == World.NIGHT and not out.has("fuel"):
			out.fuel = roundi(world.fuel)
			out.boards = world.boards.size()
	out.held = world.phase == World.DAWN
	out.light = roundi(world.out_at)
	out.time = roundi(World.NIGHT_TIME if out.held else world.lost_at)
	out.health = roundi(world.players[0].health)
	out.killed = world.killed
	out.total = world.total
	out.kind = world.kind
	return out


static func step(world: World, bots: Array[Bot], out: Dictionary) -> void:
	var orders := {}
	for i in bots.size():
		orders[i] = bots[i].order(world, world.players[i])
	world.step(orders)
	for e in world.events:
		if e.what == "poured" and world.phase == World.NIGHT:
			out.cans += 1
	world.events.clear()


## A whole run from the first day to the bus.
static func whole(luck: int, how_many := 1, wasted_day := 0) -> World:
	var world := World.new(how_many, luck)
	var bots: Array[Bot] = []
	for i in how_many:
		bots.append(Bot.new())
		bots[i].home += Vector2(4.5, -3) * i
	var out := {"cans": 0}
	for i in 30 * 500:
		for b in bots:
			b.wastes = world.night == wasted_day
		step(world, bots, out)
		if world.phase >= World.WON:
			break
	return world


## Only the last run, in some shape.
static func escape(luck: int, health: float, how_many := 1) -> World:
	var world := World.new(how_many, luck)
	world.night = World.NIGHTS
	world._begin_day()
	world._begin_bus()
	var bots: Array[Bot] = []
	for i in how_many:
		bots.append(Bot.new())
		world.players[i].health = health
		world.players[i].pos = Block.GENERATOR + Vector2(-2 + i, 3)
	while world.phase < World.WON:
		step(world, bots, {"cans": 0})
	return world
