extends SceneTree
## The game's tests, without a screen. Any failure ends with exit code 1.

const Bot := preload("res://demo.gd")
const SkyTests := preload("res://test/sky.gd")
const Games := preload("res://test/games.gd")
const HandTests := preload("res://test/hand_tests.gd")
const MoodTests := preload("res://test/mood_tests.gd")
const TallyTests := preload("res://test/tally_tests.gd")
const CarryTests := preload("res://test/carry_tests.gd")
const DockTests := preload("res://test/dock_tests.gd")
const VolumeTests := preload("res://test/volume_tests.gd")

var failed := false


func _initialize() -> void:
	# before the first frame nothing in the tree is ready
	await process_frame
	var args := OS.get_cmdline_user_args()
	if "only" in args:
		# -- only answers moods: just these
		for name in args.slice(args.find("only") + 1):
			call(name)
		quit(1 if failed else 0)
		return
	away_and_rising()
	if "sky" in OS.get_cmdline_user_args():
		quit(1 if failed else 0)
		return
	if "choices" in OS.get_cmdline_user_args():
		choices()
		quit(1 if failed else 0)
		return
	hands()
	volume()
	dock()
	wind_and_route()
	reach()
	layers_and_armour()
	paths()
	losing()
	saving()
	river()
	moving()
	plans_in_a_save()
	old_borders()
	lost_for_a_reason()
	weak_places()
	who_comes()
	just_in_time()
	judgement()
	moods()
	tallies()
	carrying()
	answers()
	no_place_is_always_good()
	the_wind_decides()
	crowd()
	choices()
	bot(false)
	bot(true)
	placement()
	going_deep()
	quit(1 if failed else 0)


## The tests in sky.gd: being away, ships, pennants and the rise. `-- sky` runs only these.
func away_and_rising() -> void:
	var tests := SkyTests.new()
	tests.expect = expect
	tests.arena = arena
	tests.run = run
	tests.all()


## The gust and the early call, in hand_tests.gd.
func hands() -> void:
	var tests := HandTests.new()
	tests.expect = expect
	tests.arena = arena
	tests.all()


## The volume, in volume_tests.gd.
func volume() -> void:
	var tests := VolumeTests.new()
	tests.expect = expect
	tests.root = root
	tests.all()


## The dock of the chosen tower, in dock_tests.gd.
func dock() -> void:
	var tests := DockTests.new()
	tests.expect = expect
	tests.arena = arena
	tests.run = run
	tests.root = root
	tests.all()


## What each tower is told after a wave, in tally_tests.gd.
func tallies() -> void:
	var tests := TallyTests.new()
	tests.expect = expect
	tests.arena = arena
	tests.run = run
	tests.all()


func expect(ok: bool, what: String) -> void:
	if not ok:
		failed = true
		push_error("FAILED: " + what)


## A battle in the middle of a wave with nothing spawning by itself.
func arena(wave := 1) -> Battle:
	var battle := Battle.new()
	battle.enter_wave(wave)
	battle._start_fight()
	battle._fight_time = Tuning.LATE_START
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
		expect(route.points[0].x < -40.0, "balloons come from outside the picture")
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
		var end := tower.pos + (way * speed + tower.drift_speed(battle.wind)) * (float(tower.stats.range) / speed)
		expect(absf(end.distance_to(center) - float(tower.stats.range)) < 1.0, "a dart flies exactly to the edge of the drawn reach")
	# and a dart that is aimed does hit, in this wind
	var b := battle._spawn("plain", 1, 500)
	for i in 400:
		battle.step()
		if b.squash > 0.0:
			break
	expect(b.squash > 0.0, "an aimed dart hits in the wind")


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
	run(battle, 0.6)
	expect(absf(third.hp - 0.4) < 0.01, "a full whirl tears at what it held when it ends (%.1f)" % third.hp)
	run(battle, 0.6)
	expect(third.d < 360, "and throws them far back up the route (%d)" % third.d)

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
	expect(needler.haste > 0 and not Carry.lit(battle, needler.pos).is_empty(), "a beacon helps the towers in its light")

	new_rules()

	# nothing can be held back forever, however many bellows there are
	battle = arena()
	for i in 8:
		battle.add_tower("bellows", Vector2(200 + 90 * i, 150 if i % 2 else 560), i % 2, 3)
		battle.add_tower("bellows", Vector2(200 + 90 * i, 420 if i % 2 else 300), i % 2, 2)
	b = battle._spawn("plain", 1, 0)
	b.hp = 1e9
	run(battle, 240)
	expect(b.layers == 0 or battle.lives < Tuning.LIVES, "bellows alone can't stall a balloon for 4 minutes (d %d)" % b.d)
	for entry: Array in [["swift", 0], ["swift", 1], ["plated", 0]]:
		battle = arena(9)
		var middle_of := (battle.route.lull.x + battle.route.lull.y) / 2.0
		for i in 6:
			battle.add_tower("bellows", battle.route.at(middle_of + 55.0 * (i - 2.5), 40.0), entry[1], 3)
		b = battle._spawn(entry[0], 1, 0)
		b.hp = 1e9
		run(battle, 240)
		expect(b.layers == 0 or battle.lives < Tuning.LIVES, "nor in the lull (%s, d %d)" % [entry[0], b.d])


