extends RefCounted
## The kinds of night: that each really follows its own rule, that a day can hold it, and that guests get it too. Also
## the strays of the first day and the can that is put down to shoot. Run by run.gd; the table: kinds_table.gd.

var expect: Callable
var noise: GDScript = load("res://test/noise.gd")
var plans: GDScript = load("res://test/plans.gd")


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/kinds.gd").new()
	t.expect = expect_
	t._drawn()
	t._road()
	t._runners()
	t._storm()
	t._herd()
	t._can()
	t._strays()
	t._guest()
	t._held()


static func night(kind: int, which := 2, luck := 7) -> World:
	var world := World.new(1, luck)
	world.night = which
	world.wish = kind
	world._begin_day()
	world._begin_night()
	world.fuel = World.TANK
	world.immortal = true
	world.players[0].pos = Vector2(56, 43)
	return world


func _drawn() -> void:
	var many := [0, 0, 0, 0, 0]
	var wrong := 0
	for luck in range(1, 401):
		var a := Kinds.pick(luck, 2)
		var b := Kinds.pick(luck, 3)
		wrong += int(a == b or a == 0 or b == 0 or Kinds.pick(luck, 1) != 0)
		many[a] += 1
		many[b] += 1
	expect.call(wrong == 0 and many.slice(1).min() > 150, "night 1 is plain, nights 2 and 3 are two different kinds, each as often as the others %s" % [many])


func _road() -> void:
	var world := night(Kinds.ROAD)
	noise.run(world, 5.0)
	var middle := Block.GATES[world.road].get_center()
	var there: int = noise.within(world, middle, 16.0)
	expect.call(world.horde.count > 20 and there == world.horde.count and world.gates().size() == 1, "one road: all %d come from one entrance" % there)


func _runners() -> void:
	var world := night(Kinds.RUNNERS)
	noise.run(world, Kinds.PACKS[0] - 0.2)
	var before := world.horde.count
	noise.run(world, 2.5)
	var slow := 0
	for i in world.horde.count:
		slow += int(world.horde.speed[i] < 3.9)
	expect.call(before == 0 and world.horde.count > 20 and slow == 0, "runners: quiet, then %d at once, all sprinting under the lamps" % world.horde.count)


func _storm() -> void:
	var world := night(Kinds.STORM)
	world.total = 0
	world.spawned = -1
	world.players[0].pos = Block.GENERATOR + Vector2(0, 2.2)
	var omen := -1.0
	var strike := -1.0
	while strike < 0.0 and world.time < 40.0:
		world.step({0: Order.new()})
		for e in world.events:
			if e.what == "omen":
				omen = world.time
			elif e.what == "strike":
				strike = world.time
		world.events.clear()
	expect.call(omen > 0.0 and absf(strike - omen - Kinds.OMEN) < 0.1 and not world.lit(), "storm: lightning is seen %.1f s before it stops the generator" % (strike - omen))
	noise.crowd(world, Block.GENERATOR + Vector2(3, 3), 20)
	var o := Order.new()
	o.use = true
	noise.run(world, Kinds.CRANK + 0.2, o)
	var over := world.killed
	for i in world.horde.count:
		over += int(world.horde.down[i] > 0.0)
	expect.call(world.lit() and over > 12, "holding E brings the light back, and the flare throws over or kills %d of 20 beside it" % over)
	expect.call(world.noises.make(Noises.ALARM, Vector2(42, 27)).reach < 12.0, "thunder drowns an alarm")


func _herd() -> void:
	for loud: bool in [false, true]:
		var world := night(Kinds.HERD)
		world.total = 0
		world.spawned = -1
		world.generator = 1e6
		world.noises.cars = [3]
		noise.crowd(world, Vector2(44, 23), 80)
		noise.run(world, 0.3)
		if loud:
			world.noises.howl(3, world)
		noise.run(world, 30.0)
		if loud:
			expect.call(world.led > 50 and world.killed == 0, "herd: a howling car leads %d of 80 out of town for good, and they count as led away, not as killed" % world.led)
		else:
			expect.call(world.led == 0 and world.horde.count == 80, "without it nobody leaves")
	var world := night(Kinds.HERD)
	expect.call(world.noises.cars.size() == Noises.BATTERIES + Kinds.HERD_CARS, "more cars can howl on that day (%d)" % world.noises.cars.size())


