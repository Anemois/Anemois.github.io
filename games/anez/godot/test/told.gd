extends RefCounted
## You are told at the moment it matters: the question before a night in need, the one voice, and what the end teaches.
## Run by run.gd. Whether a newcomer gets through the first night by it: seen_table.gd, `new`.

var expect: Callable


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/told.gd").new()
	t.expect = expect_
	t._two_jobs()
	t._asked()
	t._asked_together()
	t._danger()
	t._learned()
	t._taught()
	t._not_petrol()
	t._newcomers()


## One step with these hands, as main.gd does it.
func _press(world: World, ask: Ask, ready := false, use := false, me := 0) -> void:
	var o := Order.new()
	o.aim = Vector2(30, 20)
	o.ready = ready
	o.use = use
	ask.hear(o, world, me)
	world.step({me: o})
	world.events.clear()


func _asked() -> void:
	var world := World.new(1, 5)
	var ask := Ask.new()
	_press(world, ask, true)
	var text := " / ".join(ask.text)
	expect.call(world.phase == World.DAY and ask.text and "8 OF 92" in text and "5 CANS" in text, "Enter in the first second is asked about, with what is at stake (%s)" % text)
	_press(world, ask)
	_press(world, ask, true)
	expect.call(world.phase == World.NIGHT, "and pressing it again starts the night")

	world = World.new(1, 5)
	ask = Ask.new()
	world.players[0].carrying = 26
	world.fuel = 60.0
	world.players[0].pos = Block.BELL + Vector2(0, 1.5)
	for i in 60:
		_press(world, ask, false, true)
	expect.call(world.phase == World.DAY and "26 SECONDS" in ask.text[0], "holding E at the bell with a can in my arms is asked about too (%s)" % " / ".join(ask.text))
	_press(world, ask)
	for i in 40:
		_press(world, ask, false, true)
	expect.call(world.phase == World.NIGHT, "and holding it once more starts the night")

	world = World.new(1, 5)
	ask = Ask.new()
	_press(world, ask, true)
	var o := Order.new()
	o.move = Vector2(0, 1)
	for i in 30 * 4:
		ask.hear(o, world, 0)
		world.step({0: o})
	expect.call(ask.text.is_empty() and world.phase == World.DAY, "walking off makes the question go away")
	_press(world, ask, true)
	expect.call(world.phase == World.NIGHT, "and it comes once a day at most")

	var quiet := 0
	for case in 3:
		world = World.new(1, 5)
		ask = Ask.new()
		match case:
			0: world.cans.clear()
			1: world.fuel = 40.0
			2:
				world.fuel = World.TANK
				world.players[0].carrying = 12
		_press(world, ask, true)
		quiet += int(world.phase == World.NIGHT)
	expect.call(quiet == 3, "nobody is asked when nothing is left to fetch, with light enough, or with no room in the tank (%d of 3)" % quiet)


## A guest is asked on their own screen, before their "ready" travels; and only whoever starts the night.
func _asked_together() -> void:
	var world := World.new(2, 5)
	var host := Ask.new()
	var guest := Ask.new()
	_press(world, host, true)
	expect.call(host.text.is_empty() and world.players[0].ready, "with friends nobody is asked while another is still at work")
	_press(world, guest, true, false, 1)
	var first := guest.text.size() == 2 and not world.players[1].ready and world.phase == World.DAY
	_press(world, guest, false, false, 1)
	_press(world, guest, true, false, 1)
	expect.call(first and world.phase == World.NIGHT, "whoever would start it is, and then it starts")


func _night(luck := 7) -> World:
	var world := World.new(1, luck)
	world.wish = Kinds.PLAIN
	world._begin_day()
	world._begin_night()
	world.horde = Horde.new()
	world.spawned = 0
	world.fuel = 60.0
	return world


func _say(world: World, learned := {}) -> String:
	return Advice.now(world, 0, learned).get("what", "")


