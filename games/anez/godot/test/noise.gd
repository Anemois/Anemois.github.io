extends RefCounted
## Order 4: noise draws the crowd, and a player can use that. Run by run.gd.

var expect: Callable


func _init(expect_: Callable) -> void:
	expect = expect_


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/noise.gd").new(expect_)
	t._alarm()
	t._loud_and_quiet()
	t._hidden()
	t._lead_away()
	t._trap()
	t._guest_sees()


## A night without its own horde.
static func empty(at: Vector2, luck := 7) -> World:
	var world := World.new(1, luck)
	world._begin_night()
	world.horde = Horde.new()  # no strays
	world.immortal = true
	world.fuel = World.TANK
	world.total = 0
	world.spawned = -1
	world.generator = 1e6  # so many would break it, and the silence would spoil the test
	world.players[0].pos = at
	return world


static func crowd(world: World, at: Vector2, n: int, pace := 2.0) -> void:
	for i in n:
		world.horde.add(at + Vector2(i % 10 * 0.6, i / 10 * 0.6), Horde.WALKER, pace)


static func within(world: World, at: Vector2, far: float) -> int:
	var n := 0
	for i in world.horde.count:
		n += int(Vector2(world.horde.x[i], world.horde.z[i]).distance_to(at) < far)
	return n


static func run(world: World, seconds: float, order: Order = null) -> void:
	for i in int(seconds * 30.0):
		world.step({0: order if order else Order.new()})


func _alarm() -> void:
	var world := empty(Vector2(56, 43))
	crowd(world, Vector2(18, 23), 60)
	run(world, 1.0)
	world.noises.cars = [3]
	world.events.clear()
	world.noises.howl(3, world)
	run(world, 1.1)
	var heard := 0
	for e in world.events:
		if e.what == "heard":
			heard = e.count
	var most := 0
	for i in 36:
		run(world, 0.5)
		most = maxi(most, within(world, Noises.car_middle(3), 7.0))
	expect.call(heard > 25 and most > heard * 0.6, "an alarm far from the generator brings them: %d came, %d of 60 heard it at first" % [most, heard])
	run(world, 25.0)
	var back := within(world, Block.GENERATOR, 5.0)
	expect.call(back > 40, "and afterwards they come back to the hum (%d of 60)" % back)


func _loud_and_quiet() -> void:
	for gun: int in [Fighter.NAILER, Fighter.SHOTGUN]:
		var world := empty(Vector2(12, 24))
		crowd(world, Vector2(20, 23), 20)  # in reach
		crowd(world, Vector2(33, 30), 20)  # beyond
		var o := Order.new()
		o.gun = gun
		run(world, 0.3, o)
		o.aim = Vector2(8, 24)
		o.fire = true
		var shots := 0
		world.events.clear()
		while shots < (5 if gun == Fighter.NAILER else 1):
			world.step({0: o})
			for e in world.events:
				shots += int(e.what in ["nail", "shot"])
			world.events.clear()
		o.fire = false
		run(world, 0.7, o)
		var near := 0
		var far := 0
		for i in 40:
			if world.horde.heard[i] > 0.0:
				near += int(i < 20)
				far += int(i >= 20)
		if gun == Fighter.NAILER:
			expect.call(near + far == 0, "five nails turn nobody")
		else:
			expect.call(near == 20 and far == 0, "one shot turns those in reach (%d of 20) and nobody beyond (%d)" % [near, far])


func _hidden() -> void:
	var world := empty(Vector2(22, 38))  # behind the houses
	crowd(world, Vector2(8, 23), 40)
	run(world, 9.0)
	var there := within(world, world.players[0].pos, 5.0)
	run(world, 6.0)
	expect.call(there == 0 and within(world, Block.GENERATOR, 6.0) > 30, "while the generator hums, nobody hunts a quiet player behind a wall")
	world.fuel = 0.05
	run(world, 9.0)
	there = within(world, world.players[0].pos, 5.0)
	expect.call(there > 20, "in the silence they hear the steps (%d of 40)" % there)


