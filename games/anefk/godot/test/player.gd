extends RefCounted
## A simulated player: buys whatever pays itself back first, saves up for upgrades and wonders that are near,
## and writes down when each milestone came. One looks in now and then, the other never leaves.
## run_tides() goes on through several tides with one build of the reef, and keeps a row for each.

## What the hand does: nothing after the first creatures, only golden light and the golden catch it brings
## (not very well), or catching without a break as well.
enum Hands {NEVER, NOW_AND_THEN, ALWAYS}

## How it buys: what pays itself back first (by what the tiles say), the same but for the species that would take the
## lead from the planned one, what the tip of a molt says, only ever one species in each place, whatever is dearest, whatever is
## cheapest, any tile there is light for, or the cheapest that is no molt for as long as any creature can be hatched.
## SEES looks at the whole income after a buy, with who leads and who finds room, and takes the way up to a molt and the molt for one.
enum Buys {INCOME, PLAN, TIP, ONE, SEES, DEAREST, CHEAPEST, ANY, SHY}
## Moves into this pool as soon as somebody can: who shall live in the hollow of the Pool and in that of the Kelp, or -1.
var wish: Array[int] = []
## when each of them moved in, and somebody first could: [the Pool, the Kelp]
var moved: Array[float] = [-1.0, -1.0]
var hollows: Array[float] = [-1.0, -1.0]

## What becomes of a clutch: now this, now that, always the same, or nothing.
enum Answers {WATER, CATCH, HATCH, IGNORE}

## the seconds between two looks at the pool
var pace := 1.0
## saves up for an upgrade or wonder that costs less than these seconds of light
const PATIENCE := 240.0
## the same for what only helps the hand, for a player who is careful with it
const LESS_PATIENCE := 60.0

var pool := Pool.new()
var rng := RandomNumberGenerator.new()
var time := 0.0
var always := false
var hands := Hands.ALWAYS
var careful := false
## buys the whirl and the plankton too, once they cost little, though it only looks in now and then: they make golden catches larger
var thorough := false
var buys := Buys.INCOME
## who should lead each place, for Buys.PLAN. The other species may have a little less than a third.
var plan: Array[int] = []
## somebody else's shopping list, one species for every press: buys the first one on it that is known here and waits until there is
## light for it, whatever the tiles say. And this one's own list so far.
var list: Array[int] = []
var pressed: Array[int] = []
## looks ahead to the next molt: takes all levels up to it and the molt for one purchase
var far := false
## shifts the hours at which the visitor comes
var phase := 0.0
## the share of its pieces this player catches
var skill := 0.8
## seconds this one is still busy with golden light
var busy := 0.0
## the share of what stirs in the Pool that this one lets go by, its whims, and the seconds one of them still lasts
var ignores := 0.0
var whims := RandomNumberGenerator.new()
var stir_left := 0.0
## seconds until this hand goes looking for full bells and fat Frills again, or minds a hunt, and what those brought
var looks_in := 0.0
var chased := 0.0
var by_company := 0.0
var visited: Array[Array] = []
## the seconds somebody was there since the Kelp opened
var present := 0.0
## how often each kind was met, and what answering them brought
var by_stirs := 0.0
## seconds somebody has been here without light for anything at all, and the longest such wait in the first three hours: [seconds, until when]
var stuck := 0.0
var longest_stuck: Array[float] = [0.0, 0.0]
## what came in while one, two and three places were open: by hand and by itself
var hand_at: Array[float] = [0.0, 0.0, 0.0]
var alone_at: Array[float] = [0.0, 0.0, 0.0]
## [time, what], in the order they came
var milestones: Array[Array] = []
var opened: Array[float] = [0.0, -1.0, -1.0]
## when each species was first bought
var reached: Array[float] = [-1.0, -1.0, -1.0, -1.0, -1.0, -1.0]
var tide_at := -1.0
## who leads each place
var leaders: Array[int] = [-1, -1, -1]
## what would be missing without each place (its creatures and what its lead does below), every quarter of an hour: [time, pool, kelp, dark]
var shares: Array[Array] = []
var by_hand := 0.0
var alone := 0.0
## what came in while nobody was there, and the hand's share in the first hour of this tide
var absent := 0.0
## seconds since anybody was there, and what this one does with a clutch
var gone := 0.0
var answers := Answers.WATER
var share := 0.0
var waiting := 0.0
## when this tide began, what it is planted for (ids, the dearest wish first), and the tides behind it:
## {length, pearls, planted, hand (its share), hour (that of the first hour), kelp, dark, splits, seasons, gap (longest, as in longest_gap)}
var began := 0.0
var build: Array[String] = []
var tides: Array[Dictionary] = []


