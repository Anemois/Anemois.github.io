extends RefCounted
## The three rules of the street: petrol burns, water carries current, and both do it to whoever stands there. One check
## a rule and one for each way they come together, and that a guest sees and does all of it. Run by run.gd.

const STREET := Vector2(16.5, 23.5)  # the middle of the main street, west

var expect: Callable
var kinds: GDScript = load("res://test/kinds.gd")
var friends: GDScript = load("res://test/friends.gd")
var seen: Dictionary = {}  # event -> how many, since the last go()


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/ground.gd").new()
	t.expect = expect_
	t._spill()
	t._fuse()
	t._light()
	t._shown()
	t._told()
	t._body()
	t._sparks()
	t._can()
	t._boards()
	t._players()
	t._water()
	t._lamp()
	t._drain()
	t._storm()
	t._car()
	t._chain()
	t._clean()
	t._guest()
	t._speed()


## A night without a horde of its own, and nothing that could go up by accident.
func night(kind := Kinds.PLAIN, tidy := true) -> World:
	var world: World = kinds.night(kind)
	world.horde = Horde.new()
	world.total = 0
	world.spawned = -9999
	world.cans.clear()
	world.players[0].pos = Vector2(30, 28)
	if tidy:
		world.barrels.clear()
		world.ground.wrecks.assign(range(Block.CARS.size()))
	return world


func go(world: World, seconds: float, o: Order = null) -> void:
	seen = {}
	var one := Order.new()
	for what: String in (["move", "aim", "fire", "shove", "use", "throw", "gun"] if o else []):
		one.set(what, o.get(what))
	for i in roundi(seconds * 30.0):
		world.step({0: one})
		for e in world.events:
			seen[e.what] = seen.get(e.what, 0) + 1
		world.events.clear()


func crowd(world: World, at: Vector2, many: int, kind := Horde.WALKER, pace := 0.01) -> void:
	for i in many:
		world.horde.add(at + Vector2.from_angle(i * 2.4) * 0.28 * sqrt(i), kind, pace)


func aimed(at: Vector2, what := "") -> Order:
	var o := Order.new()
	o.aim = at
	o.gun = Fighter.NAILER
	if what:
		o.set(what, true)
	return o


func many(cells: Variant) -> int:
	var n := 0
	for c: Variant in cells:
		n += int(c > 0)
	return n


func _spill() -> void:
	var world := World.new(1, 7)
	world.horde = Horde.new()
	var p := world.players[0]
	world.cans.clear()
	world.crates.clear()
	p.pos = Vector2(8.5, 23.5)
	p.carrying = 6
	var o := aimed(Vector2(30, 23.5))
	go(world, 0.1, o)
	o.use = true
	go(world, 0.3, o)
	expect.call(p.task == "spill" and many(world.ground.petrol) == 1, "holding E with a can spills it")
	o.move = Vector2.RIGHT
	go(world, 1.0, o)
	var half := many(world.ground.petrol)
	o.use = false
	go(world, 0.5, o)
	expect.call(half >= 3 and many(world.ground.petrol) == half and p.carrying == 6 - half / 2, "letting go keeps the rest in the can (%d m, %d left)" % [half, p.carrying])
	o.use = true
	go(world, 4.0, o)
	expect.call(p.carrying == 0 and many(world.ground.petrol) == 12, "six seconds of light are a trail of 12 m (%d)" % many(world.ground.petrol))
	go(world, 1.0, aimed(Vector2(30, 23.5), "use"))
	world._begin_night()
	expect.call(many(world.ground.petrol) == 12 and world.deeds.fire == 0, "and it is still there at night")
	p.pos = Block.GENERATOR + Vector2(0, 2)
	p.carrying = 12
	world.fuel = 5.0
	go(world, 1.0, aimed(Vector2(30, 30), "use"))
	expect.call(p.carrying == 0 and world.fuel > 15.0, "at the generator the can is poured in, not spilled")


