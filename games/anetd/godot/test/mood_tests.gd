extends RefCounted
## What each kind does in and out of its weak place, and that the words on the screen say what the battle does.

const Places := preload("res://test/places.gd")

var expect: Callable
var arena: Callable


func all() -> void:
	states()
	second_answers()
	words()
	first_waves()


func middle(stretch: Vector2) -> float:
	return (stretch.x + stretch.y) / 2.0


## What one hit takes from a balloon at this place, in layers' health.
func felt(battle: Battle, kind: String, d: float) -> float:
	var b := battle._spawn(kind, 5, d)
	b.hp = 100.0
	battle.hurt(b, 1.0, false)
	battle.balloons.erase(b)
	return 100.0 - b.hp


func states() -> void:
	var battle: Battle = arena.call(9)
	var lull := middle(battle.route.lull)
	var away := battle.route.lull.y + 60.0 if battle.route.lull.y + 60.0 < battle.route.length else battle.route.lull.x - 60.0
	for kind: String in ["plain", "swift"]:
		expect.call(felt(battle, kind, lull) >= 1.0, "%s ones take a hit in full in the lull" % kind)
		expect.call(felt(battle, kind, away) <= 0.5, "and feel little of it elsewhere")
	expect.call(battle.events.any(func(event: Array) -> bool: return event[0] == "graze"), "which can be seen")
	var calm: Battle = arena.call(1)
	expect.call(felt(calm, "plain", 500.0) == 1.0, "calm air has no weak place, so hits count in full")

	# in the lull they stand shoulder to shoulder
	for place: float in [lull, away]:
		battle = arena.call(9)
		var one := battle._spawn("plain", 5, place)
		var next := battle._spawn("plain", 5, place + 12.0)
		battle._fill_grid()
		battle.hurt(one, 1.0, false)
		expect.call((next.hp < next.hp_max) == (place == lull), "a hit knocks into the next one in the lull only")

	# towers take those first that are caught
	battle = arena.call(9)
	var front := battle._spawn("swift", 1, battle.route.lull.y + 40.0)
	var hangs := battle._spawn("swift", 1, battle.route.lull.y - 12.0)
	for b: Balloon in [front, hangs]:
		b.caught = Mood.caught(battle, b)
	battle._fill_grid()
	var tower := battle.add_tower("needler", battle.nearest_free(battle.route.at(battle.route.lull.y)))
	expect.call(battle.in_reach(tower)[0] == hangs, "a tower aims at the one that hangs, not at the one that races ahead of it")


## The state counts, not the stretch: cold and whirls make a weak place of their own.
func second_answers() -> void:
	var battle: Battle = arena.call(9)
	var away := battle.route.lull.x - 60.0
	for kind: String in ["plain", "swift"]:
		for how: String in ["chill", "bound", "tumbling"]:
			var b := battle._spawn(kind, 5, away)
			expect.call(not Mood.caught(battle, b), "%s ones are free outside the lull" % kind)
			b.set(how, true if how == "tumbling" else 1)
			expect.call(Mood.caught(battle, b), "but %s catches them there" % how)
	var plated := battle._spawn("plated", 5, away)
	expect.call(not Mood.caught(battle, plated), "plates are shut")
	battle.hurt(plated, 0.1, true)
	expect.call(Mood.caught(battle, plated), "and bare after a lance, wherever that was")


## What the words promise is what the battle does to a balloon there.
func words() -> void:
	for wave: int in [6, 7, 9, 13]:
		var battle: Battle = arena.call(wave)
		var stats: Dictionary = Tuning.TOWERS.needler.base
		for kind: String in ["plain", "swift", "plated"]:
			var weak := Mood.stretch(battle.route, kind)
			var lean := battle.wind * float(stats.drift)
			var good := battle.outlook.meets(0, kind, "needler", stats, battle.route.at(middle(weak)) - lean)
			expect.call(good.good == 1 and Mood.WORDS[kind][0] in good.words, "%s in wave %d: the weak place is called so (%s)" % [kind, wave, good.words])
			var seen := 0
			for i in range(20, battle.route.points.size() - 20, 6):
				var d := i * Route.GAP
				if d > weak.x - 180.0 and d < weak.y + 180.0 or battle.route.at(d).distance_to(battle.route.at(middle(weak))) < 260.0:
					continue
				var bad := battle.outlook.meets(0, kind, "needler", stats, battle.route.at(d) - lean)
				seen += 1
				expect.call(bad.good == -1 and Mood.WORDS[kind][1].get_slice("%", 0) in bad.words, "%s in wave %d: any other place is not (%s)" % [kind, wave, bad.words])
				var b := battle._spawn(kind, 2, d)
				battle.hurt(b, 1.0, false)
				expect.call(b.layers == 2, "and a hit pops nothing there")
			expect.call(seen > 5, "most of the river is no weak place")
		var lance := Tuning.stats("needler", 0, 1)
		expect.call(battle.outlook.meets(0, "plated", "needler", lance, battle.route.at(300.0)).good == 1, "a lance is told that it breaks armour")
		var cold := Tuning.stats("bellows", 0, 1)
		expect.call(battle.outlook.meets(0, "swift", "bellows", cold, battle.route.at(300.0)).good == 1, "a Cold front that it holds them")
		expect.call(battle.outlook.meets(0, "plated", "bellows", cold, battle.route.at(300.0)).good == -1, "but not through plates")
	# behind a tower in the rapids the armour is off
	var battle: Battle = arena.call(6)
	battle.add_tower("needler", battle.nearest_free(battle.route.at(middle(battle.route.rapids), 40.0)))
	var newcomer: Tower = Tower.new()
	newcomer.kind = "needler"
	newcomer.refresh()
	var behind := battle.route.at(battle.route.rapids.y + 330.0)
	var met := battle.outlook.meets(0, "plated", "needler", newcomer.stats, behind, battle.outlook._crew(0, battle.towers, null))
	expect.call(met.good == 1 and "off" in met.words, "after a tower in the rapids the words say that the armour is off (%s)" % met.words)
	expect.call(battle.outlook.meets(0, "plain", "needler", newcomer.stats, Vector2(900, 110) if battle.route.at(1200).y > 300.0 else Vector2(900, 550)).good <= 0, "far from the river nothing is promised")


## In the first windy waves of a new game two places close together decide: at one the wave gets through, at the other not.
func first_waves() -> void:
	var saves := Places.newcomer(range(3, 9))
	for wave: int in saves:
		var pair := Places.pair(saves[wave], wave)
		print("wave %d, two places: %s" % [wave, pair])
		expect.call(not pair.is_empty() and pair.leaks[0] == 0 and pair.leaks[1] >= 3, "wave %d has a right and a wrong place close together" % wave)
