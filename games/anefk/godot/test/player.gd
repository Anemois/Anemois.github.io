extends RefCounted
## A simulated player: plays by hand for the first quarter of an hour, then looks in now and then.
## They buy whatever pays itself back first.

const STEP := 1.0

var pool := Pool.new()
var rng := RandomNumberGenerator.new()
var time := 0.0
## when each species was first bought
var reached: Array[float] = [-1.0, -1.0, -1.0, -1.0, -1.0, -1.0]
## share of the light the first two species give, by time
var shares: Dictionary = {}
var by_hand := 0.0
var alone := 0.0
var waiting := 0.0


func _init() -> void:
	rng.seed = 7


## At the pool for the first 15 minutes, then 7 of every 15 until 1.5 h, then 6 of every 40.
func here() -> bool:
	if time < 900.0:
		return true
	if time < 5400.0:
		return fmod(time, 900.0) < 420.0
	return fmod(time, 2400.0) < 360.0


func run(until: float) -> void:
	while time < until:
		var step := STEP if time < 7200.0 or here() else 5.0
		time += step
		var before := pool.rate()
		if here():
			pool.pass_time(step, rng)
			play_hand(before, step)
			shop()
		else:
			pool.earn(before * step)
		if fmod(time, 3600.0) < step and pool.rate() > 0.0:
			shares[int(time / 3600.0)] = (pool.rate_of(0) + pool.rate_of(1)) / pool.rate()


func play_hand(rate: float, step: float) -> void:
	alone += rate * step
	waiting += step / Balance.MOTE_EVERY
	var chain := 5 + 2 * pool.hand[0]
	if time < 6.0:
		return
	while waiting >= chain:
		waiting -= chain
		var got := pool.mote_worth(chain) * chain * (1.0 + pool.echo_share())
		pool.earn(got)
		by_hand += got
	if pool.drops > 0:
		by_hand += pool.take_drop()


func shop() -> void:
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
		if best < 0 or pool.buy(best, 1).is_empty():
			break
		if reached[best] < 0.0:
			reached[best] = time
	for i in 3:
		if pool.hand_price(i) < pool.light * 0.5:
			pool.buy_hand(i)
