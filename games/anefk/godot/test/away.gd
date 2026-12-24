extends RefCounted
## Being away: the clutch in the water. Is one of its two answers always right? Whole games of several buyers who
## leave for 5 minutes to 10 hours; at every return both answers are played on from a copy, with the same luck.

const Player := preload("res://test/player.gd")

const LONG: Array[int] = [Lead.SOW, Lead.STRING, Lead.ARC]
const RICH: Array[int] = [Lead.WARM, Lead.STAR, Lead.GIANT]
const WHO := {
	"all long": [Player.Buys.PLAN, LONG],
	"all rich": [Player.Buys.PLAN, RICH],
	"dearest": [Player.Buys.DEAREST, []],
	"cheapest": [Player.Buys.CHEAPEST, []],
	"best income": [Player.Buys.INCOME, []],
}
const SHORTEST := 5.0 * 60.0
const LONGEST := 10.0 * 3600.0
const REEF: Array[String] = ["moonpull", "undertow", "budding", "afterglow"]


## One row for every return: {who, kind, seconds, light, ripe, young, catch, hatch, late_catch, late_hatch}: what an answer had
## earned an hour and three hours later beyond ignoring it, in seconds of the light at the return.
static func returns(seeds: Array, late: bool) -> Array[Dictionary]:
	var rows: Array[Dictionary] = []
	for name: String in WHO:
		for one: int in seeds:
			var player := Player.new(true, Player.Hands.NOW_AND_THEN)
			var luck := RandomNumberGenerator.new()
			luck.seed = one * 31 + WHO.keys().find(name)
			player.rng.seed = one
			player.buys = WHO[name][0]
			player.plan.assign(WHO[name][1])
			player.build = REEF
			player.pace = 5.0
			for visit in 14:
				var stay := luck.randf_range(6.0, 25.0) * 60.0 + player.time
				while player.time < stay:
					player.step()
				if player.pool.tide_ready():
					player.turn_tide()
					continue
				var open := range(3).filter(func(where: int) -> bool: return player.pool.count(where * 2) + player.pool.count(where * 2 + 1) > 0)
				player.pool.place = open[luck.randi() % open.size()]
				var away := SHORTEST * pow(LONGEST / SHORTEST, luck.randf())
				player.pool.pass_time(away, player.rng)
				player.time += away
				rows.append(weigh(name, player, late and visit % 3 == 0))
				player.answer(Player.Answers.WATER)
	return rows


static func weigh(name: String, player: Player, late: bool) -> Dictionary:
	var clutch := player.pool.clutches[player.pool.place]
	if OS.get_cmdline_user_args().has("fit"):
		clutch.eggs = maxf(clutch.eggs, 1.0)
	var rate := player.pool.rate(true)
	var row := {"who": name, "kind": clutch.kind, "seconds": clutch.seconds, "light": clutch.light / rate, "young": clutch.young(),
		"ripe": clutch.ripeness(), "gain": Pool.worth_of(player.pool.brood(player.pool.place))}
	var some: Array[Player] = []
	for how: Player.Answers in [Player.Answers.IGNORE, Player.Answers.CATCH, Player.Answers.HATCH]:
		var one: Player = player.twin()
		one.answer(how)
		one.pace = 20.0
		some.append(one)
	for hours: float in ([1.0, 3.0] if late else [1.0]):
		for one in some:
			while one.time < player.time + hours * 3600.0:
				one.step()
		row["catch" if hours == 1.0 else "late_catch"] = (some[1].pool.ever - some[0].pool.ever) / rate
		row["hatch" if hours == 1.0 else "late_hatch"] = (some[2].pool.ever - some[0].pool.ever) / rate
	return row


static func lazy(expect: Callable, seeds: Array) -> void:
	var rows := returns(seeds, true)
	print("\n== coming back: how often catching is the better answer an hour later, seeds ", seeds)
	var all := tell("all returns", rows)
	expect.call(all[0] <= 0.60 and all[0] >= 0.40, "neither answer to a clutch is right more than 6 times in 10, catching %d%%" % roundi(all[0] * 100.0))
	expect.call(all[1] >= 0.2, "the right answer is clearly better: the other misses %d%% of it" % roundi(all[1] * 100.0))
	for kind in range(-1, 6):
		var name := "nobody leads" if kind < 0 else "%s lead" % Beam.names(kind)
		var some := tell(name, rows.filter(func(row: Dictionary) -> bool: return row.kind == kind))
		# a handful of returns says nothing
		expect.call(some[2] < 12 or some[0] >= 0.15 and some[0] <= 0.85, "%s: no dead choice, catching is right %d%%" % [name, roundi(some[0] * 100.0)])
	for name: String in WHO:
		var some := tell(name, rows.filter(func(row: Dictionary) -> bool: return row.who == name))
		expect.call(some[2] < 12 or some[0] >= 0.2 and some[0] <= 0.8, "%s: no dead choice, catching is right %d%%" % [name, roundi(some[0] * 100.0)])
	var from := 0.0
	for to: float in [15.0, 40.0, 90.0, 240.0, 600.0]:
		tell("away %d to %d min" % [from, to], rows.filter(func(row: Dictionary) -> bool: return row.seconds >= from * 60.0 and row.seconds < to * 60.0))
		from = to
	var later := rows.filter(func(row: Dictionary) -> bool: return row.has("late_catch"))
	print("  three hours later catching is better in %d of %d (an hour later in %d of the same)" % [
		later.filter(func(row: Dictionary) -> bool: return row.late_catch > row.late_hatch).size(), later.size(),
		later.filter(func(row: Dictionary) -> bool: return row.catch > row.hatch).size()])
	var told := rows.filter(func(row: Dictionary) -> bool: return (row.hatch > row.catch) == (row.ripe >= 0.5 and row.young > 0)).size()
	print("  who reads the water (ripe eggs hatch, others don't) is right in %d%%" % roundi(100.0 * told / rows.size()))


