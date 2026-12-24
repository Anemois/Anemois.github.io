extends RefCounted
## Whole games of the bot that meet ships, lose on purpose or rise: are these real choices? For choices.gd and the tests.

const Bot := preload("res://demo.gd")
const Games := preload("res://test/games.gd")
## Bots of other tastes play each ship too, so that a bit of luck decides nothing.
const TASTES := 3


## Everything the harbour owns, in gold: what was free counts at its price, what was cheap as well.
static func worth(battle: Battle) -> float:
	var sum := float(battle.gold)
	var count := {}
	for tower in battle.towers:
		var many: int = count.get(tower.kind, 0)
		count[tower.kind] = many + 1
		sum += Tuning.TOWERS[tower.kind].cost * (1.0 + Tuning.DEARER * many)
		for i in tower.level:
			sum += Tuning.TOWERS[tower.kind].paths[tower.path].levels[i].cost
	return sum


## Plays until the harbour enters a wave. at_ships is asked when ships come in, and takes one or none.
static func play_to(battle: Battle, wave: int, at_ships := Callable()) -> Dictionary:
	var result := {"losses": 0, "minutes": 0.0}
	var began := battle.time
	var steps := 0
	var planned := battle.wave
	while battle.wave < wave and steps < 60 * 60 * 40:
		if at_ships.is_valid() and not battle.ships.is_empty():
			at_ships.call(battle)
			battle.ships.clear()
		if steps % 90 == 0:
			Bot.shop(battle)
		battle.step()
		steps += 1
		for event in battle.events:
			if event[0] == "lost":
				result.losses += 1
				planned = 0
				Bot.plan(battle, 0)
		battle.events.clear()
		if planned != battle.wave and battle.phase == Battle.Phase.FIGHT and battle.moves_for() == 1:
			planned = battle.wave
			Bot.plan(battle)
	result.minutes = (battle.time - began) / 60.0
	return result


# ---------------------------------------------------------------- ships

## "Best" is the ship with which the harbour gains the most gold a minute until its course is over.
## Gives for each ship [gold a minute, losses], as the mean of a few bots.
static func try_ships(save: String, taste: int, tastes := TASTES) -> Array:
	var found := []
	for which in Courses.OFFERS:
		var sum := 0.0
		var losses := 0.0
		for i in tastes:
			Bot.taste = taste + i * 7
			var battle := Battle.new()
			Save.unpack(save, battle)
			var before := worth(battle)
			Courses.take(battle, which)
			Bot.prepare(battle)
			var last: int = battle.course.last
			var game := play_to(battle, last + 1)
			sum += (worth(battle) - before) / game.minutes / tastes
			losses += game.losses / float(tastes)
		found.append([sum, losses])
	Bot.taste = taste
	return found


## The lazy line: what a ship says it pays, in gold, and nothing else.
static func paid(battle: Battle, offer: Dictionary) -> float:
	var info: Dictionary = Courses.LIST[offer.course]
	var sum: float = (info.get("pay", 1.0) * (1.0 + info.get("more", 0.0)) - 1.0) * Courses.WAVES * battle.usual()
	match offer.cargo:
		"gold":
			sum += Courses.gold(battle)
		"level":
			sum += 200.0
		"tower":
			sum += 180.0
	return sum


## What the card shows about the player's own towers, turned into gold as a sensible player would: what the course gives
## THIS harbour, less what the towers cost that miss its rivers. Nothing here is tried out first.
static func fits(battle: Battle, offer: Dictionary) -> float:
	var info: Dictionary = Courses.LIST[offer.course]
	var count := maxf(1.0, battle.towers.size())
	var usual := battle.usual()
	var missed := 0.0
	for i in Courses.WAVES:
		missed += Courses.missing(battle, offer, i).size() / count / Courses.WAVES
	var pops := 0.75 * Courses.WAVES * usual
	var sum := 0.0
	match offer.course:
		"trade":
			# only what can still be bought
			var left := 0.0
			for tower in battle.towers:
				for level in range(tower.level, 3):
					left += Tuning.TOWERS[tower.kind].paths[maxi(tower.path, 0)].levels[level].cost
			sum = minf(left, battle.gold + Courses.WAVES * usual) * (1.0 / info.level - 1.0)
		"storm":
			# nobody can mend it once it blows
			sum = pops * (info.pay - 1.0) - missed * 2.0 * usual * Courses.WAVES * 0.4
		"calm":
			var openers := battle.towers.filter(func(tower: Tower) -> bool: return tower.stats.get("breaks", false)).size()
			sum = pops * info.more - (0.0 if openers >= 2 else 1.5 * usual)
		"swing":
			sum = Courses.WAVES * Courses.dues(battle) * Courses.on_both(battle, offer.winds).size()
		"veer":
			sum = Courses.WAVES * Courses.dues(battle) * mini(info.most, battle.towers.size())
	match offer.cargo:
		"gold":
			sum += Courses.gold(battle)
		"level":
			var best := 0
			for tower in battle.towers:
				if tower.level < Courses.FREE_UP_TO and tower.price(maxi(tower.path, 0)) > best:
					best = tower.price(maxi(tower.path, 0))
			sum += best
		"tower":
			sum += battle.cost_of("mortar")
		_:
			# a kit is worth the part of the harbour that it is for, ten lives a little to everyone
			var part := 0.3 if offer.cargo == "lives" else Courses.count_of(battle, Courses.KITS[offer.cargo]) / count
			sum += part * usual
	return sum


