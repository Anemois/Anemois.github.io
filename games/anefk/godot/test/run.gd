extends SceneTree
## The rules' tests. Prints the pacing of a simulated game too.

const Player := preload("res://test/player.gd")
const Buyers := preload("res://test/buyers.gd")
const Leads := preload("res://test/leads.gd")
const Catches := preload("res://test/catches.gd")
const Away := preload("res://test/away.gd")
const News := preload("res://test/news.gd")
const Reefs := preload("res://test/reefs.gd")
const Waking := preload("res://test/stirs.gd")
const Hosting := preload("res://test/visits.gd")
const Living := preload("res://test/company.gd")

## the longest anybody who is there may stand before a pool where there is light for nothing, in minutes
const STUCK := 5.0
## nothing was tuned with these
const BUYERS: Array[int] = [90210, 31337, 271828, 8086]

var failures := 0


func _init() -> void:
	# "-- buyers" only compares the buyers, "-- catches" only plays the catches, "-- away" only comes back, "-- news" only
	# asks what is new in the first twenty minutes, "-- stirs" only plays what wakes in the Pool, "-- reefs" only plays
	# the second tide with each arm of the reef, "-- tides" only goes through several tides, "-- visits" only
	# asks who comes by in the Kelp and the Dark, "-- company" only plays who lives with whom, "-- pacing" only the two
	# whose times are told in full, "-- hand" only what the hand adds
	var asked := OS.get_cmdline_user_args()
	if asked.has("tides") or asked.has("buyers") or asked.has("catches") or asked.has("away") or asked.has("news") or asked.has("stirs") or asked.has("reefs") or asked.has("visits") or asked.has("company") or asked.has("pacing") or asked.has("hand"):
		if asked.has("buyers"):
			buying()
		elif asked.has("tides"):
			tides()
		elif asked.has("away"):
			Away.run(expect)
		elif asked.has("news"):
			News.run(expect)
		elif asked.has("reefs"):
			Reefs.run(expect)
		elif asked.has("stirs"):
			Waking.run(expect)
		elif asked.has("visits"):
			Hosting.run(expect)
		elif asked.has("company"):
			Living.run(expect)
		elif asked.has("pacing"):
			pacing()
		elif asked.has("hand"):
			clicking()
		else:
			catching()
		quit(1 if failures else 0)
		return
	prices()
	molting()
	Living.rules(expect)
	Leads.run(expect)
	hand()
	gold()
	gestures()
	away()
	depths()
	wonders()
	reef()
	low_tide()
	honest()
	saves()
	formats()
	clicking()
	pacing()
	News.run(expect)
	Waking.run(expect)
	Hosting.run(expect, false)
	catching()
	buying()
	tides()
	Reefs.run(expect)
	Away.run(expect)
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
	expect(near(deal.price, normal * Balance.molt_cost(0, 0)) and deal.price < 2.0 * normal, "the first molt costs little more than one more creature")
	expect(near(pool.rate(), before * Balance.SPECIES[0].molt * pool.water(0)) and near(deal.gain, before * (Balance.SPECIES[0].molt - 1.0)), "a molt multiplies")
	expect(near(pool.price(0), normal), "a molt doesn't change the next price")
	pool.levels[0] = 50
	pool.molts[0] = 2
	before = pool.each(0)
	pool.buy(0, 1)
	expect(near(pool.each(0), before * Balance.SPECIES[0].grand), "from level 50 on molts are grand")
	expect(Balance.molt_level(1) == 25 and Balance.molt_level(2) == 50 and Balance.molt_level(4) == 100, "molt levels")
	saving()


