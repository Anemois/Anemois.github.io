extends SceneTree
## The rules' tests. Prints the pacing of a simulated game too.

const Player := preload("res://test/player.gd")

var failures := 0


func _init() -> void:
	prices()
	molting()
	hand()
	away()
	depths()
	wonders()
	saves()
	formats()
	pacing()
	if failures:
		push_error("%d test(s) failed" % failures)
	quit(1 if failures else 0)


func expect(ok: bool, what: String) -> void:
	if not ok:
		failures += 1
		push_error("test: " + what)


func near(a: float, b: float) -> bool:
	return absf(a - b) <= 1e-6 * maxf(1.0, absf(b))


func prices() -> void:
	var one := Pool.new()
	var ten := Pool.new()
	one.light = 1e6
	ten.light = 1e6
	for n in 10:
		one.buy(0, 1)
	ten.buy(0, 10)
	expect(one.levels[0] == 10 and ten.levels[0] == 10, "ten singles and one x10 give ten levels")
	expect(near(one.light, ten.light), "ten singles cost the same as one x10")
	var many := Pool.new()
	many.light = 1e6
	many.buy(0, 100)
	expect(many.levels[0] == 10 and many.molt_due(0), "x100 stops at the molt")
	var some := Pool.new()
	some.light = 100.0
	var n: int = some.offer(0, Pool.MAX).n
	expect(some.price(0, n) <= 100.0 and some.price(0, n + 1) > 100.0, "max buys as much as there is light for")
	var poor := Pool.new()
	expect(poor.buy(0, 1).is_empty() and poor.levels[0] == 0, "no light, no creature")
	expect(poor.offer(0, Pool.MAX).n == 1, "max shows the price of one when there is no light")
	poor.light = 1e9
	expect(poor.buy(3, 1).is_empty(), "an unknown species can't be bought")


func molting() -> void:
	var pool := Pool.new()
	pool.light = 1e9
	pool.buy(0, 100)
	var before := pool.rate()
	var normal := pool.price(0)
	var deal := pool.buy(0, 100)
	expect(deal.molt and pool.levels[0] == 10 and pool.molts[0] == 1, "the buy at 10 is a molt and adds no level")
	expect(near(deal.price, normal * Balance.MOLT_COST), "a molt costs a few normal prices")
	expect(near(pool.rate(), before * Balance.SPECIES[0].molt) and near(deal.gain, pool.rate() - before), "a molt multiplies")
	expect(near(pool.price(0), normal), "a molt doesn't change the next price")
	pool.levels[0] = 50
	pool.molts[0] = 2
	before = pool.rate()
	pool.buy(0, 1)
	expect(near(pool.rate(), before * Balance.SPECIES[0].grand), "from level 50 on molts are grand")
	expect(Balance.molt_level(1) == 25 and Balance.molt_level(2) == 50 and Balance.molt_level(4) == 100, "molt levels")


func hand() -> void:
	var pool := Pool.new()
	pool.levels[0] = 10
	expect(pool.mote_worth(5) > pool.mote_worth(1) * 1.39, "a chain pays more for each mote")
	pool.drops = 1
	var worth := pool.drop_worth()
	expect(near(pool.take_drop(), worth) and near(pool.light, worth) and pool.take_drop() == 0.0, "a moondrop pays once")


func away() -> void:
	var rng := RandomNumberGenerator.new()
	var pool := Pool.new()
	pool.levels[0] = 10
	var rate := pool.rate()
	var price := pool.price(0)
	var report := pool.pass_time(12.0 * 3600.0, rng)
	expect(near(pool.light, rate * 43200.0), "a night away pays in full")
	expect(report.drops == 5 and report.hatched.size() == 8, "a night brings five drops and eight hatchlings")
	expect(pool.free[0] == 8 and near(pool.price(0), price) and pool.levels[0] == 10, "hatchlings don't raise prices")
	expect(pool.rate() > rate, "hatchlings earn")
	var light := pool.light
	expect(pool.pass_time(-500.0, rng).is_empty() and pool.light == light, "a clock set back costs nothing")
	expect(pool.pass_time(30.0, rng).is_empty() and pool.light > light, "a short gap is paid silently")
	expect(Save.gap(1000.0, 400.0) == 0.0 and Save.gap(0.0, 400.0) == 0.0, "no negative gaps")


