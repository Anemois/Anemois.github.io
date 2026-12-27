extends RefCounted
## Who comes by in the Kelp and the Dark: is there always somebody new, and does a choice change who it is?

const Player := preload("res://test/player.gd")

const LONGEST := 600.0
const FRESH: Array[int] = [2, 505, 7001]


## whole: on every seed. The full test run takes one, or it would last longer than kit.py waits.
static func run(expect: Callable, whole := true) -> void:
	calling(expect)
	keeping(expect)
	gestures(expect)
	screen(expect)
	waiting(expect, FRESH if whole else FRESH.slice(0, 1))
	apart(expect)


## A pool with both species of a place in it, and this one leading (-1: nobody).
static func led(where: int, kind: int) -> Pool:
	var pool := Pool.new()
	pool.tide = 2e10
	pool.place = where
	pool.visited = [1, 1, 1]
	for one in Pool.kinds_in(where):
		pool.levels[one] = 24 if one == kind else (18 if kind < 0 else 1)
		pool.molts[one] = int(one == kind or kind < 0)
	if kind < 0:
		# their prices differ: even in light, not in number
		var kinds := Pool.kinds_in(where)
		while pool.leader(where) >= 0:
			pool.levels[kinds[0] + kinds[1] - pool.leader(where)] += 1
	return pool


## Until the next one comes in: [who, after how many seconds].
static func next(pool: Pool, rng: RandomNumberGenerator, most := 1500) -> Array[int]:
	for n in most:
		pool.pass_time(1.0, rng)
		var call := Visits.due(pool)
		if call >= 0:
			Visits.begin(pool, call)
			Visits.end(pool)
			return [call, n + 1]
	return [-1, most]


static func calling(expect: Callable) -> void:
	var rng := RandomNumberGenerator.new()
	for where: int in [1, 2]:
		var kinds := Pool.kinds_in(where)
		for kind: int in [kinds[0], kinds[1], -1]:
			var pool := led(where, kind)
			expect.call(pool.leader(where) == kind, "the test's pool is led by %d" % kind)
			var wanted := Visits.Call.NOBODY if kind < 0 else kind - kinds[0]
			Visits.welcome(pool, where)
			expect.call(Visits.next(pool, where) == wanted, "place %d, %d leads: the screen says who comes" % [where, kind])
			var first := next(pool, rng)
			expect.call(first[0] == wanted and first[1] >= 90 and first[1] <= 180, "and that one comes first: %s" % [first])
			var seen := {first[0]: true}
			var last := 0
			var time := 0
			while seen.size() < Visits.EACH and time < 6000:
				var one := next(pool, rng)
				time += one[1]
				if not seen.has(one[0]):
					expect.call(time - last <= LONGEST, "place %d, %d leads: %d s until somebody new" % [where, kind, time - last])
					last = time
				seen[one[0]] = true
			expect.call(seen.size() == Visits.EACH, "all of them come in the end")
			if where == 1:
				# the way to the Dark is still long: somebody from there strays up
				pool.tide = 1e8
				pool.visit_rest = 60.0
				time = 0
				while pool.visits.slice(10).max() == 0 and time < 2000:
					time += next(pool, rng)[1]
				expect.call(time <= LONGEST and pool.traces.max() == 0, "then a stray comes after %d s" % time)
		# a buy that turns the lead
		var turned := led(where, kinds[0])
		turned.light = 1e30
		Visits.wait(turned, 5.0)
		while turned.leader(where) != kinds[1]:
			turned.buy(kinds[1], 1)
		var after := next(turned, rng)
		expect.call(after[0] == Visits.Call.SECOND and after[1] <= 80, "place %d: turning the lead brings its visitor within a minute or so %s" % [where, after])
		# ten minutes away, then either answer
		for hatch: bool in [false, true]:
			var back := led(where, kinds[0])
			Visits.welcome(back, where)
			back.pass_time(660.0, rng)
			expect.call(back.clutches[where].young() >= 1, "after ten minutes something hatches")
			var said := Visits.would(back, where, hatch)
			if hatch:
				back.hatch_clutch(where)
			else:
				back.catch_clutch(where)
			var call := Visits.Call.HATCHED if hatch else Visits.Call.CAUGHT
			expect.call(back.nears[Visits.at(where, call)] == said, "the bubble says how near it will be")
			var one := next(back, rng)
			expect.call(one[1] <= 60 and (one[0] == call or not hatch), "place %d, hatched %s: %s comes within the first minute" % [where, hatch, one])
	# in the Pool the answers call somebody too
	for hatch: bool in [false, true]:
		var pool := led(1, -1)
		pool.place = 0
		pool.levels[0] = 30
		pool.woke.fill(2)
		pool.stir_in = 200.0
		pool.pass_time(900.0, rng)
		if hatch:
			pool.hatch_clutch(0)
		else:
			pool.catch_clutch(0)
		var found := -1
		var seconds := 0
		while found < 0 and seconds < 300:
			pool.pass_time(1.0, rng)
			seconds += 1
			found = Stirs.due(pool)
		expect.call(found == (Stirs.JELLY if hatch else Stirs.RAIN) and seconds <= 60, "in the Pool too: %d after %d s" % [found, seconds])


