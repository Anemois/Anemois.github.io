extends RefCounted
## Tests for being away, the ships and their courses, the pennants and the rise. run.gd calls all().

const Bot := preload("res://demo.gd")
const Games := preload("res://test/games.gd")
const Choosing := preload("res://test/choosing.gd")

var expect: Callable
## An empty wave that never ends, and time passing: both from run.gd.
var arena: Callable
var run: Callable


func all() -> void:
	away()
	offers()
	courses()
	gifts_and_prices()
	in_a_storm()
	paid_once()
	choosing()
	old_saves()
	pennants()
	placements()
	rising()
	second_run()


func away() -> void:
	expect.call(Away.waves_worth(60) == 0.0 and Away.waves_worth(119) == 0.0, "a minute away is nothing")
	expect.call(absf(Away.waves_worth(3600) - 6.0) < 0.01 and absf(Away.waves_worth(4 * 3600) - 12.0) < 0.01, "6 waves' worth after an hour, 12 after four")
	expect.call(Away.waves_worth(9 * 3600) == Away.waves_worth(90 * 3600), "a week away is worth no more than a night")
	expect.call(Away.gap(1000, 900) == 0 and Away.gap(0, 1800000000) == 0 and Away.gap(1000, 1600) == 600, "a clock that went backwards is no time")

	var battle: Battle = arena.call(12)
	battle.gold = 0
	expect.call(Away.come_back(battle, 7200) == 0 and battle.gold == 0, "a harbour without towers earns nothing")
	battle.add_tower("needler", Vector2(300, 400))
	battle.income = 100.0
	expect.call(Away.come_back(battle, 600) > 0 and battle.ships.is_empty(), "ten minutes away pay, but no ship comes")
	battle.gold = 0
	expect.call(Away.come_back(battle, 3600) == 600 and battle.gold == 600 and battle.ships.size() == 3, "an hour pays 6 waves and three ships come in")

	# what a won wave paid is remembered, and lent gold is not in it
	battle = arena.call(5)
	battle.add_tower("needler", Vector2(300, 400))
	var b := battle._spawn("plain", 3, 400)
	battle.hurt(b, 100.0, false)
	battle._spawns.clear()
	run.call(battle, 0.1)
	expect.call(battle.wave == 6 and absf(battle.income - 3 - Tuning.clear_bonus(5)) < 1.5, "a won wave's gold is the income (%.1f)" % battle.income)


func offers() -> void:
	for luck in 40:
		var battle: Battle = arena.call(12)
		battle.luck = luck
		battle.add_tower("needler", Vector2(300, 400))
		Courses.arrive(battle)
		var kinds := {}
		var cargo := {}
		for offer in battle.ships:
			kinds[offer.course] = true
			cargo[offer.cargo] = true
			expect.call(offer.winds.size() == 5 and offer.winds.all(func(wind: Vector2) -> bool: return wind.length() <= 1.0), "5 winds each")
			for other in battle.ships:
				expect.call(other == offer or offer.winds[0].distance_to(other.winds[0]) > 0.5, "each ship comes on another wind")
		expect.call(kinds.size() == 3 and cargo.size() == 3, "three ships differ in course and cargo")
		var again := Battle.new()
		Save.unpack(Save.pack(battle, {}), again)
		expect.call(_same(battle, again), "the same ships still wait after a reload")
		Courses.arrive(again)
		expect.call(_same(battle, again), "and no new ones push them away")


func _same(a: Battle, b: Battle) -> bool:
	return a.ships.size() == b.ships.size() and range(a.ships.size()).all(func(i: int) -> bool:
		return a.ships[i].course == b.ships[i].course and a.ships[i].cargo == b.ships[i].cargo and range(5).all(func(k: int) -> bool:
			return a.ships[i].winds[k].distance_to(b.ships[i].winds[k]) < 0.01))


func _ship(course: String, cargo: String, wind := Vector2(0, 0.6)) -> Dictionary:
	var winds: Array[Vector2] = [wind, wind, wind, wind, wind]
	return {"course": course, "cargo": cargo, "winds": winds}


