class_name Pool
extends RefCounted
## The whole game without any drawing: what lives in the pool, what it earns, what things cost.

const MAX := 0

var light := 0.0
## earned since the last tide (decides the depth, the moon and the pearls) and earned ever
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
## golden light touched so far, and the same for each place
var moondrops := 0
var golds: Array[int] = [0, 0, 0]
## what the pieces of the one that plays right now are worth together, and what is still in them
var gold := 0.0
var gold_rest := 0.0
## golden catches the lantern holds, and those made so far
var charges := 0
## heard once that saving for a molt is worth it
var nudged := 0
var goldens := 0

## tides that have gone out, pearls found in all of them, and the buds they grew into
var tides := 0
var pearls := 0
var planted: Array[String] = []
## the water is out: pearls can be planted, nothing else happens
var low := false
## how long this tide has lasted, and the molts of the one before it
var tide_time := 0.0
var shells: Array[int] = [0, 0, 0, 0, 0, 0]
## Afterglow: seconds left. Buoy: motes in it.
var shine := 0.0
var buoy := 0.0
## Undertow: the motes the Frills were fed with in this tide
var reeled := 0.0
## Open floor: 1 in a tide that began with it. The current then carries small ones up into the Pool.
var rising := 0
## Budding: seconds to the next split, and how many there were in this tide
var bud_in := Balance.BUD_FIRST
var splits := 0
## how many hatched in the last one
var split_of := 1
## Swarm: the species in season or -1, seconds until that changes, and how many seasons there were
var season := -1
var season_in := Balance.SEASON_FIRST
var seasons := 0
## The Guest: seconds until it comes by. It waits for someone to be there, and pays nothing by itself.
var guest_in := Balance.GUEST_FIRST

## what lies in the water of each place since somebody was away, waiting for an answer
var clutches: Array[Clutch] = [Clutch.new(0), Clutch.new(1), Clutch.new(2)]
## the young that hatched from them in this tide, for each species: they swim where they hatched
var broods: Array[int] = [0, 0, 0, 0, 0, 0]

## how the Pool wakes (rules/stirs.gd): how often each thing came up and how often a hand answered it, the one that is
## there now or -1, and the one before it
var woke: Array[int] = [0, 0, 0, 0, 0]
var tended: Array[int] = [0, 0, 0, 0, 0]
var stir := -1
var last_stir := -1
## seconds until a known one comes again, since the last one left, and since anything was new
var stir_in := 0.0
var rested := 60.0
var quiet := 0.0
var news := 0
## who has ever led the Pool, and how full each anemone is, 0 to 1
var led: Array[int] = [0, 0]
var fed: Array[float] = [0.0, 0.0, 0.0]
## the one that somebody called by the answer to a clutch, or -1
var stir_called := -1

## who comes by in the Kelp and the Dark (rules/visits.gd), five in each and five strays: how near each one is, how often it came in this tide, how
## often a hand answered it, and what it wore when it left something behind (0: nothing yet)
var nears: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var visits: Array[int] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
var greets: Array[int] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
var traces: Array[int] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
## the young that will come along with the next visit of theirs, for each place
var bounty: Array[int] = [0, 0, 0]
## the one that is here now or -1, seconds since the last one left, and until one comes after an absence (-INF: nobody hurries)
var visit := -1
var visit_rest := 60.0
var visit_soon := -INF

## who has moved into the hollow of each place (rules/company.gd) or -1, and the seconds until they have settled
var lodgers: Array[int] = [-1, -1, -1]
var settling: Array[float] = [0.0, 0.0, 0.0]
## the water somebody wants (Company.Mood) or -1. Whoever belongs to it and can't move yet follows by themselves
var wanted := -1
## how full each bell is, 1 when it is, the light in it, and the seconds until one may open (rules/company/bells.gd)
var bells: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var nectar: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var bell_rest := 0.0
## how fat each Frill is, how near the next egg, and how many were laid in this tide (rules/company/feast.gd)
var bellies: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0]
var egg := 0.0
var eggs := 0
## who came out of those that nobody has seen yet
var laid: Array[int] = []
## seconds until the next hunt, and how many wait to begin (rules/company/hunt.gd)
var hunt_in := 30.0
var hunts := 0
## the bells and Frills that a catch has touched, and the hunts that were caught
var rung := 0
var hunted := 0