func _fuse() -> void:
	var world := night()
	world.ground.trail(Vector2(8.5, 23.5), Vector2(24.5, 23.5))
	world.ground.light(Vector2(8.5, 23.5))
	go(world, 0.7)
	var part := many(world.ground.fire)
	go(world, 0.8)
	expect.call(part > 5 and part < 12 and many(world.ground.fire) == 17 and many(world.ground.petrol) == 0, "fire runs along the trail like a fuse (%d m after 0.7 s, then all 17)" % part)
	go(world, Ground.BURNS)
	expect.call(many(world.ground.fire) == 0, "each metre burns %d s" % Ground.BURNS)


## In the dark they run and tear at boards like mad, not where something burns.
func _light() -> void:
	var gone := {}
	for lit: bool in [false, true]:
		var world := night()
		world.fuel = 0.0
		world.rush = 1.0
		world.players[0].pos = Vector2(24, 23.5)
		if lit:
			world.ground.trail(Vector2(10.5, 21.5), Vector2(14.5, 21.5))
			world.ground.light(Vector2(10.5, 21.5))
			go(world, 0.6)
		crowd(world, Vector2(10.5, 24.5), 1, Horde.WALKER, 2.0)
		world.horde.kind[0] = Horde.BIG
		world.planks = 1
		world.place(Vector2(16.5, 23.5), 1, world.players[0])
		go(world, 1.5)
		gone[lit] = world.horde.x[0] - 10.5
		world.hurt_boards(world.boards[0].cells[0], 10.0, Vector2.RIGHT)
		gone[str(lit)] = World.BOARDS_HEALTH - world.boards[0].health
	expect.call(gone[true] < gone[false] * 0.7, "fire is light: beside it they walk in the dark, too (%.1f m instead of %.1f)" % [gone[true], gone[false]])
	expect.call(gone["true"] < gone["false"] * 0.5, "and don't tear at the boards like mad (%d instead of %d)" % [gone["true"], gone["false"]])


## What a shove would do is the same as what it does.
func _shown() -> void:
	var world := World.new(1, 7)
	world.horde = Horde.new()
	var p := world.players[0]
	p.pos = Block.HYDRANTS[0] + Vector2(0, 1.2)
	var it := Reach.thing(world, p, p.pos)
	var before := Reach.of(world, p, it)
	expect.call(it == ["hydrant", 0] and before.word == "IT FLOODS" and not before.live, "beside a hydrant the street shows how far it will flood")
	go(world, 0.1, aimed(Block.HYDRANTS[0], "shove"))
	go(world, 8.0)
	expect.call(many(world.ground.water) == before.cells.size(), "and so far it does (%d m)" % before.cells.size())
	p.pos = Block.LAMPS[3] + Vector2(-1.2, 0)
	it = Reach.thing(world, p, p.pos)
	before = Reach.of(world, p, it)
	expect.call(it == ["lamp", 3] and before.live and before.cells.size() == many(world.ground.water), "beside a lamp, all the water that will be live with it")
	expect.call(Words.waits(world) == "NOTHING STANDS IN THEIR WAY", "water without a lamp is not counted as a trap")
	go(world, 0.1, aimed(Block.LAMPS[3], "shove"))
	go(world, 0.1)
	expect.call(many(world.ground.wired) == before.cells.size() and many(world.ground.live) == 0, "by day one sees that it will be live, and it does nothing yet")
	var over := func(_p: Vector2, _high: float) -> Vector2: return Vector2.ZERO
	expect.call("COSTS LIGHT" in Hints._street(world, p, {}, over)[0][0], "and what it will cost: %s" % Hints._street(world, p, {}, over)[0][0])
	world.ground.trail(Vector2(38, 23.5), Vector2(43, 23.5))
	expect.call(Words.waits(world) == "%d M OF PETROL AND LIVE WATER IN THEIR WAY" % many(world.ground.petrol), "the night's first words count the traps: %s" % Words.waits(world))
	world._begin_night()
	go(world, 0.1)
	expect.call(many(world.ground.live) == before.cells.size(), "and at night it is")
	world.kind = Kinds.STORM
	p.pos = Block.HYDRANTS[3] + Vector2(0, 1.2)
	expect.call(Reach.of(world, p, Reach.thing(world, p, p.pos)).word == "LIVE AT EACH LIGHTNING", "before a storm it says that no lamp is needed")
	p.pos = Block.LAMPS[9] + Vector2(-1.2, 0)
	expect.call(Reach.thing(world, p, p.pos).is_empty(), "beside a lamp with no water in reach it says nothing")
	# the sign that says RIGHT CLICK stands there exactly as long as a right click works
	var wrong := 0
	for step in 60:
		p.pos = Block.HYDRANTS[4] + Vector2(-step * 0.1 - 0.3, 0)
		var signs := Hints._street(world, p, {}, over)
		wrong += int(world.ground.at_hand(p.pos, Block.HYDRANTS[4]).is_empty() == (not signs.is_empty() and "RIGHT CLICK" in signs[0][0]))
	expect.call(wrong == 0, "RIGHT CLICK: OPEN IT is only said where it works (%d wrong)" % wrong)