static func keeping(expect: Callable) -> void:
	var pool := led(1, 3)
	pool.nears[3] = 0.4
	for call in Visits.EACH + 2:
		Visits.begin(pool, call)
		Visits.answered(pool, call)
		Visits.end(pool)
	pool.bounty[1] = 4
	var back: Pool = Save.decode(Save.encode(pool, 1.0, false)).pool
	expect.call(back.traces == pool.traces and back.traces[0] == 2 and back.visits == pool.visits and back.greets == pool.greets and back.nears == pool.nears and back.bounty == pool.bounty, "a save keeps the visitors and what they left")
	var old: Pool = Save.decode("{\"game\":\"anefk\",\"version\":7,\"tide\":5e9,\"levels\":[99,60,30,9,1,0],\"broods\":[0,3,0,0,0,0],\"time\":5}").pool
	expect.call(old.traces.max() == 0 and old.visits.max() == 0 and old.broods[1] == 3, "an older save meets them all anew")
	var odd: Pool = Save.decode("{\"game\":\"anefk\",\"version\":8,\"levels\":[9],\"traces\":[-4,\"x\",1e99,7],\"nears\":[5,-1,\"a\"]}").pool
	expect.call(odd.traces[0] == 0 and odd.traces[2] == 3 and odd.nears[0] == 1.0 and odd.nears[1] == 0.0, "an odd one still loads")
	pool.tide = pool.tide_need()
	pool.go_out()
	expect.call(pool.traces.max() == 0 and pool.visits.max() == 0, "the tide takes everything along")


## Every gesture in real motes, by a hand that has understood it.
static func gestures(expect: Callable) -> void:
	Textures.make()
	for where: int in [1, 2]:
		for call in Visits.EACH:
			var pool := led(where, -1)
			var motes := Motes.new()
			motes.rng.seed = 4
			motes.area = Rect2(80, 72, 1120, 450)
			motes.scatter()
			var stir := Visits.make(where, call)
			stir.pool = pool
			stir.motes = motes
			stir.rng.seed = call
			stir.fit(Vector2(1280, 720), motes.area)
			var hand := motes.area.get_center()
			var held := 0.0
			var woken := 0
			while not stir.over and stir.age < 90.0:
				var plan := answer(stir, hand, held)
				hand = hand.move_toward(plan.to, 900.0 / 30.0)
				if plan.hold:
					held += 1.0 / 30.0
				elif held > 0.0:
					held = 0.0
					var found: Array[int] = motes.catch_at(hand, Motes.CATCH).found
					var many := motes.count_woken(found)
					woken += many
					found.sort()
					found.reverse()
					for i in found:
						motes.remove(i)
					stir.caught(many)
				motes.advance(1.0 / 30.0, hand, pool.reach() if held > 0.0 else 0.0)
				stir.advance(1.0 / 30.0, hand, held > 0.0)
			var info := Visits.info(where, call)
			expect.call(stir.answered and woken >= 4, "%s: a hand can answer it (%d motes)" % [info.name, woken])
			expect.call(stir.over, "%s: it ends by itself" % info.name)
			motes.free()


## The whole picture of both places for some minutes, with every visitor in every dress: never two large words at once.
static func screen(expect: Callable) -> void:
	for where: int in [1, 2]:
		for lead: int in [where * 2, where * 2 + 1, -1]:
			var pool := led(where, lead)
			pool.light = 1e12
			var sounds := Sounds.new()
			var world := World.new(pool, sounds)
			world.fit(Vector2(1280, 720))
			world.start()
			var rng := RandomNumberGenerator.new()
			var worst := 0
			var long := 0
			var todo := range(Visits.EACH)
			for n in 2400:
				if n > 60 and pool.visit < 0 and todo and pool.visit_rest > 6.0 and Visits.due(pool) < 0:
					pool.nears.fill(0.0)
					pool.nears[Visits.at(where, todo.pop_front())] = 1.0
					pool.visit_rest = 60.0
				if n % 140 == 60:
					var kind := Pool.kinds_in(where)[(n / 140) % 2]
					var deal := pool.buy(kind, 10)
					if deal:
						world.bought(kind, deal)
					world.turn(pool.leader(where))
				if world.visits.stir and world.visits.stir.age > 3.0 and not world.visits.greeted:
					world.visits.stir.answered = true
				world.titled = n < 60
				pool.pass_time(0.1, rng)
				world.advance(0.1)
				var big := world.fx.notes.filter(func(one: Fx.Note) -> bool: return one.big >= 34 and one.at.distance_to(Vector2(640, 260)) < 150.0).size()
				worst = maxi(worst, big + int(world.fx.banners.busy()))
				long = maxi(long, world.fx.banners.queue.size())
				expect.call(n < 6 or n >= 60 or not world.fx.banners.busy(), "a title comes first")
			for call in Visits.EACH:
				expect.call(pool.traces[Visits.at(where, call)] > 0, "place %d, %d leads: visitor %d leaves something" % [where, lead, call])
			expect.call(worst == 1 and long <= 3, "never two large words at once: %d, waiting %d" % [worst, long])
			world.free()
			sounds.free()