## A molt is what one saves up for: what that costs, how tight the skins look, and what the tip says about it.
func saving() -> void:
	for kind in 6:
		var least := 0.0
		for n in 8:
			var cost := Balance.molt_cost(kind, n)
			expect(cost > least, "every molt costs more normal prices than the one before")
			least = cost
			if n >= 4 or kind >= 2:
				# in creatures: what it gives for its price, against one more of them
				var better := Balance.molt_level(n) * (Balance.molt_gain(kind, n) - 1.0) / cost
				expect(better > 1.5 and better < 4.0, "molt %d of the %s pays itself back %.1f times as fast as one more" % [n + 1, Beam.names(kind), better])
	var pool := Pool.new()
	pool.tide = 1e5
	pool.levels = [49, 30, 0, 0, 0, 0]
	pool.molts = [2, 2, 0, 0, 0, 0]
	expect(pool.ripe(0) == 0.0 and pool.saving_for(0) == -1, "no molt due, no tight skins")
	pool.levels[0] = 50
	var price: float = pool.offer(0, 1).price
	expect(pool.ripe(0) > 0.0 and pool.ripe(0) < 0.2 and pool.ripe(1) == 0.0 and pool.saving_for(0) == -1, "due without light, the skins only begin to pale")
	pool.light = price * 0.5
	expect(pool.ripe(0) > 0.4 and pool.ripe(0) < 0.7 and pool.saving_for(0) == 0, "with half of the light they are half open, and it counts as saved")
	expect(near(pool.wait_for(price), price * 0.5 / pool.income()), "the tile says how long the rest takes")
	var seen := pool.weigh_molt(0)
	expect(seen.other == 1 and near(seen.other_back, pool.pays_back(1)) and near(seen.wait, pool.wait_for(price)), "the tip weighs it against the other creature")
	# the tip's rule: what pays itself back within the wait brings the molt sooner, and nothing else does
	for frills: int in [27, 34, 40, 46]:
		pool.levels[1] = frills
		pool.light = price * 0.5
		seen = pool.weigh_molt(0)
		var straight: float = seen.wait
		pool.buy(1, 1)
		var after := pool.wait_for(price)
		if absf(seen.other_back / straight - 1.0) > 0.05:
			expect((after < straight) == (seen.other_back < straight), "the tip tells the truth at %d Frills: %.0f s or %.0f s" % [frills, straight, after])
	pool.light = price
	expect(pool.ripe(0) == 1.0 and pool.wait_for(price) == 0.0, "with all of it they are about to burst")


func hand() -> void:
	var pool := Pool.new()
	pool.levels[0] = 10
	expect(pool.mote_worth(5) > pool.mote_worth(1) * 1.39, "a chain pays more for each mote")


## Golden light pays in parts, and leaves the lantern golden for one real catch.
func gold() -> void:
	var paid: Array[float] = []
	for caught: float in [0.0, 0.5, 1.0]:
		var pool := Pool.new()
		pool.levels[0] = 10
		pool.drops = 1
		var worth := pool.drop_worth()
		expect(near(pool.take_drop(), worth * Balance.GOLD_TOUCH) and pool.charges == 1 and pool.drops == 0, "the touch pays at once and turns the lantern golden")
		pool.take_gold(caught)
		pool.end_gold(floorf(caught))
		paid.append(pool.light / worth)
		expect(pool.take_drop() == 0.0 and pool.take_gold(1.0) == 0.0 and pool.end_gold(0.0) == 0.0, "golden light pays once")
	expect(paid[0] > 0.6 and paid[1] > paid[0] and paid[2] > paid[1] and paid[2] < 1.3, "every piece caught pays more, a missed one a little: %s" % [paid])
	var pool := Pool.new()
	expect(not pool.golden(20, 3.0), "no golden catch without golden light")
	pool.charges = 1
	expect(not pool.golden(2, 3.0) and not pool.golden(20, 0.1) and pool.golden(12, 1.0), "a stray tap doesn't spend it")
	expect(pool.spend_golden() == Balance.GOLDEN_WORTH and pool.charges == 0, "a golden catch pays several times as much, once")
	# closed in the middle
	pool.levels[0] = 10
	pool.drops = 1
	pool.take_drop()
	var light := pool.light
	var back: Pool = Save.decode(Save.encode(pool, 1.0, false)).pool
	expect(back.light > light and back.gold_rest == 0.0 and back.charges == 1 and back.golds[0] == 1, "a save in the middle loses nothing")