## The morning after, the same thing on purpose: once, near where I am.
func _told() -> void:
	var world := World.new(1, 7)
	world.night = 2
	world.wish = Kinds.RUNNERS
	world._begin_day()
	for i in 60:
		world.step({})
	world.deeds = {"gun": 200, "fire": 31, "current": 12, "blast": 0}
	var p := world.players[0]
	var knows := {"petrol": 1}
	expect.call(Advice.now(world, 0, knows).get("what", "") != "water", "nothing about water far from any")
	p.pos = Block.HYDRANTS[0] + Vector2(3, 2)
	var say := Advice.now(world, 0, knows)
	expect.call(say.what == "water" and "12" in say.text and say.at == Block.HYDRANTS[0], "beside a hydrant on their way: %s" % say.text)
	var voice := Voice.new()
	voice.learned = knows.duplicate()
	var said := 0.0
	for i in 30 * 40:
		voice.hear(world, 0)
		said += World.STEP * float(voice.said.get("what", "") == "water")
	expect.call(said > 5.0 and said < Voice.PATIENT + 1.0, "it is said once a day, for %d s" % roundi(said))
	world.ground.open_hydrant(0)
	say = Advice.now(world, 0, knows)
	expect.call(say.what == "lamp" and Advice.lamp_by(world.ground, 0) == 3, "then the lamp: %s" % say.text)
	world.ground.fell(3, Vector2.RIGHT)
	expect.call(Advice.now(world, 0, knows).get("lesson", "") != "water" and Advice.now(world, 0, {"petrol": 1, "water": 1}).get("lesson", "") != "water", "and no more when it lies in the water, or when they know")
	p.pos = Vector2(16.5, 23.5)
	p.carrying = 12
	world.fuel = 20.0
	var first := Advice.now(world, 0, knows)
	world.fuel = 60.0
	say = Advice.now(world, 0, knows)
	expect.call(first.what == "pour" and say.what == "fire" and "31" in say.text, "with a can and light enough: %s" % say.text)
	p.task = "spill"
	expect.call(Advice.now(world, 0, knows).is_empty(), "while it is spilled nobody says to bring it home")


func _body() -> void:
	var world := night()
	world.ground.spill(STREET)
	world.ground.light(STREET)
	crowd(world, STREET, 1)
	go(world, 2.4)
	expect.call(world.horde.count == 0 and world.deeds.fire == 1, "who walks into fire is dead after two seconds")
	world = night()
	crowd(world, STREET, 120)
	world.ground.kindle(world.horde, 0)
	go(world, 12.0)
	expect.call(world.deeds.fire > 3 and world.deeds.fire < 60 and world.ground.burning == 0, "a burning body takes some of a thick crowd along, and it dies out (%d of 120)" % world.deeds.fire)
	world = night()
	world.ground.trail(STREET, STREET + Vector2(6, 0))
	crowd(world, STREET, 1)
	world.ground.kindle(world.horde, 0)
	go(world, 1.0)
	expect.call(many(world.ground.fire) == 7, "a burning body lights petrol")