func courses() -> void:
	var battle: Battle = arena.call(12)
	battle.add_tower("needler", Vector2(300, 400))
	battle.gold = 0
	battle.income = 200.0
	battle.ships.assign([_ship("storm", "gold")])
	Courses.take(battle, 0)
	expect.call(battle.gold == 200 and battle.ships.is_empty(), "a cargo of gold is a wave's worth")
	expect.call(battle.wind == Wind.vector(12) and battle.wind_of(12) == Wind.vector(12), "in a fight the wind stays")
	expect.call(battle.wind_of(13) == Vector2(0, 0.6) and battle.wind_of(17) == Vector2(0, 0.6) and battle.wind_of(18) == Wind.vector(18), "the course blows in the next 5 waves")
	expect.call(battle.outlook.winds[1] == Vector2(0, 0.6), "and the next wind is known at once")
	var again := Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect.call(again.wind_of(15).distance_to(Vector2(0, 0.6)) < 0.01 and again.course.last == 17 and again.gold == 200, "a course survives a reload")
	again.enter_wave(13)
	again.gold = 0
	var b := again._spawn("plain", 5, 400)
	again.hurt(b, 100.0, false)
	expect.call(again.gold == int(5 * Tuning.layer_gold(13) * 1.6), "pops pay more in a storm (%d)" % again.gold)

	battle.enter_wave(14)
	battle.gold = 0
	battle.ships.assign([_ship("calm", "level", Vector2.ZERO)])
	Courses.take(battle, 0)
	expect.call(battle.wind_of(14) == Vector2.ZERO, "before a wave the course begins at once")
	expect.call(battle.upgrade(battle.towers[0], 0) and battle.towers[0].level == 1 and battle.gold == 0, "the free level is free")
	expect.call(not battle.upgrade(battle.towers[0], 0), "and it is only one")
	battle.ships.assign([_ship("calm", "tower", Vector2.ZERO)])
	Courses.take(battle, 0)
	expect.call(battle.place("mortar", Vector2(500, 200)) != null and battle.place("mortar", Vector2(700, 200)) == null, "one free tower")
	battle.ships.assign([_ship("calm", "lives", Vector2.ZERO)])
	Courses.take(battle, 0)
	expect.call(battle.lives == 30, "more lives at once")
	battle.enter_wave(19)
	expect.call(battle.lives == 20, "until the course ends")

	# an airship that is beaten brings the ships too
	battle = arena.call(10)
	battle.add_tower("needler", Vector2(300, 400))
	battle._spawns.clear()
	run.call(battle, 0.1)
	expect.call(battle.wave == 11 and battle.ships.size() == 3, "ships come in after the airship's wave")


## A battle in the first wave of a course, with a few towers.
func _under(course: String, cargo := "lives", winds: Array[Vector2] = []) -> Battle:
	var battle: Battle = arena.call(12)
	battle.income = 200.0
	for i in 4:
		battle.add_tower(["needler", "mortar", "needler", "lantern"][i], Vector2(200 + i * 160, 300), 0, 1)
	battle.enter_wave(12)
	var offer := _ship(course, cargo)
	if winds:
		offer.winds = winds
	battle.ships.assign([offer])
	Courses.take(battle, 0)
	battle.gold = 5000
	return battle


