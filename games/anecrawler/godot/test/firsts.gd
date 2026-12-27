class_name FirstsTest
extends RefCounted
# What a first run meets: eyes before blows, foes that take turns, tips about what is in view, a floor to fight from, and
# the lesson at the end. With friends over a line: friends.gd.

var check: Callable


func _init(with: Callable) -> void:
	check = with


func all() -> void:
	_eyes()
	_walls()
	_turns()
	_tips()
	_floor()
	_alone()
	_far()
	_ends()
	_lessons()
	_again()


func _go(world: World, steps: int, pad := Pad.new()) -> void:
	for i in steps:
		world.step([pad] as Array[Pad])


func _room(world: World, pack: String) -> Room:
	var room: Room = world.dungeon.rooms.filter(func(one: Room) -> bool: return one.kind == "fight" and one.task == Tasks.FIGHT)[0]
	Debug.enter(world, room, pack)
	return room


# A husk next to a hero in the first room, which nothing else is in.
func _husk(gap := 50.0) -> World:
	var world := World.new(7)
	world.foes.clear()
	var hero := world.heroes[0]
	var husk := world.spawn("husk", hero.pos + Vector2(gap, 0), 0)
	husk.awake = true
	husk.go("chase")
	return world


# Every foe has its eyes open for a breath before anybody can be hurt, also those that rise out of the dark.
func _eyes() -> void:
	for i in 40:
		var world := World.new(400 + i, 1, i % 3 + 1, Place.HALLS)
		var room := _room(world, [Packs.HUDDLE, Packs.RING, Packs.GUARD, Packs.THIEVES][i % 4])
		world.heroes[0].pos = room.brazier + Vector2(0, 40)
		var began := {}
		if i % 4 == 0:
			Tasks.rise(world, room, ["husk", "shade"] as Array[String])
		for step in 60 * 6:
			_go(world, 1)
			for foe in world.foes:
				if foe.room == room.id and foe.awake and not began.has(foe.id):
					began[foe.id] = world.time
					check.call(foe.state in ["peer", "stone"] and Eyes.open(world, foe, world.heroes[0]), "seed %d: a %s wakes as %s" % [400 + i, foe.kind, foe.state])
				if foe.state in ["windup", "strike"] and began.has(foe.id):
					check.call(world.time - began[foe.id] >= Foe.PEER - 0.05, "seed %d: a %s strikes %.2f s after its eyes opened" % [400 + i, foe.kind, world.time - began[foe.id]])
					began.erase(foe.id)
					foe.hp = 0
		check.call(world.foes.all(func(foe: Foe) -> bool: return foe.room != room.id or foe.awake), "seed %d: some of the room sleep on" % (400 + i))
	# a blow wakes it at once
	var world := _husk()
	world.foes[0].go("peer")
	world.foes[0].t = -1.0
	world.foes[0].hurt(world, 1, Vector2.RIGHT, 0.0, 0)
	check.call(world.foes[0].state == "chase", "struck, it goes on looking: " + world.foes[0].state)


func _walls() -> void:
	var tried := 0
	for i in 60:
		var world := World.new(i, 1, i % 3 + 1, Place.HALLS)
		for foe in world.foes:
			var room := world.dungeon.rooms[foe.room]
			for angle in 8:
				var p := foe.pos + Vector2.from_angle(angle * TAU / 8.0) * 190.0
				if tried > 40 or world.dungeon.is_solid(p) or world.dungeon.room_at(p) == room or world.dungeon.clear_line(p, foe.pos):
					continue
				if world.foes.any(func(other: Foe) -> bool: return other.room == foe.room and other.pos.distance_to(p) < Foe.NOTICE and world.dungeon.clear_line(p, other.pos)):
					continue
				tried += 1
				world.heroes[0].pos = p
				_go(world, 5)
				check.call(not foe.awake, "seed %d: a %s wakes through a wall" % [i, foe.kind])
				break
	check.call(tried > 5, "no foe stands behind a wall: %d" % tried)


