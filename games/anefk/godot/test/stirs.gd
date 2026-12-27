extends RefCounted
## Plays what stirs in the Pool in real motes, without a picture: a hand that answers it against a good hand on any other
## day, and one that goes on holding in the same place against the same without anything there.

const Catches := preload("res://test/catches.gd")

const STEP := 1.0 / 30.0
enum {STILL, LAZY, BUSY, ANSWERS}


## What each of them earns meanwhile, the mean of many: holds still without it, holds still, goes where most motes are
## without it, answers it.
static func compare(which: int, lead: int, tries := 6, skill := 1.0) -> Array[float]:
	var sums: Array[float] = [0.0, 0.0, 0.0, 0.0]
	for n in tries:
		for how in 4:
			sums[how] += play(which, lead, how, n + 1, skill) / tries
	return sums


## When they come, what waits, and what a save keeps.
static func rules(expect: Callable) -> void:
	var rng := RandomNumberGenerator.new()
	var pool := Pool.new()
	expect.call(Stirs.due(pool) == -1 and Stirs.wish(pool).is_empty(), "nothing stirs before the Frill")
	for i in Stirs.ALL.size():
		pool.tide = Stirs.light_at(Stirs.ALL[i].depth) * 0.98
		pool.quiet = 0.0
		pool.rested = 60.0
		expect.call(Stirs.due(pool) == -1 and is_equal_approx(Stirs.wish(pool).depth, Stirs.ALL[i].depth), "%s waits for its depth" % Stirs.ALL[i].name)
		pool.quiet = Stirs.QUIET[i]
		expect.call(Stirs.due(pool) == i, "or comes up when nothing was new for so long")
		pool.quiet = 0.0
		pool.tide *= 1.03
		expect.call(Stirs.due(pool) == i and absf(pool.depth() - Stirs.ALL[i].depth) < 0.1, "and comes when the light reaches it")
		pool.place = 1
		expect.call(Stirs.due(pool) == -1, "only while somebody is in the Pool")
		pool.place = 0
		Stirs.begin(pool, i)
		expect.call(Stirs.due(pool) == -1, "one at a time")
		Stirs.end(pool, rng)
	expect.call(Stirs.wish(pool).is_empty(), "after the last one the Kelp is the next wish")
	pool.rested = 60.0
	pool.stir_in = 0.0
	expect.call(Stirs.due(pool) > Stirs.ANEMONES, "they come back by themselves")
	pool.fed = [0.2, 0.0, 0.0]
	pool.levels[0] = 5
	pool.pass_time(3600.0, rng)
	expect.call(pool.fed == [1.0, 1.0, 1.0], "the anemones fill up while nobody is there, and wait")
	var back: Pool = Save.decode(Save.encode(pool, 1.0, false)).pool
	expect.call(back.woke == pool.woke and back.fed == pool.fed and back.tended == pool.tended, "a save keeps what woke")
	var early: Pool = Save.decode("{\"game\":\"anefk\",\"version\":5,\"tide\":90000,\"levels\":[30,10,0,0,0,0],\"time\":5}").pool
	var late: Pool = Save.decode("{\"game\":\"anefk\",\"version\":5,\"tide\":5e9,\"levels\":[99,60,30,9,1,0],\"time\":5}").pool
	expect.call(early.woke.max() == 0 and Stirs.due(early) == 0 and late.woke.min() == 1 and Stirs.next(late) == -1, "an old save has them before it, or long behind it")


## The real thing for forty minutes with nobody at the lantern: everything comes up, leaves again and comes back.
static func screen(expect: Callable) -> void:
	Textures.make()
	var rng := RandomNumberGenerator.new()
	rng.seed = 8
	var pool := Pool.new()
	pool.levels = [30, 14, 0, 0, 0, 0]
	pool.tide = Balance.SPECIES[1].need * 4.0
	var show := StirsShow.new()
	var motes := Motes.new()
	motes.rng.seed = 8
	motes.area = Rocks.water(Vector2(1280, 720), 0.7).grow(-48.0)
	motes.scatter()
	var hand := Hand.new()
	for name: String in ["water", "creatures", "fx", "sounds"]:
		show.set(name, {"water": Water, "creatures": Creatures, "fx": Fx, "sounds": Sounds}[name].new())
	show.pool = pool
	show.motes = motes
	show.anemones.pool = pool
	show.anemones.motes = motes
	show.rng.seed = 8
	show.fit(Vector2(1280, 720), motes.area)
	var met := 0
	var most := 0
	for n in 24000:
		pool.pass_time(0.1, rng)
		if not pool.is_open(1):
			pool.tide *= exp(0.1 / 95.0)
			met = pool.woke.reduce(func(sum: int, one: int) -> int: return sum + one)
		motes.advance(0.1, Vector2.ZERO, 0.0)
		show.advance(0.1, true, hand)
		most = maxi(most, motes.woken)
	var later: int = pool.woke.reduce(func(sum: int, one: int) -> int: return sum + one) - met
	expect.call(pool.woke.min() > 0 and met >= 5, "all of them come up on the screen before the Kelp: %s" % [pool.woke])
	expect.call(later >= 4 and later <= 11, "and come back now and then: %d times in half an hour" % later)
	expect.call(most <= 45, "never more than %d woken motes" % most)
	for node: Node in [show.water, show.creatures, show.fx, show.sounds, show.shade, show.under, show.over, show, motes, hand]:
		node.free()