static func answer(stir: Stir, hand: Vector2, held: float) -> Dictionary:
	if stir is GreatOne:
		var one := stir as GreatOne
		return {"to": one.at, "hold": one.age > 3.0 and not one.ripe() and one.age < one.long() - Stray.SINK - 0.6}
	if stir is Trail:
		if stir.age < FallenStar.FALL + 0.6:
			return {"to": (stir as Trail).along(0.0), "hold": false}
		return {"to": (stir as Trail).along(held / 3.5), "hold": held < 4.0}
	if stir is Pods:
		for n in Pods.SPOTS.size():
			if (stir as Pods).warm[n] < 1.4:
				return {"to": (stir as Pods).spot(n), "hold": hand.distance_to((stir as Pods).spot(n)) < 20.0}
		return {"to": hand, "hold": false}
	if stir is Bubbles:
		var one := stir as Bubbles
		if not one.next_at.is_finite():
			return {"to": hand, "hold": false}
		var fresh: bool = one.shown.size() > 0 and one.shown[-1][1] < 0.6
		return {"to": one.shown[-1][0] if fresh else one.next_at, "hold": fresh and held < 0.2 and hand.distance_to(one.shown[-1][0]) < 20.0}
	var dance := stir as Dance
	return {"to": dance.moon + Vector2.from_angle((hand - dance.moon).angle() + 0.35) * 100.0 if hand != dance.moon else hand + Vector2(90, 0), "hold": dance.left() > 0.0}


## Whole games from the Kelp to the Dark: how long nobody new comes, for each lead and each habit with the clutch.
static func waiting(expect: Callable, seeds: Array[int]) -> void:
	print("\n== the Kelp until the Dark: minutes somebody was there, when somebody new came, the longest wait")
	for stays: bool in [true, false]:
		for lead: int in [Lead.STRING, Lead.STAR, -1]:
			for how: Player.Answers in ([Player.Answers.IGNORE] if stays else [Player.Answers.CATCH, Player.Answers.HATCH, Player.Answers.IGNORE]):
				for seed_of in seeds:
					var player := play(seed_of, stays, lead, how, 9 * 3600)
					var worst := 0.0
					var last := 0.0
					var words := ""
					for one: Array in player.visited + [[player.present, 1, -1, true]]:
						if one[3] and one[1] == 1:
							worst = maxf(worst, one[0] - last)
							last = one[0]
							words += " %.0f%s" % [one[0] / 60.0, "ABCDEabcde"[one[2]] if one[2] >= 0 else " Dark"]
					var name := "%s, %s, %s" % ["stays" if stays else "looks in", "nobody" if lead < 0 else Beam.names(lead), Player.Answers.keys()[how].to_lower()]
					print("  %-28s longest %.1f |%s" % [name, worst / 60.0, words])
					expect.call(worst <= LONGEST, "%s, seed %d: %.1f min without anybody new" % [name, seed_of, worst / 60.0])


static func play(seed_of: int, stays: bool, lead: int, how: Player.Answers, most: int) -> Player:
	var player := Player.new(stays, Player.Hands.NOW_AND_THEN)
	player.rng.seed = seed_of
	player.answers = how
	if lead >= 0:
		player.buys = Player.Buys.PLAN
		player.plan.assign([Lead.SOW if lead == Lead.STRING else Lead.WARM, lead, Lead.ARC])
	while player.opened[2] < 0.0 and player.time < most:
		player.step()
	return player


## Two pools of one seed that chose otherwise: whoever comes in the first ten minutes in the Kelp isn't the same.
static func apart(expect: Callable) -> void:
	for seed_of in FRESH:
		var seen: Array[String] = []
		for lead: int in [Lead.STRING, Lead.STAR]:
			var player := Player.new(true, Player.Hands.NOW_AND_THEN)
			player.rng.seed = seed_of
			player.buys = Player.Buys.PLAN
			player.plan.assign([Lead.SOW if lead == Lead.STRING else Lead.WARM, lead, Lead.ARC])
			while player.present < LONGEST and player.time < 7200.0:
				player.step()
			seen.append(" ".join(player.visited.map(func(one: Array) -> String: return "ABCDEabcde"[one[2]])))
		print("  seed %d, the first ten minutes in the Kelp: %s | %s" % [seed_of, seen[0], seen[1]])
		expect.call(seen[0].left(1) != seen[1].left(1), "seed %d: another choice, another first visitor" % seed_of)