func _sparks() -> void:
	for how: String in ["nail", "shell", "cracker", "blast"]:
		var world := night()
		var p := world.players[0]
		p.pos = STREET + Vector2(3, 0)
		world.ground.trail(STREET, STREET + Vector2(0, 3))
		var o := aimed(STREET)
		match how:
			"nail": o.fire = true
			"shell":
				o.fire = true
				o.gun = Fighter.SHOTGUN
			"cracker": o.throw = true
			"blast": world.explode(STREET + Vector2(3, 1))
		go(world, 1.2, o)
		expect.call(many(world.ground.fire) == 4 and seen.get("fire", 0) >= 1, "a %s lights petrol" % how)


func _can() -> void:
	var world := night()
	var p := world.players[0]
	p.pos = STREET + Vector2(6, 0)
	world.cans.append(Vector3(STREET.x, STREET.y, 26))
	go(world, 0.6, aimed(STREET, "fire"))
	expect.call(world.cans.is_empty() and many(world.ground.fire) + many(world.ground.petrol) == 9, "a can that is shot bursts into a burning puddle, and most of it is lost (%d m)" % many(world.ground.fire))
	world = night()
	p = world.players[0]
	p.pos = STREET
	p.carrying = 26
	var o := aimed(STREET + Vector2(0.3, 0), "fire")
	o.gun = Fighter.SHOTGUN
	go(world, 2.0, o)
	expect.call(world.cans.size() == 1 and many(world.ground.fire) == 0, "but not the one at my feet")
	world = night()
	world.cans.append(Vector3(STREET.x, STREET.y, 12))
	world.ground.trail(STREET - Vector2(4, 0), STREET)
	world.ground.light(STREET - Vector2(4, 0))
	go(world, 1.5)
	expect.call(world.cans.is_empty(), "fire that gets to a can does the same")


func _boards() -> void:
	var world := night()
	world.planks = 5
	world.place(STREET, 1, world.players[0])
	world.place(STREET + Vector2(8, 0), 1, world.players[0])
	world.ground.trail(STREET + Vector2(-1, -1), STREET + Vector2(-1, 1))
	world.ground.light(STREET + Vector2(-1, 0))
	go(world, Ground.BURNS + 1.0)
	expect.call(world.boards.size() == 2 and world.boards[0].health < 1000.0 and world.boards[0].health > 100.0 and world.boards[1].health == World.BOARDS_HEALTH, "boards beside a fire burn down slowly (%d of %d left)" % [world.boards[0].health, World.BOARDS_HEALTH])


func _players() -> void:
	var world := night()
	world.immortal = false
	var p := world.players[0]
	p.pos = STREET
	world.ground.spill(STREET, 5)
	world.ground.light(STREET)
	go(world, 2.0)
	expect.call(p.health < 93.0 and p.health > 70.0, "fire hurts players too (%d after 2 s)" % p.health)


func _water() -> void:
	var world := night()
	var g := world.ground
	g.trail(Vector2(21.5, 23.5), Vector2(11.5, 23.5))
	g.light(Vector2(11.5, 23.5))
	go(world, 1.0)
	g.open_hydrant(0)
	go(world, 1.0)
	var soon := many(g.water)
	go(world, Ground.FLOOD_TIME)
	expect.call(soon > 1 and soon < 30 and many(g.water) > 60 and g.water[Block.cell_of(Vector2(21.5, 27))] == 1 and g.water[Block.cell_of(Vector2(21.5, 18))] == 0, "an open hydrant floods the road from house to house, not the houses (%d m after 1 s, then %d)" % [soon, many(g.water)])
	expect.call(g.fire[Block.cell_of(Vector2(21.5, 23.5))] == 0.0 and g.fire[Block.cell_of(Vector2(11.5, 23.5))] > 0.0, "water puts fire out, only where it is")
	g.spill(Vector2(22.5, 22.5))
	expect.call(many(g.petrol) == 0, "no petrol stays in water")
	crowd(world, Vector2(22.5, 22.5), 1, Horde.RUNNER)
	crowd(world, Vector2(21.5, 23.5), 1)
	world.horde.burn[1] = 3.0
	go(world, 0.2)
	expect.call(world.horde.burn[1] <= 0.0, "it puts out who burns")
	go(world, 3.0)
	expect.call(world.horde.count == 2 and many(g.live) == 0 and world.horde.down[0] <= 0.0 and world.horde.health[0] == Horde.HEALTH[Horde.RUNNER], "without a lamp in it water is only water: nobody slips, nobody is hurt")