## who leads, worked out anew when a level or molt has changed: a strength for each species, and for each place
## what its water gives
var leads: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var waters: Array[float] = [1.0, 1.0, 1.0]
var weighed_levels: Array[int] = []
var weighed_molts: Array[int] = []


func earn(amount: float) -> void:
	if amount > 0.0 and is_finite(amount):
		light = minf(light + amount, 1e300)
		tide = minf(tide + amount, 1e300)
		ever = minf(ever + amount, 1e300)


# --- creatures

func count(i: int) -> int:
	return levels[i] + free[i] + carried(i)


## Open floor: how many of a species the current has carried up into the Pool. More for every Jelly that hatches.
func carried(i: int) -> int:
	return rising * (Balance.CARRIED_FIRST[i] + int(Balance.CARRIED_EACH[i] * levels[2]))


## How far a species has grown, for its price, its molts and who leads: what the current carried up counts as if it had been hatched.
func grown(i: int) -> int:
	return levels[i] + carried(i)


## Budding: the kind there is most of comes in litters. This many more with the next one that hatches, for so many there.
func litter(i: int, there: int) -> int:
	@warning_ignore("integer_division")
	return there / Balance.LITTER[i] if has("budding") and i == swarming() else 0


## The kind there is most of, or -1 in an empty pool.
func swarming() -> int:
	var found := -1
	var most := 0
	for i in levels.size():
		if count(i) > most:
			most = count(i)
			found = i
	return found


## The species from furthest down that lives here, or -1.
func newest() -> int:
	for i in range(levels.size() - 1, -1, -1):
		if count(i) > 0:
			return i
	return -1


## How many come along for free when so many hatch.
func litters(i: int, n: int) -> int:
	var more := 0
	if has("budding") and i == swarming():
		@warning_ignore("integer_division")
		for one in n:
			more += (count(i) + one + more) / Balance.LITTER[i]
	return more


func each(i: int) -> float:
	var small := mini(molts[i], Balance.MOLT_LEVELS.size())
	return Balance.SPECIES[i].rate * pow(Balance.SPECIES[i].molt, small) * pow(Balance.SPECIES[i].grand, maxi(0, molts[i] - Balance.MOLT_LEVELS.size())) * pull() * (Balance.SHELL_GAIN if in_shell(i) else 1.0) * arm_gain(i)


## What the first buds do to the light of single species.
func arm_gain(i: int) -> float:
	if i == Balance.HUNGRY_KIND and has("undertow"):
		return Balance.HUNGRY
	return Balance.JELLY_GAIN if rising and i == 2 else 1.0


## Undertow: how many times cheaper the Frills are after all the motes the hand has caught in this tide.
func feast() -> float:
	return 1.0 + (Balance.FED_GAIN - 1.0) * reeled / (reeled + Balance.FED_HALF) if has("undertow") else 1.0


## Wears the shell of its last tide.
func in_shell(i: int) -> bool:
	return shells[i] > 0 and has("shells")


## How many molts one can see on it.
func worn(i: int) -> int:
	return molts[i] + int(in_shell(i))


## What the next molt multiplies by.
func molt_gain(i: int) -> float:
	return Balance.molt_gain(i, molts[i])


## What a species gives on an ordinary day.
func rate_of(i: int) -> float:
	return each(i) * count(i) * water(place_of(i))


## What it gives right now, in its season or in the afterglow of a catch. even: seasons spread over all the
## time, for being away.
func now_of(i: int, even := false) -> float:
	return rate_of(i) * today(i, even)


func today(i: int, even: bool) -> float:
	return season_gain(i, even) * (Balance.SHINE_GAIN if shine > 0.0 else 1.0)


## What the creatures give together. A catch is measured in seconds of this.
func rate(even := false) -> float:
	var sum := 0.0
	for i in levels.size():
		if count(i):
			sum += now_of(i, even)
	return sum


## The same with what the bells in the Pool gather.
func steady() -> float:
	return rate() * (1.0 + bell_share())


func bell_share() -> float:
	return 0.0 if Bells.wait(self) else Bells.share(self)


