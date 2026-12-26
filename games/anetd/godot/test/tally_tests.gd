extends RefCounted
## What each tower is told after a wave, the tower a loss names, and what becomes of a plan when a wave is lost.

const TallyView := preload("res://view/tally_view.gd")
const Places := preload("res://test/places.gd")

var expect: Callable
var arena: Callable
var run: Callable


func all() -> void:
	counts()
	whose()
	helpers()
	promise_kept()
	strays()
	retry()
	texts()
	shortfall()
	lessons()
	marked()
	badges()


func middle(stretch: Vector2) -> float:
	return (stretch.x + stretch.y) / 2.0


func away(battle: Battle) -> float:
	return battle.route.lull.y + 60.0 if battle.route.lull.y + 60.0 < battle.route.length else battle.route.lull.x - 60.0


## Every hit is counted once: as one that did something, or as one that glanced off.
func counts() -> void:
	var battle: Battle = arena.call(9)
	var tower := battle.add_tower("needler", Vector2(300, 300))
	battle.striker = tower
	var hangs := battle._spawn("swift", 1, middle(battle.route.lull))
	var races := battle._spawn("swift", 1, away(battle))
	for b: Balloon in [hangs, races]:
		b.hp = 0.9
		b.hp_max = 0.9
		battle.hurt(b, 1.0, false)
	var tally := tower.tally(9)
	expect.call(tally.pops.get("swift") == 1 and tally.hits.get("swift") == 1 and tally.weak.get("swift") == 1, "a hit in the lull pops and counts")
	expect.call(tally.glances.get("swift") == 1, "one on a racing kite glances off")
	expect.call(races.squash < 0.3 and hangs.squash == 1.0, "and the kite does not flinch")
	expect.call(battle.events.any(func(event: Array) -> bool: return event[0] == "graze" and event[2] == "swift"), "which can be seen")
	var shut := battle._spawn("plated", 2, middle(battle.route.lull))
	battle.hurt(shut, 0.1, false)
	expect.call(tally.glances.get("plated") == 1 and tally.opened == 0, "a hit on shut plates glances off")
	shut.d = middle(battle.route.rapids)
	battle.hurt(shut, 0.1, false)
	expect.call(tally.opened == 1 and tally.glances.get("plated") == 1 and tally.hits.get("plated") == 1, "in the rapids it opens them")
	battle.striker = null
	battle.hurt(battle._spawn("plain", 1, middle(battle.route.lull)), 10.0, false)
	expect.call(tally.pops.get("plain", 0) == 0, "nobody's hit is nobody's")


## Smoke, fire, arcs and chains of pops belong to the tower that made them, and each to its own wave.
func whose() -> void:
	var spot := Route.new().at(500)
	for entry: Array in [["needler", 1, 1, 80], ["mortar", 1, 1, 120], ["lantern", 0, 1, 60]]:
		var battle: Battle = arena.call(1)
		var tower := battle.add_tower(entry[0], spot + Vector2(0, entry[3]), entry[1], entry[2])
		var pops := 0
		for i in 6:
			battle._spawn("plain", 3, 420 + i * 14)
		for i in 240:
			battle.step()
			for event in battle.events:
				pops += int(event[0] == "pop")
			battle.events.clear()
		expect.call(pops > 5 and Tally.sum(tower.tally(1).pops) == pops, "all %d pops are the %s's (%d)" % [pops, entry[0], Tally.sum(tower.tally(1).pops)])
	# two lanterns share what their arc does
	var battle: Battle = arena.call(1)
	var row: Array[Tower] = []
	for side: float in [-130.0, 130.0]:
		row.append(battle.add_tower("lantern", spot + Vector2(0, side), 0, 2))
	for i in 12:
		battle._spawn("plain", 5, 430 - i * 6)
	run.call(battle, 4.0)
	expect.call(row.all(func(tower: Tower) -> bool: return Tally.sum(tower.tally(1).pops) > 0), "an arc is the work of both lanterns")
	# after an early call each balloon counts for the wave it came with
	battle = arena.call(1)
	var tower := battle.add_tower("needler", spot)
	battle.striker = tower
	battle._spawn("plain", 1, 500).wave = 1
	battle._spawn("plain", 1, 500).wave = 2
	for b in battle.balloons.duplicate():
		battle.hurt(b, 10.0, false)
	expect.call(Tally.sum(tower.tally(1).pops) == 1 and Tally.sum(tower.tally(2).pops) == 1, "two waves at once are counted apart")
	battle.striker = null
	Tally.report(battle, 1)
	Tally.clear(battle, 1)
	expect.call(tower.told.n == 1 and tower.tallies.has(2) and not tower.tallies.has(1), "and only the one that is over is told")