## The three gestures of golden light, played by a hand that lags behind like a person's, and by nobody.
func gestures() -> void:
	for size: Vector2 in [Vector2(1280, 720), Vector2(1280, 960), Vector2(1560, 720)]:
		var area := Rect2(size.x * 0.055, 62.0, size.x * 0.89, size.y - 250.0)
		var room := Gesture.room_in(size, area)
		expect(room.end.y <= size.y - 180.0 and room.end.x <= size.x - 110.0 and room.position.y >= 100.0, "golden light stays clear of the interface")
		for n in 12:
			var from := area.position + area.size * Vector2(0.15 + 0.7 * fposmod(n * 0.618, 1.0), 0.2 + 0.6 * fposmod(n * 0.381, 1.0))
			for which in 3:
				var name: String = ["beads", "goldfin", "constellation"][which]
				var played := play(which, from, room, n + 1, true)
				var idle := play(which, from, room, n + 1, false)
				expect(played.caught >= played.gesture.total * (0.7 if which == 0 else 1.0), "a hand catches the %s, not %d of %d" % [name, played.caught, played.gesture.total])
				expect(played.seconds < 13.0 and idle.seconds < 14.0 and idle.caught == 0, "the %s end by themselves (%.1f s, %.1f s)" % [name, played.seconds, idle.seconds])
				expect(played.inside and idle.inside, "the %s stay in the room" % name)
				if which == 1:
					expect(played.seconds < 8.0 + Goldfin.LEAP, "the goldfin is caught in %.1f s" % played.seconds)


## One gesture from the touch to its end: {gesture, caught, seconds, inside}.
func play(which: int, from: Vector2, room: Rect2, seed_of: int, tries: bool) -> Dictionary:
	const STEP := 1.0 / 30.0
	var gesture: Gesture = Beads.new(from, room, seed_of) if which == 0 else (Goldfin.new(from, room, 0.0, seed_of) if which == 1 else Constellation.new(from, room, seed_of))
	var inside := true
	var hand := from
	# where it saw its goal a quarter of a second ago
	var seen: Array[Vector2] = []
	var held := false
	while not gesture.over and gesture.age < 30.0:
		var goal := room.get_center()
		if gesture is Beads:
			for bead: Beads.Bead in gesture.beads:
				inside = inside and (room.grow(1.0).has_point(bead.at) or bead.held)
				if not bead.taken and not bead.held and bead.sunk == 0.0:
					goal = bead.at
			if held and gesture.age > 5.5:
				held = false
				gesture.let_go(hand)
			else:
				held = tries and gesture.age > 0.8 and gesture.age < 5.5
		elif gesture is Goldfin:
			goal = gesture.at
			inside = inside and room.grow(1.0).has_point(gesture.at)
			held = tries and gesture.age > 0.3
		else:
			for i in gesture.total:
				inside = inside and room.grow(1.0).has_point(gesture.goals[i]) and not (gesture.goals[i].x < 310.0 and gesture.goals[i].y < 190.0)
				if not gesture.lit[i]:
					goal = gesture.goals[i]
			held = tries and gesture.age > 1.2
		seen.append(goal)
		if seen.size() > 8:
			hand = hand.move_toward(seen.pop_front(), 1100.0 * STEP)
		gesture.advance(STEP, hand, held)
	return {"gesture": gesture, "caught": gesture.caught, "seconds": gesture.age, "inside": inside}