## Every course does what its card says, and only while it blows.
func gifts_and_prices() -> void:
	for course: String in Courses.LIST:
		expect.call(Courses.LIST[course].has("gift") and Courses.LIST[course].has("price"), course + " gives and takes")
	var battle := _under("trade")
	var tower := battle.towers[0]
	expect.call(battle.level_cost(tower, 0) == roundi(tower.price(0) * 0.8) and battle.cost_of("bellows") == 120, "trade wind: cheap upgrades, dear towers")
	battle.enter_wave(17)
	expect.call(battle.level_cost(tower, 0) == tower.price(0) and battle.cost_of("bellows") == 80, "trade wind: until it ends")

	battle = _under("calm", "level", [Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO, Vector2.ZERO])
	expect.call(absf(battle._spawns.size() / float(Waves.make(12).size()) - 1.5) < 0.05, "calm air: half as many more")
	tower = battle.towers[0]
	expect.call(battle.level_cost(tower, 0) == 0 and battle.upgrade(tower, 0) and battle.gold == 5000 and battle.free_levels == 0, "a second level can be free")
	battle.free_levels = 1
	expect.call(battle.level_cost(tower, 0) == tower.price(0) and battle.upgrade(tower, 0) and battle.free_levels == 1, "a third one never is")

	var two: Array[Vector2] = [Vector2(0, 0.66), Vector2(0, -0.66), Vector2(0, 0.66), Vector2(0, -0.66), Vector2(0, 0.66)]
	battle = _under("swing", "powder", two)
	expect.call(battle.towers[1].might == 1.5 and battle.towers[0].might == 1.0, "a kit is for its own kind")
	var both := Courses.on_both(battle, two)
	for other in battle.towers:
		expect.call(other.zeal == (0.0 if other in both else -0.3), "swinging wind: slow away from the crossing")
	var gold := battle.gold
	battle._win(12, 0.0)
	expect.call(battle.gold == gold + Tuning.clear_bonus(12) + both.size() * int(battle.course.dues) and battle.course.dues == 12, "swinging wind pays those on both rivers")

	battle = _under("veer")
	battle.move(battle.towers[0], Vector2(220, 480))
	battle.move(battle.towers[2], Vector2(530, 310))
	run.call(battle, 4.0)
	expect.call(battle.towers[0].might == 0.75 and battle.towers[2].might == 1.0, "turning wind: a long trip tires")
	expect.call(Courses.earners(battle, 12) == [battle.towers[0]], "turning wind pays for a long trip only")


## The short form of test/choices.gd: three harbours are not all best served by one ship, the best paid one is not always right,
## and losing on purpose earns less than playing.
func choosing() -> void:
	var best := []
	var fooled := 0
	for luck: int in [951, 954, 957]:
		var save: String = Choosing.offers(luck, 12)[0].save
		var battle := Battle.new()
		Save.unpack(save, battle)
		var gains := Choosing.try_ships(save, luck, 1).map(func(one: Array) -> float: return one[0])
		var top := gains.find(gains.max())
		best.append(battle.ships[top].course)
		var pays := battle.ships.map(func(ship: Dictionary) -> float: return Choosing.paid(battle, ship))
		fooled += int(pays.find(pays.max()) != top)
		# (on 951 the harbour wins a wave while it calls the next one: that is not losing)
		if luck == 954:
			var good := Choosing.play_well(save, 5.0)
			for way: String in ["sell", "few", "reload", "call"]:
				var lost := Choosing.lose_on_purpose(save, 10.0, way)
				expect.call(lost.losses > 9 and lost.gold < 0.6 * good, "losing on purpose (%s) earns %d, five good minutes %d" % [way, lost.gold, good])
	print("best ships of three harbours: ", best)
	expect.call(best.any(func(course: String) -> bool: return course != best[0]) and fooled > 0, "three harbours want more than one ship, and not always the best paid (%s, %d)" % [best, fooled])
	Games.strong(false)
	Bot.moves = 2


## Once a storm blows, no tower sails, and that is said. Before it, and for the wave after it, they do.
func in_a_storm() -> void:
	var battle := _under("storm")
	var tower := battle.towers[0]
	var spot := Vector2(220, 480)
	expect.call(battle.move(tower, spot), "a storm lets one arrange the towers before it blows")
	run.call(battle, 30.0)
	expect.call(tower.pos == spot and battle.phase == Battle.Phase.FIGHT, "they arrive in time")
	expect.call(not battle.move(tower, Vector2(200, 300)) and "storm" in battle.refusal(Vector2(200, 300), tower), "then its anchor holds, and it says why")
	expect.call(battle.place("needler", Vector2(700, 480)) != null, "building still works")
	var again := Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect.call(again.chained() and not again.move(again.towers[0], Vector2(200, 300)), "a reload does not lift the anchor")
	battle.enter_wave(16)
	battle._start_fight()
	run.call(battle, 1.0)
	expect.call(battle.chained(), "also in its last wave")
	battle._fight_time = Tuning.LATE_START
	expect.call(battle.move(tower, Vector2(200, 300)) and tower.waiting(), "but a plan for the wave after it counts")


