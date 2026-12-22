extends SceneTree
## The rules' tests. Prints the pacing of a simulated game too.

const Player := preload("res://test/player.gd")

var failures := 0


func _init() -> void:
	prices()
	molting()
	hand()
	away()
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
	ten.buy(0, 100)
	expect(ten.levels[0] == 25, "x100 stops at the molt")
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
	expect(deal.molt and pool.levels[0] == 25 and pool.molts[0] == 1, "the buy at 25 is a molt and adds no level")
	expect(near(deal.price, normal * Balance.MOLT_COST), "a molt costs a few normal prices")
	expect(near(pool.rate(), before * Balance.SPECIES[0].molt) and near(deal.gain, pool.rate() - before), "a molt multiplies")
	expect(near(pool.price(0), normal), "a molt doesn't change the next price")
	expect(Balance.molt_level(1) == 50 and Balance.molt_level(2) == 100 and Balance.molt_level(3) == 150, "molt levels")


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


func saves() -> void:
	var pool := Pool.new()
	pool.earn(12345.678)
	pool.levels[1] = 7
	pool.free[2] = 3
	pool.molts[0] = 2
	pool.hand[1] = 1
	pool.drops = 2
	var back := Save.decode(Save.encode(pool, 99.5, true))
	expect(back.muted and back.time == 99.5, "the save keeps its time and the sound setting")
	for key in Save.NUMBERS + Save.COUNTS + Save.LISTS:
		expect(back.pool.get(key) == pool.get(key), "the save keeps " + key)
	for text: String in ["", "{", "[]", "null", "{\"game\":\"anefk\"}", "12"]:
		expect(Save.decode(text).is_empty(), "no save in: " + text)
	var odd := Save.decode("{\"game\":\"anefk\",\"version\":0,\"light\":\"x\",\"levels\":[3,null,-5],\"hand\":7,\"time\":[]}")
	expect(odd.pool.levels == [3, 0, 0, 0, 0, 0] and odd.pool.light == 0.0 and odd.time == 0.0, "an odd save still loads")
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
	var cases := {0.0: "0", 0.25: "0.2", 9.5: "9.5", 12.7: "12", 999.0: "999", 1000.0: "1.00K", 15340.0: "15.3K",
		2.5e6: "2.50M", 1e12: "1.00T", 1e15: "1.00aa", 1.2e19: "12.0ab", 999999.0: "999K"}
	for value: float in cases:
		var text := Format.number(value)
		expect(text == cases[value] or (value == 0.25 and text == "0.3"), "%f is %s, not %s" % [value, cases[value], text])
	expect(Format.duration(3700.0) == "1 h 1 min", "durations")


func pacing() -> void:
	var player := Player.new()
	player.run(20.0 * 3600.0)
	var text := ""
	for i in 6:
		text += "%s %s   " % [Balance.SPECIES[i].name, Format.duration(player.reached[i]) if player.reached[i] >= 0.0 else "never"]
	print("pacing: ", text)
	print("levels after 20 h: ", player.pool.levels, " molts ", player.pool.molts, " hand ", player.pool.hand,
		" light ", Format.number(player.pool.tide), " rate ", Format.number(player.pool.rate()))
	print("while playing by hand, the pool and the hand together earn %.2fx the pool alone" % (1.0 + player.by_hand / player.alone))
	var line := ""
	for hour: int in player.shares:
		line += "%dh %d%%  " % [hour, roundi(player.shares[hour] * 100.0)]
	print("share of the first two species: ", line)
	# "-- tune" on the command line only prints, to try other numbers in balance.gd
	if OS.get_cmdline_user_args().has("tune"):
		return
	# in seconds: the earliest and latest time each species may first be bought
	var windows := [[3, 20], [45, 130], [420, 780], [1700, 3300], [8000, 14500], [32000, 52000]]
	for i in 6:
		expect(player.reached[i] >= windows[i][0] and player.reached[i] <= windows[i][1],
			"%s arrives after %s" % [Balance.SPECIES[i].name, Format.duration(player.reached[i])])
	for hour: int in [1, 3, 8, 14]:
		expect(player.shares.get(hour, 0.0) > 0.08, "the first two species still matter after %d h" % hour)
	var ratio := player.by_hand / player.alone
	expect(ratio > 0.9 and ratio < 1.7, "playing by hand gives 2x to 2.5x")
