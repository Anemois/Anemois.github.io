extends SceneTree
## The game's tests, without a screen. Any failure ends with exit code 1.

const Bot := preload("res://demo.gd")

var failed := false


func _initialize() -> void:
	wind_and_route()
	reach()
	layers_and_armour()
	paths()
	losing()
	saving()
	river()
	moving()
	plans_in_a_save()
	lost_for_a_reason()
	the_wind_decides()
	crowd()
	bot(false)
	bot(true)
	placement()
	moving_helps()
	quit(1 if failed else 0)


func expect(ok: bool, what: String) -> void:
	if not ok:
		failed = true
		push_error("FAILED: " + what)


## A battle in the middle of a wave with nothing spawning by itself.
func arena(wave := 1) -> Battle:
	var battle := Battle.new()
	battle.enter_wave(wave)
	battle._start_fight()
	battle._spawns = [[100000.0, "plain", 1]]
	battle._spawn_at = 0
	return battle


func run(battle: Battle, seconds: float) -> void:
	for i in int(seconds * 60.0):
		battle.step()


func wind_and_route() -> void:
	expect(Wind.vector(1) == Vector2.ZERO, "the first wave is calm")
	var still := Route.new()
	for wave in range(1, 60):
		var wind := Wind.vector(wave)
		expect(wind == Wind.vector(wave) and wind.length() <= 1.001, "the wind of a wave never changes")
		var route := Route.new(wind)
		var last := route.points.size() - 1
		expect(route.points[0].distance_to(still.points[0]) < 0.1, "the route's start stays")
		expect(route.points[last].distance_to(still.points[still.points.size() - 1]) < 0.1, "the route's end stays")
		var moved := 0.0
		for i in range(0, last, 5):
			moved = maxf(moved, route.at(i * 8.0).distance_to(still.at(i * 8.0 * still.length / route.length)))
			expect(route.points[i].distance_to(route.points[i + 1]) < 9.0, "route points are evenly spaced")
			expect(route.points[i].y > 84 and route.points[i].y < 640, "the route stays on screen in wave %d" % wave)
		if wave > 2:
			expect(moved > 40, "wind moves the route (wave %d: %d px)" % [wave, moved])
			expect(wind.distance_to(Wind.vector(wave + 1)) > 0.3, "the wind changes after wave %d" % wave)


func reach() -> void:
	var battle := arena(9)
	var tower := battle.add_tower("needler", Vector2(500, 300))
	var center := tower.reach_center(battle.wind)
	expect(center.distance_to(tower.pos) > 15, "the reach leans downwind")
	for i in 12:
		var way := Vector2.from_angle(TAU * i / 12)
		var speed: float = tower.stats.speed
		var end := tower.pos + (way * speed + battle.drift_speed(tower)) * (float(tower.stats.range) / speed)
		expect(absf(end.distance_to(center) - float(tower.stats.range)) < 1.0, "a dart flies exactly to the edge of the drawn reach")
	# and a dart that is aimed does hit, in this wind
	var b := battle._spawn("plain", 1, 500)
	for i in 400:
		battle.step()
		if b.layers == 0:
			break
	expect(b.layers == 0, "an aimed dart hits in the wind")


func layers_and_armour() -> void:
	var battle := arena()
	battle.gold = 0
	var b := battle._spawn("plain", 3, 400)
	battle.hurt(b, 1.0, false)
	expect(b.layers == 2 and battle.gold == 1, "a hit tears one layer and pays 1")
	battle.hurt(b, 2.0, false)
	expect(b.layers == 0 and battle.gold == 3, "a strong hit tears several")
	var plated := battle._spawn("plated", 2, 400)
	battle.hurt(plated, 1.0, false)
	expect(plated.layers == 2 and plated.armour > 0, "a light hit only chips armour")
	battle.hurt(plated, 1.0, true)
	expect(plated.armour == 0.0 and plated.layers == 1, "a breaking hit goes through armour")
	var ship := battle._spawn("airship", 1, 400)
	var before := battle.balloons.size()
	battle.hurt(ship, 1e6, false)
	expect(ship.layers == 0 and battle.balloons.size() > before + 3, "an airship bursts into a swarm")