## One check for each level that brings a rule of its own.
func new_rules() -> void:
	var middle := Route.new().at(500)

	# a lance gains with each balloon, and flies on beyond its reach
	var battle := arena()
	var route := battle.route
	var from := route.at(300) + Vector2(-170, 0)
	var row: Array[Balloon] = []
	for i in 4:
		row.append(battle._spawn("airship", 1, 300))
		row[i].d = 300
		row[i].pos = from + Vector2(60 + 50 * i, 0)
	battle._fill_grid()
	var lance := battle.add_tower("needler", from, 0, 1)
	Arms.use(battle, lance)
	for i in 40:
		Arms.move_darts(battle, Tuning.STEP)
	expect(row[0].hp > row[3].hp + 1.0, "a lance hits harder with each balloon it went through")
	battle = arena()
	lance = battle.add_tower("needler", from, 0, 2)
	battle._spawn("plain", 1, 300)
	battle._fill_grid()
	Arms.use(battle, lance)
	for i in 60:
		Arms.move_darts(battle, Tuning.STEP)
	expect(battle.darts.size() == 1 and battle.darts[0].pos.distance_to(from) > 700, "then it flies across the whole sky")
	battle = arena()
	var b := battle._spawn("plain", 5, 500)
	b.hp = 1e6
	battle.add_tower("needler", route.at(380), 0, 3)
	run(battle, 0.6)
	expect(b.d < 470, "a harpoon pulls balloons back to itself (%d)" % b.d)
	b.d = 500
	b.push = 0.0
	battle.towers[0].pos = route.at(640)
	battle.towers[0].wait = 0.0
	run(battle, 0.6)
	expect(b.d > 540, "but never on towards the harbour (%d)" % b.d)

	# a Flurry winds up and comes to rest
	var heats: Array[float] = []
	var flurry: Tower
	for count: int in [2, 9]:
		battle = arena()
		for i in count:
			battle._spawn("plain", 5, 440 + 8 * i).hp = 1e6
		flurry = battle.add_tower("needler", middle + Vector2(0, 60), 1, 2)
		run(battle, 2.0)
		heats.append(flurry.heat)
	expect(heats[0] > 0.1 and heats[1] > heats[0] * 2.0, "a Flurry winds up, the more the more balloons are in reach")
	battle.balloons.clear()
	run(battle, 3.0)
	expect(flurry.heat == 0.0, "and slows down when they are gone")

	# the cold is catching, and runs through a crowd, but not forever
	for level: int in [1, 2]:
		battle = arena()
		row.clear()
		for i in 12:
			row.append(battle._spawn("plain", 5, 300 + 45 * i))
			row[i].lane = 0.0
		var cold := Tuning.stats("bellows", 0, level)
		row[0].cool(cold.chill, cold.slow, cold.crack, cold.crack_count, cold.catching)
		battle.hurt(row[0], 1.0, false)
		run(battle, 1.0)
		var chilled := row.filter(func(each: Balloon) -> bool: return each.chill > 0.0).size()
		expect(chilled == 1 if level == 1 else chilled >= 4 and chilled < 12, "frost runs through a crowd from level 2 on (%d at level %d)" % [chilled, level])

	# what a whirl holds feels half of the heaviest hit
	battle = arena()
	row.clear()
	for i in 5:
		row.append(battle._spawn("plain", 5, 470 + 15 * i))
		row[i].hp = 100.0
	battle.add_tower("bellows", middle + Vector2(0, 80), 1, 2)
	run(battle, 0.3)
	battle.hurt(row[0], 10.0, false)
	battle.hurt(row[1], 4.0, false)
	battle.step()
	expect(row[0].hp == 90.0 and row[1].hp == 91.0 and row[4].hp == 95.0, "a whirl shares the heaviest wound, once (%.1f %.1f %.1f)" % [row[0].hp, row[1].hp, row[4].hp])

	# an arc between two lanterns strikes what crosses it, once each way
	battle = arena()
	var side := route.normals[62] * 90.0
	battle.add_tower("lantern", route.at(496) + side)
	battle.add_tower("lantern", route.at(496) - side, 0, 2)
	expect(battle.fences().size() == 1 and battle.fences()[0].cuts.size() == 1, "two lanterns make an arc across the route")
	for tower in battle.towers:
		tower.wait = 1e6
	b = battle._spawn("plain", 5, 480)
	b.hp = 100.0
	run(battle, 3.0)
	expect(b.hp == 94.0, "an arc strikes what crosses it, once (%.1f)" % b.hp)
	b.push = 1800.0
	run(battle, 0.7)
	expect(b.hp == 88.0, "and again when it is blown back")
	battle.towers[1].level = 3
	battle.towers[1].refresh()
	battle._share_light()
	b = battle._spawn("plain", 5, 490)
	var other := battle._spawn("plain", 5, 440)
	for each: Balloon in [b, other]:
		each.hp = 100.0
	run(battle, 0.3)
	expect(b.hp == 92.0 and other.hp == 98.0, "at level 3 it leaps on into the crowd (%.1f %.1f)" % [b.hp, other.hp])
	var beyond := battle.add_tower("lantern", route.at(496) + side + Vector2(400, 0))
	expect(battle.fences().size() == 1 and beyond.sail >= 1.0, "no arc to a lantern far away")

	# towers in the light of a Beacon share their gifts
	battle = arena()
	var needler := battle.add_tower("needler", middle + Vector2(0, 80))
	battle.add_tower("bellows", Vector2(40, 560), 0, 1)
	var beacon := battle.add_tower("lantern", middle + Vector2(60, 130), 1, 1)
	battle.add_tower("bellows", middle + Vector2(110, 160), 0, 1).wait = 1e6
	battle.add_tower("mortar", middle + Vector2(20, 180), 1, 1).wait = 1e6
	battle.add_tower("mortar", middle + Vector2(-60, 180), 0, 1).wait = 1e6
	expect(needler.gifts == 0, "a Beacon shares nothing at level 1")
	beacon.level = 2
	beacon.refresh()
	battle._share_light()
	beacon.wait = 1e6
	expect(needler.gifts == Bonds.CHILL | Bonds.BURN | Bonds.BREAK and battle.towers[1].gifts == 0, "then it shares cold, embers and armour breaking")
	b = battle._spawn("plated", 5, 500)
	b.hp = 100.0
	b.armour = 50.0
	run(battle, 1.8)
	expect(b.armour == 0.0 and b.chill > 0.0 and b.hp < 99.5, "a dart from the light breaks, chills and burns")

	# its beam lights balloons up, and they take more
	battle = arena()
	battle.add_tower("lantern", middle + Vector2(0, 90), 1, 3).wait = 1e6
	b = battle._spawn("plain", 5, 480)
	b.hp = 100.0
	b.frozen = 1e9
	var seen := false
	for i in int(Tuning.BEAM_TURN * 60):
		battle.step()
		if b.lit > 0.0:
			seen = true
			battle.hurt(b, 10.0, false)
			break
	expect(seen and b.hp == 80.0, "a lit balloon takes more (%.1f)" % b.hp)

	# fireworks walk on with the wind, and at level 3 up the route
	battle = arena(9)
	var upwind := battle.wind * -150.0
	battle.add_tower("mortar", battle.route.at(700) + upwind, 0, 2)
	b = battle._spawn("plain", 5, 650)
	b.hp = 1e6
	run(battle, 2.3)
	var bursts := battle.events.filter(func(event: Array) -> bool: return event[0] == "blast")
	expect(bursts.size() == 4 and (bursts[3][1] - bursts[0][1]).normalized().dot(battle.wind.normalized()) > 0.99, "a firework walks on with the wind")
	battle = arena(9)
	battle.add_tower("mortar", battle.route.at(700) + upwind, 0, 3)
	b = battle._spawn("plain", 5, 650)
	other = battle._spawn("plain", 5, 300)
	for each: Balloon in [b, other]:
		each.hp = 1e6
	run(battle, 2.4)
	expect(other.hp < 1e6, "a grand finale rolls up the route to those behind")

	# embers ride along, and pops feed them
	battle = arena(9)
	battle.add_tower("mortar", battle.route.at(300) + upwind, 1, 2)
	b = battle._spawn("plain", 5, 250)
	b.hp = 1e6
	run(battle, 1.2)
	var first: Vector2 = battle.embers[0].pos
	run(battle, 1.6)
	expect(battle.embers[0].pos.distance_to(b.pos) < 30.0 and first.distance_to(b.pos) > 60.0, "embers ride along with the balloons")
	battle = arena()
	battle.add_tower("mortar", middle + Vector2(0, 90), 1, 3)
	battle._spawn("plain", 5, 480).hp = 1e6
	run(battle, 1.2)
	var fire := battle.embers[0]
	var before: float = fire.radius
	for i in 80:
		Arms.feed(battle, fire.pos)
	expect(fire.radius > before + 20.0 and fire.fed <= Arms.FED_MOST, "pops feed the fire, up to a limit")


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
	var careful: int = play_until(21)
	var random := 0
	var seeds := [5, 8]
	for luck: int in seeds:
		random += play_until(21, luck)
	print("placement: %d losses with good spots, %.1f with random ones" % [careful, float(random) / seeds.size()])
	expect(random > careful * seeds.size(), "good spots lose less than random ones")