func _lamp() -> void:
	var world := night()
	var p := world.players[0]
	var foot := Block.LAMPS[0]
	p.pos = foot + Vector2(1.2, 0)
	go(world, 0.1, aimed(foot, "shove"))
	expect.call(world.ground.lamps.has(0) and world.ground.lamps[0].dot(Vector2.LEFT) > 0.9, "a lamp that is shoved falls away from you")
	p.pos = Block.HYDRANTS[0] + Vector2(0, 1.2)
	go(world, 1.6, aimed(Block.HYDRANTS[0]))
	go(world, 0.1, aimed(Block.HYDRANTS[0], "shove"))
	p.pos = Vector2(30, 28)
	go(world, 8.0)
	expect.call(world.ground.open == [0] and many(world.ground.live) == many(world.ground.water) and many(world.ground.live) > 30, "and in the water of a hydrant it makes all of it live (%d m)" % many(world.ground.live))
	crowd(world, Vector2(21.5, 22.5), 20, Horde.WALKER, 2.0)
	var before := world.fuel
	go(world, 1.0)
	var at := Vector2(world.horde.x[0], world.horde.z[0])
	expect.call(world.horde.count == 20 and at.distance_to(Vector2(21.5, 22.5)) < 1.2 and seen.get("shock", 0) in [3, 4], "bodies stop dead in it and twitch")
	go(world, 2.0)
	expect.call(world.deeds.current == 20 and world.horde.count == 0, "and are dead after two and a half seconds")
	expect.call(before - world.fuel > 3.4 and before - world.fuel < 4.0, "each of them eats light (%.1f s in 3 s)" % (before - world.fuel))
	world.power = false
	go(world, 0.1)
	expect.call(many(world.ground.live) == 0, "without light there is no current")


func _drain() -> void:
	var world := night()
	world.ground.open_hydrant(0)
	world.ground.fell(3, Vector2.RIGHT)
	go(world, 7.0)
	world.fuel = 1.0
	for i in 60:
		world.horde.add(Vector2(20 + i % 6 * 0.6, 21.5 + i / 6 * 0.4), Horde.BIG, 1.0)
	go(world, 0.7)
	expect.call(world.fuel == 0.0 and world.out_at > 0.0 and seen.get("dry", 0) == 1, "a full street empties the tank")
	world.immortal = false
	world.fuel = 50.0
	world.out_at = -1.0
	world.players[0].pos = Vector2(21.5, 21.5)
	world.horde = Horde.new()
	go(world, 1.0)
	expect.call(world.players[0].health < 97.0, "current hurts players, too")


func _storm() -> void:
	var world := night(Kinds.STORM)
	world.ground.open_hydrant(0)
	world.ground.spill(Vector2(33.5, 26.5), 3)
	world.ground.spill(Vector2(50.5, 23.5), 3)
	var at := Kinds.strikes(world.fortune(), world.night)[0]
	go(world, at - 0.2)
	var before := many(world.ground.live)
	go(world, 0.5)
	expect.call(before == 0 and many(world.ground.live) > 30 and not world.lit(), "lightning makes all water live, without a lamp and without light")
	expect.call(many(world.ground.fire) == 3 and many(world.ground.petrol) == 3, "it lights petrol near the generator it strikes")
	go(world, Ground.BOLT)
	expect.call(many(world.ground.live) == 0, "for a moment")
	go(world, Ground.BURNS_WET - Ground.BOLT)
	expect.call(many(world.ground.fire) == 0, "in the rain petrol burns half as long")


