extends RefCounted
## Whatever flies through something takes it along: darts, smoke and shells, and what the player has found of it.

const Finds := preload("res://ui/finds.gd")

var expect: Callable
var arena: Callable
var run: Callable
var root: Node
var firework: Dictionary = Tuning.TOWERS.mortar.base


func all() -> void:
	live_darts()
	river_darts()
	thunderheads()
	all_together()
	before_it_happens()
	saved()
	shelf()


func dart(battle: Battle, from: Vector2, to: Vector2) -> Dart:
	var made := Dart.new()
	made.pos = from
	made.velocity = (to - from).normalized() * 640.0
	made.pierce = 3
	made.left = 1.0
	battle.darts.append(made)
	return made


func count(battle: Battle, name: String) -> int:
	return battle.events.filter(func(event: Array) -> bool: return event[0] == name).size()


func live_darts() -> void:
	for with_lantern: bool in [true, false]:
		var battle: Battle = arena.call()
		var goal := battle.route.at(600.0)
		if with_lantern:
			battle.add_tower("lantern", goal + Vector2(0, 90)).wait = 1e6
		var front := battle._spawn("plain", 3, 600.0)
		var beside := battle._spawn("plain", 3, 650.0)
		front.pace = 0.0
		beside.pace = 0.0
		var made := dart(battle, goal + Vector2(0, 170), goal)
		run.call(battle, 0.4)
		expect.call(made.charge.is_empty() != with_lantern, "a dart is live after a lantern's light, and only then")
		expect.call(front.layers == 2 and (beside.layers < 3) == with_lantern, "and only a live one leaps on to the next balloon")
		expect.call(("live" in battle.found) == with_lantern, "which is found the first time it happens")
	var battle: Battle = arena.call()
	battle.add_tower("lantern", Vector2(400, 200)).wait = 1e6
	var past := dart(battle, Vector2(400 - Carry.LIGHT - 12.0, 300), Vector2(400 - Carry.LIGHT - 12.0, 100))
	run.call(battle, 0.3)
	expect.call(past.charge.is_empty(), "just past the light a dart takes nothing")
	expect.call(Carry.light(Tuning.stats("lantern", 1, 1)) > 2.0 * Carry.LIGHT, "a Beacon's light is much wider")


func river_darts() -> void:
	for wave: int in [1, 9]:
		var battle: Battle = arena.call(wave)
		var from := battle.route.length * 0.55
		var spot := battle.route.at(from)
		var made := dart(battle, spot + Vector2(0, 40), spot)
		Carry.breathe(battle, spot + Vector2(0, 60), -PI / 2.0, 0.7, 98.0, 1.0, true)
		var straight := dart(battle, spot + Vector2(300, 40), spot + Vector2(300, 0))
		run.call(battle, 0.5)
		expect.call(made.d < from - 150.0, "a dart in a breath flies up the river")
		expect.call(made.pos.distance_to(battle.route.at(made.d)) < 8.0, "on the river itself, around its bends")
		expect.call(made.gifts & Bonds.CHILL, "and a cold breath makes it cold")
		expect.call(not straight.rode, "past the breath it flies straight on")
	var battle: Battle = arena.call()
	battle.add_tower("bellows", battle.route.at(700.0) + Vector2(0, 60))
	battle._spawn("plain", 1, 700.0)
	run.call(battle, 0.2)
	expect.call(battle.breaths.size() == 1, "a puff hangs in the air")
	run.call(battle, Carry.BREATH_TIME)
	expect.call(battle.breaths.is_empty(), "for a moment")


func thunderheads() -> void:
	var battle: Battle = arena.call()
	var b := battle._spawn("plain", 5, 600.0)
	b.pace = 0.0
	Carry.smoke(battle, b.pos, firework, 0, Carry.NOTHING)
	run.call(battle, 2.0)
	expect.call(b.layers == 5 and count(battle, "strike") == 0, "smoke alone does nothing")
	Carry.touch(battle, PackedVector2Array([b.pos + Vector2(200, 100), b.pos + Vector2(200, -100)]), Carry.charge(Tuning.stats("lantern", -1, 0)))
	expect.call(battle.clouds[0].charge.is_empty(), "lightning that passes by leaves it asleep")
	Carry.touch(battle, PackedVector2Array([b.pos + Vector2(200, 0), b.pos + Vector2(-200, 0)]), Carry.charge(Tuning.stats("lantern", -1, 0)))
	run.call(battle, 2.0)
	expect.call(b.layers <= 2 and count(battle, "strike") >= 3, "lightning through it wakes it, and it strikes again and again")
	expect.call("thunder" in battle.found, "a thunderhead is found")
	run.call(battle, Carry.STORM_TIME)
	expect.call(battle.clouds.is_empty(), "and in the end it is gone")

	battle = arena.call(9)
	Carry.smoke(battle, Vector2(500, 300), firework, 0, Carry.NOTHING)
	run.call(battle, 1.0)
	expect.call((battle.clouds[0].pos - Vector2(500, 300)).dot(battle.wind) > 20.0, "smoke drifts with the wind")
	battle.clouds[0].pos = battle.route.at(700.0)
	Carry.breathe(battle, battle.route.at(700.0), 0.0, TAU, 60.0, 0.1, false)
	run.call(battle, 0.8)
	expect.call(battle.route.nearest(battle.clouds[0].pos) < 630.0, "a breath pushes it back up the river")
	for i in 20:
		Carry.smoke(battle, Vector2(100 + 45 * i, 200), firework, 0, Carry.NOTHING)
	expect.call(battle.clouds.size() <= Carry.SMOKE_MOST, "there are never too many clouds")