## Three who never leave and buy equally well, and use the hand never, now and then, or all the time.
func clicking() -> void:
	var players: Array[Player] = []
	print("\n== the hand: when the Kelp opens, the Dark opens, the moon is full; what it adds to the light at each depth")
	for use: Player.Hands in [Player.Hands.NEVER, Player.Hands.NOW_AND_THEN, Player.Hands.ALWAYS]:
		var player := Player.new(true, use)
		player.careful = true
		while player.tide_at < 0.0 and player.time < 9.0 * 3600.0:
			player.step()
		players.append(player)
		print("%-13s %s, %s, %s; +%d%%, +%d%%, +%d%%" % [["never", "now and then", "always"][use],
			Format.duration(player.opened[1]), Format.duration(player.opened[2]), Format.duration(player.tide_at),
			roundi(100.0 * player.hand_at[0] / player.alone_at[0]), roundi(100.0 * player.hand_at[1] / player.alone_at[1]), roundi(100.0 * player.hand_at[2] / player.alone_at[2])])
	for i in 3:
		var when: Array[float] = []
		for player in players:
			when.append([player.opened[1], player.opened[2], player.tide_at][i])
		var name: String = ["the Kelp", "the Dark", "the full moon"][i]
		print("  %s: now and then takes %d%% of never, always is %.2f times as fast as that" % [name, roundi(100.0 * when[1] / when[0]), when[1] / when[2]])
		if OS.get_cmdline_user_args().has("tune"):
			continue
		expect(when[1] <= 0.72 * when[0], "a click now and then is clearly worth it until " + name)
		expect(when[2] < when[1] and when[1] <= 1.5 * when[2], "nobody has to click all the time until " + name)
		expect(players[1].hand_at[i] > 0.4 * players[1].alone_at[i], "the hand still matters at depth %d" % (i + 1))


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
	pool.light = 0.0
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
	pool.charges = 2
	pool.goldens = 3
	pool.golds[1] = 4
	var back := Save.decode(Save.encode(pool, 99.5, 0.0, 40.0))
	expect(back.volume == 0.0 and back.before == 40.0 and back.time == 99.5, "the save keeps its time and the volume")
	for row: Array in [["", 25.0], [",\"muted\":true", 0.0], [",\"muted\":false", 25.0], [",\"volume\":60,\"muted\":true", 60.0], [",\"volume\":1e9", 100.0], [",\"volume\":\"x\"", 25.0]]:
		var heard := Save.decode("{\"game\":\"anefk\",\"version\":9" + row[0] + "}")
		expect(heard.volume == row[1] and heard.before == 25.0, "the volume of a save with: " + row[0])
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
	expect(not old.pool.low and old.pool.tides == 0 and old.pool.planted.is_empty() and not old.pool.tide_ready(), "an old save knows no tide")
	var rich := Save.decode("{\"game\":\"anefk\",\"version\":2,\"tide\":5.4e13,\"light\":1e12,\"played\":9000,\"levels\":[190,110,90,50,30,9],\"visited\":[1,1,1],\"time\":5}")
	expect(rich.pool.tide_ready() and rich.pool.moon() == 1.0 and rich.pool.pearls_now() == 6 and rich.pool.tide_time == 9000.0, "a rich old save finds a full moon")
	pool.pearls = 9
	pool.tides = 2
	pool.low = true
	pool.planted = ["moonpull", "budding", "swarm"]
	pool.season = 3
	back = Save.decode(Save.encode(pool, 1.0, false))
	expect(back.pool.low and back.pool.planted == pool.planted and back.pool.season == 3 and back.pool.spare() == 5, "the save keeps the reef and the low tide")
	odd = Save.decode("{\"game\":\"anefk\",\"version\":3,\"pearls\":4,\"tides\":0,\"low\":true,\"planted\":[\"shells\",\"undertow\",7,\"moonpull\",\"buoy\",\"moonpull\",null,\"loose\"],\"season\":77,\"buoy\":1e9}")
	expect(odd.pool.planted == ["moonpull", "undertow"] and not odd.pool.low and odd.pool.season == -1 and odd.pool.buoy <= Balance.BUOY_MOST, "an odd save grows no bud without its parent")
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


## Pearls, what the tide takes and what it leaves.
func low_tide() -> void:
	var pool := Pool.new()
	expect(pool.go_out().is_empty() and not pool.moon_known(), "a new pool knows no moon and no tide")
	pool.earn(Balance.SPECIES[4].need)
	expect(pool.moon_known() and pool.moon() < 0.05 and pool.pearls_now() == 0, "the moon comes with the Dark, as a crescent")
	pool.earn(Balance.TIDE_NEED)
	expect(pool.moon() == 1.0 and pool.pearls_now() == 3, "a full moon brings three pearls")
	pool.earn(pool.light_for(5))
	expect(pool.pearls_now() == 5, "waiting longer brings more")
	pool.levels = [60, 40, 30, 20, 10, 5]
	pool.molts = [3, 2, 2, 1, 1, 0]
	pool.hand = [2, 2, 2]
	pool.wonders = [2, 1, 1]
	pool.place = 2
	var ever := pool.ever
	var report := pool.go_out()
	expect(report.pearls == 5 and pool.pearls == 5 and pool.tides == 1 and pool.low, "the tide leaves its pearls")
	expect(pool.light == 0.0 and pool.tide == 0.0 and pool.levels.max() == 0 and pool.wonders.max() == 0 and pool.hand.max() == 0 and pool.place == 0, "and takes the rest")
	expect(pool.ever == ever and pool.go_out().is_empty(), "it goes out once")
	expect(pool.pass_time(5000.0, RandomNumberGenerator.new()).is_empty() and pool.light == 0.0, "nothing happens at low tide")
	pool.plant("moonpull")
	pool.plant("openfloor")
	pool.come_in()
	expect(not pool.low and pool.is_open(1) and pool.levels[2] == 1 and pool.free[0] == Balance.RETURNING, "the open floor comes with a Jelly")
	expect(near(pool.pull(), Balance.MOONPULL * (1.0 + 3 * Balance.PEARL_SHARE)), "pearls that are kept help a little")
	expect(not pool.plant("undertow") and not pool.uproot("openfloor"), "the reef is planted at low tide only")
	expect(pool.tide_need() > Balance.TIDE_NEED and pool.light_for(3) == pool.tide_need(), "the next moon asks for more")