func depths() -> void:
	var pool := Pool.new()
	expect(pool.is_open(0) and not pool.is_open(1) and pool.opening(1) == 0.0, "a new game has one place")
	pool.earn(Balance.SPECIES[2].need * 0.5)
	expect(pool.opening(1) > 0.5 and pool.opening(1) < 1.0 and pool.depth() < Balance.SPECIES[2].depth, "the next place comes closer")
	pool.earn(Balance.SPECIES[2].need)
	expect(pool.is_open(1) and not pool.is_open(2) and pool.depth() >= Balance.SPECIES[2].depth, "light opens the next place")
	expect(pool.opening(2) < 0.5, "the one after it starts anew")
	pool.light = 0.0
	expect(pool.calls(0) == 0 and pool.calls(1) == 0, "nothing calls without light")
	pool.light = Balance.SPECIES[2].price
	expect(pool.calls(1) == 2 and pool.calls(2) == 0, "a first creature calls from its place")


func wonders() -> void:
	var pool := Pool.new()
	pool.light = 1e15
	expect(not pool.buy_wonder(1), "no wonder in a closed place")
	pool.earn(1e8)
	pool.levels[0] = 10
	var before := pool.income()
	expect(pool.buy_wonder(1) and pool.income() > before and near(pool.rate(), before), "the shoal earns, and leaves the catch alone")
	expect(pool.buy_wonder(1) and not pool.buy_wonder(1), "a wonder has two levels")
	var light := pool.light
	pool.pass_time(3600.0, RandomNumberGenerator.new())
	expect(near(pool.light - light, pool.rate() * 3600.0 * (1.0 + Balance.SHOAL_SHARE[2])) or pool.free.max() > 0, "the shoal earns while away")


func saves() -> void:
	var pool := Pool.new()
	pool.earn(12345.678)
	pool.levels[1] = 7
	pool.free[2] = 3
	pool.molts[0] = 2
	pool.hand[1] = 1
	pool.drops = 2
	pool.wonders[0] = 1
	pool.visited[1] = 1
	var back := Save.decode(Save.encode(pool, 99.5, true))
	expect(back.muted and back.time == 99.5, "the save keeps its time and the sound setting")
	for key in Save.NUMBERS + Save.COUNTS + Save.LISTS:
		expect(back.pool.get(key) == pool.get(key), "the save keeps " + key)
	for text: String in ["", "{", "[]", "null", "{\"game\":\"anefk\"}", "12"]:
		expect(Save.decode(text).is_empty(), "no save in: " + text)
	var odd := Save.decode("{\"game\":\"anefk\",\"version\":0,\"light\":\"x\",\"levels\":[3,null,-5],\"hand\":7,\"time\":[]}")
	expect(odd.pool.levels == [3, 0, 0, 0, 0, 0] and odd.pool.light == 0.0 and odd.time == 0.0, "an odd save still loads")
	# a save from before the three depths: six species in one pool
	var old := Save.decode("{\"game\":\"anefk\",\"version\":1,\"tide\":5e9,\"levels\":[150,104,60,27,12,4],\"molts\":[4,3,2,1,0,0],\"hand\":[3,3,2],\"time\":5}")
	expect(old.pool.is_open(1) and old.pool.is_open(2) and old.pool.levels[5] == 4 and old.pool.place == 0, "an old save finds its species in their depths")
	expect(old.pool.wonders == [0, 0, 0] and old.pool.visited == [1, 0, 0], "an old save still has the dives and wonders before it")
	var file := "user://test-anefk.json"
	Save.write(Save.encode(pool, 1.0, false), file)
	Save.write(Save.encode(pool, 2.0, false), file)
	expect(Save.read(file).time == 2.0, "the newest save is read")
	var broken := FileAccess.open(file, FileAccess.WRITE)
	broken.store_string("{\"game\":\"ane")
	broken.close()
	expect(Save.read(file).time == 1.0, "a broken save falls back to its backup")
	for name: String in [file, file + ".bak"]:
		DirAccess.remove_absolute(name)
	expect(Save.read(file).is_empty(), "a missing save is a new game")


