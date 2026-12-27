extends RefCounted
## Plans against kinds of night: the same luck, played by bots that each believe in one thing. run.gd plays a little
## of it through kinds.gd; the whole table: kinds_table.gd.

const NAMES: Array[String] = ["PLAN", "LAZY", "USUAL", "WALL", "LURE", "WATCH", "FIRE", "CURRENT"]
const OWN := 6  # from here on planner.gd


## Plays day and night `which` once. `kind` -1 leaves it to the luck.
static func play(which: int, luck: int, kind: int, plan: int, wastes := false, dry := false) -> Dictionary:
	var world := World.new(1, luck)
	world.night = which
	if "wish" in world:
		world.set("wish", kind)
	world._begin_day()
	if dry:
		world.cans.clear()
	var bot: Bot = Bot.new() if plan < OWN else load("res://test/planner.gd").new()
	if plan < OWN:
		bot.plan = plan
	else:
		bot.set("what", plan - OWN)
	bot.wastes = wastes
	var out := {"most": 0, "strikes": 0, "alarms": 0}
	while world.phase == World.DAY or world.phase == World.NIGHT:
		var night := world.phase == World.NIGHT
		if night and not out.has("fuel"):
			out.fuel = roundi(world.fuel)
			out.boards = world.boards.size()
		world.step({0: bot.order(world, world.players[0])})
		for e in world.events:
			out.alarms += int(e.what == "alarm" and night)
			out.strikes += int(e.what == "strike")
		world.events.clear()
		if night:
			out.most = maxi(out.most, world.horde.count)
	out.held = world.phase == World.DAWN
	out.at = roundi(World.NIGHT_TIME if out.held else world.lost_at)
	out.light = roundi(world.out_at)
	out.dark = roundi(world.dark)
	out.health = roundi(world.players[0].health)
	out.shells = world.players[0].reserve
	out.killed = world.killed
	out.led = world.get("led") if "led" in world else 0
	out.total = world.total
	out.deeds = world.deeds
	out.open = world.ground.open.size()
	out.lamps = world.ground.lamps.size()
	return out