func reef() -> void:
	var pool := Pool.new()
	pool.low = true
	pool.pearls = 4
	expect(not pool.plant("undertow"), "no bud without its parent")
	expect(pool.plant("moonpull") and pool.plant("undertow") and pool.plant("afterglow"), "buds grow outwards")
	expect(pool.spare() == 0 and not pool.plant("budding"), "no bud without its pearls")
	expect(not pool.uproot("moonpull") and not pool.uproot("undertow") and pool.uproot("afterglow") and pool.spare() == 2, "only the outermost can be taken back")
	var sum := 0
	for node in Reef.NODES:
		sum += node.cost
		expect(node.arm == Reef.CENTRE or not Reef.find(Reef.parent(node.id)).is_empty(), node.id + " has a parent")
	expect(sum == 19, "the whole reef costs 19 pearls, not %d" % sum)
	pool.planted = ["moonpull", "undertow", "afterglow"]
	pool.low = false
	pool.levels[0] = 10
	var rate := pool.rate()
	pool.glow_on(5)
	expect(near(pool.shine, 5 * Balance.SHINE_EACH) and near(pool.rate(), rate * Balance.SHINE_GAIN), "a catch of five shines for a while")
	pool.planted = ["moonpull", "budding", "swarm", "shells"]
	pool.pearls = 7
	pool.shine = 0.0
	# without the lantern's arm the Glims no longer go hungry
	rate = pool.rate()
	pool.shells[0] = 3
	expect(near(pool.rate(), rate * Balance.SHELL_GAIN), "old shells pay")
	var price := pool.price(0)
	pool.turn_season()
	expect(pool.season == 0 and near(pool.rate(), rate * Balance.SHELL_GAIN * Balance.SEASON_GAIN) and near(pool.price(0), price * Balance.SEASON_PRICE), "a season pays more and costs less")


