extends RefCounted
## With friends: nobody tougher, a tank that ends early, cars to wire, and who does what. Run by run.gd.

var expect: Callable


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/jobs.gd").new()
	t.expect = expect_
	t._as_tough()
	t._tank()
	t._wire()
	t._follow()
	t._guest()
	t._line()
	t._swarm()
	t._dark()
	t._apart()


static func _run(world: World, seconds: float, orders := {}) -> void:
	for i in int(seconds * 30.0):
		world.step(orders)
		world.events.clear()


static func _beside(car: int) -> Vector2:
	var c := Block.CARS[car]
	for side: Vector2 in [Vector2(-0.7, c[3] * 0.5), Vector2(c[2] + 0.7, c[3] * 0.5), Vector2(c[2] * 0.5, -0.7), Vector2(c[2] * 0.5, c[3] + 0.7)]:
		if Block.grid()[Block.cell_of(Vector2(c[0], c[1]) + side)] == Block.OPEN:
			return Vector2(c[0], c[1]) + side
	return Vector2.ZERO


static func _dead(world: World) -> int:
	for car in Block.CARS.size():
		if not car in world.noises.cars and Noises.car_middle(car).distance_to(Block.GENERATOR) > 10.0:
			return car
	return -1


func _as_tough() -> void:
	var healths: Array[float] = []
	var totals: Array[int] = []
	for many in [1, 2, 4]:
		var world := World.new(many, 7)
		world._begin_night()
		world.horde = Horde.new()
		world._add_body(1, 0.0)
		healths.append(world.horde.health[0])
		totals.append(world.total)
	expect.call(healths == [Horde.HEALTH[0], Horde.HEALTH[0], Horde.HEALTH[0]] and totals[2] > totals[1] and totals[1] > totals[0], "a body dies as easily with friends as alone, there are only more of them %s" % [totals])


func _tank() -> void:
	for many in [1, 2]:
		var world := World.new(many, 7)
		world.night = 2
		world.wish = Kinds.PLAIN
		world._begin_day()
		var p := world.players[0]
		p.pos = Block.GENERATOR + Vector2(0, 2.2)
		for i in 5:
			p.carrying = World.CAN_FAR
			_run(world, 1.0)
		var full := world.fuel
		p.carrying = 0
		world.cans = [Vector3(40, 24, 26)]
		p.pos = Vector2(40, 24)
		_run(world, 0.2)
		if many == 1:
			expect.call(full == World.TANK, "alone the tank holds the whole night")
			continue
		expect.call(full == world.tank() and full < World.NIGHT_TIME * 0.7 and p.carrying == 0 and Words.light(world).begins_with("TANK FULL"), "with friends it is full at %d of %d, and the other cans stay where they are" % [full, World.NIGHT_TIME])
		world._begin_night()
		world.total = 0
		world.spawned = -1
		world.fuel = world.tank() - 10.0
		_run(world, 0.1)
		p.pos = Block.GENERATOR + Vector2(0, 2.2)
		var had := p.carrying
		_run(world, 1.0)
		expect.call(had == 26 and world.fuel <= world.tank() and p.carrying > 10 and p.carrying < 20, "at night they are fetched, and what doesn't fit stays in the can (%d)" % p.carrying)


func _wire() -> void:
	var world := World.new(1, 7)
	var car := _dead(world)
	var p := world.players[0]
	p.pos = _beside(car)
	var o := Order.new()
	o.use = true
	o.aim = p.pos
	_run(world, World.WIRE - 0.3, {0: o})
	var early := car in world.noises.cars
	_run(world, 0.5, {0: o})
	expect.call(not early and car in world.noises.cars and p.job == Fighter.NOISE, "holding E for %.1f s wires a dead car" % World.WIRE)
	world._begin_night()
	o = Order.new()
	o.aim = Noises.car_middle(car)
	o.shove = true
	_run(world, 0.1, {0: o})
	expect.call(world.noises.howling(car) and world.quiet >= roundi(Noises.WIRED_LASTS) - 1 and world.caller == 0, "at night it howls, and everybody knows for how long (%d s) and by whom" % world.quiet)


func _follow() -> void:
	var world := World.new(4, 7)
	var first := world.players.map(func(p: Fighter) -> int: return p.job)
	expect.call(first == [Fighter.PETROL, Fighter.NOISE, Fighter.PETROL, Fighter.NOISE], "the first jobs: petrol, noise, petrol, noise")
	world.cans = [Vector3(40, 24, 12)]
	world.players[1].pos = Vector2(40, 24)
	_run(world, 0.1)
	expect.call(world.players[1].job == Fighter.PETROL and world.players[1].carrying == 12, "whoever takes a can is petrol from then on")
	world._begin_night()
	var o := Order.new()
	var car := 3
	world.noises.cars.append(car)
	world.players[0].pos = _beside(car)
	o.aim = Noises.car_middle(car)
	o.shove = true
	_run(world, 0.1, {0: o})
	expect.call(world.players[0].job == Fighter.NOISE, "and whoever makes a car howl is noise")