func helpers() -> void:
	var spot := Route.new().at(500)
	for entry: Array in [[-1, 0, "pushed back"], [0, 1, "chilled"], [1, 1, "held"]]:
		var battle: Battle = arena.call(1)
		var tower := battle.add_tower("bellows", spot + Vector2(0, 70), entry[0], entry[1])
		for i in 4:
			battle._spawn("plain", 5, 480 + i * 9)
		run.call(battle, 1.0)
		Tally.report(battle, 1)
		expect.call(tower.told.n == 4 and entry[2] in tower.told.big, "Bellows count whom they reached, once each (%s)" % Tally.line(tower.told))
	var battle: Battle = arena.call(9)
	var cold := battle.add_tower("bellows", battle.route.at(500) + Vector2(0, 40), 0, 1)
	for i in 4:
		battle._spawn("plated", 5, 480 + i * 9)
	run.call(battle, 0.5)
	Tally.report(battle, 9)
	expect.call(cold.told.good == -1 and cold.told.m == 4, "shut plates keep the cold out, and it says so (%s)" % Tally.line(cold.told))
	battle = arena.call(1)
	var beacon := battle.add_tower("lantern", spot + Vector2(0, 90), 1, 1)
	expect.call(Tally.verdict(battle, beacon, 1).good == -1, "a Beacon alone helps nobody")
	var needler := battle.add_tower("needler", spot + Vector2(60, 90))
	for i in 5:
		needler.tally(1).pop("plain")
	Tally.report(battle, 1)
	expect.call(beacon.told.good == 1 and beacon.told.n == 1 and beacon.told.m == 5, "with one in its light it tells what that one did (%s)" % Tally.line(beacon.told))


## A tower in the right place also shoots while nobody is there. That is no reason to scold it.
func strays() -> void:
	for good: bool in [true, false]:
		var battle: Battle = arena.call(7)
		var d := middle(battle.route.lull if good else battle.route.rapids)
		var tower := battle.add_tower("needler", battle.nearest_free(battle.route.at(d) - battle.wind * 25.0))
		for i in 30:
			tower.tally(7).glance("swift")
		for i in 5:
			tower.tally(7).hit("swift", true)
			tower.tally(7).pop("swift")
		Tally.report(battle, 7)
		expect.call(tower.told.good == (1 if good else -1) and ("glanced" in tower.told.small) != good, "strays count only against a wrong place (%s)" % Tally.line(tower.told))


## In the first windy waves the tower says after the wave what the drag has promised before it.
func promise_kept() -> void:
	var saves := Places.firsts()
	for wave: int in saves:
		var pair: Dictionary = Places.known(wave)
		for wrong: bool in [false, true]:
			var battle := Battle.new()
			Save.unpack(saves[wave], battle)
			battle.enter_wave(wave)
			battle.gold = 0
			var mover: Tower = battle.towers.filter(func(tower: Tower) -> bool: return tower.pos == pair.from)[0]
			battle.move(mover, pair.wrong if wrong else pair.right)
			var said := []
			while said.is_empty() and battle.time < 300.0:
				battle.events.clear()
				battle.step()
				said = battle.events.filter(func(event: Array) -> bool: return event[0] in ["lost", "clear"])
			print("wave %d, %s place: %s" % [wave, "wrong" if wrong else "right", " | ".join(battle.towers.map(func(tower: Tower) -> String:
				return "%s%s %d: %s" % ["*" if tower == mover else "", tower.kind, tower.told.good, Tally.line(tower.told)]))])
			expect.call(mover.told.good == (-1 if wrong else 1), "wave %d: the %s place answers back (%s)" % [wave, "wrong" if wrong else "right", Tally.line(mover.told)])
			if said[0][0] == "lost":
				var text := Words.lost(battle, said[0][5], said[0][6])
				print("    ", text)
				expect.call(not said[0][6].is_empty() and said[0][6].tower.told.good < 0, "a loss names a tower that stood wrong")