func _init(stays: bool, use := Hands.ALWAYS) -> void:
	always = stays
	hands = use
	if use == Hands.NOW_AND_THEN:
		skill = 0.66
	rng.seed = 7
	whims.seed = 5


## At the pool for the first 15 minutes, then 7 of every 15 until 1.5 h, then 6 of every 40.
func here() -> bool:
	var since := time - began
	if always or since < 900.0:
		return true
	if since < 5400.0:
		return fmod(since + phase, 900.0) < 420.0
	return fmod(since + phase, 2400.0) < 360.0


func run(until: float) -> void:
	while time < until:
		step()


func step() -> void:
	time += pace
	var before := pool.income()
	if here():
		if gone >= Balance.AWAY_LONG:
			come_back()
		gone = 0.0
		pool.pass_time(pace, rng)
		play_hand(before)
		if stage() == 0:
			meet()
		else:
			host()
		wait_for_light()
		shop()
	else:
		pool.flow(pace, rng)
		absent += before * pace
		gone += pace
	if time - began <= 3600.0:
		share = by_hand / maxf(by_hand + alone + absent, 1.0)
	watch()


## The leader of the deepest place with somebody in it has been at work.
func come_back() -> void:
	pool.place = 2 if pool.count(4) else (1 if pool.count(2) else 0)
	pool.lay(gone)
	answer(answers)


func answer(how: Answers) -> void:
	var clutch := pool.clutches[pool.place]
	if clutch.is_empty() or how == Answers.IGNORE:
		return
	if how == Answers.HATCH or how == Answers.WATER and int(clutch.seconds) % 2 == 0:
		pool.hatch_clutch(pool.place)
	else:
		absent += pool.catch_clutch(pool.place)


## Another one of the same mind in a copy of the pool, with the same luck.
func twin() -> RefCounted:
	var other: RefCounted = get_script().new(always, hands)
	copy(self, other, ["pool", "rng", "whims", "milestones", "shares", "tides", "visited"])
	copy(pool, other.pool, [])
	other.rng.state = rng.state
	return other


static func copy(from: Object, to: Object, but: Array[String]) -> void:
	for one in from.get_property_list():
		if one.usage & PROPERTY_USAGE_SCRIPT_VARIABLE == 0 or but.has(one.name):
			continue
		var value: Variant = from.get(one.name)
		if one.name == "clutches":
			for i in value.size():
				copy(value[i], to.clutches[i], [])
		else:
			to.set(one.name, value.duplicate() if value is Array or value is Dictionary else value)


## Goes out as soon as the moon is full and someone is there to see it.
func run_tides(amount: int, wishes: Array[String]) -> void:
	build = wishes
	while tides.size() < amount and time - began < 40.0 * 3600.0:
		step()
		if pool.tide_ready() and here():
			turn_tide()


func turn_tide() -> void:
	var row := {"length": time - began, "planted": pool.planted.duplicate(), "hand": by_hand / (by_hand + alone + absent), "hour": share,
		"kelp": opened[1] - began, "dark": opened[2] - began, "splits": pool.splits, "seasons": pool.seasons,
		"gap": longest_gap(began, time)[0] / 60.0}
	row.pearls = pool.go_out().pearls
	tides.append(row)
	for id in build:
		pool.plant(id)
	pool.come_in()
	began = time
	by_hand = 0.0
	alone = 0.0
	absent = 0.0
	waiting = 0.0
	opened = [time, -1.0, -1.0]
	reached.fill(-1.0)


