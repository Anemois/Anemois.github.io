extends RefCounted
## Being away: the clutch in the water, what its two answers bring, and that nothing in it is ever lost.

static func run(expect: Callable) -> void:
	paying(expect)
	keeping(expect)
	looking(expect)


## A pool in which only this species leads. -1: nobody does, in the Pool.
static func led(kind: int) -> Pool:
	var pool := Pool.new()
	pool.levels = [60, 38, 30, 20, 14, 8]
	pool.molts = [3, 2, 2, 1, 1, 0]
	pool.tide = 2e10
	pool.place = Pool.place_of(maxi(kind, 0))
	for one in Pool.kinds_in(pool.place):
		pool.levels[one] = 40 if one == kind else 0
		pool.molts[one] = 2 if one == kind else 0
	if kind < 0:
		pool.levels[0] = 9
		pool.levels[1] = 9
	return pool


## Longer never pays less, whatever the answer, and ignoring it costs nothing.
static func paying(expect: Callable) -> void:
	for kind in range(-1, 6):
		var name := "nobody" if kind < 0 else Beam.names(kind)
		var least := [0.0, 0.0, 0.0]
		var fine := true
		var first_young := -1
		var plain := led(kind)
		expect.call(plain.leader(plain.place) == kind, "%s lead the test's pool" % name)
		for minutes in range(2, 48 * 60 + 1):
			var pool := led(kind)
			var rng := RandomNumberGenerator.new()
			rng.seed = 3
			pool.pass_time(minutes * 60.0, rng)
			var kept := pool.light
			fine = fine and absf(kept / (plain.rate(true) * (1.0 + plain.shoal_share()) * minutes * 60.0) - 1.0) < 1e-6
			var clutch := pool.clutches[pool.place]
			var both := [kept, kept + clutch.light, pool.brood(pool.place).size()]
			for i in 3:
				fine = fine and both[i] >= least[i]
			fine = fine and clutch.light > 0.0
			least = both
			if first_young < 0 and clutch.young() > 0:
				first_young = minutes
			if minutes in [10, 60, 480]:
				var before := pool.rate()
				var worth := clutch.light
				if minutes == 60:
					expect.call(is_equal_approx(pool.catch_clutch(pool.place), worth) and is_equal_approx(pool.light, kept + worth) and pool.catch_clutch(pool.place) == 0.0, "catching pays once")
				else:
					var young := pool.hatch_clutch(pool.place)
					expect.call(not young.is_empty() and pool.rate() == before and pool.light == kept and pool.clutches[pool.place].is_empty(), "%s: hatching is always an answer, and moves no light" % name)
					expect.call(pool.levels == plain.levels and pool.price(maxi(kind, 0)) == plain.price(maxi(kind, 0)), "and moves no price")
		expect.call(fine, "%s: a minute more never pays less, from 2 minutes to 48 hours, and the ordinary light is all there" % name)
		expect.call(first_young == 2, "%s: something hatches however short it was" % name)
		print("  %-12s after 10 min %s, after 1 h %s, after 8 h %s" % [name, led_for(kind, 10.0), led_for(kind, 60.0), led_for(kind, 480.0)])


static func led_for(kind: int, minutes: float) -> String:
	var pool := led(kind)
	pool.lay(minutes * 60.0)
	return "%.1f min of light or %d young" % [pool.clutches[pool.place].light / pool.rate() / 60.0, pool.brood(pool.place).size()]