# On the first floor one arm at a time, on the third three, one more for a friend. The others wait where they can be seen.
func _turns() -> void:
	for depth: int in [1, 2, 3]:
		var world := World.new(7, 1, depth, Place.HALLS)
		world.god = true
		world.foes.clear()
		var hero := world.heroes[0]
		hero.pos = world.dungeon.rooms[0].center() + Vector2(0, 60)
		for i in 6:
			var husk := world.spawn("husk", world.dungeon.slide(hero.pos + Vector2.from_angle(i * TAU / 6.0) * 90.0, Vector2.ZERO, 14.0), 0)
			husk.awake = true
			husk.go("chase")
		var most := 0
		var last := -9.0
		var near := 0.0
		for i in 60 * 8:
			_go(world, 1)
			most = maxi(most, world.foes.filter(func(foe: Foe) -> bool: return foe.state == "windup").size())
			near += world.foes.filter(func(foe: Foe) -> bool: return foe.pos.distance_to(hero.pos) < 80.0).size() / 480.0
			for e in world.events:
				if e.name == "claw":
					if depth == 1 and last > 0.0:
						check.call(world.time - last > 1.4, "on floor 1 the next blow comes after %.2f s" % (world.time - last))
					last = world.time
			world.events.clear()
		check.call(most >= 1 and most <= depth, "on floor %d %d husks swing at once" % [depth, most])
		check.call(last > 0.0 and (near < 2.5 or depth > 1), "on floor %d %.1f husks stand on top of me, last blow at %.1f" % [depth, near, last])


# A line about a foe only while it is on the screen, learnt only when it could be read.
func _tips() -> void:
	var world := _husk(120.0)
	world.god = true
	var tips := Tips.new()
	tips.known = ["light", "light2", "throw", "strike", "take", "dash"]
	world.foes[0].hp = 500
	tips.hear({"name": "wake", "kind": "husk"}, world, 0)
	check.call(not tips.known.has("husk"), "a line counts as read before it is there")
	world.foes[0].pos.x += 900.0
	tips.advance(world, world.heroes[0], World.DT)
	check.call(tips.text == "", "the tip speaks of a husk far away: " + tips.text)
	world.foes[0].pos.x -= 900.0
	for i in 60:
		tips.advance(world, world.heroes[0], World.DT)
	check.call(tips.text == Tips.FOES.husk and not tips.known.has("husk"), "no word about the husk in view: " + tips.text)
	world.foes[0].pos.x += 900.0
	tips.advance(world, world.heroes[0], World.DT)
	check.call(tips.alpha < 0.3, "the line stays when the husk is gone")
	world.foes[0].pos.x -= 900.0
	for i in 240:
		tips.advance(world, world.heroes[0], World.DT)
	check.call(tips.known.has("husk") and tips.text != Tips.FOES.husk, "it never counts as read")
	# who knows them all is left in peace
	var old := Tips.new()
	old.known = tips.known + Tips.FOES.keys()
	old.advance(world, world.heroes[0], World.DT)
	check.call(old.text == "", "an old hand is told: " + old.text)
	# the same blow twice
	for i in 2:
		tips.hear({"name": "hurt", "id": 0, "by": "husk"}, world, 0)
	for i in 30:
		tips.advance(world, world.heroes[0], World.DT)
	check.call(tips.text == Tips.BLOWS.husk, "two blows taken, and the tip says: " + tips.text)
	for table: Dictionary in [Tips.FOES, Tips.BLOWS, Tips.LAWS]:
		for line: String in table.values():
			check.call(line.split(" ", false).size() <= 11, "too long to read in a fight: " + line)


