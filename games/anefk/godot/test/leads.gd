extends RefCounted
## Who leads a place, what that does, and that it is paid honestly.


static func near(a: float, b: float) -> bool:
	return absf(a - b) <= 1e-6 * maxf(1.0, absf(b))


static func run(expect: Callable) -> void:
	weighing(expect)
	verbs(expect)
	money(expect)
	strings(expect)
	young(expect)


static func weighing(expect: Callable) -> void:
	# what is spent on hatching is what the creatures cost, however they were bought. A molt counts like one more of them.
	var pool := Pool.new()
	pool.light = 1e9
	pool.tide = 100.0
	var hatching := 0.0
	for n in 40:
		var normal := pool.price(0)
		var deal := pool.buy(0, [1, 10, Pool.MAX][n % 3] if n < 8 else 1)
		hatching += normal * Balance.MOLT_WEIGHT if deal.molt else deal.price
	expect.call(near(hatching, Lead.spent(0, pool.levels[0], pool.molts[0])), "the light spent on hatching follows from levels and molts")
	keeping(expect)
	var light := pool.light
	pool.buy(1, 10)
	expect.call(near(light - pool.light, Lead.spent(1, 10, 0)), "for every species")
	expect.call(Lead.grip(0.5) == 0.0 and Lead.grip(0.58) == 0.0 and Lead.grip(0.70) == 1.0 and Lead.grip(0.64) < 0.5, "nobody leads near one half, and two thirds lead fully")
	var fresh := Pool.new()
	fresh.levels[0] = 10
	expect.call(fresh.leader(0) == -1 and near(fresh.water(0), 1.0), "nobody leads before the first molt")
	fresh.molts[0] = 1
	expect.call(fresh.leader(0) == 0 and fresh.lead(0) == 1.0, "the first molt teaches the verb")
	# changing one's mind is a matter of the light in hand (with no molt in the way: that one has to be saved for)
	var even := Pool.new()
	even.levels = [112, 81, 0, 0, 0, 0]
	even.molts = [5, 4, 0, 0, 0, 0]
	even.tide = 1e8
	for kind: int in [0, 1]:
		var one := Pool.new()
		one.levels = even.levels.duplicate()
		one.molts = even.molts.duplicate()
		one.tide = 1e8
		one.light = 1.6e7
		var seen := {}
		while true:
			seen = one.outlook(kind, 1)
			var before := one.rate()
			if one.buy(kind, 1).is_empty():
				break
			expect.call(near(one.rate() - before, seen.rate) and seen.leader == one.leader(0), "the balance foretells what a buy does")
		expect.call(even.leader(0) == -1 and one.leader(0) == kind, "the same light makes either of two lead")


## A dear molt doesn't turn the lead over, and a save from before molts were dear wakes up with the same leaders.
static func keeping(expect: Callable) -> void:
	for kind in 6:
		for done in range(1, 8):
			var pool := Pool.new()
			var other := kind + 1 if kind % 2 == 0 else kind - 1
			pool.tide = 1e12
			pool.levels[kind] = Balance.molt_level(done)
			pool.molts[kind] = done
			for level in range(10, 220, 7):
				pool.levels[other] = level
				pool.molts[other] = 2
				var before := pool.lead(kind) - pool.lead(other)
				pool.molts[kind] = done + 1
				var after := pool.lead(kind) - pool.lead(other)
				pool.molts[kind] = done
				expect.call(after >= before - 1e-9 and after - before < 0.45, "molt %d of the %s moves the lead from %.2f to %.2f" % [done + 1, Beam.names(kind), before, after])
	# [levels, molts, who led each place when a molt still cost one normal price]
	for row: Array in [
		[[150, 60, 40, 12, 0, 0], [7, 3, 2, 1, 0, 0], [0, -1, -1]],
		[[122, 94, 46, 38, 23, 22], [5, 4, 2, 2, 1, 1], [-1, 3, 5]],
		[[150, 125, 50, 34, 10, 25], [7, 6, 3, 2, 1, 1], [1, 3, 5]],
		[[123, 98, 63, 26, 35, 16], [5, 4, 3, 2, 2, 1], [1, 2, 4]],
		[[138, 95, 48, 40, 25, 24], [6, 4, 2, 2, 2, 1], [0, 3, 5]],
	]:
		var old: Pool = Save.decode(JSON.stringify({"game": "anefk", "version": 6, "tide": 5e10, "levels": row[0], "molts": row[1], "time": 5})).pool
		expect.call([old.leader(0), old.leader(1), old.leader(2)] == row[2], "an old save finds its leaders again: %s" % [[old.leader(0), old.leader(1), old.leader(2)]])


static func verbs(expect: Callable) -> void:
	var pool := led([Lead.SOW, Lead.STAR, Lead.GIANT])
	expect.call(pool.verb(Lead.SOW, 0) == 1.0 and pool.verb(Lead.SOW, 2) == 1.0 and pool.verb(Lead.STAR, 0) == 0.0 and pool.verb(Lead.STAR, 1) == 1.0, "a verb works in its place and below")
	expect.call(pool.water(2) > pool.water(1) and pool.water(1) > pool.water(0) and pool.water(0) > 1.2, "leads add up downwards")
	var none := Pool.new()
	expect.call(near(none.catch_worth(6.0, 0), 6.0 * none.mote_worth(6)), "plain water pays as it always did")
	expect.call(near(pool.catch_worth(6.0 * pool.typical(2), 2), 6.0 * pool.mote_worth(6)), "a typical catch is worth the same number of plain motes")
	var row := PackedVector2Array([Vector2(100, 0), Vector2(200, 0), Vector2(300, 0), Vector2(2000, 0)])
	var leaps := Lead.leaps(PackedVector2Array([Vector2.ZERO]), row, 9)
	expect.call(leaps.size() == 3 and leaps[0][1] == 0 and leaps[2][1] == 2, "light leaps from mote to mote and stops where the next is too far")
	expect.call(Lead.leaps(PackedVector2Array([Vector2.ZERO]), row, 2).size() == 2, "and not for ever")