## A gap paid in one piece is worth the same as in small steps.
func honest() -> void:
	for hours: float in [2.0, 6.0]:
		var pools: Array[Pool] = []
		for whole: bool in [true, false]:
			var pool := Pool.new()
			pool.pearls = 40
			pool.tides = 3
			for node in Reef.NODES:
				pool.planted.append(node.id)
			pool.levels = [150, 100, 80, 40, 20, 8]
			pool.wonders = [2, 2, 2]
			pool.shine = 40.0
			var rng := RandomNumberGenerator.new()
			rng.seed = 5
			if whole:
				pool.flow(hours * 3600.0, rng, true)
			else:
				for second in int(hours * 3600.0):
					pool.flow(1.0, rng)
			pools.append(pool)
		var ratio := pools[0].light / pools[1].light
		expect(ratio > 0.93 and ratio < 1.07, "%.1f h away in one piece pay %.3f of the same time in small steps" % [hours, ratio])
		expect(pools[0].splits == pools[1].splits and pools[0].free == pools[1].free and near(pools[0].buoy, pools[1].buoy), "and the same creatures split")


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
	# both let somebody move in, as nearly everybody will. In the ringing water more would come by hand than this allows, on purpose
	visitor.wish.assign(Living.JELLIES)
	keeper.wish.assign(Living.JELLIES)
	visitor.run(9.5 * 3600.0)
	keeper.run(6.0 * 3600.0)
	tell("looks in now and then", visitor)
	tell("stays all the time", keeper)
	# "-- tune" on the command line only prints, to try other numbers in balance.gd
	if OS.get_cmdline_user_args().has("tune"):
		return
	expect(visitor.reached[0] <= 20.0 and visitor.reached[1] <= 130.0, "the first two species come in the first two minutes")
	# this one catches without a break: test/news.gd asks for 15 to 20 minutes with an ordinary hand
	within(visitor.opened[1], 14.0, 20.0, "the second depth")
	within(visitor.opened[2], 85.0, 125.0, "the third depth")
	within(visitor.tide_at, 210.0, 300.0, "the tide")
	expect(keeper.longest_gap(0.0, 3600.0)[0] <= 720.0, "something new at least every twelve minutes in the first hour")
	# it was twelve minutes before the first moon asked for more: the last stretch in the Dark is too empty
	expect(keeper.longest_gap(0.0, keeper.tide_at)[0] <= 1200.0, "and every twenty until the moon is full")
	var later := visitor.milestones.filter(func(one: Array) -> bool:
		return one[0] > visitor.tide_at and one[0] < visitor.tide_at + 4.0 * 3600.0)
	expect(later.size() >= 4, "the four hours after the tide still have something in them")
	for player: Player in [visitor, keeper]:
		# while the lead of a place changes hands its part drops for a moment, so only two quarters of an hour in a row count
		var low: Array[bool] = [false, false, false]
		for row in player.shares:
			for where in 3:
				var was_low := low[where]
				low[where] = row[where + 1] <= 0.05
				# a place needs a little while after its first creature
				if row[0] <= player.tide_at and player.reached[where * 2] >= 0.0 and row[0] > player.reached[where * 2] + 1200.0:
					expect(not low[where] or not was_low, "%s still gives something after %s" % [Balance.PLACES[where].name, Format.duration(row[0])])
		var ratio := player.by_hand / player.alone
		expect(ratio > 0.8 and ratio < 3.2, "playing by hand helps, but isn't everything")


## Each lead makes another kind of catch, and all of them pay about the same for the same skill.
func catching() -> void:
	print("\n== a typical catch in every water: motes, what they are worth in plain ones, and as the rules measure it")
	var found := {}
	for row in Catches.all():
		var name: String = Catches.name_of(row[0])
		found[name] = row
		print("  %-22s %4.1f motes, x%.2f, pays %.2f" % [name, row[1], row[2], row[3]])
		if not OS.get_cmdline_user_args().has("tune"):
			expect(row[3] > 0.7 and row[3] < 1.45, "%s: a catch pays %.2f of what it does in plain water" % [name, row[3]])
	for long: String in ["sow", "string", "arc"]:
		expect(found[long][1] > 1.3 * found.plain[1], long + " makes long catches")
	for rich: String in ["warm", "star", "giant"]:
		expect(found[rich][1] < 1.1 * found.plain[1] and found[rich][2] > 1.3 * found[rich][1] / found.plain[1], rich + " makes rich ones")
	expect(found["sow + string + arc"][1] > 2.5 * found["warm + star + giant"][1], "the two families catch differently")