# From the floor an ankle is caught: it stands still, and a kill feeds the flame.
func _floor() -> void:
	var world := _husk(60.0)
	var hero := world.heroes[0]
	world.flame.fuel = 20.0
	hero.hurt(world, 9, Vector2.LEFT, "husk")
	_go(world, 40)
	check.call(hero.down and world.over == "" and hero.falls == 1, "no time to try anything")
	var pad := Pad.new()
	pad.buttons = Pad.STRIKE
	pad.aim = world.foes[0].pos
	_go(world, 2, pad)
	check.call(world.foes[0].state == "held", "the ankle is not caught: " + world.foes[0].state)
	var at := world.foes[0].pos
	_go(world, 30)
	check.call(world.foes[0].pos.distance_to(at) < 1.0, "it walks away with a hand on its ankle")
	_go(world, 120, pad)
	check.call(world.foes.is_empty() and world.flame.fuel > 22.0, "a kill from the floor feeds the flame to %.0f" % world.flame.fuel)
	_go(world, 90)
	check.call(not hero.down and hero.hp == 2, "fed again, the flame lifts nobody")
	# out in the dark: the kill lights it
	world = _husk(60.0)
	hero = world.heroes[0]
	world.dungeon.rooms[0].lit = false
	world.flame.hurt(world, 200.0)
	hero.hurt(world, 9, Vector2.LEFT, "husk")
	pad.aim = world.foes[0].pos
	_go(world, 200, pad)
	check.call(world.flame.burning, "a kill from the floor does not light the flame")


# Alone one crawls to the flame. Every fall leaves less time, and it ends.
func _alone() -> void:
	var world := World.new(7)
	world.foes.clear()
	var hero := world.heroes[0]
	var middle := world.dungeon.rooms[0].center()
	world.flame.drop(world)
	world.flame.fuel = 40.0
	world.flame.pos = middle + Vector2(210, 60)
	hero.pos = middle + Vector2(-90, 60)
	hero.hurt(world, 9, Vector2.ZERO, "husk")
	_go(world, 90)
	var pad := Pad.new()
	pad.move = Vector2.RIGHT
	check.call(hero.down and hero.chill > 0.1, "lifted out of the light")
	_go(world, 240, pad)
	check.call(not hero.down, "crawling to the flame does not help, %.0f away of %.0f, rise %.2f, chill %.2f" % [hero.pos.distance_to(world.flame.pos), Fallen.reach(world.flame), hero.rise, hero.chill])
	var times: Array[float] = []
	for falls: int in [0, 2, 9]:
		world = World.new(7)
		world.foes.clear()
		world.flame.hurt(world, 200.0)
		hero = world.heroes[0]
		hero.falls = falls
		hero.hurt(world, 9, Vector2.ZERO, "husk")
		while world.over == "" and world.time < 30.0:
			_go(world, 1)
		times.append(world.time)
	check.call(times[0] > 8.0 and times[1] < times[0] - 1.0 and times[2] < times[1] and times[2] > 2.0, "the ring lasts %s" % [times])


# The flame lies out of reach: what is felled from the floor calls it.
func _far() -> void:
	var world := _husk(60.0)
	var hero := world.heroes[0]
	world.flame.drop(world)
	world.flame.pos = world.dungeon.rooms[1].center() + Vector2(60, 60)
	world.foes[0].hp = 5
	hero.hurt(world, 9, Vector2.LEFT, "husk")
	_go(world, 40)
	var pad := Pad.new()
	pad.buttons = Pad.STRIKE
	pad.aim = world.foes[0].pos
	_go(world, 3, pad)
	_go(world, 130)
	check.call(not hero.down, "the flame does not come: %.0f away" % hero.pos.distance_to(world.flame.pos))


# Whatever happened, the tip on the floor names something that can be done.
func _ends() -> void:
	for kind: String in ["husk", "shade", "warden", ""]:
		for fuel: float in [0.0, 20.0, 90.0]:
			for far: bool in [false, true]:
				var world := _husk(80.0)
				world.foes.clear()
				if kind != "":
					world.spawn(kind, world.heroes[0].pos + Vector2(80, 0), 0).awake = true
				world.flame.drop(world)
				if far:
					world.flame.pos = world.dungeon.rooms[1].center()
				world.flame.hurt(world, 100.0 - fuel)
				world.heroes[0].hurt(world, 9, Vector2.LEFT, "husk")
				var tips := Tips.new()
				_go(world, 3)
				tips.advance(world, world.heroes[0], World.DT)
				var does := ["crawl", "ankle", "lifts"].any(func(word: String) -> bool: return tips.text.to_lower().contains(word))
				check.call(does, "on the floor by a %s with %.0f in the flame: %s" % [kind, fuel, tips.text])