static func run(expect: Callable) -> void:
	rules(expect)
	screen(expect)
	print("\n== what stirs in the Pool: light a minute while it is there, against the same hand without it")
	for lead: int in [-1, Lead.SOW]:
		for which in Stirs.ALL.size():
			var sums := compare(which, lead)
			var slow := compare(which, lead, 6, 0.55)
			var lazy := sums[LAZY] / sums[STILL]
			var gain := sums[ANSWERS] / sums[BUSY]
			var name: String = Stirs.ALL[which].name
			print("  %-22s %-10s ignoring it %.2f, answering it %.2f, with a slow hand %.2f" % [name, "nobody" if lead < 0 else "Frills", lazy, gain, slow[ANSWERS] / slow[BUSY]])
			expect.call(lazy > 0.9, "%s: ignoring it costs nothing (%.2f)" % [name, lazy])
			expect.call(gain > 1.25 and gain < 2.5, "%s: answering it pays %.2f times" % [name, gain])


## One of them from its beginning, for as long as a hand is busy with it.
static func play(which: int, lead: int, how: int, seed_of: int, skill: float) -> float:
	Textures.make()
	var pool := Pool.new()
	pool.levels = [30, 14, 0, 0, 0, 0]
	pool.hand[0] = 1
	Stirs.begin(pool, which)
	var size := Vector2(1280, 720)
	var motes := Motes.new()
	motes.rng.seed = seed_of
	motes.area = Rocks.water(size, 0.6).grow(-48.0)
	if lead >= 0:
		motes.verbs[lead] = 1.0
		pool.leads[lead] = 1.0
		pool.weighed_levels = pool.levels.duplicate()
		pool.weighed_molts = pool.molts.duplicate()
	motes.plain = pool.typical(0) * (1.0 + Stirs.CROWDED * pool.verb(Lead.SOW, 0))
	motes.scatter()
	var stir := Stirs.make(which) if how == LAZY or how == ANSWERS else null
	if stir:
		stir.pool = pool
		stir.motes = motes
		stir.rng.seed = seed_of
		stir.fit(size, motes.area)
	var home := motes.area.position + motes.area.size * Vector2(0.38, 0.45)
	var hand := home
	var goal := home
	var held := 0.0
	var earned := 0.0
	var rest := 0.0
	var time := 0.0
	var long: float = minf(Stirs.ALL[which].long, 28.0)
	while time < long:
		time += STEP
		rest -= STEP
		var plan := {"to": home, "hold": held < 5.0}
		if how >= BUSY:
			if held == 0.0 and rest > 0.0 and motes.places:
				goal = Catches.aim(motes, motes.rng)
			plan = {"to": goal, "hold": held < 2.2 and (held > 0.0 or hand.distance_to(goal) < 20.0)}
		if how == ANSWERS and not (stir.over or stir.answered and which != Stirs.RAIN and (which != Stirs.JELLY or (stir as Stray).found >= Stray.FINDS)):
			plan = answer(which, stir, motes, hand, held, home)
		hand = hand.move_toward(plan.to, 900.0 * skill * STEP)
		var holding: bool = plan.hold and rest <= 0.0
		if holding:
			held += STEP
		elif held > 0.0:
			var found: Array[int] = motes.catch_at(hand, Motes.CATCH + 4.0).found
			var weight := 0.0
			for i in found:
				weight += motes.weight(i)
			var woken := motes.count_woken(found)
			found.sort()
			found.reverse()
			for i in found:
				motes.remove(i)
			if weight > 0.0:
				earned += pool.catch_worth(weight, 0)
			if stir:
				stir.caught(woken)
			held = 0.0
			# a quick tap is quick again
			rest = 0.15 / skill if which == Stirs.RAIN and how == ANSWERS else 0.4
		motes.advance(STEP, hand, pool.reach() * minf(1.0, 0.4 + held * 2.0) if held > 0.0 else 0.0)
		if stir and not stir.over:
			stir.advance(STEP, hand, held > 0.0)
	if how == ANSWERS and which != Stirs.ANEMONES and not stir.answered:
		push_error("test: %s doesn't notice that it was answered" % Stirs.ALL[which].name)
	motes.free()
	return earned


## Where a hand that has understood goes next.
static func answer(which: int, stir: Stir, motes: Motes, hand: Vector2, held: float, home: Vector2) -> Dictionary:
	match which:
		Stirs.ANEMONES:
			pool_full(stir as Anemones)
			var at := (stir as Anemones).spot(0)
			var spent: float = (stir as Anemones).spent[0]
			return {"to": at, "hold": spent == 0.0 or spent > 0.35}
		Stirs.RAIN:
			var best := home
			var most := 0.0
			for i in motes.places.size():
				if motes.kinds[i] & Motes.WOKEN and motes.stays[i] < Shower.LIVES - 0.35 and motes.stays[i] > most:
					most = motes.stays[i]
					best = motes.places[i]
			return {"to": best if held == 0.0 else hand, "hold": best != home and hand.distance_to(best) < 30.0 and held < 0.25}
		Stirs.STAR:
			var star := stir as FallenStar
			if star.age < FallenStar.FALL + 0.6:
				return {"to": star.along(0.96), "hold": false}
			var t := clampf(1.0 - held / 3.0, 0.0, 1.0)
			return {"to": star.along(t), "hold": held < 3.3}
		Stirs.MOON:
			var moon := (stir as LooseMoon).moon
			if stir.age < 1.0:
				return {"to": moon + Vector2(100.0, 0.0), "hold": false}
			var angle := (hand - moon).angle() + 0.35
			return {"to": moon + Vector2.from_angle(angle) * 100.0, "hold": (stir as LooseMoon).left() > 0.0}
		_:
			var stray := stir as Stray
			return {"to": stray.at, "hold": stray.age > 2.0 and not stray.ripe() and stray.age < stray.long() - Stray.SINK - 0.6}


static func pool_full(anemones: Anemones) -> void:
	if anemones.spent[0] == 0.0 and anemones.age > 8.0:
		anemones.pool.fed[0] = 1.0