## What comes in by itself: the creatures, the bells, and the shoal's catch.
func income() -> float:
	return steady() + shoal_income()


func shoal_income() -> float:
	return rate() * shoal_share()


func shoal_share() -> float:
	return Balance.SHOAL_SHARE[wonders[1]] * (Balance.LOOSE_SHOAL if has("loose") else 1.0)


func known(i: int) -> bool:
	return tide >= Balance.SPECIES[i].need or levels[i] > 0


func molt_due(i: int) -> bool:
	return grown(i) >= Balance.molt_level(molts[i])


## How much of the light for its molt is there, from a little to 1: how tight its skin looks. 0 while no molt is due.
func ripe(i: int) -> float:
	if count(i) == 0 or not molt_due(i):
		return 0.0
	return 0.12 + 0.88 * clampf(light / offer(i, 1).price, 0.0, 1.0)


## The seconds until there is light for this price, if nothing else is bought and the hand rests.
func wait_for(cost: float) -> float:
	return maxf(0.0, cost - light) / maxf(income(), 1e-9)


## What a molt that is due competes with. {wait: seconds until there is light for it, back: seconds until it has paid itself back,
## other: the creature that pays itself back first or -1, other_back: after how many seconds}. While that is less than the
## wait, buying the other one first brings the molt sooner.
func weigh_molt(i: int) -> Dictionary:
	var found := {"wait": wait_for(offer(i, 1).price), "back": pays_back(i), "other": -1, "other_back": INF}
	for kind in levels.size():
		if kind != i and known(kind):
			var back := pays_back(kind)
			if back < found.other_back:
				found.other = kind
				found.other_back = back
	return found


## The seconds after which the next buy of a species has paid for itself, with all it does to who leads.
func pays_back(i: int) -> float:
	var seen := outlook(i, 1)
	var more: float = seen.steady + seen.rate * shoal_share()
	return offer(i, 1).price / more if more > 0.0 else INF


## The species in this place whose molt somebody is saving for: it is due, and a good part of its light is there. Or -1.
func saving_for(where: int) -> int:
	for kind in kinds_in(where):
		if molt_due(kind) and light >= Balance.MOLT_SAVED * offer(kind, 1).price:
			return kind
	return -1


## How far the species is on its way to the next molt, 0 to 1.
func molt_progress(i: int) -> float:
	var from := 0 if molts[i] == 0 else Balance.molt_level(molts[i] - 1)
	var to := Balance.molt_level(molts[i])
	return clampf(float(grown(i) - from) / (to - from), 0.0, 1.0)


## The price of the next n levels together.
func price(i: int, n: int = 1) -> float:
	var kind := Balance.SPECIES[i]
	var growth: float = kind.growth
	var sale := Balance.SEASON_PRICE if season == i else 1.0
	if i == Balance.FED_KIND:
		sale /= feast()
	return kind.price * sale * pow(growth, grown(i)) * (pow(growth, n) - 1.0) / (growth - 1.0)


## What a buy of this amount (1, 10, 100 or MAX) would be: {molt, n, price, gain}, for a molt also times: what it multiplies by,
## otherwise also more: how many come along for free. The gain is what comes in by itself, with what the bells gather, but without
## what the buy does to who leads: see outlook(). What it does for the hand is in CompanyWords.buys().
func offer(i: int, amount: int) -> Dictionary:
	if molt_due(i):
		return {"molt": true, "n": 1, "price": price(i) * Balance.molt_cost(i, molts[i]),
			"gain": rate_of(i) * (molt_gain(i) - 1.0) * (1.0 + bell_share()), "times": molt_gain(i)}
	var room := Balance.molt_level(molts[i]) - grown(i)
	var n := mini(amount, room)
	if amount == MAX:
		n = clampi(affordable(i), 1, room)
	var more := litters(i, n)
	var together := bell_share()
	var gain := each(i) * (n + more) * water(place_of(i))
	if rising and i == 2:
		# with it the current carries more up into the Pool
		for small in kinds_in(0):
			var now := carried(small)
			levels[i] += n
			gain += each(small) * (carried(small) - now) * water(0)
			levels[i] -= n
	levels[i] += n
	free[i] += more
	var then := bell_share()
	levels[i] -= n
	free[i] -= more
	gain *= 1.0 + then
	if then != together:
		for kind in levels.size():
			gain += rate_of(kind) * (then - together)
	return {"molt": false, "n": n, "price": price(i, n), "gain": gain, "more": more}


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
	var where := place_of(i)
	var led := leader(where)
	if deal.molt:
		molts[i] += 1
	else:
		levels[i] += deal.n
		free[i] += deal.more
	if leader(where) != led:
		Visits.turned(self, where)
	return deal