func watch() -> void:
	for where: int in [1, 2]:
		if opened[where] < 0.0 and pool.is_open(where):
			opened[where] = time
			reach_milestone(Balance.PLACES[where].name + " opens")
	for where in 3:
		var now := pool.leader(where)
		if now != leaders[where]:
			leaders[where] = now
			if now >= 0:
				reach_milestone("%s lead" % Beam.names(now))
	if tide_at < 0.0 and pool.tide_ready():
		tide_at = time
	if fmod(time, 900.0) < pace and pool.rate() > 0.0:
		var row: Array = [time]
		for where in 3:
			var kept := 0.0
			for kind in 6:
				var from := Pool.place_of(kind)
				if from != where:
					kept += pool.rate_of(kind) / (1.0 if from < where else pool.water(where) / (pool.water(where - 1) if where else 1.0))
			row.append(1.0 - kept / pool.rate())
		shares.append(row)


## Is there light for anything in the whole pool?
func wait_for_light() -> void:
	var can := range(6).any(func(i: int) -> bool: return pool.known(i) and pool.offer(i, 1).price <= pool.light)
	can = can or range(3).any(func(i: int) -> bool: return pool.hand_known(i) and pool.hand_price(i) <= pool.light or pool.wonder_known(i) and pool.wonder_price(i) <= pool.light)
	stuck = 0.0 if can else stuck + pace
	if stuck > longest_stuck[0] and time <= 3.0 * 3600.0:
		longest_stuck = [stuck, time]


func reach_milestone(what: String) -> void:
	milestones.append([time, what])


## The longest stretch without a milestone between two moments: [seconds, from when].
func longest_gap(from: float, to: float) -> Array:
	var worst := [0.0, from]
	var last := from
	for one in milestones + [[to, ""]]:
		var at := clampf(one[0], from, to)
		if at - last > worst[0]:
			worst = [at - last, last]
		last = maxf(last, at)
	return worst


## Catches in the place where it pays most: the whirl makes chains longer, the plankton comes on top.
func play_hand(rate: float) -> void:
	alone += rate * pace
	alone_at[stage()] += rate * pace
	if time - began < 6.0:
		return
	var chain := 5 + 2 * pool.hand[0] + 2 * pool.wonders[0]
	var each := 1.0 / Balance.MOTE_EVERY
	if pool.wonders[2] > 0:
		chain = 5 + 2 * pool.hand[0] + 3 * pool.wonders[2] + (2 * pool.wonders[0] if pool.has("loose") else 0)
		each += 0.5 / Balance.SPARK_EVERY
	if pool.has("undertow"):
		chain = mini(roundi(chain * 1.9), 26)
	if hands != Hands.ALWAYS and pool.levels[0] >= 3:
		each = 0.0
	waiting += pace * each
	play_company()
	if hands != Hands.NEVER:
		play_gold(chain)
	while waiting >= chain:
		waiting -= chain
		take(chain + ring(whims.randi_range(1, 2)))
	if hands != Hands.ALWAYS:
		return
	if pool.buoy >= 24.0:
		take(pool.take_buoy(), Balance.BUOY_WORTH)
	if pool.guest_due():
		for lamp in 9:
			gain(pool.take_lamp())
		pool.guest_left()


## Golden light one after another, each with the golden catch it brings: a quarter of a minute.
func play_gold(chain: int) -> void:
	busy -= pace
	if busy > 0.0 or pool.drops <= 0:
		return
	busy = 15.0
	if pool.moondrops == 0:
		reach_milestone("golden light")
	gain(pool.take_drop())
	gain(pool.take_gold(skill))
	gain(pool.end_gold(0.0))
	# most of what drifts in the place, the more the further the lantern reaches, and what it lures
	var near := mini(8 + chain - 5, 24 if pool.has("undertow") or pool.wonders[2] else 18)
	take(near + roundi(Balance.GOLDEN_MOTES * skill) + ring(whims.randi_range(1, 3)), pool.spend_golden())


## Bells or Frills that are full and get into this catch: in one place at a time, the ones that hang close together. Returns their motes.
func ring(most: int) -> float:
	if hands == Hands.NEVER:
		return 0.0
	var found := 0.0
	var some: Array[int] = []
	if Bells.wait(pool):
		some = Bells.full(pool)
	var fat := Feast.fat(pool)
	for n in most:
		if some.size() >= fat.size() and some:
			found += Bells.ring(pool, some.pop_back())
		elif fat:
			found += Feast.give(pool, fat.pop_back())
	return found