## It waits, grows on, belongs to its place, goes out with the tide, and is in the save.
static func keeping(expect: Callable) -> void:
	var rng := RandomNumberGenerator.new()
	var pool := led(1)
	pool.pass_time(3600.0, rng)
	var light := pool.clutches[0].light
	pool.pass_time(100.0, rng)
	expect.call(pool.clutches[0].seconds == 3600.0, "it doesn't grow while somebody is there")
	pool.levels[0] = 130
	pool.molts[0] = 6
	pool.pass_time(3600.0, rng)
	expect.call(pool.leader(0) == 0 and pool.clutches[0].kind == 1 and pool.clutches[0].seconds == 7200.0 and pool.clutches[0].light > 2.0 * light, "ignored, it grows on, and stays the first one's")
	pool.place = 1
	pool.levels[2] = 30
	pool.molts[2] = 2
	pool.pass_time(3600.0, rng)
	expect.call(pool.clutches[1].seconds == 3600.0 and pool.clutches[0].seconds == 7200.0, "each place has its own")
	pool.broods[2] = 7
	var text := Save.encode(pool, 5.0, false)
	var back: Pool = Save.decode(text).pool
	for where in 3:
		var a := pool.clutches[where]
		var b := back.clutches[where]
		expect.call(a.kind == b.kind and a.seconds == b.seconds and is_equal_approx(a.light, b.light) and a.young() == b.young(), "the save keeps the clutch of place %d" % where)
	expect.call(back.broods == pool.broods and is_equal_approx(back.rate(), pool.rate()), "and the young")
	pool.hatch_clutch(0)
	back = Save.decode(Save.encode(pool, 5.0, false)).pool
	expect.call(back.clutches[0].is_empty() and back.broods == pool.broods and back.broods[1] > 0, "closed while it hatches, all young are there")
	var old := Save.decode("{\"game\":\"anefk\",\"version\":4,\"tide\":5e9,\"levels\":[150,60,40,12,0,0],\"time\":5}")
	expect.call(old.pool.clutches.all(func(one: Clutch) -> bool: return one.is_empty()), "an older save has none")
	var odd := Save.decode("{\"game\":\"anefk\",\"version\":5,\"levels\":[9],\"broods\":[-4,\"x\",1e99],\"clutches\":[[5,1e99,-3],[\"a\",1,2],7,9,9]}")
	expect.call(odd.pool.clutches[0].kind == -1 and odd.pool.clutches[0].light == 0.0 and odd.pool.clutches[0].young() <= Balance.CLUTCH_YOUNG and odd.pool.clutches[1].is_empty() and odd.pool.broods[0] == 0 and is_finite(odd.pool.rate()), "an odd one still loads")
	# the tide takes it, as light that counts for the pearls
	var full := led(1)
	full.tide = full.tide_need()
	full.lay(3600.0)
	full.clutches[0].light = full.light_for(5)
	full.broods[1] = 9
	expect.call(full.go_out().pearls == 5 and full.clutches[0].is_empty() and full.broods.max() == 0, "the tide carries it off as light")
	var none := Pool.new()
	none.pass_time(3600.0, rng)
	expect.call(none.clutches[0].is_empty(), "nobody there, nothing laid")


## The picture: more things, wider ones, over more of the water the longer it was, and another one for each leader.
static func looking(expect: Callable) -> void:
	var area := Rect2(70, 62, 1140, 470)
	var hole := Vector2(560, 320)
	print("\n== what lies in the water after 10 min, 1 h and 8 h: pieces, how wide, eggs, share of the water")
	var seen := {}
	for kind in range(-1, 6):
		var rows: Array[Array] = []
		for minutes: float in [10.0, 60.0, 480.0]:
			var nest := Nest.new(kind, minutes * 60.0, area, hole)
			rows.append([nest.pieces.size(), nest.pieces[0].z, nest.eggs.size(), nest.covers(area), nest.strands.size()])
			expect.call(nest.pieces.all(func(one: Vector3) -> bool: return Vector2(one.x, one.y).distance_to(hole) > 60.0), "the way down stays free")
		print("  %-12s %s" % ["nobody" if kind < 0 else Beam.names(kind), "; ".join(rows.map(func(row: Array) -> String: return "%d, %d px, %d, %d%%" % [row[0], row[1], row[2], roundi(100.0 * row[3])]))])
		for i in 2:
			expect.call(rows[i + 1][0] >= rows[i][0] + 2 and rows[i + 1][1] >= 1.15 * rows[i][1] and rows[i + 1][3] >= 2.0 * rows[i][3], "%d: longer away clearly shows more" % kind)
		expect.call(rows[0][0] == 1 and rows[0][3] < 0.06 and rows[2][3] > 0.2, "%d: one small thing after ten minutes, all of the pool after eight hours" % kind)
		seen["%d %d %d" % [rows[1][2], rows[1][4], roundi(rows[1][1])]] = true
	expect.call(seen.size() == 7, "no two leaders leave the same picture")