## Few towers with many levels should do about as well as many towers with few.
func going_deep() -> void:
	var losses := [0, 0]
	for taste in 2:
		Bot.taste = taste
		for depth: int in [1, 2]:
			Bot.depth = depth
			losses[depth - 1] += play_until(23)
	Bot.taste = 0
	Bot.depth = 1
	print("until wave 23: %d losses with one level per tower, %d with two" % losses)
	expect(losses[1] <= losses[0] + 6, "upgrades are worth their gold")


## Plays until this wave. luck 0: good spots, else the seed for random ones.
## Gives the losses.
func play_until(wave: int, luck := 0) -> int:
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
			losses += int(event[0] == "lost")
		battle.events.clear()
	return losses


## Wherever a tower stands, some wind takes the river away from it.
func no_place_is_always_good() -> void:
	for force: float in [0.5, 1.0]:
		var routes := range(8).map(func(way: int) -> Route: return Route.new(Vector2.from_angle(way * TAU / 8.0) * force))
		var best := 0.0
		var steadiest := 0.0
		for x in range(40, int(Tuning.BUILD_AREA.end.x), 40):
			for y in range(110, int(Tuning.BUILD_AREA.end.y), 40):
				var there := routes.map(func(route: Route) -> float: return route.air_in(Vector2(x, y), 140.0, 3))
				best = maxf(best, there.max())
				steadiest = maxf(steadiest, there.min())
		expect(steadiest < best * 0.2, "no place is good in every wind (%d in its worst, the best place has %d)" % [steadiest, best])