## A wave holds its gold once, however often it is lost, saved or called.
func paid_once() -> void:
	var battle: Battle = arena.call(12)
	battle.add_tower("bellows", Vector2(60, 540))
	battle.gold = 1000
	battle.hurt(battle._spawn("plain", 5, 300), 100.0, false)
	var paid := battle.gold - 1000
	battle._lose()
	expect.call(paid > 0 and battle.gold == 1000 + paid + Tuning.comfort(12, 1), "a lost wave lends")
	var gold := battle.gold
	var again := Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect.call(again.tries == 1 and not again.can_call(), "a reload forgets no loss")
	for one: Battle in [battle, again]:
		one._start_fight()
		one.hurt(one._spawn("plain", 5, 300), 100000.0, false)
		expect.call(one.gold == gold, "the same pops pay nothing again (%d)" % (one.gold - gold))
		one.hurt(one._spawn("plain", 5, 300), 100000.0, false)
		expect.call(one.gold > gold, "what it has not paid yet, it pays")
	for i in 10:
		battle._lose()
	gold = battle.gold
	battle._lose()
	expect.call(battle.gold == gold, "the loans end")
	# nobody is ever left with nothing
	battle.sell(battle.towers[0])
	battle.gold = 0
	battle._lose()
	expect.call(battle.gold >= battle.cost_of("needler") and battle.gold < Tuning.START_GOLD, "a harbour without towers can always buy one")
	# paid for a call once
	battle = arena.call(5)
	battle.add_tower("needler", Vector2(300, 400))
	battle.enter_wave(6)
	expect.call(battle.call_early() > 0, "a call pays")
	again = Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect.call(not again.can_call(), "but not again after a reload")


func old_saves() -> void:
	var old := "{\"version\":1,\"wave\":19,\"best\":21,\"gold\":512,\"settings\":{\"speed\":2},\"towers\":[" \
		+ "{\"kind\":\"needler\",\"x\":300,\"y\":400,\"path\":1,\"level\":2,\"spent\":325}]}"
	var battle := Battle.new()
	var settings := Save.unpack(old, battle)
	expect.call(battle.wave == 19 and battle.best == 21 and battle.gold == 512 and battle.towers.size() == 1 and settings.speed == 2, "a version 1 save loads")
	expect.call(battle.seen == 0 and battle.pennants.is_empty() and battle.height == 0 and battle.ships.is_empty() and Ascent.ready(battle), "with nothing of what came later")
	for odd: String in ["\"ships\":[1,2,3]", "\"ships\":7,\"course\":[],\"winds\":[]", "\"pennants\":[\"x\",3,\"lone\",\"lone\"]", "\"winds\":{\"a\":1,\"20\":[[1]]}",
			"\"course\":{\"course\":\"storm\"}", "\"course\":{\"course\":\"storm\",\"cargo\":\"gold\",\"first\":\"x\"}", "\"seen\":\"now\",\"luck\":null,\"income\":{},\"height\":-3"]:
		battle = Battle.new()
		Save.unpack(old.replace("\"version\":1", "\"version\":2," + odd), battle)
		run.call(battle, 0.1)
		expect.call(battle.wave == 19 and battle.towers.size() == 1 and battle.pennants.size() <= 1 and battle.height == 0, "an odd save loads: " + odd)
		expect.call(battle.ships.size() == (3 if "[1,2,3]" in odd else 0), "ships with broken papers are still ships: " + odd)


func _flying(pennant: String, wave := 9) -> Battle:
	var battle: Battle = arena.call(wave)
	battle.pennants.append(pennant)
	battle.enter_wave(wave)
	battle._start_fight()
	battle._spawns = [[100000.0, "plain", 1]]
	return battle