## Whoever only looks in goes for them now and then, with a small catch. Of the hunts this hand leads most, and not all the way.
func play_company() -> void:
	looks_in -= pace
	if looks_in <= 0.0 and hands == Hands.NOW_AND_THEN and busy <= 0.0:
		looks_in = 30.0
		var sum := by_hand
		var motes := ring(2)
		if motes > 0.0:
			take(6.0 + motes)
		by_company += by_hand - sum
	chased -= pace
	if pool.hunts == 0 or chased > 0.0 or busy > 0.0 or pool.stir >= 0 or pool.visit >= 0:
		return
	Hunt.begin(pool)
	chased = 14.0
	if hands == Hands.NEVER or whims.randf() > skill + 0.1:
		alone += Hunt.missed(pool, Hunt.ALONE)
		return
	var sum := by_hand
	waiting -= 8.0 / Balance.MOTE_EVERY
	# it drives through all of the water, so it gathers plenty on the way as well
	take(13.0 + whims.randf_range(0.5, 0.95) * Hunt.LED * Hunt.motes(pool))
	by_company += by_hand - sum


## What stirs in the Pool. Afterwards this one lives further down: see host().
func meet() -> void:
	if hands != Hands.NEVER and pool.fed[0] >= 1.0 and pool.woke[Stirs.ANEMONES] and pool.stir != Stirs.ANEMONES:
		# looks after the anemones between other things
		pool.fed[0] = 0.0
		if whims.randf() >= ignores:
			respond(Stirs.ANEMONES)
	if pool.stir >= 0:
		stir_left -= pace
		if stir_left <= 0.0:
			Stirs.end(pool, whims)
		return
	var which := Stirs.due(pool)
	if which < 0 or busy > 0.0:
		return
	if pool.woke[which] == 0:
		reach_milestone(Stirs.ALL[which].name)
	Stirs.begin(pool, which)
	stir_left = Stirs.ALL[which].long
	if hands != Hands.NEVER and whims.randf() >= ignores:
		respond(which)
		if which >= Stirs.STAR:
			# done sooner than it would have gone by itself
			stir_left = 25.0


## Who comes by further down. visited: [time, where, call, was it new] for each. For test/visits.gd.
func host() -> void:
	present += pace
	if pool.place != stage():
		pool.place = stage()
		Visits.welcome(pool, pool.place)
	if pool.visit >= 0:
		stir_left -= pace
		if stir_left <= 0.0:
			Visits.end(pool)
		return
	var call := Visits.due(pool)
	if call < 0 or busy > 0.0:
		return
	visited.append([present, pool.place, call, pool.visits[Visits.at(pool.place, call)] == 0])
	Visits.begin(pool, call)
	stir_left = 25.0
	if hands != Hands.NEVER and whims.randf() >= ignores:
		Visits.answered(pool, call)
		var way: int = Visits.info(pool.place, call).way
		respond([Stirs.JELLY, Stirs.STAR, Stirs.ANEMONES, Stirs.RAIN, Stirs.MOON][way])


## The seconds in which this hand can't catch as usual.
const TAKES: Array[float] = [4.0, 22.0, 9.0, 11.0, 20.0]


## test/stirs.gd plays them in real motes: this is what a hand gets there.
func respond(which: int) -> void:
	var sum := by_hand
	waiting -= TAKES[which] / Balance.MOTE_EVERY
	var motes: int = Stirs.MOTES[which]
	if which == Stirs.RAIN:
		for n in roundi(Stirs.RINGS * skill * 0.6):
			take(3)
	else:
		take(maxi(1, roundi(motes * skill)))
	by_stirs += by_hand - sum


func stage() -> int:
	return 2 if opened[2] >= 0.0 else (1 if opened[1] >= 0.0 else 0)


func gain(worth: float) -> void:
	by_hand += worth
	hand_at[stage()] += worth


func take(chain: float, ripe := 1.0) -> void:
	var got := ripe * pool.mote_worth(chain) * chain * (1.0 + pool.echo_share())
	pool.earn(got)
	gain(got)
	pool.glow_on(chain)
	pool.feed(chain * ripe)