## A short version of test/judge.gd, on whole games: a bot that never moves a tower loses far more often than the
## same bot with moves, its layouts lose in some of the 8 winds, and moving one or two towers wins most of those.
func the_wind_decides() -> void:
	Games.strong()
	var losses := [0, 0]
	var beaten := 0
	var lost := 0
	var saved := 0
	var lazy := 0
	var moved := 0
	var in_a_row := 0
	for luck: int in [102, 103]:
		for moves in 2:
			var game := Games.play(luck, moves == 1, [9 + moves * 3, 18 + moves * 3])
			losses[moves] += game.losses
			moved += game.moves
			in_a_row = maxi(in_a_row, game.in_a_row if moves else 0)
			for wave: int in game.saves:
				var here := 0
				for way in 8:
					var wind := Vector2.from_angle(way * TAU / 8.0) * Wind.strength(wave)
					if not Games.wins_in(game.saves[wave], wave, wind):
						here += 1
						saved += int(Games.can_be_saved(game.saves[wave], wave, wind, 2))
						lazy += int(Games.lazily(game.saves[wave], wave, wind))
				lost += here
				beaten += int(here >= 2)
	Games.strong(false)
	print("the wind decides: %d losses without moving, %d with (%d in a row, %.1f moves a wave); %d of 8 layouts lose in two or more winds, %d of %d of those won after chosen moves, %d after lazy ones" % [
		losses[0], losses[1], in_a_row, moved / 2.0 / Games.UNTIL, beaten, saved, lost, lazy])
	expect(losses[0] >= 3 * maxi(losses[1], 1), "whoever never moves loses far more often (%d against %d)" % [losses[0], losses[1]])
	expect(beaten >= 6, "no layout is good in every wind")
	expect(saved * 2 > lost and lost < 8 * 6, "one or two moves turn most lost winds (%d of %d)" % [saved, lost])
	expect(lazy < saved, "a tower dropped at the nearest bit of river wins less than one put where the balloons are weak (%d, %d)" % [lazy, saved])
	expect(in_a_row <= 2, "no wave beats a player who moves again and again (%d in a row)" % in_a_row)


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
		expect(absf(route.trip(route.length) - Route.AIR) < 12.0, "the trip takes as long as in calm air")
	# where the rules say a balloon will be is where it goes
	var battle := arena(9)
	var b := battle._spawn("plain", 1, 300)
	var then := battle.route.ahead(300, b.pace * 4.0)
	run(battle, 4.0)
	expect(absf(b.d - then) < 6.0, "balloons are where they were expected (%.1f, %.1f)" % [b.d, then])