## Each pennant does what it says, and only where it asks one to build.
func pennants() -> void:
	var battle := _flying("loose")
	var tower := battle.add_tower("needler", Vector2(300, 400))
	battle.move(tower, Vector2(700, 500))
	run.call(battle, 2.5)
	expect.call(tower.pos == Vector2(700, 500) and battle.phase == Battle.Phase.FIGHT, "loose anchors: it sails in the middle of a fight")
	var tugged := battle.add_tower("needler", battle.nearest_free(battle.route.at(battle.route.length * 0.4)))
	var back := battle.add_tower("needler", battle.nearest_free(battle.route.at(battle.route.length * 0.4, 110.0)))
	expect.call(tugged.zeal == -Pennants.TUG_SLOW and (back.zeal == 0.0 or battle.outlook.standings[0].near_river(back.pos)), "loose anchors: the current tugs beside the river")

	var wind := Vector2(0, 0.9)
	var plain := Route.new(wind)
	var slower := Route.new()
	slower.headwind = true
	slower.build(wind)
	var against := 0
	for i in range(1, plain.points.size() - 1):
		var along := wind.dot((plain.points[i + 1] - plain.points[i - 1]).normalized())
		if along < -0.35:
			against += 1
			expect.call(absf(slower.flow[i] / plain.flow[i] - Pennants.HEADWIND) < 0.01, "headwind: much slower against the wind")
		elif along > 0.0:
			expect.call(slower.flow[i] == plain.flow[i] and slower.exposed(i * Route.GAP) == Pennants.HEADWIND_LESS, "headwind: no slower with the wind, and weaker hits")
	expect.call(against > 20, "there is a stretch against the wind")
	battle = _flying("headwind")
	expect.call(battle.route.headwind and battle.outlook.routes[1].headwind, "headwind: shown for the next wave too")

	battle = _flying("tail")
	battle.forecast[9] = Vector2(0.9, 0)
	expect.call(Pennants.tail(battle, battle.wind) > 1.2 and Pennants.tail(battle, -battle.wind) < 0.95, "tail shot: harder downwind, weaker upwind")
	var up := _torn("tail", [["needler", -100.0]])
	var down := _torn("tail", [["needler", 100.0]])
	expect.call(up > down, "tail shot: a tower upwind of the route does more (%.1f, %.1f)" % [up, down])

	battle = _flying("lone")
	tower = battle.add_tower("needler", Vector2(300, 400))
	expect.call(tower.zeal > 0.5, "lone watch: alone it is fast")
	battle.add_tower("needler", Vector2(400, 400))
	expect.call(tower.zeal == -Pennants.LONE_SLOW, "lone watch: slow with another close by")

	battle = _flying("close")
	tower = battle.add_tower("needler", Vector2(300, 400))
	expect.call(absf(tower.stats.damage - 0.6) < 0.01, "close ranks: weak alone (%.2f)" % tower.stats.damage)
	expect.call(battle.can_place(Vector2(336, 400)) and not battle.can_place(Vector2(325, 400)), "close ranks: towers may stand closer")
	for i in 5:
		battle.add_tower("needler", Vector2(300, 400) + Vector2.from_angle(i * TAU / 5) * 45.0)
	expect.call(absf(tower.stats.damage - 1.6) < 0.01, "close ranks: five neighbours, 60%% harder (%.2f)" % tower.stats.damage)

	battle = _flying("fresh")
	tower = battle.add_tower("needler", Vector2(300, 400))
	battle.add_tower("lantern", Vector2(900, 500))
	battle.move(tower, Vector2(500, 200))
	battle._spawns.clear()
	run.call(battle, 1.0)
	var under_way := Battle.new()
	Save.unpack(Save.pack(battle, {}), under_way)
	expect.call(absf(under_way.towers[0].stats.damage - 1.6) < 0.01, "fresh sails: also when saved on the way")
	run.call(battle, 3.0)
	expect.call(battle.wave == 10 and absf(tower.stats.damage - 1.6) < 0.01, "fresh sails: harder after a long trip")
	var again := Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect.call(absf(again.towers[0].stats.damage - 1.6) < 0.01, "fresh sails survive a reload")
	battle.enter_wave(11)
	expect.call(absf(tower.stats.damage - 0.7) < 0.01, "fresh sails: only for that wave, and weaker after it")

	battle = _flying("old")
	tower = battle.add_tower("needler", Vector2(300, 400))
	tower.still = 7
	battle._spawns.clear()
	run.call(battle, 0.1)
	expect.call(absf(tower.stats.damage - 1.6) < 0.01, "old anchors: 8 waves in one place (%.2f)" % tower.stats.damage)
	battle.move(tower, Vector2(320, 420))
	run.call(battle, 3.0)
	expect.call(absf(tower.stats.damage - 0.64) < 0.01, "old anchors: weak after a move")

	battle = _flying("last")
	battle.gold = 0
	battle.hurt(battle._spawn("plain", 5, 300), 100.0, false)
	var early := battle.gold
	battle.hurt(battle._spawn("plain", 5, battle.route.length - 200), 100.0, false)
	expect.call(battle.gold >= early * 3 - 1, "last light: late pops pay double (%d, then %d)" % [early, battle.gold - early])