func _danger() -> void:
	var world := _night()
	var p := world.players[0]
	var can := world.cans[0]
	p.pos = Vector2(can.x, can.y) + Vector2(5, 0)
	world.fuel = 0.0
	var said := Advice.now(world, 0, {})
	expect.call(said.what == "can" and said.urgent and world.cans.any(func(c: Vector3) -> bool: return said.at == Vector2(c.x, c.y)), "in the dark there is one thing to do: %s" % said.text)
	p.carrying = 26
	var order := [_say(world)]
	p.carrying = 0
	p.crowding = 4
	order.append(_say(world))
	p.crowding = 0
	world.fuel = 50.0
	world.power = false
	order.append(_say(world))
	world.power = true
	world.fuel = 8.0
	order.append(_say(world))
	world.fuel = World.TANK
	p.pos = Vector2(8, 24)
	order.append(_say(world))
	expect.call(order == ["pour", "shove", "fix", "can", "back"], "danger first: pour, shove, start the generator, fetch before it is dark, come back (%s)" % [order])
	world.fuel = 0.0
	world.time = World.NIGHT_TIME - 3.0
	expect.call("DAWN" in Advice.now(world, 0, {}).text, "nobody is sent for a can that comes too late")
	world.time = 30.0
	world.fuel = 60.0
	var knows := {}
	for lesson in Voice.LESSONS:
		knows[lesson] = Advice.TAUGHT
	var silent := _say(world, knows) == ""
	p.crowding = 4
	silent = silent and _say(world, knows) == ""
	world.fuel = 0.0
	expect.call(silent and _say(world, knows) == "can", "who knows it all hears nothing, but in the dark everybody is told")


## What has been done on two days is known, and the file remembers. Old files still load.
func _learned() -> void:
	var voice := Voice.new()
	var world := World.new(1, 5)
	voice.done("petrol", world)
	voice.done("petrol", world)
	var once: int = voice.learned.petrol
	world.night = 2
	voice.done("petrol", world)
	voice.hear(world, 0)
	expect.call(once == 1 and voice.learned.petrol == 2 and voice.said.get("what", "") != "can", "petrol fetched on two days need not be explained again (now: %s)" % voice.said.get("what", "nothing"))
	var book := Book.read(JSON.parse_string(JSON.stringify({"version": 3, "best": Book.far(1, 0, 0, 5), "learned": {"petrol": 2, "nonsense": 9, "shove": -3, "build": "x"}})))
	expect.call(book.learned.petrol == 2 and not book.learned.has("nonsense") and book.learned.shove == 0 and book.learned.build == 0, "the file remembers the lessons, and takes no nonsense")
	var veteran := Book.read({"version": 2, "best": Book.far(2, 1, 0, 900)})
	var beginner := Book.read({"version": 2, "best": Book.far(1, 0, 0, 40)})
	expect.call(Advice.knows(veteran.learned, "petrol") and not Advice.knows(beginner.learned, "petrol") and Advice.knows(Book.read({"version": 1, "nights": 2, "kills": 3}).learned, "petrol"), "who held a night before there were lessons knows them")

	voice = Voice.new()
	world = World.new(1, 5)
	var told := 0
	for i in 30 * 40:
		voice.hear(world, 0)
		told += int(voice.said.get("what", "") == "can")
	expect.call(told > 30 * 15 and told < 30 * 30, "who doesn't listen is left alone for a while, and told again (%d of 40 s)" % (told / 30))