## Prints a line and returns [share of catching, which part of what the better answer brings the other one misses, how many].
static func tell(name: String, rows: Array) -> Array[float]:
	if rows.is_empty():
		print("  %-16s never" % name)
		return [0.5, 1.0, 0]
	var caught := 0
	var margin := 0.0
	var close := 0
	for row: Dictionary in rows:
		caught += int(row.catch > row.hatch)
		var by := absf(row.catch - row.hatch) / maxf(maxf(row.catch, row.hatch), 1e-9)
		margin += minf(by, 1.0)
		close += int(by < 0.15)
	print("  %-16s %3d returns, catching %3d%%; the wrong one misses %2d%% of what the right one brings, %d%% are close calls" % [name, rows.size(),
		roundi(100.0 * caught / rows.size()), roundi(100.0 * margin / rows.size()), roundi(100.0 * close / rows.size())])
	return [float(caught) / rows.size(), margin / rows.size(), rows.size()]


static func run(expect: Callable) -> void:
	var asked := OS.get_cmdline_user_args()
	if asked.has("fit"):
		fit([int(asked[-1])])
		return
	paying(expect)
	keeping(expect)
	looking(expect)
	# not the ones it was tuned with (1, 2, 21 to 24), and four: with two, 14 returns under the Stars once said 86% instead of 60
	var seeds := Array(asked).filter(func(one: String) -> bool: return one.is_valid_int()).map(func(one: String) -> int: return int(one))
	lazy(expect, seeds if seeds else [31, 32, 33, 34])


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
			var both := [kept, kept + clutch.light, Pool.worth_of(pool.brood(pool.place))]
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
					expect.call(is_equal_approx(pool.rate(), before * (1.0 + Pool.worth_of(young))) and pool.light == kept, "%s: hatching adds what it says" % name)
					expect.call(pool.levels == plain.levels and pool.price(maxi(kind, 0)) == plain.price(maxi(kind, 0)), "and moves no price")
		expect.call(fine, "%s: a minute more never pays less, from 2 minutes to 48 hours, and the ordinary light is all there" % name)
		print("  %-12s first young after %d min, after 8 h %s" % [name, first_young, led_for(kind, 480.0)])


static func led_for(kind: int, minutes: float) -> String:
	var pool := led(kind)
	pool.lay(minutes * 60.0)
	return "%.0f min of light or %d young, +%.1f%%" % [pool.clutches[pool.place].light / pool.rate() / 60.0, pool.brood(pool.place).size(), 100.0 * Pool.worth_of(pool.brood(pool.place))]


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
		expect.call(a.kind == b.kind and a.seconds == b.seconds and is_equal_approx(a.light, b.light) and is_equal_approx(a.eggs, b.eggs), "the save keeps the clutch of place %d" % where)
	expect.call(back.broods == pool.broods and is_equal_approx(back.rate(), pool.rate()), "and the young")
	pool.hatch_clutch(0)
	back = Save.decode(Save.encode(pool, 5.0, false)).pool
	expect.call(back.clutches[0].is_empty() and back.broods == pool.broods and back.broods[1] > 0, "closed while it hatches, all young are there")
	var old := Save.decode("{\"game\":\"anefk\",\"version\":4,\"tide\":5e9,\"levels\":[150,60,40,12,0,0],\"time\":5}")
	expect.call(old.pool.clutches.all(func(one: Clutch) -> bool: return one.is_empty()) and old.pool.liveliness() == 0.0, "an older save has none")
	var odd := Save.decode("{\"game\":\"anefk\",\"version\":5,\"levels\":[9],\"broods\":[-4,\"x\",1e99],\"clutches\":[[5,1e99,-3],[\"a\",1,2],7,9,9]}")
	expect.call(odd.pool.clutches[0].kind == -1 and odd.pool.clutches[0].light == 0.0 and is_finite(odd.pool.clutches[0].eggs) and odd.pool.clutches[1].is_empty() and odd.pool.broods[0] == 0 and is_finite(odd.pool.rate()), "an odd one still loads")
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


static func fit(seeds: Array) -> void:
	for row in returns(seeds, true):
		print("FIT %s %d %.1f %.3f %.8f %.4f %d %.2f %.2f %.2f %.2f" % [row.who.replace(" ", "_"), row.kind, row.seconds / 60.0, row.light, row.gain, row.ripe, row.young, row.catch, row.hatch, row.get("late_catch", 0.0), row.get("late_hatch", 0.0)])