## What each upgrade path is for.
func paths() -> void:
	var middle := Route.new().at(500)

	var battle := arena()
	for i in 12:
		battle._spawn("plain", 1, 440 + i * 9)
	var lance := battle.add_tower("needler", middle + Vector2(-60, -90), 0, 2)
	run(battle, 1.0)
	expect(battle.balloons.size() <= 8, "a lance pierces a whole line (%d left)" % battle.balloons.size())
	expect(lance.stats.breaks, "a lance breaks armour")

	battle = arena()
	battle._spawn("plain", 5, 480)
	battle.add_tower("needler", middle + Vector2(0, 90), 1, 1)
	battle.step()
	expect(battle.darts.size() == 3, "a flurry fires a fan")

	battle = arena()
	var b := battle._spawn("plain", 1, 500)
	battle.add_tower("bellows", middle + Vector2(0, 80))
	run(battle, 0.8)
	expect(b.d < 480 and b.layers == 1, "bellows blow balloons back, unharmed")

	battle = arena()
	b = battle._spawn("plain", 1, 500)
	var other := battle._spawn("plain", 1, 515)
	battle.add_tower("bellows", middle + Vector2(0, 80), 0, 1)
	run(battle, 0.1)
	expect(b.chill > 0 and b.slow < 1, "a cold front chills")
	battle.hurt(b, 1.0, false)
	run(battle, 0.1)
	expect(other.layers == 0, "a brittle pop hits its neighbour")

	battle = arena()
	b = battle._spawn("plain", 5, 440)
	other = battle._spawn("plain", 5, 560)
	var third := battle._spawn("plain", 5, 500)
	battle.add_tower("bellows", middle + Vector2(0, 80), 1, 3)
	run(battle, 1.5)
	expect(absf(b.d - other.d) < 30, "a whirl gathers balloons")
	run(battle, 1.2)
	expect(third.layers == 2, "a full whirl tears three layers when it ends")

	battle = arena()
	for i in 9:
		battle._spawn("plain", 1, 440 + i * 30)
	battle.add_tower("lantern", middle + Vector2(0, 60), 0, 1)
	run(battle, 0.1)
	expect(battle.balloons.size() == 2, "chain lightning jumps through 7")

	battle = arena()
	for i in 5:
		battle._spawn("plain", 3, 440 + i * 12)
	battle.add_tower("mortar", middle + Vector2(0, 120), 0, 1)
	run(battle, 1.3)
	expect(battle.balloons.all(func(each: Balloon) -> bool: return each.layers == 1), "a mortar shell hits the whole group")
	battle = arena()
	battle.add_tower("mortar", middle + Vector2(0, 120), 1, 1)
	b = battle._spawn("plain", 5, 440)
	run(battle, 3.0)
	expect(b.layers <= 3 and not battle.embers.is_empty(), "embers go on burning after the burst")

	battle = arena()
	var needler := battle.add_tower("needler", middle + Vector2(0, 80))
	battle.add_tower("lantern", middle + Vector2(60, 120), 1, 1)
	expect(needler.haste > 0 and needler.spark == 1, "a beacon helps the towers in its light")

	# nothing can be held back forever, however many bellows there are
	battle = arena()
	for i in 8:
		battle.add_tower("bellows", Vector2(200 + 90 * i, 150 if i % 2 else 560), i % 2, 3)
		battle.add_tower("bellows", Vector2(200 + 90 * i, 420 if i % 2 else 300), i % 2, 2)
	b = battle._spawn("plain", 1, 0)
	b.hp = 1e9
	run(battle, 240)
	expect(b.layers == 0 or battle.lives < Tuning.LIVES, "bellows alone can't stall a balloon for 4 minutes (d %d)" % b.d)


func losing() -> void:
	var battle := arena(5)
	battle.add_tower("bellows", Vector2(60, 580))
	battle.gold = 77
	for i in 21:
		battle._spawn("plain", 1, battle.route.length - 10)
	run(battle, 0.5)
	expect(battle.wave == 5 and battle.lives == Tuning.LIVES and battle.phase == Battle.Phase.BREAK, "losing restarts the wave")
	expect(battle.gold == 77 + Tuning.comfort(5, 1) and battle.towers.size() == 1 and battle.balloons.is_empty(), "losing keeps gold and towers")


func saving() -> void:
	var battle := arena(8)
	battle.gold = 321
	battle.best = 11
	battle.add_tower("needler", Vector2(300, 400), 1, 2, 325)
	battle.add_tower("lantern", Vector2(500, 200))
	var text := Save.pack(battle, {"speed": 2})
	var again := Battle.new()
	var settings := Save.unpack(text, again)
	expect(again.wave == 8 and again.gold == 321 and again.best == 11 and settings.speed == 2, "a save comes back")
	expect(again.towers.size() == 2 and again.towers[0].path == 1 and again.towers[0].level == 2
		and again.towers[0].spent == 325 and again.towers[1].path == -1, "towers come back")
	for broken: String in ["", "{", "[1,2]", "null", "{\"version\":1}", "{\"version\":1,\"towers\":[3,{\"kind\":5},{\"kind\":\"x\"}],\"wave\":\"a\"}",
			"{\"version\":1,\"wave\":-4,\"gold\":-9,\"towers\":{\"a\":1},\"settings\":7}", text.left(90)]:
		var fresh := Battle.new()
		Save.unpack(broken, fresh)
		expect(fresh.wave == 1 and fresh.gold >= Tuning.START_GOLD, "a broken save gives a new game: " + broken.left(30))