## After a loss a planned tower goes at once where that helps in this wave too, and waits otherwise.
func retry() -> void:
	for helps: bool in [true, false]:
		var battle: Battle = arena.call(6)
		# armour comes: in the rapids it opens, by the harbour nothing passes
		var rapids := battle.nearest_free(battle.route.at(middle(battle.route.rapids), 40.0))
		var corner := battle.nearest_free(Vector2(40, 550) if battle.route.at(20).y < 330.0 else Vector2(40, 110))
		var tower := battle.add_tower("needler", corner if helps else rapids)
		battle.move(tower, rapids if helps else corner)
		expect.call(tower.waiting(), "in the fight it is a plan")
		battle.lives = 1
		battle._spawn("plain", 2, battle.route.length - 7)
		run.call(battle, 0.5)
		expect.call(battle.tries == 1 and battle.wave == 6, "the wave is lost")
		expect.call(tower.waiting() != helps and (tower.sail < 1.0) == helps, "a plan that %s the retry %s" % [
			"helps" if helps else "harms", "goes at once" if helps else "waits"])
		if helps:
			var again := Battle.new()
			Save.unpack(Save.pack(battle, {}), again)
			expect.call(again.towers[0].pos == rapids, "a reload does not take it back")
			run.call(battle, Tuning.SAIL_TIME + 0.2)
			expect.call(battle.phase == Battle.Phase.BREAK and tower.pos == rapids, "it is there before the wave comes again")
		else:
			expect.call(battle.move(tower, corner) and tower.sail < 1.0, "the player may still send it")
	# in a storm nothing sails
	var battle: Battle = arena.call(6)
	var tower := battle.add_tower("needler", Vector2(40, 550))
	tower.plan = battle.nearest_free(battle.route.at(middle(battle.route.rapids), 40.0))
	battle.course = {"course": "storm", "cargo": "powder", "first": 3, "last": 8, "dues": 0, "begun": true}
	if battle.chained():
		battle._rethink()
		expect.call(tower.sail >= 1.0, "a chained tower stays")
	else:
		expect.call(false, "the storm chains towers")


## The words name the tower, its real numbers and what the river does.
func texts() -> void:
	var battle: Battle = arena.call(6)
	var tower := battle.add_tower("needler", Vector2(100, 330))
	battle.add_tower("needler", Vector2(880, 330))
	var text := Words.lost(battle, "plated", {"tower": tower, "kind": "plated", "glanced": 31, "opened": 0, "all": 31, "idle": 0, "part": 1.0})
	expect.call("Needler on the left" in text and "31" in text and "rapids" in text, "a loss names the tower and what happened: " + text)
	for kind: String in ["plain", "swift", "airship", "plated"]:
		text = Words.lost(battle, kind, {"tower": tower, "kind": kind, "glanced": 31, "opened": 2, "all": 40, "idle": 0, "part": 1.0})
		expect.call("40" in text and "31" in text and text.length() < 170, "short and with its numbers: " + text)
		expect.call(Words.lost(battle, kind, {}).length() < 120, "nobody stood wrong")
	expect.call("hit nothing" in Words.lost(battle, "plain", {"tower": tower, "kind": "", "glanced": 0, "opened": 0, "all": 0, "idle": 2}), "one that missed the river")
	for riddle: String in ["trung", "sway", "graze"]:
		for hint: String in Words.HINTS.values():
			expect.call(riddle not in hint, "no riddles: " + hint)
	# by the picture, not by where one may build
	for entry: Array in [[60, 120, "at the top left"], [600, 330, "in the middle"], [664, 446, "in the middle"], [664, 540, "at the bottom"], [900, 330, "on the right"]]:
		expect.call(Words.side(Vector2(entry[0], entry[1])) == entry[2], "%d,%d is %s, not %s" % [entry[0], entry[1], entry[2], Words.side(Vector2(entry[0], entry[1]))])


## In a big harbour a loss is told by how many towers hit in the weak place, not by a single one.
func shortfall() -> void:
	for entry: Array in [[2, "only 2 of the 8 towers that shoot"], [0, "none of the 8 towers that shoot"], [5, "5 of the 8 towers that shoot"]]:
		var battle: Battle = arena.call(6)
		for i in 8:
			var tower := battle.add_tower("needler", Vector2(100 + 100 * i, 330))
			for k in 6:
				if i < entry[0]:
					tower.tally(6).hit("plated", true)
				else:
					tower.tally(6).glance("plated")
				tower.tally(6).pop("plated")
		battle.add_tower("bellows", Vector2(500, 500))
		Tally.report(battle, 6)
		var blame := Tally.blame(battle, 6, "plated")
		var text := Words.lost(battle, "plated", blame)
		expect.call(Words.is_shortfall(blame) and entry[1] in text and blame.failed.filter(func(tower: Tower) -> bool: return tower.kind == "needler").size() == 8 - entry[0], "a big harbour falls short: " + text)
	var small: Battle = arena.call(6)
	for i in 2:
		var tower := small.add_tower("needler", Vector2(100 + 700 * i, 330))
		for k in 6:
			tower.tally(6).glance("plated")
	Tally.report(small, 6)
	expect.call("Your Needler" in Words.lost(small, "plated", Tally.blame(small, 6, "plated")), "a small one still hears which tower it was")
	# only the Bellows stood wrong
	for tower in small.towers:
		tower.tallies.clear()
		for k in 6:
			tower.tally(6).hit("plated", true)
			tower.tally(6).pop("plated")
	small.add_tower("bellows", Vector2(40, 540) if small.route.at(60).y < 300.0 else Vector2(40, 110))
	Tally.report(small, 6)
	var text := Words.lost(small, "plated", Tally.blame(small, 6, "plated"))
	expect.call("Your Bellows" in text and "nothing came near" in text, "a helper out of reach is named when no gun stood wrong: " + text)