## Every wind makes one lull and one stretch of rapids, both in reach. Kites hang in the lull, plates open in the rapids.
func weak_places() -> void:
	for way in 8:
		var route := Route.new(Vector2.from_angle(way * TAU / 8.0) * 0.6)
		for stretch: Vector2 in [route.lull, route.rapids]:
			for d: float in [stretch.x, stretch.y]:
				expect(route.at(d).x > 60.0 and route.at(d).x < 900.0, "a weak place lies where towers reach it (wind %d)" % way)
		var hanging := route.trip(route.lull.y, Route.HANGS) - route.trip(route.lull.x, Route.HANGS)
		expect(hanging > Route.AIR * 0.5, "a kite spends most of its trip in the lull (%d)" % hanging)
		for ride in 3:
			expect(absf(route.trip(route.length, ride) - Route.AIR) < 12.0, "no kind takes longer in another wind")
		var steady := route.rides[Route.PLODS]
		expect(absf(steady[10] - steady[steady.size() / 2]) < 0.001, "the wind can't hurry the heavy ones")
	expect(Route.new().lull.y < 0.0 and Route.new().rapids.y < 0.0, "calm air has neither")
	var battle := arena(9)
	var middle := func(stretch: Vector2) -> float: return (stretch.x + stretch.y) / 2.0
	var b := battle._spawn("plated", 3, middle.call(battle.route.lull))
	battle.hurt(b, 1.0, false)
	expect(b.armour > 0.0, "outside the rapids plates stay shut")
	battle.hurt(b, 1.0, true)
	expect(b.armour == 0.0, "unless a heavy hit breaks them")
	b = battle._spawn("plated", 3, middle.call(battle.route.rapids))
	battle.hurt(b, 0.1, false)
	expect(b.armour == 0.0 and b.layers == 3, "in the rapids any hit opens them")
	# where the rules say a kite will be is where it goes
	b = battle._spawn("swift", 1, 100)
	var then := battle.route.ahead(100, b.pace * 4.0, b.ride)
	run(battle, 4.0)
	expect(absf(b.d - then) < 12.0, "kites are where they were expected (%.1f, %.1f)" % [b.d, then])


## Each wave has a clear leader, which the preview names, and two waves in a row never have the same one.
func who_comes() -> void:
	for wave in range(1, 40):
		var counts := Waves.count(wave)
		var mix := Waves.mix(wave)
		var led := 0.0
		for kind: String in Waves.leads(wave):
			expect(counts.get(kind, 0) > 0, "who leads wave %d comes" % wave)
			led += mix[kind]
		expect(led > 0.5, "the leaders are most of wave %d (%.2f)" % [wave, led])
		expect(wave < 4 or Waves.leads(wave) != Waves.leads(wave + 1), "wave %d asks something else than the next" % wave)
		if wave < 6:
			expect(not counts.has("plated") and (wave == 4 or not counts.has("swift")), "the first waves are gentle")