## Played out: the same six Needlers spread out or in one crowd. Lone watch moves the choice one way, Close ranks the other.
func placements() -> void:
	var better := {}
	for pennant: String in ["", "lone", "close"]:
		var layers := [0.0, 0.0]
		for crowded in 2:
			var battle := _flying(pennant, 12) if pennant else arena.call(12) as Battle
			battle.lives = 100000
			battle.gold = 0
			# in calm air: only the pennant counts here, not who stands at the lull
			battle.wind = Vector2.ZERO
			battle.route.build(Vector2.ZERO)
			var middle := battle.route.length * 0.45
			# a crowd is as tight as the rules allow
			var step := 18.0 if pennant == "close" else 27.0
			for i in 6:
				var spot := battle.route.at(middle + (i - 2.5) * step, 62.0 if i % 2 else -62.0) if crowded \
					else battle.route.at(250.0 + i * 170.0, 62.0 if i % 2 else -62.0)
				battle.add_tower("needler", spot)
			for i in 40:
				battle._spawn("plain", 5, i * 12.0)
			run.call(battle, 20.0)
			layers[crowded] = _worn(battle, 40)
		better[pennant] = layers[0] / float(layers[1])
		print("six needlers with '%s': %d layers torn spread out, %d in a crowd" % [pennant, layers[0], layers[1]])
	expect.call(better.lone > better[""] * 1.1, "Lone watch asks for wide apart")
	expect.call(better.close < better[""] * 0.95, "Close ranks asks for one crowd")


## The layers that towers beside the middle of the route tear in 6 seconds, in a strong wind from above.
func _torn(pennant: String, towers: Array) -> float:
	var battle := _flying(pennant)
	battle.wind = Vector2(0, 0.9)
	battle._build_route()
	battle.lives = 100000
	battle.gold = 0
	for i in 30:
		battle._spawn("plain", 5, 60 + i * 24)
	for entry: Array in towers:
		battle.add_tower(entry[0], battle.route.at(battle.route.length * 0.5) + Vector2(0, entry[1]))
	run.call(battle, 6.0)
	return _worn(battle, 30)


## The layers that towers tore off these plain balloons of 5, also parts of one.
func _worn(battle: Battle, count: int) -> float:
	var left := 0.0
	for event in battle.events:
		if event[0] == "leak":
			left += event[2]
	for b in battle.balloons:
		left += b.layers - 1.0 + b.hp / b.hp_max
	return count * 5.0 - left


