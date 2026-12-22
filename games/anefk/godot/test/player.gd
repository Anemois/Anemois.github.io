extends RefCounted
## A simulated player: buys whatever pays itself back first, saves up for upgrades and wonders that are near,
## and writes down when each milestone came. One looks in now and then, the other never leaves.

const STEP := 1.0
## saves up for an upgrade or wonder that costs less than these seconds of light
const PATIENCE := 240.0

var pool := Pool.new()
var rng := RandomNumberGenerator.new()
var time := 0.0
var always := false
## [time, what], in the order they came
var milestones: Array[Array] = []
var opened: Array[float] = [0.0, -1.0, -1.0]
## when each species was first bought
var reached: Array[float] = [-1.0, -1.0, -1.0, -1.0, -1.0, -1.0]
var tide_at := -1.0
## each place's share of the light, every quarter of an hour: [time, pool, kelp, dark]
var shares: Array[Array] = []
var by_hand := 0.0
var alone := 0.0
var waiting := 0.0


func _init(stays: bool) -> void:
	always = stays
	rng.seed = 7


## At the pool for the first 15 minutes, then 7 of every 15 until 1.5 h, then 6 of every 40.
func here() -> bool:
	if always or time < 900.0:
		return true
	if time < 5400.0:
		return fmod(time, 900.0) < 420.0
	return fmod(time, 2400.0) < 360.0


func run(until: float) -> void:
	while time < until:
		time += STEP
		var before := pool.income()
		if here():
			pool.pass_time(STEP, rng)
			play_hand(before)
			shop()
		else:
			pool.earn(before * STEP)
		watch()


func watch() -> void:
	for where: int in [1, 2]:
		if opened[where] < 0.0 and pool.is_open(where):
			opened[where] = time
			reach_milestone(Balance.PLACES[where].name + " opens")
	if tide_at < 0.0 and pool.tide_ready():
		tide_at = time
	if fmod(time, 900.0) < STEP and pool.rate() > 0.0:
		var row: Array = [time]
		for where in 3:
			row.append((pool.rate_of(where * 2) + pool.rate_of(where * 2 + 1)) / pool.rate())
		shares.append(row)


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
	alone += rate * STEP
	if time < 6.0:
		return
	var chain := 5 + 2 * pool.hand[0] + 2 * pool.wonders[0]
	var each := 1.0 / Balance.MOTE_EVERY
	if pool.wonders[2] > 0:
		chain = 5 + 2 * pool.hand[0] + 3 * pool.wonders[2]
		each += 0.5 / Balance.SPARK_EVERY
	waiting += STEP * each
	while waiting >= chain:
		waiting -= chain
		var got := pool.mote_worth(chain) * chain * (1.0 + pool.echo_share())
		pool.earn(got)
		by_hand += got
	if pool.drops > 0:
		by_hand += pool.take_drop()


func shop() -> void:
	if treat():
		return
	for tries in 40:
		var best := -1
		var best_time := INF
		for i in 6:
			if pool.known(i):
				var deal := pool.offer(i, 1)
				var payback: float = deal.price / maxf(deal.gain, 1e-9)
				# the first of its kind is always worth having
				if pool.levels[i] == 0:
					payback *= 0.2
				if payback < best_time:
					best = i
					best_time = payback
		if best < 0:
			break
		var deal := pool.buy(best, 1)
		if deal.is_empty():
			break
		var kindly: String = Balance.SPECIES[best].name
		if deal.molt:
			reach_milestone("%s molts (%d)" % [kindly, pool.levels[best]])
		elif reached[best] < 0.0:
			reached[best] = time
			reach_milestone("first " + kindly)


## Upgrades and wonders. True while saving up for one.
func treat() -> bool:
	var cheapest := INF
	var which := -1
	for i in 6:
		var known := pool.hand_known(i) if i < 3 else pool.wonder_known(i - 3)
		var price := pool.hand_price(i) if i < 3 else pool.wonder_price(i - 3)
		if known and price < cheapest:
			cheapest = price
			which = i
	if which < 0 or cheapest > maxf(pool.income() * PATIENCE, pool.light):
		return false
	if which < 3 and pool.buy_hand(which):
		reach_milestone("%s %d" % [Balance.HAND[which].name, pool.hand[which]])
	elif which >= 3 and pool.buy_wonder(which - 3):
		reach_milestone("%s %d" % [Balance.WONDERS[which - 3].name, pool.wonders[which - 3]])
	return cheapest > pool.light