## Seconds until the generator is touched. The noisy one only makes noise, from far down the street.
static func led(noisy: bool, luck := 21) -> float:
	var world := World.new(1, luck)
	world._begin_night()
	world.immortal = true
	world.fuel = World.TANK
	var p := world.players[0]
	p.reserve = 200
	while world.time < 90.0 and world.phase == World.NIGHT:
		p.pos = Vector2(47, 24)
		var o := Order.new()
		var close := within(world, Block.GENERATOR, 9.0)
		if noisy and close > 0:
			o.gun = Fighter.NAILER
			var car := -1
			for one in world.noises.cars:
				var at := Noises.car_middle(one)
				var far := p.pos.distance_to(at)
				if far < World.NAIL_FAR and at.x > 38.0 and world._ray(p.pos, p.pos.direction_to(at), far) >= far - 0.5:
					car = one
			if world.lures.size() or world.noises.list.any(func(n: Noises.Heard) -> bool: return n.loud > 0.0):
				pass
			elif car >= 0 and close > 5:
				o.aim = Noises.car_middle(car)
				o.fire = true
			elif p.crackers and close > 5:
				o.aim = p.pos + Vector2(12, 0)
				o.throw = true
			else:
				o.gun = Fighter.SHOTGUN
				o.aim = p.pos + Vector2(-9, 0)
				o.fire = true
		world.step({0: o})
		if world.generator < World.GENERATOR_HEALTH:
			return world.time
		world.events.clear()
	return world.time


func _lead_away() -> void:
	var silent := led(false)
	var noisy := led(true)
	expect.call(noisy > silent + 12.0, "leading them away keeps the generator untouched for %.0f s instead of %.0f s" % [noisy, silent])


func _trap() -> void:
	var world := empty(Vector2(24, 24.5), 9)
	world.noises.cars = [0]
	crowd(world, Vector2(3, 22), 80)
	run(world, 0.5)
	world.noises.howl(0, world)
	run(world, 10.0)
	var o := Order.new()
	o.gun = Fighter.NAILER
	o.fire = true
	o.aim = Vector2(11.5, 24.5)
	var before := world.horde.count
	world.events.clear()
	run(world, 0.8, o)
	var kills := 0
	for e in world.events:
		if e.what == "boomed":
			kills = e.kills
	expect.call(kills >= 15, "a barrel by a howling car kills %d of %d" % [kills, before])


## What a guest gets of it: the rings, the turned heads, the cars that can still howl, and the gun in hand.
func _guest_sees() -> void:
	var wire: RefCounted = load("res://test/friends.gd").new(expect, 14, 1)
	var w: World = wire.host.world
	w.immortal = true
	w.total = 0
	w.spawned = -1
	w.noises.cars.assign([0, 3])
	wire.run(1.0)
	var l: RefCounted = wire.join(1)
	wire.run(1.0)
	w.total = 0
	var copy: World = l.mirror.world
	expect.call(copy.noises.cars == w.noises.cars, "who joins late knows which cars can howl")
	w.player(1).pos = Vector2(24, 24.5)
	crowd(w, Vector2(30, 21), 20)
	wire.run(0.5)
	wire.bots[1] = Nailer.new()
	wire.run(1.5)
	var turned := 0
	for i in copy.horde.count:
		turned += int(copy.horde.heard[i] > 0.0)
	expect.call(copy.noises.cars.size() == 1 and l.counts.get("ring", 0) > 0 and turned > 10, "a guest nails a car, and sees the rings and %d turned heads" % turned)
	wire.run(1.5)
	expect.call(copy.player(1).gun == Fighter.NAILER and w.player(1).gun == Fighter.NAILER and l.counts.get("nail", 0) > 3, "both have the nail gun in the guest's hands, fired %d times" % l.counts.get("nail", 0))


class Nailer extends Bot:
	func order(_world: World, _me: Fighter) -> Order:
		var o := Order.new()
		o.gun = Fighter.NAILER
		o.aim = Noises.car_middle(0)
		o.fire = true
		return o