func all_together() -> void:
	# a live dart on the river wakes the smoke that hangs there
	var battle: Battle = arena.call(9)
	var from := battle.route.length * 0.55
	var spot := battle.route.at(from)
	battle.add_tower("lantern", battle.nearest_free(spot + Vector2(0, 40))).wait = 1e6
	Carry.breathe(battle, spot + Vector2(0, 60), -PI / 2.0, 0.7, 98.0, 1.0, false)
	var made := dart(battle, spot + Vector2(0, 40), spot)
	Carry.smoke(battle, battle.route.at(from - 200.0), firework, 0, Carry.NOTHING)
	run.call(battle, 0.6)
	expect.call(made.rode and not made.charge.is_empty(), "a live dart can ride the river")
	expect.call(not battle.clouds[0].charge.is_empty(), "and wakes the smoke it passes")
	# a shell hands on to its smoke what it flew through
	battle = arena.call()
	battle.add_tower("lantern", battle.route.at(600.0) + Vector2(0, 70)).wait = 1e6
	battle.add_tower("mortar", battle.route.at(600.0) + Vector2(0, 130))
	battle._spawn("plain", 5, 560.0)
	run.call(battle, 1.3)
	expect.call(battle.clouds.size() == 1 and not battle.clouds[0].charge.is_empty(), "a shell that flew through a lantern's light bursts into a thunderhead")


func before_it_happens() -> void:
	var battle: Battle = arena.call()
	var goal := battle.route.at(600.0)
	battle.add_tower("lantern", goal + Vector2(0, 60))
	var base: Dictionary = Tuning.TOWERS.needler.base
	expect.call(Carry.ahead(battle, 0, "needler", base, goal + Vector2(0, 112), null).size() == 1, "behind the lantern the drag promises live darts")
	expect.call(Carry.ahead(battle, 0, "needler", base, goal + Vector2(-260, 60), null).is_empty(), "far from it, it promises nothing")


func saved() -> void:
	var battle := Battle.new()
	battle.enter_wave(3)
	battle.found.assign(["live", "thunder"])
	var again := Battle.new()
	Save.unpack(Save.pack(battle, {}), again)
	expect.call(again.found == battle.found, "what was found survives a save")
	var old: Dictionary = JSON.parse_string(Save.pack(battle, {}))
	old.erase("found")
	again = Battle.new()
	Save.unpack(JSON.stringify(old), again)
	expect.call(again.found.is_empty() and again.wave == 3, "a save from before has found nothing, and loads")
	old.found = ["live", 7, "nonsense", "live", null]
	again = Battle.new()
	Save.unpack(JSON.stringify(old), again)
	expect.call(again.found == ["live"], "odd finds in a save are skipped")


func shelf() -> void:
	var finds := Finds.new()
	finds.battle = Battle.new()
	finds.hide()
	root.add_child(finds)
	finds.update(0.1, Tuning.FIELD)
	var area := Rect2(finds.position, finds.size)
	# the four cards are 198 px in from the left at 1280
	expect.call(area.position.x >= 8.0 and area.end.x <= 190.0 and area.end.y <= Tuning.FIELD.y - 4.0, "the medallions fit beside the cards")
	expect.call(area.position.y > Tuning.BUILD_AREA.end.y, "and are not in the way of building")
	for which: String in Carry.FINDS:
		var info: Dictionary = Carry.FINDS[which]
		for text: String in [info.hint, info.how, info.tells]:
			expect.call(ThemeDB.fallback_font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x < 1100.0, "'%s' fits one line" % text)
	finds.queue_free()
