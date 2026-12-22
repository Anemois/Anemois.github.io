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
var wonders: Array[int] = [0, 0, 0]
## the depth the player looks at, and the ones they have been to
var place := 0
var visited: Array[int] = [1, 0, 0]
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
	var small := mini(molts[i], Balance.MOLT_LEVELS.size())
	return Balance.SPECIES[i].rate * pow(Balance.SPECIES[i].molt, small) * pow(Balance.SPECIES[i].grand, molts[i] - small)


## What the next molt multiplies by.
func molt_gain(i: int) -> float:
	return Balance.molt_gain(i, molts[i])


func rate_of(i: int) -> float:
	return each(i) * count(i)


## What the creatures give together. A catch is measured in seconds of this.
func rate() -> float:
	var sum := 0.0
	for i in levels.size():
		sum += rate_of(i)
	return sum


## What comes in by itself: the creatures, and the shoal's catch.
func income() -> float:
	return rate() + shoal_income()


func shoal_income() -> float:
	return rate() * Balance.SHOAL_SHARE[wonders[1]]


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
			"gain": rate_of(i) * (molt_gain(i) - 1.0)}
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


# --- wonders

func wonder_price(i: int) -> float:
	var prices: Array = Balance.WONDERS[i].prices
	return prices[wonders[i]] if wonders[i] < prices.size() else INF


func wonder_known(i: int) -> bool:
	return wonders[i] > 0 or (is_open(i) and tide >= Balance.WONDERS[i].prices[0] * 0.3)


func buy_wonder(i: int) -> bool:
	var cost := wonder_price(i)
	if cost > light or not wonder_known(i):
		return false
	light -= cost
	wonders[i] += 1
	return true


# --- depth

static func place_of(kind: int) -> int:
	@warning_ignore("integer_division")
	return kind / Balance.PER_PLACE


static func kinds_in(where: int) -> Array[int]:
	var first := where * Balance.PER_PLACE
	return [first, first + 1]


func is_open(where: int) -> bool:
	return kinds_in(where).any(known)


## How far a place is on its way to opening, 0 to 1: on a log scale, from the opening of the one above it.
func opening(where: int) -> float:
	if is_open(where):
		return 1.0
	var from := log(Balance.SPECIES[(where - 1) * Balance.PER_PLACE].need / 10.0 + 1.0)
	var to := log(Balance.SPECIES[where * Balance.PER_PLACE].need / 10.0 + 1.0)
	return clampf((log(tide / 10.0 + 1.0) - from) / (to - from), 0.0, 0.999)


## Is there something to buy in this place right now? 0: no, 1: a creature, 2: a molt or a wonder.
func calls(where: int) -> int:
	if not is_open(where):
		return 0
	if wonder_known(where) and wonder_price(where) <= light:
		return 2
	var found := 0
	for kind in kinds_in(where):
		if known(kind) and offer(kind, 1).price <= light:
			found = maxi(found, 2 if molt_due(kind) or levels[kind] == 0 else 1)
	return found


## The next species that hasn't shown up, or -1.
func next_kind() -> int:
	for i in levels.size():
		if not known(i):
			return i
	return -1


## 0 to 1: from the last species that showed up to the next one.
func way() -> float:
	var next := next_kind()
	if next < 1:
		return 1.0
	var from := log(Balance.SPECIES[next - 1].need + 10.0)
	return clampf((log(tide + 10.0) - from) / (log(Balance.SPECIES[next].need + 10.0) - from), 0.0, 0.9999)


## How many metres down the pool's light reaches.
func depth() -> float:
	var next := next_kind()
	if next < 1:
		var last := Balance.SPECIES[-1]
		return last.depth * (1.0 + 0.12 * log(maxf(1.0, tide / last.need)))
	var from: float = Balance.SPECIES[next - 1].depth
	return from * pow(Balance.SPECIES[next].depth / from, way())


## Has this tide earned enough to go out? Nothing in the game asks yet: prestige comes later.
func tide_ready() -> bool:
	return tide >= Balance.TIDE_NEED


# --- time

## Any gap between two moments, long or short, gets paid in full. Returns a report when it was long enough
## to tell about: {seconds, light, shoal (its part of the light), drops,
## hatched: [species, ...]}. The caller lets those arrive.
func pass_time(seconds: float, rng: RandomNumberGenerator) -> Dictionary:
	if not is_finite(seconds) or seconds <= 0.0:
		return {}
	var earned := income() * seconds
	var brought := shoal_income() * seconds
	earn(earned)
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
	return {"seconds": seconds, "light": earned, "shoal": brought, "drops": washed, "hatched": hatched}
