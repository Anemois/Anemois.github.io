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
	p.carrying = 12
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
	expect.call(half >= 3 and many(world.ground.petrol) == half and p.carrying == 12 - half * 3 / 2, "letting go keeps the rest in the can (%d m, %d left)" % [half, p.carrying])
	o.use = true
	go(world, 4.0, o)
	expect.call(p.carrying == 0 and many(world.ground.petrol) == 8, "a small can is a trail of 8 m (%d)" % many(world.ground.petrol))
	go(world, 1.0, aimed(Vector2(30, 23.5), "use"))
	world._begin_night()
	expect.call(many(world.ground.petrol) == 8 and world.deeds.fire == 0, "and it is still there at night")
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
	go(world, 10.0)
	expect.call(many(world.ground.fire) == 0, "each metre burns %d s" % Ground.BURNS)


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
	expect.call(world.cans.is_empty() and many(world.ground.fire) + many(world.ground.petrol) == 17, "a can that is shot bursts into a burning puddle (%d m)" % many(world.ground.fire))
	world = night()
	p = world.players[0]
	p.pos = STREET
	p.carrying = 26
	var o := aimed(STREET + Vector2(0.3, 0), "fire")
	o.gun = Fighter.SHOTGUN
	go(world, 2.0, o)
	expect.call(world.cans.size() == 1 and many(world.ground.fire) == 0, "but not the one just put down to shoot")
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
	go(world, 11.0)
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
	g.trail(Vector2(21.5, 23.5), Vector2(15.5, 23.5))
	g.light(Vector2(15.5, 23.5))
	go(world, 1.0)
	g.open_hydrant(0)
	go(world, 1.0)
	var soon := many(g.water)
	go(world, 6.0)
	expect.call(soon > 1 and soon < 30 and many(g.water) > 35 and g.water[Block.cell_of(Vector2(21.5, 25))] == 1 and g.water[Block.cell_of(Vector2(21.5, 18))] == 0, "an open hydrant floods the street around it, not the houses (%d m after 1 s, then %d)" % [soon, many(g.water)])
	expect.call(g.fire[Block.cell_of(Vector2(21.5, 23.5))] == 0.0 and g.fire[Block.cell_of(Vector2(15.5, 23.5))] > 0.0, "water puts fire out, only where it is")
	g.spill(Vector2(22.5, 22.5))
	expect.call(many(g.petrol) == 0, "no petrol stays in water")
	crowd(world, Vector2(22.5, 22.5), 1, Horde.RUNNER)
	crowd(world, Vector2(21.5, 23.5), 1)
	world.horde.burn[1] = 3.0
	go(world, 0.2)
	expect.call(world.horde.down[0] > 0.0 and world.horde.down[1] <= 0.0, "runners slip in it, walkers don't")
	expect.call(world.horde.burn[1] <= 0.0, "and it puts out who burns")
	go(world, 3.0)
	expect.call(world.horde.count == 2 and many(g.live) == 0, "without a lamp in it water is only water")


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
	go(world, 7.0)
	expect.call(world.ground.open == [0] and many(world.ground.live) == many(world.ground.water) and many(world.ground.live) > 30, "and in the water of a hydrant it makes all of it live (%d m)" % many(world.ground.live))
	crowd(world, Vector2(21.5, 22.5), 20, Horde.WALKER, 2.0)
	var before := world.fuel
	go(world, 1.0)
	var at := Vector2(world.horde.x[0], world.horde.z[0])
	expect.call(world.horde.count == 20 and at.distance_to(Vector2(21.5, 22.5)) < 1.2 and seen.get("shock", 0) in [3, 4], "bodies stop dead in it and twitch")
	go(world, 2.0)
	expect.call(world.deeds.current == 20 and world.horde.count == 0, "and are dead after two and a half seconds")
	expect.call(before - world.fuel > 3.6 and before - world.fuel < 4.4, "each of them eats light (%.1f s in 3 s)" % (before - world.fuel))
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
	go(world, 1.6)
	expect.call(many(world.ground.live) == 0, "for a moment")
	go(world, 3.4)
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
	expect.call(2 in world.ground.open and world.ground.lamps.has(4) and many(world.ground.live) > 25, "one nail into a barrel opens the hydrant, fells the lamp, and the street is live (%d m)" % many(world.ground.live))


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
	w.ground.set_hot(0)
	link.run(0.4)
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
	link.run(1.0)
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