func _car() -> void:
	var world := night(Kinds.PLAIN, false)
	var car := 0
	world.noises.cars = [car]
	world.noises.howl(car, world)
	world.ground.trail(Vector2(12.5, 23.5), Vector2(19.5, 23.5))
	crowd(world, Vector2(16, 24.5), 40, Horde.BIG)
	world.ground.light(Vector2(19.5, 23.5))
	go(world, 1.0)
	var hot := world.ground.hot.has(car)
	go(world, 4.0)
	expect.call(hot and seen.get("boom", 0) >= 1 and world.ground.wrecks == [car], "a car that fire gets to goes up %d s later" % Ground.CAR_FUSE)
	expect.call(not world.noises.howling(car) and world.dead_car(Vector2(16, 23.4)) == -1, "it stays a wreck, silent and never wired again")
	world = night()
	crowd(world, Vector2(22.4, 22), 1)
	world.horde.health[0] = 9.0
	world.explode(Vector2(16, 22), true)
	expect.call(world.horde.health[0] <= 0.0 and world.deeds.blast == 1, "it reaches further than a barrel")


## Nobody does more than one shot.
func _chain() -> void:
	var world := night(Kinds.PLAIN, false)
	var p := world.players[0]
	p.pos = Vector2(40, 23.5)
	go(world, 0.5, aimed(Vector2(47.5, 23.5), "fire"))
	go(world, 7.5)
	var taste := many(world.ground.live)
	expect.call(2 in world.ground.cracked and world.ground.lamps.has(4) and taste > 6 and taste < 26, "one nail into a barrel cracks the hydrant and fells the lamp: a live puddle, no more (%d m)" % taste)
	expect.call(world.ground.hot.is_empty() and world.ground.wrecks.is_empty(), "a blast lights no car: only fire does")
	p.pos = Block.HYDRANTS[2] + Vector2(0, 1.2)
	go(world, 0.1, aimed(Block.HYDRANTS[2], "shove"))
	go(world, 8.0)
	expect.call(not 2 in world.ground.cracked and many(world.ground.live) > 60, "whoever opens it by hand has the whole road (%d m)" % many(world.ground.live))


func _clean() -> void:
	var world := night()
	world.ground.open_hydrant(1)
	world.ground.fell(1, Vector2.LEFT)
	world.ground.spill(STREET, 6)
	world.ground.set_hot(2)
	go(world, 5.0)
	world.deeds.fire = 7
	world._begin_dawn()
	var told: int = world.deeds.fire
	world.night = 3
	world._begin_day()
	var g := world.ground
	expect.call(told == 7 and many(g.water) + many(g.petrol) + many(g.fire) + g.open.size() + g.lamps.size() + g.wrecks.size() + g.hot.size() == 0, "a new day begins with a clean street, and the dawn still knows what did it")


## Does what it is told.
class Hand extends Bot:
	var does := Order.new()

	func order(_world: World, _me: Fighter) -> Order:
		return does