func formats() -> void:
	var cases := {0.0: "0", 0.25: "0.2", 7.97: "8", 9.5: "9.5", 12.7: "12", 999.0: "999", 1000.0: "1.00K", 15340.0: "15.3K",
		2.5e6: "2.50M", 1e12: "1.00T", 1e15: "1.00aa", 1.2e19: "12.0ab", 999999.0: "999K"}
	for value: float in cases:
		var text := Format.number(value)
		expect(text == cases[value] or (value == 0.25 and text == "0.3"), "%f is %s, not %s" % [value, cases[value], text])
	expect(Format.duration(3700.0) == "1 h 1 min", "durations")


func pacing() -> void:
	var visitor := Player.new(false)
	var keeper := Player.new(true)
	visitor.run(9.5 * 3600.0)
	keeper.run(6.0 * 3600.0)
	tell("looks in now and then", visitor)
	tell("stays all the time", keeper)
	# "-- tune" on the command line only prints, to try other numbers in balance.gd
	if OS.get_cmdline_user_args().has("tune"):
		return
	expect(visitor.reached[0] <= 20.0 and visitor.reached[1] <= 130.0, "the first two species come in the first two minutes")
	within(visitor.opened[1], 17.0, 24.0, "the second depth")
	within(visitor.opened[2], 85.0, 125.0, "the third depth")
	within(visitor.tide_at, 210.0, 300.0, "the tide")
	expect(keeper.longest_gap(0.0, keeper.tide_at)[0] <= 600.0, "something new at least every ten minutes")
	var later := visitor.milestones.filter(func(one: Array) -> bool:
		return one[0] > visitor.tide_at and one[0] < visitor.tide_at + 4.0 * 3600.0)
	expect(later.size() >= 4, "the four hours after the tide still have something in them")
	for player: Player in [visitor, keeper]:
		for row in player.shares:
			for where in 3:
				# a place needs a little while after its first creature
				if row[0] <= player.tide_at and player.reached[where * 2] >= 0.0 and row[0] > player.reached[where * 2] + 1200.0:
					expect(row[where + 1] > 0.05, "%s still gives something after %s" % [Balance.PLACES[where].name, Format.duration(row[0])])
		var ratio := player.by_hand / player.alone
		expect(ratio > 0.8 and ratio < 2.6, "playing by hand helps, but isn't everything")


func within(seconds: float, from: float, to: float, what: String) -> void:
	expect(seconds >= from * 60.0 and seconds <= to * 60.0, "%s comes after %s" % [what, Format.duration(seconds)])


func tell(who: String, player: Player) -> void:
	print("\n== a player who ", who)
	var line := ""
	for one in player.milestones:
		line += "%s %s, " % [Format.duration(one[0]), one[1]]
	print(line)
	var gap := player.longest_gap(0.0, player.tide_at)
	print("tide possible at %s; until then the longest gap is %.1f min, from %s" % [
		Format.duration(player.tide_at), gap[0] / 60.0, Format.duration(gap[1])])
	line = ""
	for row in player.shares:
		if fmod(row[0], 1800.0) < 1.0:
			line += "%s %d/%d/%d  " % [Format.duration(row[0]), roundi(row[1] * 100.0), roundi(row[2] * 100.0), roundi(row[3] * 100.0)]
	print("shares of the three places: ", line)
	print("levels ", player.pool.levels, " molts ", player.pool.molts, " earned ", Format.number(player.pool.tide),
		"; the hand adds %.2fx" % (player.by_hand / player.alone))