class Use extends Bot:
	var shoves := false

	func order(world: World, me: Fighter) -> Order:
		var o := Order.new()
		o.aim = world.get_meta("car", me.pos + me.aim)
		o.use = not shoves
		o.shove = shoves
		return o


## The same over the wire: a guest wires a car and makes it howl.
func _guest() -> void:
	var wire: RefCounted = load("res://test/friends.gd").new(expect, 14)
	var w: World = wire.host.world
	w.immortal = true
	var l: RefCounted = wire.join(1)
	wire.run(1.0)
	var copy: World = l.mirror.world
	expect.call(copy.player(0).job == Fighter.PETROL and copy.player(1).job == Fighter.NOISE and Jobs.told(copy, 1) == "WIRE THE DEAD CARS", "a guest knows its job: %s" % Jobs.told(copy, 1))
	w._take_can(w.player(0), 0)
	wire.run(0.5)
	expect.call(Jobs.told(copy, 1) == "WIRE THE DEAD CARS. YELLOW FETCHES PETROL", "and the friend's, once it has been seen: %s" % Jobs.told(copy, 1))
	w.player(1).job = Fighter.PETROL
	var car := _dead(w)
	w.player(1).pos = _beside(car)
	var hand := Use.new()
	copy.set_meta("car", Noises.car_middle(car))
	wire.bots[1] = hand
	wire.run(World.WIRE + 0.8)
	expect.call(car in w.noises.cars and car in copy.noises.cars and copy.player(1).job == Fighter.NOISE and l.counts.get("wired", 0) == 1, "a guest wires a car, and both see it")
	w._begin_night()
	hand.shoves = true
	wire.run(1.5)
	expect.call(copy.quiet > 5 and copy.caller == 1 and absi(copy.quiet - w.quiet) <= 1, "and calls them: both see %d s left" % copy.quiet)


## What each of the two reads in the same moment of the night.
func _line() -> void:
	var world := World.new(2, 7)
	world.night = 2
	world._begin_day()
	world._begin_night()
	world.kind = Kinds.PLAIN
	world.fuel = 15.0
	var low := [Jobs.line(world, 0), Jobs.line(world, 1)]
	world.players[0].carrying = 26
	var keep := Jobs.line(world, 1)
	world.quiet = 11
	world.caller = 1
	var calls := [Jobs.line(world, 0), Jobs.line(world, 1)]
	expect.call(low == ["TANK LOW: FETCH PETROL", "TANK LOW: CALL THEM AWAY"] and keep == "YELLOW HAS PETROL: CALL THEM AWAY" and calls == ["RED CALLS THEM: 11", "YOU CALL THEM: 11"], "each reads what the other does %s %s" % [low, calls])
	expect.call(Jobs.line(World.new(1, 7), 0) == "" and Jobs.marks(World.new(1, 7), 0).is_empty(), "alone nothing of it is shown")


## With friends nobody pours while they are all over the generator. A howling car frees it at once.
func _swarm() -> void:
	for many in [1, 2]:
		for called: bool in [false, true]:
			var world := World.new(many, 7)
			world._begin_night()
			world.total = 0
			world.spawned = -1
			world.immortal = true
			world.horde = Horde.new()
			world.generator = 1e6
			for k in 12:
				world.horde.add(Block.GENERATOR + Vector2.from_angle(k * TAU / 12.0) * 2.0, Horde.WALKER, 0.0)
			var p := world.players[0]
			p.pos = Block.GENERATOR + Vector2(0, 2.2)
			p.carrying = 12
			if called:
				world.noises.howl(2, world)
				_run(world, 0.8)
			var before := world.fuel
			_run(world, World.POUR + 0.3)
			var poured := world.fuel > before
			if many == 1 or called:
				expect.call(poured, "%s: a can is poured with 12 around%s" % ["alone" if many == 1 else "with a friend", " once a car calls them" if called else ""])
			else:
				expect.call(not poured and world.swarmed(), "with a friend nobody can pour while 12 are at the generator")


## Two could run from them for ever, so with friends the light itself is what must not be lost.
func _dark() -> void:
	for many in [1, 2]:
		var world := World.new(many, 7)
		world._begin_night()
		world.total = 0
		world.spawned = -1
		world.horde = Horde.new()
		world.fuel = 0.1
		_run(world, World.DARK_SHARED - 1.0)
		var early := world.phase
		_run(world, 2.0)
		expect.call(early == World.NIGHT and world.phase == (World.NIGHT if many == 1 else World.LOST), "%s without light: %s" % ["alone" if many == 1 else "with a friend", "the night goes on" if many == 1 else "the block falls after %d s" % World.DARK_SHARED])


## One night of the table where it is clear.
func _apart() -> void:
	var pairs: GDScript = load("res://test/pairs.gd")
	var split: Dictionary = pairs.play(3, 9704, Kinds.RUNNERS, pairs.SPLIT)
	var side: Dictionary = pairs.play(3, 9704, Kinds.RUNNERS, pairs.SIDE)
	expect.call(split.held and not side.held, "one calls and one carries: held (%d poured by night). The same two side by side: lost after %d s" % [split.poured, side.at])