## What you buy has to matter, a molt is no shortcut, and nobody gets lost. With a hand that only plays golden light, like
## most people's, on seeds that nothing was tuned with (or those asked for: "-- buyers 1 2 3").
func buying() -> void:
	var asked := OS.get_cmdline_user_args()
	var seeds: Array = Array(asked).filter(func(one: String) -> bool: return one.is_valid_int()).map(func(one: String) -> int: return int(one))
	if seeds.is_empty():
		# in the full run two have to do, or kit.py runs out of its ten minutes
		seeds = BUYERS if asked.has("buyers") else [31337, 8086]
	var some := Buyers.compare(false, seeds, Player.Hands.NOW_AND_THEN)
	var lazy := Buyers.compare(false, seeds, Player.Hands.NOW_AND_THEN, Buyers.LAZY)
	if asked.has("always"):
		Buyers.compare(false, seeds)
		Buyers.compare(false, seeds, Player.Hands.ALWAYS, Buyers.LAZY)
	if asked.has("keeper"):
		Buyers.compare(true, seeds)
	if asked.has("tune"):
		return
	var plans: Array = Buyers.PLANS.map(func(name: String) -> float: return some[name][2])
	for name: String in some:
		expect(some[name][2] >= 180.0 and some[name][2] <= 360.0, "%s: the first moon comes after %d min, not in 3 to 6 hours" % [name, roundi(some[name][2])])
	expect(some["sees molts"][2] >= plans.max(), "saving for the next molt without a plan takes %d min, the plans take %s" % [roundi(some["sees molts"][2]), plans.map(roundi)])
	expect(plans.max() <= 1.25 * plans.min(), "the plans are about equally good: %s" % [plans.map(roundi)])
	for name: String in lazy:
		if name != "reads the tip":
			expect(lazy[name][2] >= plans.min(), "%s beats every plan: %d min" % [name, roundi(lazy[name][2])])
	# one tide of a tip reader is 20% off another, so this line takes the four seeds of "-- buyers" in the full run too
	var tip: float = lazy["reads the tip"][2]
	var slowest: float = plans.max()
	if seeds.size() < BUYERS.size():
		var who := {"reads the tip": Buyers.LAZY["reads the tip"]}
		for name in Buyers.PLANS:
			who[name] = Buyers.WHO[name]
		var four := Buyers.compare(false, BUYERS, Player.Hands.NOW_AND_THEN, who)
		tip = four["reads the tip"][2]
		slowest = Buyers.PLANS.map(func(name: String) -> float: return four[name][2]).max()
	expect(tip <= 1.1 * slowest, "who does what the tip says is no worse off than with a plan: %d min, not %d" % [roundi(tip), roundi(slowest)])
	for found: Dictionary in [some, lazy]:
		for name: String in found:
			expect(found[name][3] <= STUCK, "%s: nothing to buy for %.1f min" % [name, found[name][3]])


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


## Several tides with three builds of the reef, for a player who looks in now and then and one who never leaves.
func tides() -> void:
	const BUILDS := {
		"lantern": ["moonpull", "undertow", "budding", "afterglow", "buoy", "openfloor", "loose", "swarm", "shells"],
		"brood": ["moonpull", "budding", "swarm", "shells", "openfloor", "loose"],
		"current": ["moonpull", "openfloor", "loose", "guest", "undertow", "budding", "afterglow", "swarm"],
	}
	for stays: bool in [false, true]:
		print("\n== tides of a player who ", "stays all the time" if stays else "looks in now and then")
		var played := {}
		for name: String in BUILDS:
			var player := Player.new(stays)
			var wishes: Array[String] = []
			wishes.assign(BUILDS[name])
			player.run_tides(4, wishes)
			played[name] = player.tides
			print(name)
			for i in player.tides.size():
				var one := player.tides[i]
				print("  tide %d: %s (%d%%), %d pearls, by hand %d%% (first hour %d%%), Kelp %s, Dark %s, %d splits, %d seasons, longest gap %d min, %d buds: %s" % [
					i + 1, Format.duration(one.length), roundi(100.0 * one.length / player.tides[0].length), one.pearls,
					roundi(one.hand * 100.0), roundi(one.hour * 100.0), Format.duration(one.kelp), Format.duration(one.dark), one.splits, one.seasons, roundi(one.gap),
					one.planted.size(), ", ".join(one.planted.slice(1))])
		if OS.get_cmdline_user_args().has("tune"):
			continue
		for name: String in played:
			var rows: Array[Dictionary] = played[name]
			var second: float = rows[1].length / rows[0].length
			expect(second >= 0.35 and second <= 0.70, "%s: the second tide takes %d%% of the first" % [name, roundi(second * 100.0)])
			for row in rows:
				expect(row.length > 0.35 * rows[0].length and row.pearls >= 3, "%s: no tide shrinks to a short run" % name)
		expect(played.current[1].kelp < 60.0 and played.lantern[1].kelp > 300.0, "the current build opens in the Kelp, the lantern build in the Pool")
		expect(played.brood[2].splits > 10 and played.brood[2].seasons > 5 and played.lantern[2].seasons == 0, "the brood grows by itself")
		if not stays:
			# compared over the first hour, because both are there and away at the same times in it
			# (the third tide: in the fourth one golden catch in a season decides it)
			# visitors pay every arm the same by hand, so the two are nearer to each other than they were
			expect(played.lantern[2].hour > played.brood[2].hour + 0.07, "the lantern build lives from the hand (%d%%), the brood less (%d%%)" % [
				roundi(played.lantern[2].hour * 100.0), roundi(played.brood[2].hour * 100.0)])
