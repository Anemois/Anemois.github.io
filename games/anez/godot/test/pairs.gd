extends RefCounted
## Two people in two places: the same luck and the same night, held by two who split up (one calls, one carries), by the
## same two side by side, and by those who only stand and shoot. The whole table: pairs_table.gd.

const NAMES: Array[String] = ["SPLIT", "SIDE", "LAZY2", "LAZY1", "USUAL2"]
enum {SPLIT, SIDE, LAZY2, LAZY1, USUAL2}


static func team(plan: int) -> Array[Bot]:
	match plan:
		SPLIT: return [Partner.new(Partner.CARRY), Partner.new(Partner.CALL)]
		SIDE: return [Partner.new(Partner.SIDE), Partner.new(Partner.SIDE, false)]
	var out: Array[Bot] = []
	for i in (1 if plan == LAZY1 else 2):
		var bot := Bot.new()
		bot.plan = Bot.AUTO if plan == USUAL2 else Bot.LAZY
		bot.home += Vector2(4.5, -3) * i
		out.append(bot)
	return out


## Plays day and night `which` once. `kind` -1 leaves it to the luck.
static func play(which: int, luck: int, kind: int, plan: int) -> Dictionary:
	var bots := team(plan)
	var world := World.new(bots.size(), luck)
	world.night = which
	world.wish = kind
	world._begin_day()
	var out := {"poured": 0, "alarms": 0, "wired": 0, "downs": 0, "apart": 0.0, "most": 0}
	var steps := 0
	while world.phase == World.DAY or world.phase == World.NIGHT:
		var night := world.phase == World.NIGHT
		if night and not out.has("fuel"):
			out.fuel = roundi(world.fuel)
			out.boards = world.boards.size()
			out.cars = world.noises.cars.size()
		var orders := {}
		for i in bots.size():
			orders[i] = bots[i].order(world, world.players[i])
		world.step(orders)
		for e in world.events:
			out.alarms += int(e.what == "alarm" and night)
			out.poured += e.kind if e.what == "poured" and night else 0
			out.wired += int(e.what == "wired")
			out.downs += int(e.what == "down")
		world.events.clear()
		if night:
			steps += 1
			out.most = maxi(out.most, world.horde.count)
			out.apart += world.players[0].pos.distance_to(world.players[-1].pos)
	out.apart = roundi(out.apart / maxf(1.0, steps))
	out.held = world.phase == World.DAWN
	out.at = roundi(World.NIGHT_TIME if out.held else world.lost_at)
	out.out = roundi(world.out_at)
	out.dark = roundi(world.dark)
	out.killed = world.killed
	out.led = world.led
	out.total = world.total
	return out