func _wound(by: String, more := {}) -> Dictionary:
	var one := {"by": by, "t": 50.0, "depth": 1, "lit": true, "husks": 1, "dash": true, "held": true, "far": false, "weak": false, "rift": false}
	one.merge(more, true)
	return one


func _lessons() -> void:
	for case: Array in [
			["crowd", [_wound("husk", {"husks": 3}), _wound("husk", {"husks": 4})]],
			["dash", [_wound("shade"), _wound("husk"), _wound("husk")]],
			["back", [_wound("husk", {"dash": false})]],
			["dark", [_wound("husk", {"lit": false}), _wound("husk", {"lit": false})]],
			["leap", [_wound("shade"), _wound("shade", {"weak": true})]],
			["stone", [_wound("warden")]],
			# on the moon plate, far from the flame, nobody can keep it beside them
			["rift", [_wound("husk", {"rift": true, "lit": false, "far": true}), _wound("husk", {"rift": true, "lit": false, "far": true})]],
			["rift", [_wound("husk", {"rift": true, "husks": 4, "weak": true})]],
			["embers", [_wound("cold", {"rift": true, "weak": true})]],
			["cold", [_wound("cold", {"weak": true})]],
			["drinker", [_wound("ring"), _wound("drinker"), _wound("drinker")]],
			# another fight, long ago
			["leap", [_wound("husk", {"t": 1.0}), _wound("husk", {"t": 2.0}), _wound("husk", {"t": 3.0}), _wound("shade", {"t": 60.0})]]]:
		var hero := Hero.new()
		hero.wounds.assign(case[1])
		check.call(Lesson.choose(hero) == case[0], "%s teaches %s" % [case[1].map(func(one: Dictionary) -> String: return one.by), Lesson.choose(hero)])
		check.call(Lesson.say(hero) != "" and not Lesson.say(hero).contains("%"), "the lesson says: " + Lesson.say(hero))
	for by: String in Menu.FELLED:
		check.call(Lesson.SAID.has(Lesson.of(_wound(by))), "nothing is learnt from " + by)
	# from a real fight
	var world := _husk()
	for i in 3:
		world.spawn("husk", world.heroes[0].pos + Vector2(-60, 20 * i), 0).awake = true
	world.heroes[0].hurt(world, 1, Vector2.LEFT, "husk")
	check.call(Lesson.choose(world.heroes[0]) == "crowd" and Lesson.say(world.heroes[0]).begins_with("Four husks"), "four husks teach: " + Lesson.say(world.heroes[0]))


# The next run says it when that danger is back, once. R goes down again, keys of the fight do not.
func _again() -> void:
	var world := _husk(120.0)
	var tips := Tips.new()
	tips.known = ["strike", "light", "light2", "husk"]
	tips.lesson = "leap"
	tips.advance(world, world.heroes[0], World.DT)
	check.call(tips.lesson == "leap", "the lesson about shades comes for a husk")
	tips.lesson = "dash"
	tips.advance(world, world.heroes[0], World.DT)
	check.call(tips.text == Lesson.SAID.dash[1] and tips.lesson == "", "the lesson does not come back: " + tips.text)
	var menu := Menu.new()
	menu.party = Party.new()
	var chosen: Array[String] = []
	menu.chosen.connect(func(what: String) -> void: chosen.append(what))
	menu.open(Menu.END)
	menu.time = 1.0
	menu._order = ["restart", "title"] as Array[String]
	for key: Key in [KEY_W, KEY_A, KEY_S, KEY_D, KEY_SPACE, KEY_E]:
		var event := InputEventKey.new()
		event.physical_keycode = key
		menu.typed(event)
	check.call(chosen.is_empty(), "a key of the fight ends the last screen: %s" % [chosen])
	var event := InputEventKey.new()
	event.physical_keycode = KEY_R
	menu.typed(event)
	check.call(chosen.size() == 1 and chosen[0] == "restart", "R does not go down again: %s" % [chosen])
	menu.free()