## The first seconds of a wave still belong to it, and a refused place says why.
func just_in_time() -> void:
	var battle := arena(5)
	battle._fight_time = 0.0
	var tower := battle.add_tower("needler", Vector2(300, 400))
	expect(battle.moves_for() == 0, "just after the wind turned a move is for this wave")
	battle.move(tower, Vector2(700, 200))
	run(battle, Tuning.SAIL_TIME + 0.2)
	expect(tower.pos == Vector2(700, 200), "and the tower sails at once")
	run(battle, Tuning.LATE_START)
	expect(battle.moves_for() == 1, "later it is for the next")
	battle.move(tower, Vector2(600, 300))
	expect(tower.waiting(), "and waits")
	battle.move(tower, Vector2(500, 300), true)
	expect(tower.sail < 1.0, "but a drag that began for this wave ends for it")
	battle.move(tower, Vector2(700, 200))
	run(battle, Tuning.SAIL_TIME + 0.2)
	for spot: Vector2 in [Vector2(520, 90), Vector2(1000, 300), Vector2(500, 600), Vector2(10, 300), Vector2(710, 210)]:
		expect(battle.refusal(spot) != "" and not battle.can_place(spot), "a refused place says why: %s" % spot)
	expect(battle.refusal(Vector2(400, 300)) == "" and battle.can_place(Vector2(400, 300)), "a good place says nothing")
	expect(Tuning.BUILD_AREA.end.y + 28.0 < Tuning.FIELD.y - 134.0, "no tower stands under the hints or the cards")


## The judgement of the bot knows the weak places.
func judgement() -> void:
	for wave: int in [11, 14, 15, 16]:
		var battle := arena(wave)
		var weak := Mood.stretch(battle.outlook.routes[1], Waves.leads(wave + 1)[0])
		for i in 5:
			battle.add_tower("needler", Vector2(60 + 60 * i, 110 if battle.outlook.routes[1].at(300).y > 330.0 else 550), 1, 1, 135 + 100 * int(i == 3))
		var best := Bot.best_move(battle, 1)
		expect(best[2].distance_to(battle.outlook.routes[1].at((weak.x + weak.y) / 2.0)) < 150.0, "the best place in wave %d is where the balloons are weak" % (wave + 1))
		expect(absf(battle.outlook.gain(1, battle.towers, best[1], best[2]) - best[0]) < 0.001, "asked about one place it says the same")


## Weak and strong states, in mood_tests.gd.
func moods() -> void:
	var tests := MoodTests.new()
	tests.expect = expect
	tests.arena = arena
	tests.all()


## What flies through what, in carry_tests.gd.
func carrying() -> void:
	var tests := CarryTests.new()
	tests.expect = expect
	tests.arena = arena
	tests.run = run
	tests.root = root
	tests.all()


## Every kind falls to several towers in the right place: layers torn there, against the same tower somewhere else.
func answers() -> void:
	for wave: int in [11, 12]:
		var kind: String = Waves.leads(wave)[0]
		var good: Array[String] = []
		var line := ""
		for entry: Array in [["needler", 0, 2], ["needler", 1, 2], ["bellows", 0, 2], ["lantern", 0, 1], ["mortar", 0, 2], ["mortar", 1, 2]]:
			var there := 0
			var elsewhere := 0
			for wind: Vector2 in [Vector2(-0.5, 0.4), Vector2(0.6, 0), Vector2(0, 0.6)]:
				there += answered(wave, wind, entry, true)
				elsewhere += answered(wave, wind, entry, false)
			line += "  %s%d %d/%d" % [entry[0], entry[1], there, elsewhere]
			if there * 4 > elsewhere * 5:
				good.append(entry[0])
		print("answers to %s, layers torn in the weak place / elsewhere:%s" % [kind, line])
		var towers := {}
		for tower in good:
			towers[tower] = true
		expect(towers.size() >= 3, "%s ones fall to at least three kinds of towers in the right place (%s)" % [kind, " ".join(good)])


