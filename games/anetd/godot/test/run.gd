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
	crowd()
	bot(false)
	bot(true)
	placement()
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
	while battle.wave < 28 and battle.time < 60 * 60 and Time.get_ticks_msec() - started < 14000:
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
## One bot's luck varies a lot and the difference only shows after wave 20, hence several bots and wave 23.
func placement() -> void:
	var careful := losses_until(23, 0)
	var random := 0
	var seeds := [5, 8, 13, 101, 102]
	for luck in seeds:
		random += losses_until(23, luck)
	print("placement: %d losses with good spots, %.1f with random ones" % [careful, float(random) / seeds.size()])
	expect(random > careful * seeds.size(), "good spots lose less than random ones")


## How often the bot loses before it reaches this wave. luck 0: good spots, else the seed for random ones.
func losses_until(wave: int, luck: int) -> int:
	var battle := Battle.new()
	battle.enter_wave(1)
	var random := RandomNumberGenerator.new()
	random.seed = luck
	var losses := 0
	var steps := 0
	while battle.wave < wave and steps < 60 * 60 * 40:
		if steps % 90 == 0:
			Bot.shop(battle, random if luck else null)
		battle.step()
		steps += 1
		for event in battle.events:
			if event[0] == "lost":
				losses += 1
		battle.events.clear()
	return losses