# --- who leads

## Compares what was spent on both species of every place.
func weigh() -> void:
	if weighed_levels == levels and weighed_molts == molts:
		return
	weighed_levels = levels.duplicate()
	weighed_molts = molts.duplicate()
	var gain := 1.0
	for where in Balance.PLACES.size():
		var most := 0.0
		for kind in kinds_in(where):
			leads[kind] = Lead.grip(share_of(kind)) if molts[kind] else 0.0
			most = maxf(most, leads[kind] * Lead.skill(molts[kind]))
		# what the plankton becomes sinks: a lead works in the places below too
		gain *= 1.0 + Balance.LEAD_GAIN * most
		waters[where] = gain


## A species' share of the light that was spent in its place.
func share_of(kind: int) -> float:
	var own := Lead.spent(kind, grown(kind), molts[kind])
	var other := kind + 1 if kind % Balance.PER_PLACE == 0 else kind - 1
	return own / maxf(own + Lead.spent(other, grown(other), molts[other]), 1e-9)


## How firmly it leads its place, 0 to 1.
func lead(kind: int) -> float:
	weigh()
	return leads[kind]


## Who leads a place clearly enough to be named, or -1.
func leader(where: int) -> int:
	for kind in kinds_in(where):
		if lead(kind) >= 0.3:
			return kind
	return -1


## What the leads make of the light in a place, creatures and catches alike.
func water(where: int) -> float:
	weigh()
	return waters[where]


## The verb of a species at this depth, 0 to 1: its own place's and those from above.
func verb(kind: int, where: int) -> float:
	return lead(kind) if Company.at(self, kind) <= where else 0.0


## How many plain motes one of a typical catch stands for in this water.
func typical(where: int) -> float:
	var sum := 1.0
	for kind in levels.size():
		sum *= 1.0 + (Balance.LEAD_CATCH[kind] - 1.0) * verb(kind, where)
	return sum


## Asks something of the pool as it would be after a buy.
func with(i: int, amount: int, ask: Callable) -> Variant:
	var deal := offer(i, amount)
	var had := levels[i]
	var had_free := free[i]
	var worn_before := molts[i]
	if deal.molt:
		molts[i] += 1
	else:
		levels[i] += deal.n
		free[i] += deal.more
	var found: Variant = ask.call()
	levels[i] = had
	free[i] = had_free
	molts[i] = worn_before
	return found


## What a buy would do to everything: {rate and steady (the change of them), share (of the first species), leader}.
func outlook(i: int, amount: int) -> Dictionary:
	var where := place_of(i)
	var before := rate()
	var steadily := steady()
	return with(i, amount, func() -> Dictionary:
		return {"rate": rate() - before, "steady": steady() - steadily, "share": share_of(where * Balance.PER_PLACE), "leader": leader(where)})


# --- the hand

func reach() -> float:
	return Balance.REACH + Balance.HAND[0].step * hand[0]


func mote_worth(chain: float) -> float:
	var bright: float = 1.0 + Balance.HAND[1].step * hand[1]
	var seconds := Balance.MOTE_SECONDS * bright
	return (Balance.MOTE_BASE * bright * pull() + seconds * rate()) * (1.0 + Balance.CHAIN_BONUS * (chain - 1))


## What a catch pays. weight: its motes, the precious ones counted as many as they are worth.
func catch_worth(weight: float, where: int) -> float:
	var plain := weight / typical(where)
	return plain * mote_worth(maxf(plain, 1.0))


## A catch was made, worth so many plain motes: with the Undertow it feeds the Frills.
func feed(motes: float) -> void:
	if has("undertow"):
		reeled += motes


## A catch was made: with the Afterglow all creatures shine for a while.
func glow_on(chain: float) -> void:
	if has("afterglow"):
		shine = maxf(shine, minf(chain * Balance.SHINE_EACH, Balance.SHINE_MOST))