## What a small harbour with this tower tears off, in the weak place or far from it.
func answered(wave: int, wind: Vector2, entry: Array, weak: bool) -> int:
	var battle := Battle.new()
	battle.wave = wave
	battle.forecast[wave] = wind
	battle.enter_wave(wave)
	battle._start_fight()
	battle.lives = 1 << 30
	var route := battle.route
	var stretch := route.lull if Waves.leads(wave)[0] == "swift" else route.rapids
	var d := (stretch.x + stretch.y) / 2.0
	var other := d + 420.0 if d + 420.0 < route.length - 250.0 else d - 420.0
	battle.add_tower("needler", beside(route, route.length * 0.72, 60.0), 1, 1)
	battle.add_tower("lantern", beside(route, route.length * 0.72, -60.0))
	battle.add_tower(entry[0], beside(route, d if weak else other, 45.0), entry[1], entry[2])
	var count := 0
	while battle.phase == Battle.Phase.FIGHT and battle.time < 70.0:
		battle.step()
		for event in battle.events:
			count += int(event[0] == "pop")
		battle.events.clear()
	return count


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
	expect(battle.tries == 1 and tower.pos == from and tower.waiting(), "after a lost wave a plan that does not help there still waits")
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


## A save from when one could build further to the right: the towers come inside, each to a place of its own.
func old_borders() -> void:
	var battle := Battle.new()
	for spot: Vector2 in [Vector2(1060, 300), Vector2(1010, 300), Vector2(1060, 350), Vector2(1070, 600), Vector2(500, 200)]:
		battle.add_tower("needler", spot, 1, 2, 325)
	var again := Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect(again.towers.size() == 5 and again.towers[4].pos == Vector2(500, 200), "towers from outside are kept")
	for tower in again.towers:
		expect(Tuning.BUILD_AREA.has_point(tower.pos) and again.can_place(tower.pos, tower) and not tower.waiting(), "they stand inside, apart from each other")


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


## Every path has to ask for a place or a partner of its own: what a tower adds to the same wave (layers torn)
## beside three guns in the middle of the route, at six places, and in the middle with six kinds of partners.
## The waves in which the second and the third levels are measured: about when they are bought. Both are crowds of
## plain ones: swift and plated waves have a weak place of their own, which would be measured instead (see answers).
const MEASURED := {2: 15, 3: 20}
const PLACES: Array[String] = ["early", "wide", "thin", "guns", "behind", "line"]
const PARTNERS: Array[String] = ["alone", "quick", "lance", "mortar", "lantern", "mixed"]
## Where the panel sends each level: the places or the partners it means, and the ones it warns off by not naming them.
const ADVICE := {
	"needler02": ["line"], "needler03": ["line"], "needler12": ["wide", "line"], "needler13": ["wide", "line", "behind"],
	"bellows02": ["quick"], "bellows03": ["wide"], "bellows12": ["lance"], "bellows13": ["mixed"],
	"lantern02": ["mixed", "mortar"], "lantern03": ["mixed"], "lantern12": ["mixed"], "lantern13": ["mixed"],
	"mortar02": ["wide"], "mortar03": ["mixed"], "mortar12": ["early"], "mortar13": ["early"],
}


func choices() -> void:
	print("path level     |", "".join((PLACES + PARTNERS).map(func(column: String) -> String: return "%8s" % column)))
	for kind: String in Tuning.TOWER_ORDER:
		for path in 2:
			for level: int in [2, 3]:
				var made := {}
				var line := ""
				for column in PLACES + PARTNERS:
					made[column] = 0
					for wind: Vector2 in ([Vector2(-0.45, -0.45), Vector2(-0.45, 0.45)] + ([Vector2(0.6, 0), Vector2(-0.6, 0)] if thorough else [])):
						made[column] += added(kind, path, level, column if column in PLACES else "guns", "guns" if column in PLACES else column, wind)
					line += "%8d" % made[column]
				# the advice against the usual result of the other places, or of the other partners
				var advice: Array = ADVICE["%s%d%d" % [kind, path, level]]
				var others: Array = (PLACES if advice[0] in PLACES else PARTNERS).filter(func(column: String) -> bool: return column not in advice) \
					.map(func(column: String) -> int: return made[column])
				others.sort()
				var best: int = advice.map(func(column: String) -> int: return made[column]).max()
				var usual: int = others[others.size() / 2]
				print("%-13s %d |%s | %s: %d, else %d" % [Tuning.TOWERS[kind].paths[path].name, level, line, " ".join(advice), best, usual])
				if best == 0 and usual == 0:
					# this scene stands outside the lull, where these tear nothing with any partner: it says nothing about them
					print("NOT MEASURED: %s %d" % [Tuning.TOWERS[kind].paths[path].name, level])
					continue
				expect(best * 4 > usual * 5, "%s %d: the panel's advice pays (%d against %d)" % [Tuning.TOWERS[kind].paths[path].name, level, best, usual])