## Moves the ones in that it wants. Whoever waits for the Ribbons takes the Jellies and Frills until then.
func arrange() -> void:
	for where in 2:
		if hollows[where] < 0.0 and Company.hollow(pool, where):
			hollows[where] = time - began
			reach_milestone("a hollow in " + Balance.PLACES[where].name)
		if wish.is_empty():
			continue
		var who := wish[where]
		if wish[1] == Company.RIBBON and not Company.enough(pool, Company.RIBBON):
			who = [Company.JELLY, Company.FRILL][where]
		if pool.lodgers[where] != who and Company.move_in(pool, where, who):
			moved[where] = time - began
			if who >= 0:
				reach_milestone("%s move" % Beam.names(who))


func shop() -> void:
	arrange()
	if buys >= Buys.DEAREST:
		grab()
		return
	if treat():
		return
	if list:
		copy_list()
		return
	for tries in 40:
		var best := advised() if buys == Buys.TIP else -1
		if best >= 0:
			if not take_one(best):
				break
			continue
		var best_time := INF
		var expects := seen() if buys == Buys.SEES else 0.0
		var steadily := pool.steady()
		for i in 6:
			if pool.known(i) and fits_plan(i):
				var deal := pool.offer(i, 1)
				var payback: float = deal.price / maxf(deal.gain, 1e-9)
				if buys == Buys.SEES:
					# the time until there is light for it counts as well
					payback = minf(deal.price / maxf(pool.with(i, 1, seen) - expects, 1e-9) + deal.price / maxf(steadily, 1e-9), seen_payback(i, expects))
				if far:
					payback = minf(payback, molt_payback(i))
				# the first of its kind is always worth having, and so are those who shall move
				if pool.levels[i] == 0 or wish.has(i) and pool.count(i) < Company.ENOUGH:
					payback *= 0.2
				if payback < best_time:
					best = i
					best_time = payback
		if best < 0:
			break
		if not take_one(best):
			break


func copy_list() -> void:
	for tries in 40:
		var at := 0
		while at < list.size() and not pool.known(list[at]):
			at += 1
		if at == list.size() or not take_one(list[at]):
			return
		list.remove_at(at)


## The same for everything up to the next molt, that one included.
func molt_payback(kind: int) -> float:
	var room := Balance.molt_level(pool.molts[kind]) - pool.grown(kind)
	var price := pool.price(kind, room) + pool.price(kind) * pow(Balance.SPECIES[kind].growth, room) * Balance.molt_cost(kind, pool.molts[kind])
	var water := pool.water(Pool.place_of(kind))
	return price / (pool.each(kind) * water * ((pool.count(kind) + room) * pool.molt_gain(kind) - pool.count(kind)))


## The light a second that this one expects of the pool: what comes in by itself, and what the hand gets out of who lives with whom.
func seen() -> float:
	var sum := pool.steady()
	if hands == Hands.NEVER:
		return sum
	var often := 1.0 if always or hands == Hands.ALWAYS else 0.35
	if Bells.wait(pool):
		for i in Bells.many(pool):
			sum += often * Bells.worth(pool, i) / Bells.WAITS[i]
	for i in Feast.many(pool):
		sum += often * Feast.worth(pool, i) / Feast.WAITS[i]
	if Hunt.on(pool):
		sum += often * 0.6 * Hunt.worth(pool) / Hunt.EVERY
	return sum


## The same by the whole income, whatever it does to the others.
func seen_payback(kind: int, before: float) -> float:
	if pool.molt_due(kind):
		return INF
	var n := Balance.molt_level(pool.molts[kind]) - pool.grown(kind)
	var price := pool.price(kind, n) + pool.price(kind) * pow(Balance.SPECIES[kind].growth, n) * Balance.molt_cost(kind, pool.molts[kind])
	pool.levels[kind] += n
	pool.molts[kind] += 1
	var more := seen() - before
	pool.levels[kind] -= n
	pool.molts[kind] -= 1
	return price / maxf(more, 1e-9) + price / maxf(before, 1e-9)


