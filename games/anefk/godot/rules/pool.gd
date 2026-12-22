class_name Pool
extends RefCounted
## The whole game without any drawing: what lives in the pool, what it earns, what things cost.

const MAX := 0

var light := 0.0
## earned since the last tide (decides the depth) and earned ever: the coming prestige needs both
var tide := 0.0
var ever := 0.0
var levels: Array[int] = [0, 0, 0, 0, 0, 0]
## hatched while away: they earn, but raise neither prices nor molts
var free: Array[int] = [0, 0, 0, 0, 0, 0]
var molts: Array[int] = [0, 0, 0, 0, 0, 0]
var hand: Array[int] = [0, 0, 0]
var drops := 0
var drop_in := Balance.DROP_FIRST
var played := 0.0
var catches := 0
var best_chain := 0
## moondrops popped so far
var moondrops := 0


func earn(amount: float) -> void:
	if amount > 0.0 and is_finite(amount):
		light = minf(light + amount, 1e300)
		tide = minf(tide + amount, 1e300)
		ever = minf(ever + amount, 1e300)


# --- creatures

func count(i: int) -> int:
	return levels[i] + free[i]


func each(i: int) -> float:
	return Balance.SPECIES[i].rate * pow(Balance.SPECIES[i].molt, molts[i])


func rate_of(i: int) -> float:
	return each(i) * count(i)


func rate() -> float:
	var sum := 0.0
	for i in levels.size():
		sum += rate_of(i)
	return sum


func known(i: int) -> bool:
	return tide >= Balance.SPECIES[i].need or levels[i] > 0


func molt_due(i: int) -> bool:
	return levels[i] >= Balance.molt_level(molts[i])


## How far the species is on its way to the next molt, 0 to 1.
func molt_progress(i: int) -> float:
	var from := 0 if molts[i] == 0 else Balance.molt_level(molts[i] - 1)
	var to := Balance.molt_level(molts[i])
	return clampf(float(levels[i] - from) / (to - from), 0.0, 1.0)


## The price of the next n levels together.
func price(i: int, n: int = 1) -> float:
	var kind := Balance.SPECIES[i]
	var growth: float = kind.growth
	return kind.price * pow(growth, levels[i]) * (pow(growth, n) - 1.0) / (growth - 1.0)


## What a buy of this amount (1, 10, 100 or MAX) would be: {molt, n, price, gain}.
func offer(i: int, amount: int) -> Dictionary:
	if molt_due(i):
		return {"molt": true, "n": 1, "price": price(i) * Balance.MOLT_COST,
			"gain": rate_of(i) * (Balance.SPECIES[i].molt - 1.0)}
	var room := Balance.molt_level(molts[i]) - levels[i]
	var n := mini(amount, room)
	if amount == MAX:
		n = clampi(affordable(i), 1, room)
	return {"molt": false, "n": n, "price": price(i, n), "gain": each(i) * n}


func affordable(i: int) -> int:
	var growth: float = Balance.SPECIES[i].growth
	var first := price(i)
	var n := int(floorf(log(light * (growth - 1.0) / first + 1.0) / log(growth) + 1e-9))
	while n > 0 and price(i, n) > light:
		n -= 1
	return n


## Returns the offer that was bought, or an empty dictionary.
func buy(i: int, amount: int) -> Dictionary:
	if not known(i):
		return {}
	var deal := offer(i, amount)
	if deal.price > light:
		return {}
	light -= deal.price
	if deal.molt:
		molts[i] += 1
	else:
		levels[i] += deal.n
	return deal


# --- the hand

func reach() -> float:
	return Balance.REACH + Balance.HAND[0].step * hand[0]


func mote_worth(chain: int) -> float:
	var shine: float = 1.0 + Balance.HAND[1].step * hand[1]
	var seconds := Balance.MOTE_SECONDS * shine
	return (Balance.MOTE_BASE * shine + seconds * rate()) * (1.0 + Balance.CHAIN_BONUS * (chain - 1))


func echo_share() -> float:
	return Balance.HAND[2].step * hand[2]


func hand_price(i: int) -> float:
	var prices: Array = Balance.HAND[i].prices
	return prices[hand[i]] if hand[i] < prices.size() else INF


func hand_known(i: int) -> bool:
	return hand[i] > 0 or tide >= Balance.HAND[i].prices[0] * 0.35


func buy_hand(i: int) -> bool:
	var cost := hand_price(i)
	if cost > light or not hand_known(i):
		return false
	light -= cost
	hand[i] += 1
	return true


# --- moondrops

func drop_worth() -> float:
	return Balance.DROP_BASE + Balance.DROP_SECONDS * rate()


func take_drop() -> float:
	if drops <= 0:
		return 0.0
	drops -= 1
	moondrops += 1
	var worth := drop_worth()
	earn(worth)
	return worth


# --- depth

## 0 to 5: whole at the moment a species shows up, in between it slides (on a log scale).
func stage() -> float:
	var last := Balance.SPECIES.size() - 1
	for i in range(last, -1, -1):
		var need: float = Balance.SPECIES[i].need
		if tide >= need:
			if i == last:
				return i
			var from := log(need + 10.0)
			var to := log(Balance.SPECIES[i + 1].need + 10.0)
			return i + clampf((log(tide + 10.0) - from) / (to - from), 0.0, 0.9999)
	return 0.0


func depth() -> float:
	var s := stage()
	var i := int(s)
	if i >= Balance.SPECIES.size() - 1:
		return Balance.SPECIES[-1].depth * (1.0 + 0.12 * log(tide / Balance.SPECIES[-1].need))
	return Balance.SPECIES[i].depth * pow(Balance.SPECIES[i + 1].depth / Balance.SPECIES[i].depth, s - i)


# --- time

## Any gap between two moments, long or short, gets paid in full. Returns a report when it was long enough
## to tell about: {seconds, light, drops, hatched: [species, ...]}. The caller lets those arrive.
func pass_time(seconds: float, rng: RandomNumberGenerator) -> Dictionary:
	if not is_finite(seconds) or seconds <= 0.0:
		return {}
	var income := rate() * seconds
	earn(income)
	if seconds < Balance.AWAY_PANEL:
		played += seconds
		drop_in -= seconds
		if drop_in <= 0.0:
			drop_in = rng.randf_range(Balance.DROP_MIN, Balance.DROP_MAX)
			if drops < Balance.DROP_WAITING:
				drops += 1
		return {}
	var washed := mini(int(seconds / Balance.AWAY_DROP_EVERY), maxi(0, Balance.AWAY_DROPS - drops))
	drops += washed
	var hatched: Array[int] = []
	var owned: Array[int] = []
	for i in levels.size():
		if levels[i] > 0:
			owned.append(i)
	if owned:
		for n in mini(int(seconds / Balance.AWAY_HATCH_EVERY), Balance.AWAY_HATCHES):
			var kind := owned[rng.randi() % owned.size()]
			free[kind] += 1
			hatched.append(kind)
	return {"seconds": seconds, "light": income, "drops": washed, "hatched": hatched}