## Four winds instead of two, for whoever tunes the paths.
var thorough := OS.get_cmdline_user_args().has("thorough")
var _without := {}


## The layers torn with this tower, less those torn without it.
func added(kind: String, path: int, level: int, place: String, partner: String, wind: Vector2) -> int:
	var key := "%d %s %s %s" % [level, place if partner in ["lantern"] else "", partner, wind]
	if not _without.has(key):
		_without[key] = torn("", 0, level, place, partner, wind)
	return torn(kind, path, level, place, partner, wind) - int(_without[key])


func torn(kind: String, path: int, level: int, place: String, partner: String, wind: Vector2) -> int:
	var battle := Battle.new()
	var wave: int = MEASURED[level]
	battle.wave = wave
	battle.forecast[wave] = wind
	battle.enter_wave(wave)
	battle._start_fight()
	battle.lives = 1 << 30
	battle._spawns = battle._spawns.filter(func(entry: Array) -> bool: return entry[0] < 16.0)
	var route := battle.route
	var guns := route.length * 0.5
	match partner:
		"guns":
			battle.add_tower("needler", beside(route, guns, -70.0), 1, 1)
			battle.add_tower("lantern", beside(route, guns, 70.0))
			battle.add_tower("needler", beside(route, guns - 70.0, 70.0), 0, 1)
		"quick":
			battle.add_tower("needler", beside(route, guns, -70.0), 1, 1)
			battle.add_tower("needler", beside(route, guns, 70.0), 1, 1)
			battle.add_tower("needler", beside(route, guns + 80.0, 70.0), 1, 1)
		"lance":
			battle.add_tower("needler", beside(route, guns, -70.0), 0, 2)
			battle.add_tower("needler", beside(route, guns - 60.0, 70.0), 0, 2)
		"mortar":
			battle.add_tower("mortar", beside(route, guns, -70.0) - wind * 150.0, 0, 1)
			battle.add_tower("mortar", beside(route, guns, 80.0) - wind * 150.0, 0, 1)
		"lantern":
			battle.add_tower("lantern", beside(route, guns, 75.0))
			battle.add_tower("lantern", beside(route, guns + 110.0, 75.0))
		"mixed":
			battle.add_tower("needler", beside(route, guns, -70.0), 1, 1)
			battle.add_tower("bellows", beside(route, guns, 70.0), 0, 1)
			battle.add_tower("mortar", beside(route, guns + 90.0, 70.0), 1, 1)
			battle.add_tower("needler", beside(route, guns - 90.0, 70.0), 0, 1)
	if kind != "":
		var stats := Tuning.stats(kind, path, level)
		var d := guns
		match place:
			"early":
				d = route.length * 0.17
			"behind":
				d = route.length * 0.74
			"wide", "thin":
				var sign := 1.0 if place == "wide" else -1.0
				var most := -INF
				for i in range(20, 80):
					var tried := route.length * i / 100.0
					var air := route.air_in(route.at(tried), 90.0, 2) * sign
					if air > most:
						most = air
						d = tried
		var spot := beside(route, d + (40.0 if place == "guns" else 0.0), -65.0) - wind * float(stats.drift)
		if place == "line":
			var most := 0.0
			for x in range(60, 1070, 45):
				for y in range(120, 600, 45):
					# a long line, and for towers with a reach balloons that stay in it
					var met: float = battle.outlook.sight(0, stats, Vector2(x, y))[1] * (1.0 if stats.get("far", false) else sqrt(battle.outlook.air(0, stats, Vector2(x, y))))
					if met > most:
						most = met
						spot = Vector2(x, y)
		battle.add_tower(kind, spot.clamp(Tuning.BUILD_AREA.position, Tuning.BUILD_AREA.end), path, level)
	var count := 0
	while battle.phase == Battle.Phase.FIGHT and battle.time < 60.0:
		battle.step()
		for event in battle.events:
			count += int(event[0] == "pop")
		battle.events.clear()
	return count


func beside(route: Route, d: float, far: float) -> Vector2:
	return route.at(d, far)