## The weak place of a kind is pointed out once, and after a loss. Then the river itself has to be read.
func lessons() -> void:
	for kind: String in ["plain", "swift", "plated"]:
		var shown := range(1, 60).filter(func(wave: int) -> bool: return Waves.is_lesson(wave, kind))
		expect.call(shown.size() == 1 and shown[0] == {"plain": 3, "swift": 4, "plated": 6}[kind], "%s is taught once: %s" % [kind, shown])
	expect.call(Wind.vector(Waves.CALM) == Vector2.ZERO and Wind.vector(Waves.CALM + 1) != Vector2.ZERO, "calm air teaches nothing")
	var battle: Battle = arena.call(7)
	expect.call(not battle.shows_weak(7, "swift") and not battle.shows_weak(8, "plated"), "later ones are not pointed out")
	battle.tries = 1
	expect.call(battle.shows_weak(7, "swift") and not battle.shows_weak(8, "plated"), "but help comes after a loss, for that wave")
	battle = arena.call(3)
	battle.height = 1
	expect.call(not battle.shows_weak(4, "swift"), "in a higher sky all are known")
	# an old save knows nothing of this and needs nothing
	battle = Battle.new()
	Save.unpack("{\"version\":1,\"wave\":12,\"gold\":50,\"towers\":[{\"kind\":\"needler\",\"x\":300,\"y\":400}],\"settings\":{\"hints\":[\"plain\"]}}", battle)
	expect.call(battle.wave == 12 and not Waves.leads(13).any(func(kind: String) -> bool: return battle.shows_weak(13, kind)), "an old save far on has met them all")


## A tower whose hits glance off is marked in the fight, and the mark goes when it hits well.
func marked() -> void:
	var battle: Battle = arena.call(9)
	var tower := battle.add_tower("needler", Vector2(40, 540))
	battle.striker = tower
	var races := battle._spawn("swift", 5, away(battle))
	races.hp = 1e6
	for i in 5:
		battle.hurt(races, 1.0, false)
	expect.call(not tower.useless, "five are too few")
	battle.hurt(races, 1.0, false)
	expect.call(tower.useless, "six are enough")
	races.d = middle(battle.route.lull)
	battle.hurt(races, 1.0, false)
	battle.hurt(races, 1.0, false)
	expect.call(not tower.useless, "it hits well again")
	for i in 9:
		tower.glanced(1.0)
	run.call(battle, 1.0)
	expect.call(tower.useless, "it does not flicker")
	run.call(battle, 12.0)
	expect.call(not tower.useless, "and it is forgotten")
	tower.glanced(9.0)
	battle.enter_wave(10)
	expect.call(not tower.useless, "a new wave begins without marks")


## However many towers there are, each says something in the picture.
func badges() -> void:
	for count: int in [3, 11, 15]:
		var battle: Battle = arena.call(6)
		var view := TallyView.new()
		view.battle = battle
		for i in count:
			var tower := battle.add_tower("needler" if i % 3 else "bellows", Vector2(80 + 55 * i, 200 + 60 * (i % 4)))
			for k in 4 + i:
				tower.tally(6).glance("plated")
			if i % 2:
				for k in 30:
					tower.tally(6).hit("plated", true)
					tower.tally(6).pop("plated")
		Tally.report(battle, 6)
		view.tell(false)
		expect.call(view._said.size() == count, "each of %d towers tells" % count)
		var words := view._said.filter(func(said: Dictionary) -> bool: return said.words)
		expect.call(words.size() == count if count <= 7 else words.all(func(said: Dictionary) -> bool: return said.told.good != 0), "words are for few or for the best and the worst")
		# one that sails on leaves its words behind, and they fade there
		var from := battle.towers[0].pos
		battle.towers[0].pos += Vector2(0, -60)
		view.update(1.0)
		var left: Dictionary = view._said.filter(func(said: Dictionary) -> bool: return said.tower == battle.towers[0])[0]
		expect.call(left.at == from and left.gone > 0.0, "its words stay behind")
		view.free()