func take_one(kind: int) -> bool:
	var deal := pool.buy(kind, 1)
	if deal.is_empty():
		return false
	pressed.append(kind)
	var kindly: String = Balance.SPECIES[kind].name
	if deal.molt:
		reach_milestone("%s molts (%d)" % [kindly, pool.levels[kind]])
	elif reached[kind] < 0.0:
		reached[kind] = time
		reach_milestone("first " + kindly)
	return true


## What the tip of a molt that is due says: something else first when that pays itself back before there is light for the molt, or,
## once there is, sooner than the molt does.
func advised() -> int:
	var best := -1
	var soonest := INF
	var found := {}
	for kind in 6:
		if pool.known(kind) and pool.molt_due(kind):
			# with several of them due, the one whose tip promises the quickest return
			var seen := pool.weigh_molt(kind)
			if seen.back < soonest:
				soonest = seen.back
				best = kind
				found = seen
	if best >= 0 and found.other_back < (found.wait if found.wait > 0.0 else found.back) and not pool.molt_due(found.other):
		return found.other
	return best


## Would this buy leave the planned species of its place in the lead?
func fits_plan(kind: int) -> bool:
	var where := Pool.place_of(kind)
	if buys == Buys.ONE:
		return plan[where] == kind
	if buys != Buys.PLAN or plan[where] == kind or pool.levels[kind] == 0:
		return true
	var share: float = pool.outlook(kind, 1).share
	return (share if kind % Balance.PER_PLACE == 0 else 1.0 - share) < 1.0 - Balance.LEAD_FULL


## Without a plan: the dearest tile there is light for, or the cheapest of all, again and again.
func grab() -> void:
	for tries in 60:
		# no molt while any creature can still be hatched
		var shy := buys == Buys.SHY and range(6).any(func(i: int) -> bool: return pool.known(i) and not pool.molt_due(i))
		var best := -1
		var best_price := 0.0 if buys == Buys.DEAREST else INF
		var some: Array[int] = []
		for i in 12:
			var price := INF
			if i < 6 and pool.known(i):
				price = pool.offer(i, 1).price
			elif i >= 6 and i < 9 and pool.hand_known(i - 6):
				price = pool.hand_price(i - 6)
			elif i >= 9 and pool.wonder_known(i - 9):
				price = pool.wonder_price(i - 9)
			if shy and i < 6 and pool.known(i) and pool.molt_due(i):
				continue
			if buys == Buys.ANY:
				if price <= pool.light:
					some.append(i)
				continue
			if price < INF and (price > best_price and price <= pool.light if buys == Buys.DEAREST else price < best_price):
				best = i
				best_price = price
		if some:
			best = some[whims.randi() % some.size()]
			best_price = 0.0
		if best < 0 or best_price > pool.light:
			return
		if best < 6:
			take_one(best)
		elif best < 9:
			pool.buy_hand(best - 6)
			reach_milestone("%s %d" % [Balance.HAND[best - 6].name, pool.hand[best - 6]])
		else:
			pool.buy_wonder(best - 9)
			reach_milestone("%s %d" % [Balance.WONDERS[best - 9].name, pool.wonders[best - 9]])


## Upgrades and wonders. True while saving up for one.
func treat() -> bool:
	var cheapest := INF
	var which := -1
	for i in 6:
		# nobody pays for what they don't use
		if i != 4 and hands == Hands.NEVER:
			continue
		var known := pool.hand_known(i) if i < 3 else pool.wonder_known(i - 3)
		var price := pool.hand_price(i) if i < 3 else pool.wonder_price(i - 3)
		if hands == Hands.NOW_AND_THEN and i in [3, 5] and not (thorough and price <= pool.income() * LESS_PATIENCE):
			continue
		if known and price < cheapest:
			cheapest = price
			which = i
	if which < 0 or cheapest > pool.income() * (LESS_PATIENCE if careful and which != 4 else PATIENCE) and cheapest > pool.light:
		return false
	if which < 3 and pool.buy_hand(which):
		reach_milestone("%s %d" % [Balance.HAND[which].name, pool.hand[which]])
	elif which >= 3 and pool.buy_wonder(which - 3):
		reach_milestone("%s %d" % [Balance.WONDERS[which - 3].name, pool.wonders[which - 3]])
	return cheapest > pool.light