## Harbours differ: Flurries or Long lances, Ember rain or Grand finales. By the seed, so that everyone can repeat it.
static func harbour(luck: int) -> void:
	Games.strong()
	Bot.paths = Bot.STRONGEST.duplicate()
	Bot.paths.needler = [luck % 2]
	Bot.paths.mortar = [luck / 2 % 2]
	Bot.moves = 1


## All offers of a few whole games: [{save, luck, wave}]. Which ship the game goes on with changes from seed to seed.
static func offers(luck: int, until := 22) -> Array:
	var found := []
	harbour(luck)
	var battle := Games.start(luck)
	play_to(battle, until, func(now: Battle) -> void:
		found.append({"save": Save.pack(now, {}), "luck": luck, "wave": now.wave})
		Courses.take(now, (luck + found.size()) % Courses.OFFERS)
		Bot.prepare(now))
	return found


# ---------------------------------------------------------------- losing

## Gold that a harbour makes in so many minutes of losing one wave on purpose. ways: "sell" sells everything and puts up one
## tower, "few" keeps its towers until the wave is nearly won, "reload" also loads the save after each loss, "call" also calls early.
static func lose_on_purpose(save: String, minutes: float, way: String) -> Dictionary:
	var battle := Battle.new()
	Save.unpack(save, battle)
	battle.ships.clear()
	var wave := battle.wave
	if way == "sell":
		for tower in battle.towers.duplicate():
			battle.sell(tower)
	var began := worth(battle)
	var gained := 0.0
	var time := 0.0
	var losses := 0
	while time < minutes * 60.0:
		if battle.towers.is_empty():
			battle.place("needler", Bot.best_spot(battle, Tuning.TOWERS.needler.base, null, "needler"))
		var before := battle.gold
		if way in ["call", "reload"]:
			battle.call_early()
		if battle.phase == Battle.Phase.BREAK:
			battle.hurry_up()
		var had := battle.gold
		if way == "call" and battle.can_call_next():
			battle.call_next()
		battle.step()
		time += Tuning.STEP
		gained += battle.gold - before
		# about to win: the lamp goes out on purpose, and what the wave has paid stays
		if battle.phase == Battle.Phase.FIGHT and battle.lives > 0 and battle._spawn_at >= battle._spawns.size() and battle.balloons.size() < 12 \
				and battle.behind.is_empty():
			battle.lives = 1
			for b in battle.balloons:
				b.d = battle.route.length
		for event in battle.events:
			if event[0] == "lost":
				losses += 1
				if way == "reload":
					var again := Battle.new()
					Save.unpack(Save.pack(battle, {}), again)
					again.ships.clear()
					battle = again
					break
		battle.events.clear()
	return {"gold": gained, "losses": losses, "wave": battle.wave, "from": wave}


## Gold that the same harbour gains in so many minutes of good play.
static func play_well(save: String, minutes: float) -> float:
	var battle := Battle.new()
	Save.unpack(save, battle)
	battle.ships.clear()
	var before := worth(battle)
	var planned := 0
	var steps := 0
	while steps < minutes * 3600.0:
		if steps % 90 == 0:
			Bot.shop(battle)
		battle.step()
		steps += 1
		battle.ships.clear()
		for event in battle.events:
			if event[0] == "lost":
				Bot.plan(battle, 0)
		battle.events.clear()
		if planned != battle.wave and battle.phase == Battle.Phase.FIGHT and battle.moves_for() == 1:
			planned = battle.wave
			Bot.plan(battle)
	return worth(battle) - before


# ---------------------------------------------------------------- the rise

const RISE_WAVE := 14


## A harbour that has not risen yet, and what it is worth: the layout from before.
static func before_rise(luck: int) -> Battle:
	harbour(luck)
	var battle := Games.start(luck)
	play_to(battle, Ascent.FIRST)
	return battle