## Empties the buoy. Returns how many motes were in it.
func take_buoy() -> int:
	var caught := int(buoy)
	buoy -= caught
	return caught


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


# --- golden light

func drop_worth() -> float:
	return (Balance.DROP_BASE * pull() + Balance.DROP_SECONDS * rate()) * (1.0 + Balance.GOLD_SHINE * hand[1])


## Touches golden light: pays the first part, and what is left waits in its pieces. The lantern turns golden.
func take_drop() -> float:
	if drops <= 0:
		return 0.0
	end_gold(0.0)
	drops -= 1
	moondrops += 1
	golds[place] += 1
	charges = mini(charges + 1, Balance.GOLDEN_MOST)
	var worth := drop_worth()
	gold = worth * (1.0 - Balance.GOLD_TOUCH)
	gold_rest = gold
	earn(worth - gold)
	return worth - gold


## A piece of it was caught: this share of all of them.
func take_gold(share: float) -> float:
	var worth := minf(gold * share, gold_rest)
	gold_rest -= worth
	earn(worth)
	return worth


## It is over. all: every piece was caught.
func end_gold(all: float) -> float:
	var worth := gold_rest * Balance.GOLD_SUNK + gold * Balance.GOLD_ALL * all
	gold = 0.0
	gold_rest = 0.0
	earn(worth)
	return worth


## Would letting go now make this a golden catch?
func golden(chain: float, held_for: float) -> bool:
	return charges > 0 and chain >= Balance.GOLDEN_CHAIN and held_for >= Balance.GOLDEN_HOLD


## Spends the charge. Returns how many times the catch pays.
func spend_golden() -> float:
	charges -= 1
	goldens += 1
	return Balance.GOLDEN_WORTH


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


## The level of a wonder where the player is: at home, or anywhere once they are loose.
func wonder_here(i: int) -> int:
	return wonders[i] if place == i or has("loose") else 0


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


# --- the tide

## The light at which this tide's moon is full.
func tide_need() -> float:
	if tides == 0:
		return Balance.TIDE_NEED
	return Balance.TIDE_NEED * Balance.TIDE_AGAIN * pow(Balance.TIDE_GROWTH, pow(tides, Balance.TIDE_BEND)) * (Balance.TIDE_SECOND if tides == 1 else 1.0)


func tide_ready() -> bool:
	return not low and tide >= tide_need()


## Nobody hears of the moon before the Dark has opened once.
func moon_known() -> bool:
	return tides > 0 or is_open(2)


## How full the moon is, 0 to 1, on a log scale like the way to the next place.
func moon() -> float:
	var from := log(Balance.SPECIES[2 if tides else 4].need / 10.0 + 1.0)
	return clampf((log(tide / 10.0 + 1.0) - from) / (log(tide_need() / 10.0 + 1.0) - from), 0.0, 1.0)


## What the tide would leave if it went out now.
func pearls_now() -> int:
	return int(Balance.PEARLS * pow(tide / tide_need(), Balance.PEARL_POWER) + 1e-6) if tide_ready() else 0


## The light at which it would leave this many.
func light_for(amount: int) -> float:
	return tide_need() * maxf(1.0, pow(amount / Balance.PEARLS, 1.0 / Balance.PEARL_POWER))


## The water goes out and takes everything but the pearls and the reef. Returns {pearls, seconds, light}.
func go_out() -> Dictionary:
	if not tide_ready():
		return {}
	# what still lies in the water goes out as light, in time to count for the pearls
	for where in clutches.size():
		catch_clutch(where)
	earn(Bells.held(self) + Feast.held(self))
	var report := {"pearls": pearls_now(), "seconds": tide_time, "light": tide}
	pearls += report.pearls
	tides += 1
	shells = molts.duplicate()
	light = 0.0
	tide = 0.0
	tide_time = 0.0
	for list: Array in [levels, free, molts, hand, wonders, broods, visits, greets, traces, bounty]:
		list.fill(0)
	fed.fill(0.0)
	nears.fill(0.0)
	visit = -1
	visit_soon = -INF
	stir_called = -1
	lodgers.fill(-1)
	wanted = -1
	settling.fill(0.0)
	Bells.empty(self)
	bellies.fill(0.0)
	laid.clear()
	egg = 0.0
	eggs = 0
	hunts = 0
	reeled = 0.0
	rising = 0
	stir = -1
	place = 0
	drops = 0
	charges = 0
	gold = 0.0
	gold_rest = 0.0
	low = true
	return report