func rising() -> void:
	var battle: Battle = arena.call(Ascent.FIRST - 1)
	battle.add_tower("needler", Vector2(300, 400))
	expect.call(not Ascent.ready(battle), "not too early")
	battle.enter_wave(18)
	battle.gold = 4321
	expect.call(Ascent.ready(battle), "from its wave on the harbour may rise")
	var offered := Ascent.offers(battle)
	var again := Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect.call(offered.size() == 3 and Ascent.offers(again) == offered, "the same three pennants after a reload")
	var purse := Ascent.purse(battle)
	Ascent.rise(battle, offered[1])
	expect.call(battle.towers.is_empty() and battle.wave == 9 and battle.gold == purse and purse > 500, "a rise leaves the towers and starts at half the wave (%d gold)" % purse)
	expect.call(battle.best == 18 and battle.summit == 18 and battle.height == 1 and battle.flies(offered[1]), "the best wave and the pennant are kept")
	run.call(battle, 60.0)
	battle.place("needler", Vector2(300, 400))
	run.call(battle, 60.0)
	expect.call(battle.phase == Battle.Phase.BREAK and battle.resting, "nothing comes before the player says so")
	again = Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	run.call(again, 20.0)
	expect.call(again.resting and again.phase == Battle.Phase.BREAK and again.height == 1 and again.flies(offered[1]) and again.summit == 18, "also after a reload")
	var needler := battle.towers[0]
	var said := battle.outlook.seconds(0, needler.stats, needler.pos, 9)
	battle.hurry_up()
	run.call(battle, 0.2)
	expect.call(absf(battle._spawn("plain", 1, 0).pace / Tuning.LAYER_SPEED[1] - Tuning.hurry(9) * Ascent.KNOWN_PACE) < 0.01, "waves one knows come quicker")
	expect.call(absf(said * Tuning.LAYER_SPEED[1] * Ascent.hurry(9, 18) - battle.outlook.air(0, needler.stats, needler.pos)) < 0.1, "and the seconds shown at a tower know it")
	expect.call(battle.phase == Battle.Phase.FIGHT and not battle.resting, "until Start")
	battle.enter_wave(19)
	expect.call(not Ascent.ready(battle), "the next rise needs a better wave")
	battle.enter_wave(20)
	expect.call(Ascent.ready(battle) and not offered[1] in Ascent.offers(battle), "and offers other pennants")
	battle.pennants.assign(["lone", "old", "loose", "headwind", "tail"])
	expect.call(Ascent.ready(battle) and Ascent.offers(battle) == ["last"], "never the opposite of one that flies")
	battle.pennants.append("last")
	expect.call(not Ascent.ready(battle), "and no rise without a pennant to win")
	# a save from before may have both
	battle.pennants.append("close")
	again = Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	run.call(again, 1.0)
	expect.call(again.pennants.size() == 7, "opposites in an old save both stay")


## A bot that rises, builds anew and gets back to its old wave.
func second_run() -> void:
	var battle := Battle.new()
	battle.luck = 1
	battle.enter_wave(1)
	var up := _play(battle, Ascent.FIRST)
	print("the first rise: wave %d after %.1f minutes, %d losses" % [battle.wave, up.minutes, up.losses])
	var spent := 0
	for tower in battle.towers:
		spent += tower.spent
	print("  the harbour was worth %d gold with %d towers, income %.0f a wave (the wave holds %.0f), an hour away %d gold" % [
		spent, battle.towers.size(), battle.income, Away.worth(battle.wave), roundi(Away.waves_worth(3600) * battle.usual())])
	var save := Save.pack(battle, {})
	var line := ""
	for pennant: String in (Pennants.LIST.keys() if "thorough" in OS.get_cmdline_user_args() else ["headwind"]):
		battle = Battle.new()
		Save.unpack(save, battle)
		battle.luck = 1
		Ascent.rise(battle, pennant)
		while Bot._buy(battle):
			pass
		battle.hurry_up()
		var back := _play(battle, Ascent.FIRST)
		line += "\n  %s: from wave %d, back after %.1f minutes with %d losses" % [pennant, Ascent.FIRST / 2, back.minutes, back.losses]
		# the bot never moves a tower in a fight, so Loose anchors give it nothing
		expect.call(pennant == "loose" or back.minutes < 0.45 * up.minutes, "back in well under half the time with %s (%.1f of %.1f minutes)" % [pennant, back.minutes, up.minutes])
	print("the second run:", line)


func _play(battle: Battle, wave: int) -> Dictionary:
	var began := battle.time
	var losses := 0
	var steps := 0
	while battle.wave < wave and steps < 60 * 60 * 30:
		if steps % 90 == 0:
			Bot.shop(battle)
		battle.step()
		steps += 1
		for event in battle.events:
			if event[0] == "lost":
				losses += 1
			elif event[0] == "start" and not battle.flies("loose"):
				# the wave has just begun: a move is still for this one
				Bot.plan(battle, battle.moves_for())
		battle.events.clear()
	return {"minutes": (battle.time - began) / 60.0, "losses": losses}