## An empty sky with this pennant ("": none) in a wind of this seed, and gold for the whole layout.
static func sky(luck: int, pennant: String, way: int) -> Battle:
	var battle := Battle.new()
	battle.luck = luck
	if pennant:
		battle.pennants.append(pennant)
	# built for two winds, tried in the second
	for i in 3:
		battle.forecast[RISE_WAVE - 1 + i] = Vector2.from_angle((luck + way * 3 + i * 3) % 8 * TAU / 8.0) * Wind.strength(RISE_WAVE)
	battle.enter_wave(RISE_WAVE - 1)
	return battle


## The towers of a layout as [kind, spot, path, level]. Both layouts have the same towers for the same money, put up one by
## one by the same bot in the same winds: one as before the rise, the other for the pennant. So only the pennant differs.
static func layout(battle: Battle) -> Array:
	return battle.towers.map(func(tower: Tower) -> Array: return [tower.kind, tower.plan, tower.path, tower.level])


static func build_for(luck: int, pennant: String, way: int, old: Array) -> Array:
	var battle := sky(luck, pennant, way)
	for entry: Array in old:
		var stats := Tuning.stats(entry[0], entry[2], entry[3])
		battle.add_tower(entry[0], Bot.best_spot(battle, stats, null, entry[0]), entry[2], entry[3])
	# towers that are never to sail again have to suit more than two winds
	Bot.arrange(battle, 5, [RISE_WAVE - 1, RISE_WAVE, RISE_WAVE + 1] if pennant == "old" else [RISE_WAVE - 1, RISE_WAVE])
	return layout(battle)


## By how much tougher the balloons may be before a layout loses. Its player makes one move for it
## (for Fresh sails the few that this asks for), knowing the pennant or not.
static func margin(luck: int, pennant: String, way: int, towers: Array, knows: bool) -> float:
	var low := 0.0
	var high := 0.0
	for i in 6:
		var middle := (low + high) / 2.0 if low > 0.0 and high > 0.0 else 1.0 if i == 0 else low * 2.0 if low > 0.0 else high / 2.0
		if _stands(luck, pennant, way, towers, knows, middle):
			low = middle
		else:
			high = middle
	return low


static func _stands(luck: int, pennant: String, way: int, towers: Array, knows: bool, tough: float) -> bool:
	var battle := sky(luck, pennant, way)
	for entry: Array in towers:
		battle.add_tower(entry[0], battle.nearest_free(entry[1]), entry[2], entry[3]).still = 5
	battle.enter_wave(RISE_WAVE)
	battle.gold = 0
	battle.trial = tough
	if knows:
		Bot.plan(battle, 0, 1)
	else:
		# moves as before the rise: by a judgement that has never heard of a pennant
		var kept := battle.pennants
		battle.pennants = [] as Array[String]
		battle.outlook.standings[0].pennants = battle.pennants
		Bot.plan(battle, 0, 1)
		battle.pennants = kept
		battle.outlook.standings[0].pennants = kept
	# Bellows can hold back for ever what is too tough to pop
	for i in 60 * 240:
		battle.events.clear()
		battle.step()
		for event in battle.events:
			if event[0] in ["lost", "clear"]:
				return event[0] == "clear"
	return false


## [old layout with the pennant, new one with it, old one without, new one without]: margins, the mean over some winds.
static func rise_margins(luck: int, pennant: String, had: Array, winds := 2) -> Array:
	var old := []
	var sums := [0.0, 0.0, 0.0, 0.0]
	var fresh := []
	for way in winds:
		old = build_for(luck, "", way, had)
		fresh = build_for(luck, pennant, way, had)
		sums[0] += margin(luck, pennant, way, old, false) / winds
		sums[1] += margin(luck, pennant, way, fresh, true) / winds
		sums[2] += margin(luck, "", way, old, false) / winds
		sums[3] += margin(luck, "", way, fresh, false) / winds
	return [sums, old, fresh]


## Where a layout stands, in a few numbers: company within 100, how far from the river, how far right.
static func shape(luck: int, pennant: String, towers: Array) -> String:
	var battle := sky(luck, pennant, 0)
	var near := 0.0
	var off := 0.0
	var right := 0.0
	for entry: Array in towers:
		var least := INF
		for point in battle.route.points:
			least = minf(least, point.distance_to(entry[1]))
		off += least / towers.size()
		right += entry[1].x / towers.size()
		for other: Array in towers:
			near += float(other != entry and other[1].distance_to(entry[1]) < 100.0) / towers.size()
	return "%.1f neighbours, %d from the river, x %d" % [near, off, right]