static func led(plan: Array[int]) -> Pool:
	var pool := Pool.new()
	for kind in plan:
		pool.levels[kind] = 30
		pool.molts[kind] = 2
	return pool


static func money(expect: Callable) -> void:
	# a lead that begins or ends is paid from that moment on, away or not
	for even: bool in [true, false]:
		var sums: Array[float] = []
		for step: float in [7200.0, 1.0]:
			var pool := led([Lead.WARM, Lead.STRING, Lead.ARC])
			var rng := RandomNumberGenerator.new()
			for n in int(7200.0 / step):
				pool.flow(step, rng, even)
			sums.append(pool.light)
		expect.call(near(sums[0] / sums[1], 1.0), "two hours with leads pay the same in one piece and in seconds")
	# never worse than without leads
	for plan: Array[int] in [[0] as Array[int], [1] as Array[int], [1, 2, 4] as Array[int]]:
		var pool := led(plan)
		var plain := 0.0
		for kind in 6:
			plain += pool.each(kind) * pool.count(kind)
		expect.call(pool.rate() > plain, "a lead only ever adds")
	var old := Save.decode("{\"game\":\"anefk\",\"version\":3,\"tide\":5e9,\"levels\":[150,60,40,12,0,0],\"molts\":[7,3,2,1,0,0],\"time\":5}")
	expect.call(old.pool.leader(0) == 0 and old.pool.leader(2) == -1, "an old save finds who leads")
	# breaking a lead is shown before it happens
	var close := Pool.new()
	close.levels = [100, 50, 0, 0, 0, 0]
	close.molts = [5, 3, 0, 0, 0, 0]
	close.tide = 1e6
	while close.lead(0) == 1.0:
		close.levels[1] += 1
	expect.call(close.lead(0) > 0.0 and close.outlook(1, 1).rate < close.offer(1, 1).gain, "a buy against the lead brings less than its creatures give")


static func strings(expect: Callable) -> void:
	Textures.make()
	var motes := Motes.new()
	# without a seed three long strings now and then took all the motes there are
	motes.rng.seed = 8
	motes.verbs[Lead.STRING] = 1.0
	motes.scatter()
	expect.call(motes.strings.size() >= 4, "Jellies string motes up")
	var first := motes.threads.find(motes.strings.keys()[0])
	var whole := motes.with_strings([first] as Array[int])
	expect.call(whole.size() >= 4 and whole.size() <= 7, "one mote brings all of its string")
	expect.call(motes.catch_at(motes.places[first], 6.0).found.size() >= 4, "from outside the reach too")
	motes.nibble(first)
	expect.call(motes.threads[first] > 0 and motes.catch_at(motes.places[first], 6.0).found.is_empty(), "an eaten mote grows again on its string, and can't be caught before")
	motes.verbs[Lead.STRING] = 0.0
	for n in 40:
		motes.turn_one()
	expect.call(motes.strings.is_empty(), "strings come loose without a lead")
	# creatures eat all the time, and the water still is what its leader makes of it
	motes.verbs[Lead.SOW] = 1.0
	for n in 1200:
		motes.advance(0.1, Vector2.ZERO, 0.0)
		if n % 8 == 0:
			motes.nibble(motes.rng.randi() % motes.places.size())
	expect.call(motes.number(Motes.SPAWN) >= 34 and motes.places.size() > 2 * Balance.MOTE_MAX, "after two minutes there is still spawn everywhere, not %d of %d" % [motes.number(Motes.SPAWN), motes.places.size()])
	motes.verbs[Lead.STRING] = 1.0
	for n in 1200:
		motes.advance(0.1, Vector2.ZERO, 0.0)
		if n % 8 == 0:
			motes.nibble(motes.rng.randi() % motes.places.size())
	expect.call(motes.strings.size() >= 5 and motes.number(Motes.SPAWN) > 20, "spawn leaves enough for strings: %d strings, %d eggs" % [motes.strings.size(), motes.number(Motes.SPAWN)])
	motes.verbs[Lead.STRING] = 0.0
	motes.verbs[Lead.SOW] = 0.0
	motes.verbs[Lead.GIANT] = 1.0
	motes.verbs[Lead.WARM] = 1.0
	for n in 200:
		motes.turn_one()
	expect.call(motes.number(Motes.GIANT) == motes.giants() and motes.giants() >= 2 and motes.number(Motes.AMBER) > 5, "Rays raise giants, Glims warm the rest")
	motes.free()


## One more of anything always shows.
static func young(expect: Callable) -> void:
	for kind in 6:
		for count in 300:
			var now := Looks.shown(kind, count) + Young.number(kind, count)
			expect.call(now == count, "%d of a species are %d in the water" % [count, now])