## Says what a crowded step costs, so that a slow change is noticed.
func crowd() -> void:
	var battle := arena(20)
	for i in 24:
		battle.add_tower(Tuning.TOWER_ORDER[i % 4], Vector2(90 + 80 * (i % 12), 130 if i < 12 else 560), i % 2, 2)
	for i in 150:
		var b := battle._spawn("plain", 5, 100 + i * 8)
		b.hp = 1e9
	var began := Time.get_ticks_usec()
	run(battle, 3.0)
	print("a step with 150 balloons and 24 towers: %d us" % ((Time.get_ticks_usec() - began) / 180))


## lazy: a newcomer, who buys once per wave and puts towers at random spots near the route.
func bot(lazy: bool) -> void:
	var battle := Battle.new()
	battle.enter_wave(1)
	var tries := 1
	var luck := RandomNumberGenerator.new()
	luck.seed = 3
	var log := ""
	var minutes := 0.0
	var began := 0.0
	var started := Time.get_ticks_msec()
	var peak := 0
	var steps := 0
	var fewest := Tuning.LIVES
	while battle.wave < 23 and battle.time < 60 * 60 and Time.get_ticks_msec() - started < 14000:
		if not lazy and steps % 90 == 0:
			Bot.shop(battle)
		elif lazy and steps % 2400 == 0:
			Bot.shop(battle, luck)
		battle.step()
		steps += 1
		fewest = mini(fewest, battle.lives)
		peak = maxi(peak, battle.balloons.size())
		for event in battle.events:
			if event[0] == "lost":
				tries += 1
				if tries > 25:
					expect(false, "the bot is stuck in wave %d" % battle.wave)
					return
			elif event[0] == "clear":
				minutes = battle.time / 60.0
				if fewest < Tuning.LIVES or tries > 1 or battle.wave % 5 == 0:
					log += "\nwave %d: %d tries, %d s, at %.1f min, gold %d, towers %d, fewest lives %d, most balloons %d" % [
					event[1], tries, battle.time - began, minutes, battle.gold, battle.towers.size(), fewest, peak]
				fewest = Tuning.LIVES
				peak = 0
				began = battle.time
				tries = 1
		battle.events.clear()
	print("lazy bot:" if lazy else "bot:", log)
	print("bot reached wave %d in %.1f game minutes (%.1f s real, %.0f us a step)" % [
		battle.wave, battle.time / 60, (Time.get_ticks_msec() - started) / 1000.0,
		(Time.get_ticks_msec() - started) * 1000.0 / steps])
	expect(battle.wave > (8 if lazy else 12), "the bot gets past wave 12 (it reached %d)" % battle.wave)


## Where a tower stands has to matter: a bot that picks good spots loses less often
## than bots that buy the same towers at the same moments, but at random spots near the route.
func placement() -> void:
	var careful: int = play_until(21).losses
	var random := 0
	var seeds := [5, 8]
	for luck: int in seeds:
		random += play_until(21, luck).losses
	print("placement: %d losses with good spots, %.1f with random ones" % [careful, float(random) / seeds.size()])
	expect(random > careful * seeds.size(), "good spots lose less than random ones")


## Bots that move a few towers for the next wind lose less than the same bots that never do.
## Then the wind itself: how many of the 8 winds do their layouts beat? All or none would mean that it doesn't matter.
func moving_helps() -> void:
	var still := 0
	var moved := 0
	var won := 0
	var fought := 0
	var mixed := 0
	for taste in 3:
		Bot.taste = taste
		var plain := play_until(21)
		var planned := play_until(21, 0, true)
		still += plain.losses
		moved += planned.losses
		var line := ""
		for wave: int in planned.saves:
			var wins := 0
			for way in 8:
				wins += int(wins_in(planned.saves[wave], wave, Vector2.from_angle(way * TAU / 8.0) * Wind.strength(wave)))
			line += "  wave %d: %d" % [wave, wins]
			won += wins
			fought += 8
			mixed += int(wins > 0 and wins < 8)
		print("bot %d until wave 21: %d losses without moving, %d with; winds beaten of 8:%s" % [taste, plain.losses, planned.losses, line])
	Bot.taste = 0
	print("moving: %d losses without, %d with. The layouts beat %d of %d winds, %d of %d layouts not all" % [
		still, moved, won, fought, mixed, fought / 8])
	expect(moved < still, "moving towers for the next wind loses less (%d against %d)" % [moved, still])
	expect(mixed >= 5, "for some layouts the wind decides (%d)" % mixed)
	expect(won > fought / 2, "most winds can be beaten (%d of %d)" % [won, fought])