## The water comes back, with whatever the reef has changed.
func come_in() -> void:
	if not low:
		return
	low = false
	drop_in = Balance.DROP_FIRST
	shine = 0.0
	buoy = 0.0
	bud_in = Balance.BUD_FIRST
	splits = 0
	season = -1
	season_in = Balance.SEASON_FIRST
	seasons = 0
	guest_in = Balance.GUEST_FIRST
	quiet = 0.0
	stir_in = Stirs.AGAIN_MIN
	free[0] = Balance.RETURNING
	if has("undertow"):
		free[Balance.FED_KIND] = Balance.RETURNING
	if has("openfloor"):
		levels[2] = 1
		free[2] = Balance.OPEN_JELLIES
		rising = 1
		visited[1] = 1


# --- the reef

func has(id: String) -> bool:
	return planted.has(id)


## Pearls that aren't planted.
func spare() -> int:
	var left := pearls
	for id in planted:
		left -= Reef.find(id).cost
	return left


## Everything the pool gives is multiplied by this.
func pull() -> float:
	return (Balance.MOONPULL if has("moonpull") else 1.0) * (1.0 + Balance.PEARL_SHARE * spare()) if pearls else 1.0


func can_plant(id: String) -> bool:
	var node := Reef.find(id)
	if node.is_empty() or has(id) or node.cost > spare():
		return false
	return node.arm == Reef.CENTRE or has(Reef.parent(id))


func can_uproot(id: String) -> bool:
	return has(id) and not Reef.children(id).any(has)


## Pearls go in and out for free, but only while the water is out.
func plant(id: String) -> bool:
	if not low or not can_plant(id):
		return false
	planted.append(id)
	return true


func uproot(id: String) -> bool:
	if not low or not can_uproot(id):
		return false
	planted.erase(id)
	return true


# --- the Guest

func guest_due() -> bool:
	return has("guest") and guest_in <= 0.0


func guest_left() -> void:
	guest_in = Balance.GUEST_EVERY


## One of its lamps was woken.
func take_lamp() -> float:
	var worth := rate() * Balance.GUEST_WORTH
	earn(worth)
	return worth


# --- seasons

func season_gain(i: int, even: bool) -> float:
	if not has("swarm"):
		return 1.0
	if even:
		var share := Balance.SEASON_LONG / (Balance.SEASON_LONG + Balance.SEASON_WAIT)
		return 1.0 + (Balance.SEASON_GAIN - 1.0) * share * 0.5 * (int(i == swarming()) + int(i == newest()))
	return Balance.SEASON_GAIN if season == i else 1.0


func turn_season() -> void:
	if season >= 0 or swarming() < 0:
		season = -1
		season_in = Balance.SEASON_WAIT
		return
	# the kind there is most of and the newest one take turns
	season = swarming() if seasons % 2 == 0 else newest()
	season_in = Balance.SEASON_LONG
	seasons += 1


# --- the clutch

## Nobody was here for so long: the leader of the place in view lays a clutch, or adds to the one that lies there.
## That one stays its first layer's, whoever leads by now, so nothing in it is lost.
func lay(seconds: float) -> void:
	var clutch := clutches[place]
	if low or not kinds_in(place).any(func(kind: int) -> bool: return count(kind) > 0):
		return
	if clutch.is_empty():
		clutch.kind = leader(place)
	clutch.grow(seconds, rate(true))


## Whose young these are: the layer's, or a mix of all who live there.
func layers(where: int) -> Array[int]:
	var kind := clutches[where].kind
	var some: Array[int] = []
	some.assign(kinds_in(where).filter(func(one: int) -> bool: return one == kind or kind < 0 and count(one) > 0))
	return some


## The young of a clutch, one by one.
func brood(where: int) -> Array[int]:
	var some := layers(where)
	var found: Array[int] = []
	if some:
		for n in clutches[where].young():
			found.append(some[n % some.size()])
	return found