func _guest() -> void:
	var link: RefCounted = friends.new(expect, 5)
	var l: Variant = link.join(1)
	link.run(1.0)
	var hand := Hand.new()
	link.bots[1] = hand
	var w: World = link.host.world
	w.wish = Kinds.PLAIN
	w._begin_day()
	w.horde = Horde.new()
	w.cans.clear()
	w.crates.clear()
	var there := w.player(1)
	there.pos = Vector2(8.5, 23.5)
	there.carrying = 12
	var o := aimed(Vector2(30, 23.5))
	hand.does = o
	link.run(0.3)
	o.use = true
	o.move = Vector2.RIGHT
	hand.does = o
	link.run(2.0)
	var g: Ground = l.mirror.world.ground
	expect.call(there.task == "spill" and l.mirror.world.player(1).task == "spill" and many(w.ground.petrol) > 3, "a guest can spill")
	hand.does = aimed(Vector2(30, 23.5))
	link.run(3.0)
	expect.call(g.petrol == w.ground.petrol, "and sees the trail (%d m)" % many(g.petrol))
	there.pos = Block.HYDRANTS[0] + Vector2(0, 1.2)
	hand.does = aimed(Block.HYDRANTS[0], "shove")
	link.run(0.5)
	there.pos = Block.LAMPS[0] + Vector2(1.2, 0)
	hand.does = aimed(Block.LAMPS[0])
	link.run(0.5)
	hand.does = aimed(Block.LAMPS[0], "shove")
	link.run(0.5)
	expect.call(w.ground.open == [0] and w.ground.lamps.has(0), "a guest opens a hydrant and shoves a lamp over by day")
	w._begin_night()
	w.horde = Horde.new()
	w.total = 0
	w.spawned = -9999
	w.fuel = 40.0
	w.immortal = true
	there.pos = Vector2(8.5, 26.0)
	crowd(w, Vector2(12.5, 23.5), 12, Horde.BIG)
	hand.does = aimed(Vector2(8.5, 25.5))
	link.run(6.5)
	var nail := aimed(Vector2(8.5, 23.5), "fire")
	hand.does = nail
	link.run(1.2)
	hand.does = aimed(Vector2(8.5, 25.5))
	link.run(0.4)
	expect.call(many(w.ground.fire) > 3 and same(g, w.ground), "lights it, and sees the same fire, water and current (%d burn, %d live)" % [many(g.fire), many(g.live)])
	var burn := 0
	for i in l.mirror.world.horde.count:
		burn += int(l.mirror.world.horde.burn[i] > 0.0)
	expect.call(burn > 2, "and who burns (%d)" % burn)
	w.ground.open_hydrant(3, false)
	w.ground.set_hot(0)
	link.run(0.4)
	expect.call(g.cracked == [3] and w.ground.cracked == [3], "a guest sees a hydrant that only leaks")
	var hot := g.hot.has(0)
	link.run(4.5)
	expect.call(hot and g.wrecks == w.ground.wrecks and 0 in g.wrecks and l.mirror.world.deeds == w.deeds and w.deeds.blast + w.deeds.fire > 0, "a guest sees a car burn and what is left, and what did it %s" % l.mirror.world.deeds)
	w.ground.trail(Vector2(50.5, 23.5), Vector2(54.5, 23.5))
	var late := Ground.new()
	Wire.set_ground(Wire.put_ground(w.ground, -1), late)
	expect.call(late.petrol == w.ground.petrol and late.wrecks == w.ground.wrecks and late.open == w.ground.open and late.lamps.size() == w.ground.lamps.size() and absi(many(late.fire) - many(w.ground.fire)) <= 1, "who comes late gets the whole street (%d bytes)" % Wire.put_ground(w.ground, -1).size())
	w.power = false
	link.run(0.5)
	var off := many(g.live)
	w.ground.strike()
	link.run(1.1)
	var struck := many(g.live)
	link.run(Ground.BOLT)
	expect.call(off == 0 and struck > 30 and many(g.live) == 0, "and a guest sees the lightning in the water, as long as it lasts")


func same(a: Ground, b: Ground) -> bool:
	var off := 0
	for c in a.fire.size():
		off += int((a.fire[c] > 0.0) != (b.fire[c] > 0.0)) + absi(a.water[c] - b.water[c]) + absi(a.live[c] - b.live[c]) + absi(a.petrol[c] - b.petrol[c])
	return off <= 3


func _speed() -> void:
	var world := night()
	for id in Block.HYDRANTS.size():
		world.ground.open_hydrant(id)
	world.ground.fell(3, Vector2.RIGHT)
	for x in range(28, 56):
		world.ground.trail(Vector2(x + 0.5, 23.5), Vector2(x + 0.5, 26.5))
	for i in 440:
		world.horde.add(Vector2(17 + i % 44 * 0.8, 23.3 + i / 44 * 0.35), Horde.BIG, 0.01)
	go(world, 6.0)
	world.ground.light(Vector2(33.5, 24.5))
	go(world, 2.0)
	var from := Time.get_ticks_usec()
	for i in 60:
		world.ground.step(world)
		world.events.clear()
	var one := (Time.get_ticks_usec() - from) / 60000.0
	print("the street with 440 bodies, %d burning cells and %d of water: %.2f ms a step" % [many(world.ground.fire), many(world.ground.water), one])
	expect.call(world.horde.count > 400 and world.ground.burning > 50 and many(world.ground.fire) > 20 and one < 4.0, "the street is cheap even when all of it burns")