## Plays until this wave. luck 0: good spots, else the seed for random ones.
## Gives the losses, and saves from the start of some waves.
func play_until(wave: int, luck := 0, moves := false) -> Dictionary:
	var battle := Battle.new()
	battle.enter_wave(1)
	var random := RandomNumberGenerator.new()
	random.seed = luck
	var result := {"losses": 0, "saves": {}}
	var steps := 0
	while battle.wave < wave and steps < 60 * 60 * 40:
		if steps % 90 == 0:
			Bot.shop(battle, random if luck else null)
		battle.step()
		steps += 1
		for event in battle.events:
			if event[0] == "lost":
				result.losses += 1
			elif event[0] == "start" and moves:
				Bot.plan(battle)
				if battle.wave in [6, 9, 12, 15, 18] and not result.saves.has(battle.wave):
					result.saves[battle.wave] = Save.pack(battle, {})
		battle.events.clear()
	return result


## Does this saved game win its wave in this wind? prepare gets the battle before it starts.
func wins_in(save: String, wave: int, wind: Vector2, prepare := Callable()) -> bool:
	var battle := Battle.new()
	battle.forecast[wave] = wind
	Save.unpack(save, battle)
	if prepare.is_valid():
		prepare.call(battle)
	while true:
		battle.events.clear()
		battle.step()
		for event in battle.events:
			if event[0] in ["lost", "clear"]:
				return event[0] == "clear"
	return false


## The point of the game: the same towers and gold win in one wind and lose in another,
## and win there too once two of them have moved.
func the_wind_decides() -> void:
	var battle := Battle.new()
	battle.wave = 8
	battle.gold = 0
	battle.add_tower("needler", Vector2(795, 467), 1, 1)
	battle.add_tower("needler", Vector2(171, 275), 0, 1)
	battle.add_tower("lantern", Vector2(651, 467))
	battle.add_tower("lantern", Vector2(939, 275))
	battle.add_tower("bellows", Vector2(699, 419))
	var save := Save.pack(battle, {})
	var northerly := Vector2(0, 0.8)
	var southerly := Vector2(0, -0.8)
	expect(wins_in(save, 8, northerly), "the layout wins when the wind pushes the route into it")
	expect(not wins_in(save, 8, southerly), "the same layout loses when the wind pushes the route away")
	expect(wins_in(save, 8, southerly, func(again: Battle) -> void:
		expect(again.late(0).size() == 3, "the player is told that 3 of 5 towers miss the route (%d)" % again.late(0).size())
		expect(again.move(again.towers[0], Vector2(459, 227)) and again.move(again.towers[2], Vector2(315, 179)), "two towers can move")
		expect(again.late(0).size() == 1, "the marks of the moved towers are gone")
	), "it wins there too after moving two towers")


## The wind decides where balloons race and crawl, but never how long the whole trip takes.
func river() -> void:
	for way in 8:
		var route := Route.new(Vector2.from_angle(way * TAU / 8.0))
		var fastest := 0.0
		var slowest := 9.0
		for flow in route.flow:
			fastest = maxf(fastest, flow)
			slowest = minf(slowest, flow)
		expect(fastest > slowest * 1.5, "a gale makes fast and slow stretches (%.2f to %.2f)" % [slowest, fastest])
		expect(absf(route.trip(route.length) - route.length) < 12.0, "the trip takes as long as in calm air")
	# where the rules say a balloon will be is where it goes
	var battle := arena(9)
	var b := battle._spawn("plain", 1, 300)
	var then := battle.route.ahead(300, b.pace * 4.0)
	run(battle, 4.0)
	expect(absf(b.d - then) < 6.0, "balloons are where they were expected (%.1f, %.1f)" % [b.d, then])