## Shooting with a can in the arms: it lies at one's feet and comes back after the last shot.
func _can() -> void:
	var world := night(Kinds.PLAIN)
	world.total = 0
	world.spawned = -1
	world.cans = []
	var p := world.players[0]
	p.pos = Vector2(40, 24)
	p.carrying = 26
	var o := Order.new()
	o.aim = Vector2(50, 24)
	o.fire = true
	world.events.clear()
	world.step({0: o})
	var told := world.events.any(func(e: Dictionary) -> bool: return e.what == "dropped")
	noise.run(world, 2.0, o)
	var while_shooting := p.carrying
	noise.run(world, 0.6)
	var soon := p.carrying
	noise.run(world, 0.4)
	expect.call(told and while_shooting == 0 and soon == 0 and p.carrying == 26 and world.cans.is_empty(), "a can put down to shoot says so, and comes back by itself %.1f s after the last shot" % World.CAN_BACK)
	world.step({0: o})
	var use := Order.new()
	use.use = true
	world.step({0: use})
	expect.call(p.carrying == 26, "or at once with E")
	world.step({0: o})
	p.pos += Vector2(4, 0)
	noise.run(world, 2.0)
	expect.call(p.carrying == 0 and world.cans.size() == 1, "but not to somebody who has walked away")


func _strays() -> void:
	var without := 0
	for luck in range(1, 60):
		var one := World.new(1, luck)
		without += int(one.horde.count < 5 or one.strays.car < 0 or one.noises.cars.size() != Noises.BATTERIES + 1)
	expect.call(without == 0, "every first day has strays around a can, beside a further car that can howl")
	var world := World.new(1, 7)
	var p := world.players[0]
	noise.run(world, 6.0)
	expect.call(world.strays.guarded(world) and noise.within(world, world.strays.can, 4.0) == world.horde.count, "they stay there and leave the generator alone")
	p.pos = world.strays.can
	noise.run(world, 25.0)
	expect.call(p.health == Strays.LEAST and p.standing(), "they hurt whoever stands among them, but nobody dies by day")
	world = World.new(1, 7)
	p = world.players[0]
	var car := Block.CARS[world.strays.car]
	for side: Vector2 in [Vector2(-0.7, car[3] * 0.5), Vector2(car[2] + 0.7, car[3] * 0.5), Vector2(car[2] * 0.5, -0.7), Vector2(car[2] * 0.5, car[3] + 0.7)]:
		if world._free(Vector2(car[0], car[1]) + side):
			p.pos = Vector2(car[0], car[1]) + side
	var o := Order.new()
	o.aim = Noises.car_middle(world.strays.car)
	o.shove = true
	world.step({0: o})
	p.pos = Block.GENERATOR + Vector2(0, 3)
	noise.run(world, 9.0)
	expect.call(world.strays.car == -1 and noise.within(world, world.strays.can, 2.0) <= 1 and world.noises.cars.size() == Noises.BATTERIES, "shoving the car by day calls them off the can, and the night keeps its cars")
	var alive := world.horde.count
	world._begin_night()
	expect.call(world.spawned == alive and world.left() == world.total, "strays that are left belong to the night's horde")


func _guest() -> void:
	var wire: RefCounted = load("res://test/friends.gd").new(expect, 14)
	var w: World = wire.host.world
	w.immortal = true
	wire.run(1.0)
	var l: RefCounted = wire.join(1)
	wire.run(1.0)
	var copy: World = l.mirror.world
	expect.call(copy.horde.count == w.horde.count and w.horde.count > 4 and copy.strays.car == w.strays.car and copy.strays.can.distance_to(w.strays.can) < 0.1, "a guest sees the %d strays by day and their car" % copy.horde.count)
	w.night = 2
	w.wish = Kinds.HERD
	w._begin_day()
	w._begin_night()
	w.led = 12
	wire.run(1.5)
	expect.call(copy.kind == Kinds.HERD and copy.led == 12 and copy.gates() == w.gates(), "and knows what kind of night it is and how many were led away")
	w.wish = Kinds.STORM
	w._begin_day()
	w._begin_night()
	w.time = Kinds.strikes(w.luck_, 2)[0] - 2.0
	wire.run(1.0)
	expect.call(copy.omen() > 0.0 and absf(copy.omen() - w.omen()) < 0.5, "and sees the lightning coming")


## A little of the table.
func _held() -> void:
	var wall: Dictionary = plans.play(2, 5601, Kinds.ROAD, Bot.WALL)
	var led: Dictionary = plans.play(2, 9100, Kinds.HERD, Bot.LURE)
	var lazy: Dictionary = plans.play(2, 9100, Kinds.HERD, Bot.LAZY)
	expect.call(wall.held, "boards in depth hold the one road")
	expect.call(led.held and led.led > 300 and not lazy.held, "a herd is held by leading %d away, and not by the gun alone" % led.led)