## Takes the light of a clutch.
func catch_clutch(where: int) -> float:
	if clutches[where].is_empty():
		return 0.0
	var worth := clutches[where].light
	var near := Visits.would(self, where, false) if where else 0.0
	clutches[where] = Clutch.new(where)
	earn(worth)
	if where:
		Visits.answer(self, where, false, 0, near)
	else:
		Stirs.answer(self, false)
	return worth


## Lets it hatch. Returns the young.
func hatch_clutch(where: int) -> Array[int]:
	var young := brood(where)
	if young:
		for kind in young:
			broods[kind] += 1
		var near := Visits.would(self, where, true) if where else 0.0
		clutches[where] = Clutch.new(where)
		if where:
			Visits.answer(self, where, true, young.size(), near)
		else:
			Stirs.answer(self, true)
	return young


# --- time

## Pays every second of a gap, whatever happens in it. even: spreads the seasons, for long gaps. Returns the
## species that split.
func flow(seconds: float, rng: RandomNumberGenerator, even := false) -> Array[int]:
	var split: Array[int] = []
	if low:
		return split
	tide_time += seconds
	Stirs.feed(self, seconds)
	var left := seconds
	while left > 0.0:
		if wanted >= 0:
			Company.arrange(self)
		# up to the next moment at which the income changes
		var step := left
		if shine > 0.0:
			step = minf(step, shine)
		if has("budding"):
			step = minf(step, bud_in)
		if has("swarm") and not even:
			step = minf(step, season_in)
		step = minf(step, Company.next_change(self, even))
		var now := rate(even)
		earn(now * (1.0 + shoal_share()) * step)
		left -= step
		Company.pass_by(self, step, even, now)
		shine = maxf(0.0, shine - step)
		guest_in = maxf(0.0, guest_in - step)
		if has("buoy"):
			buoy = minf(buoy + step / Balance.BUOY_EVERY, Balance.BUOY_MOST)
		if has("budding"):
			bud_in -= step
			if bud_in <= 1e-6:
				splits += 1
				bud_in = Balance.BUD_EVERY * (1.0 + Balance.BUD_SLOWER * splits)
				var kind := swarming()
				if kind >= 0:
					split.append(kind)
					split_of = 1 + litter(kind, count(kind))
					free[kind] += split_of
		if has("swarm") and not even:
			season_in -= step
			if season_in <= 1e-6:
				turn_season()
	return split


## Any gap between two moments, long or short, gets paid in full; a long one leaves a clutch on top. Returns {split: [species, ...]}, and when it
## was long enough to tell about also {seconds, light, shoal (its part of the light), drops,
## hatched: [species, ...]}. The caller lets those arrive.
func pass_time(seconds: float, rng: RandomNumberGenerator) -> Dictionary:
	if not is_finite(seconds) or seconds <= 0.0 or low:
		return {}
	var before := light
	var away := seconds >= Balance.AWAY_LONG
	var split := flow(seconds, rng, away)
	if not away:
		played += seconds
		Stirs.wait(self, seconds)
		Visits.wait(self, seconds)
		drop_in -= seconds
		if drop_in <= 0.0:
			drop_in = rng.randf_range(Balance.DROP_MIN, Balance.DROP_MAX)
			if drops < Balance.DROP_WAITING:
				drops += 1
		return {"split": split} if split else {}
	var earned := light - before
	var share := shoal_share()
	lay(seconds)
	Visits.away(self, seconds)
	Stirs.away(self, seconds)
	var washed := mini(int(seconds / Balance.AWAY_DROP_EVERY), maxi(0, Balance.AWAY_DROPS - drops))
	drops += washed
	var hatched: Array[int] = split
	hatched.append_array(laid)
	laid.clear()
	var owned: Array[int] = []
	for i in levels.size():
		if levels[i] > 0:
			owned.append(i)
	if owned:
		for n in mini(int(seconds / Balance.AWAY_HATCH_EVERY), Balance.AWAY_HATCHES):
			var kind := owned[rng.randi() % owned.size()]
			free[kind] += 1
			hatched.append(kind)
	return {"seconds": seconds, "light": earned, "shoal": earned * share / (1.0 + share), "drops": washed, "hatched": hatched}