## Dying in the dark: what is said must be so.
func _taught() -> void:
	var world := _night()
	var p := world.players[0]
	world.fuel = 0.05
	world.cans = [Vector3(20.5, 24.5, 26), Vector3(40.5, 24.5, 12)]
	p.pos = Vector2(28.5, 27.5)
	for i in 30 * 9:
		world.step({})
	world.hurt_player(p, 500.0, Vector2.RIGHT)
	world.step({})
	var taught := Lesson.of(world, 0, world.lost_at)
	var steps := Steps.between(p.pos, Vector2(20.5, 24.5))
	expect.call(world.phase == World.LOST and taught.kind == "can" and taught.cans == [26, 12] and absf(taught.steps - steps) < 1.0 and steps < 14.0 and absf(taught.died - taught.out - 9.0) < 0.2, "the end names the nearest can, how far it was, and how long it was dark (%s)" % " ".join(taught.get("text", [])))
	expect.call(world.blackouts.size() == 1 and absf(world.blackouts[0].y - world.blackouts[0].x - 9.0) < 0.3, "and the bar of the night knows when it was dark")

	world = _night()
	p = world.players[0]
	world.fuel = 0.05
	p.carrying = 26
	p.pos = Vector2(20, 24)
	for i in 30 * 5:
		world.step({})
	world.hurt_player(p, 500.0, Vector2.RIGHT)
	world.step({})
	taught = Lesson.of(world, 0, world.lost_at)
	expect.call(taught.get("kind", "") == "arms" and "IN YOUR ARMS" in taught.text[1], "a can in the arms of whoever died is named as that (%s)" % taught.get("text", ["", "-"])[1])

	# a friend bleeds out while the other goes on
	var two := World.new(2, 7)
	two._begin_night()
	two.horde = Horde.new()
	two.fuel = 0.05
	two.cans = [Vector3(20.5, 24.5, 26)]
	for i in 30 * 6:
		two.step({})
	two.hurt_player(two.players[1], 500.0, Vector2.RIGHT)
	var short := Lesson.short(Lesson.of(two, 1, two.time))
	expect.call("STEPS AWAY: +26" in short, "a friend on the ground learns it while the others go on (%s)" % short)


## Nothing about petrol when petrol would not have helped.
func _not_petrol() -> void:
	var out := []
	for case in 5:
		var world := _night()
		var p := world.players[0]
		match case:
			0: pass  # caught in the light
			1:  # the generator broken, with petrol in it
				world.hurt_generator(1000.0)
			2:  # not a drop left
				world.fuel = 0.05
				world.cans = []
			3:  # lightning
				world.kind = Kinds.STORM
				world.fuel = 0.05
			4: world.fuel = 7.0  # dark for a second only
		for i in 30 * (8 if case == 4 else 6):
			world.step({})
		world.hurt_player(p, 500.0, Vector2.RIGHT)
		world.step({})
		out.append(Lesson.of(world, 0, world.lost_at).get("kind", ""))
	expect.call(out == ["", "broken", "", "", ""], "caught in the light, without a drop left, in a storm or at once: no word of petrol; a broken generator is named (%s)" % [out])


## A small part of seen_table.gd, on two lucks.
func _newcomers() -> void:
	var seen: GDScript = load("res://test/seen.gd")
	var reads := 0
	var ignores := 0
	for luck in [22000, 22012]:
		reads += int(seen.newcomer(luck, true).held as bool)
		ignores += int(seen.newcomer(luck, false).held as bool)
	expect.call(reads == 2 and ignores < reads, "a newcomer who follows the voice gets through night 1, one who doesn't hardly (%d and %d of 2)" % [reads, ignores])


## In the dark each of two hears what their job is: one the can, the other a car to call them away with.
func _two_jobs() -> void:
	var world := World.new(2, 7)
	world.noises.cars = [0, 1, 2, 3]
	world._begin_night()
	world.horde = Horde.new()
	world.fuel = 0.0
	world.players[0].job = Fighter.PETROL
	world.players[1].job = Fighter.NOISE
	var one := Advice.now(world, 0, {})
	var other := Advice.now(world, 1, {})
	expect.call(one.what == "can" and other.get("what", "") == "car" and other.urgent, "in the dark one hears of petrol, the other of a car (%s / %s)" % [one.text, other.get("text", "nothing")])
	world.quiet = 5
	expect.call(Advice.now(world, 1, {}).get("what", "") != "car", "and no second car while one is calling them")