func moving() -> void:
	# a plan waits while the wave goes on, and through a lost one
	var battle := arena(5)
	var tower := battle.add_tower("needler", Vector2(300, 400))
	var other := battle.add_tower("lantern", Vector2(500, 200))
	var from := tower.pos
	var goal := Vector2(700, 200)
	expect(battle.move(tower, goal) and tower.pos == from, "in a fight a move is only a plan")
	run(battle, 1.0)
	expect(tower.pos == from and tower.waiting(), "the tower stays until the wind turns")
	expect(not battle.can_place(goal + Vector2(20, 0)) and not battle.can_place(from + Vector2(20, 0)), "both its places are taken")
	expect(not battle.move(other, goal + Vector2(20, 0)) and other.plan == other.pos, "two towers can't plan the same place")
	expect(battle.can_place(from + Vector2(10, 0), tower), "a tower is not in its own way")
	battle.lives = 1
	battle._spawn("plain", 2, battle.route.length - 7)
	run(battle, 3.0)
	expect(battle.tries == 1 and tower.pos == from and tower.waiting(), "after a lost wave the plan still waits")
	battle.hurry_up()
	run(battle, 0.2)
	expect(battle.phase == Battle.Phase.FIGHT, "the player can start the wave again at once")
	battle._spawns = []
	battle._spawn_at = 0
	battle.balloons.clear()
	battle.step()
	expect(battle.wave == 6 and battle.phase == Battle.Phase.BREAK, "a won wave goes on")
	run(battle, 1.0)
	expect(tower.sail < 1.0 and tower.pos != from and tower.pos != goal, "then the tower sails")
	run(battle, Tuning.BREAK_TIME - 1.2)
	expect(battle.phase == Battle.Phase.BREAK and tower.pos == goal and tower.sail >= 1.0, "it has arrived before the wave starts")
	# before a wave it goes at once, and a plan can be taken back
	battle = arena(5)
	tower = battle.add_tower("needler", from)
	battle.enter_wave(5)
	battle.move(tower, goal)
	run(battle, 0.5)
	expect(tower.sail < 1.0, "in the breath before a wave a tower sails at once")
	battle = arena(5)
	tower = battle.add_tower("needler", from)
	battle.move(tower, goal)
	expect(battle.move(tower, from) and not tower.waiting(), "a plan can be taken back")
	# nothing fires under way
	battle = arena()
	tower = battle.add_tower("needler", battle.route.at(500) + Vector2(0, 90))
	tower.plan = tower.pos + Vector2(40, 0)
	battle._set_sail(tower, 0.0)
	battle._spawn("plain", 5, 500)
	run(battle, 0.5)
	expect(battle.darts.is_empty() and tower.kick == 0.0, "a sailing tower doesn't fire")
	run(battle, Tuning.SAIL_TIME)
	expect(tower.kick > 0.0, "it fires again when it has arrived")


func plans_in_a_save() -> void:
	var battle := arena(8)
	battle.add_tower("needler", Vector2(300, 400))
	battle.add_tower("lantern", Vector2(500, 200))
	battle.move(battle.towers[0], Vector2(700, 300))
	var again := Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect(again.towers[0].waiting() and again.towers[0].plan == Vector2(700, 300) and not again.towers[1].waiting(), "plans survive a save")
	battle._turn_fleet()
	run(battle, 1.0)
	again = Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect(again.towers[0].pos == Vector2(700, 300) and not again.towers[0].waiting(), "a tower under way is saved where it is going")
	# a save from before there were plans, and plans that make no sense
	var old := "{\"version\":1,\"wave\":7,\"best\":7,\"gold\":50,\"settings\":{},\"towers\":[" \
		+ "{\"kind\":\"needler\",\"x\":300,\"y\":400,\"path\":-1,\"level\":0,\"spent\":60%s}," \
		+ "{\"kind\":\"lantern\",\"x\":500,\"y\":200,\"path\":0,\"level\":1,\"spent\":200}]}"
	for plan: String in ["", ",\"to_x\":\"a\"", ",\"to_x\":null,\"to_y\":[1]", ",\"to_x\":505,\"to_y\":205", ",\"to_x\":-9999,\"to_y\":1e300"]:
		again = Battle.new()
		Save.unpack(old % plan, again)
		expect(again.wave == 7 and again.towers.size() == 2 and not again.towers[0].waiting(), "an old or odd save loads: " + plan)


## The lost event says how many towers missed the route, and what got through.
func lost_for_a_reason() -> void:
	var battle := arena(5)
	battle.add_tower("bellows", Vector2(60, 580))
	battle.add_tower("needler", battle.route.at(600) + Vector2(0, 60))
	battle.events.clear()
	for i in 12:
		battle._spawn("swift", 2, battle.route.length - 10)
	run(battle, 0.5)
	var said := battle.events.filter(func(event: Array) -> bool: return event[0] == "lost")
	expect(said.size() == 1 and said[0][4] == 1 and said[0][5] == "swift", "a loss names its reason")
	expect(battle.break_left > 8.0, "after a loss there is time to act")
