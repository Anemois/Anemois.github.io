class_name BondsTest
extends RefCounted
# Two heroes in one world: the pass, the fallen, the hunt and the call. Over a line: friends.gd.

var check: Callable
var world: World
var a: Hero
var b: Hero


func _init(with: Callable) -> void:
	check = with


func all() -> void:
	_aim()
	_pass()
	_ripe()
	_longs()
	_missed()
	_gone()
	_ring()
	_lift()
	_throw_to_the_fallen()
	_mercy()
	_hunt()
	_call()
	_left_alone()
	_alone()


# The first room with nobody in it but two heroes this far apart. The first has the flame.
func _two(gap := 240.0, players := 2) -> void:
	world = World.new(7, players)
	world.foes.clear()
	var middle := world.dungeon.rooms[0].center()
	a = world.heroes[0]
	a.pos = middle + Vector2(-gap * 0.5, 60)
	if players > 1:
		b = world.heroes[1]
		b.pos = middle + Vector2(gap * 0.5, 60)
	_go(1)


func _go(steps: int, one := Pad.new(), two := Pad.new()) -> void:
	var pads: Array[Pad] = [one, two, Pad.new()]
	for i in steps:
		world.step(pads)


func _pad(aim: Vector2, buttons := 0, move := Vector2.ZERO) -> Pad:
	var pad := Pad.new()
	pad.aim = aim
	pad.buttons = buttons
	pad.move = move
	return pad


func _throw(at: Vector2) -> void:
	_go(1, _pad(at, Pad.THROW))
	_go(1, _pad(at))


func _names() -> Array:
	return world.events.map(func(e: Dictionary) -> String: return e.name)


# A foe that stands still.
func _husk(at: Vector2) -> Foe:
	var foe := world.spawn("husk", at, 0)
	foe.awake = true
	foe.go("reel")
	foe.t = -100.0
	return foe


func _fell(hero: Hero) -> void:
	hero.safe_t = 0.0
	hero.hurt(world, 9, Vector2.RIGHT, "test")
	hero.push = Vector2.ZERO


# What a throw is meant for.
func _aim() -> void:
	_two()
	check.call(Bond.target(world, a, b.pos + Vector2(0, 80)) == b, "a throw near a friend does not lock")
	check.call(Bond.target(world, a, b.pos + Vector2(0, 110)) == null, "a throw at the floor locks")
	check.call(Bond.target(world, a, b.pos + Vector2(180, 10)) == b, "a throw past a friend does not lock")
	check.call(Bond.target(world, a, a.pos + Vector2(70, 0)) == null, "a throw that ends before the friend locks")
	check.call(Bond.target(world, a, a.pos + Vector2(-150, 0)) == null, "a throw the other way locks")
	var husk := _husk(b.pos + Vector2(50, 40))
	check.call(Bond.target(world, a, husk.pos) == null, "a throw at a foe beside a friend goes to the friend")
	check.call(Bond.target(world, a, b.pos + Vector2(8, 0)) == b, "a foe beside a friend takes the lock")
	world.foes.clear()
	b.pos = world.dungeon.rooms[1].center()
	check.call(Bond.target(world, a, b.pos) == null, "a throw locks through a wall")


# Caught by a friend who runs, burning what stands between, and it bursts.
func _pass() -> void:
	_two()
	world.flame.yearn = Bond.RIPE
	var between := _husk(a.pos.lerp(b.pos, 0.5))
	var beside := _husk(b.pos + Vector2(70, -40))
	world.events.clear()
	var from := b.pos
	_throw(b.pos + Vector2(20, 60))
	check.call(world.flame.state == Flame.FLYING and world.flame.lock == 1, "the throw does not lock")
	_go(50, _pad(a.pos), _pad(b.pos + Vector2(50, 0), 0, Vector2.UP))
	check.call(b.pos.distance_to(from) > 60.0, "the friend did not run")
	check.call(world.flame.in_hand(b) and world.flame.lock == -1, "a running friend does not catch")
	check.call(between.hp < between.max_hp, "the flame burns nobody between two friends")
	check.call(beside.hp < beside.max_hp and beside.t > -50.0, "a catch does not burst, or staggers nobody: %d, %s" % [beside.hp, beside.pos.distance_to(b.pos)])
	check.call(b.hot_t > 0.0, "the catcher's blade is not hot")
	check.call(_names().count("take") == 1 and _names().count("throw") == 1, "a pass is told twice")
	# quick swings that hit like heavy ones
	var husk := _husk(b.pos + Vector2(40, 0))
	_go(8, Pad.new(), _pad(husk.pos, Pad.STRIKE))
	check.call(b.swing == 1 and husk.max_hp - husk.hp == Hero.HEAVY[4], "a hot blade wounds for %d" % (husk.max_hp - husk.hp))
	_go(200)
	check.call(b.hot_t == 0.0, "a blade stays hot")
	# far away
	_two(430.0)
	_throw(b.pos)
	_go(60)
	check.call(world.flame.in_hand(b), "a friend 430 px away can't be reached")


func _ripe() -> void:
	_two()
	world.flame.yearn = Bond.RIPE
	_throw(b.pos)
	_go(45)
	var husk := _husk(a.pos + Vector2(60, 0))
	# straight back: nothing bursts
	_go(1, Pad.new(), _pad(a.pos, Pad.THROW))
	_go(45)
	check.call(world.flame.in_hand(a) and a.hot_t == 0.0, "a flame thrown straight back bursts")
	check.call(husk.max_hp - husk.hp <= Bond.CROSS_WOUND, "an unripe catch wounds around it")
	# the Open Palm makes every throw ripe, and wider
	world.foes.clear()
	a.relics.append(Relics.CATCH)
	b.relics.append(Relics.CATCH)
	husk = _husk(b.pos + Vector2(-120, -120))
	_throw(b.pos)
	_go(45)
	check.call(world.flame.in_hand(b) and husk.hp < husk.max_hp and b.hot_t > Bond.HOT_TIME, "the Open Palm adds nothing to a catch")


# In the same hands, while something fights them, the flame begins to want others. Then a pass feeds it; too early it doesn't.
func _longs() -> void:
	_two()
	_go(60 * 7)
	check.call(world.flame.yearn == 0.0, "the flame longs for other hands with nobody to fight")
	var husk := _husk(a.pos + Vector2(-60, 200))
	world.events.clear()
	_go(60 * 4)
	check.call(not _names().has("yearn") and not Bond.ripe(world, a), "the flame longs for other hands at once")
	var fuel := world.flame.fuel
	_throw(b.pos)
	_go(45)
	check.call(world.flame.in_hand(b) and world.flame.fuel < fuel and b.hot_t == 0.0 and not _names().has("glad"), "a pass too early feeds the flame")
	check.call(world.flame.yearn < 1.0, "new hands are not new to it")
	_go(int(60 * Bond.RIPE) + 10)
	check.call(_names().count("yearn") == 1 and Bond.ripe(world, b), "the flame never longs for other hands")
	world.flame.fuel = 50.0
	a.hp = 2
	b.hp = 3
	_go(1, Pad.new(), _pad(a.pos, Pad.THROW))
	_go(45)
	check.call(a.hp == 3 and b.hp == 4, "a pass at the right moment does not warm both: %d, %d" % [a.hp, b.hp])
	check.call(world.flame.in_hand(a) and world.flame.fuel > 50.0 + Bond.GULP - 3.0 and a.hot_t > 0.0 and _names().has("glad"), "a pass at the right moment does not feed it: %.1f" % world.flame.fuel)
	check.call(husk.hp > 0, "the test felled the husk")
	# alone it never wants anything
	_two(0.0, 1)
	_husk(a.pos + Vector2(-60, 200))
	_go(60 * 9)
	check.call(world.flame.yearn == 0.0, "alone, the flame longs for a friend")


# A throw or a call that can't reach a friend says why.
func _missed() -> void:
	for far: bool in [true, false]:
		_two()
		if far:
			b.pos = world.dungeon.rooms[1].center()
		else:
			world.dungeon.pillars.append(a.pos.lerp(b.pos, 0.5))
		world.events.clear()
		_go(1, Pad.new(), _pad(a.pos, Pad.THROW))
		_throw(b.pos)
		var told := world.events.filter(func(e: Dictionary) -> bool: return e.name == "far").map(func(e: Dictionary) -> Array: return [e.id, e.why])
		var why := "too far" if far else "a pillar is in the way"
		check.call(told == [[1, why], [0, why]] and world.flame.lock == -1, "out of reach, and told: %s" % [told])


# The friend leaves while the flame is on its way.
func _gone() -> void:
	_two(300.0)
	_throw(b.pos)
	_go(8)
	world.farewell(b)
	_go(60)
	check.call(world.flame.state == Flame.LYING and world.flame.lock == -1 and not world.dungeon.is_solid(world.flame.pos), "a flame flies on to someone who left")


func _ring() -> void:
	_two()
	b.pos = world.dungeon.rooms[1].center()
	_fell(b)
	_go(60 * 17)
	check.call(b.down and b.max_hp == 5 and b.chill > 0.7, "the ring runs out too fast or not at all: %.2f" % b.chill)
	world.events.clear()
	_go(60 * 3)
	check.call(b.max_hp == 4 and _names().has("frost") and b.chill < 0.3, "the cold takes no life: %d" % b.max_hp)
	_go(60 * 80)
	world.flame.fuel = 100.0
	check.call(b.max_hp == Bond.LEAST and world.over == "", "the cold leaves %d lives" % b.max_hp)
	# in the light it holds, but nobody rises alone
	_two(200.0)
	_fell(b)
	_go(60 * 8)
	check.call(b.down and b.chill == 0.0 and b.rise == 0.0, "in the light: chill %.2f, rise %.2f" % [b.chill, b.rise])
	var from := b.pos
	_go(60, Pad.new(), _pad(a.pos, 0, Vector2.LEFT))
	check.call(absf(from.x - b.pos.x - Bond.CRAWL) < 6.0, "crawling goes %.0f px in a second" % (from.x - b.pos.x))


func _lift() -> void:
	_two(50.0)
	_fell(b)
	var fuel := world.flame.fuel
	_go(50)
	var risen := b.rise
	check.call(b.down and risen > 0.4, "a friend beside them lifts nobody: %.2f" % risen)
	# stepping away for a moment loses little
	a.pos += Vector2(-120, 0)
	_go(40)
	check.call(b.rise < risen and b.rise > risen * 0.6, "the lift is lost at once: %.2f of %.2f" % [b.rise, risen])
	a.pos += Vector2(120, 0)
	world.events.clear()
	_go(70)
	check.call(not b.down and b.hp == 2 and world.flame.fuel < fuel - Flame.REVIVE and _names().has("lifted"), "a friend can't be lifted by hand")
	check.call(world.flame.in_hand(a), "lifting costs the flame")
	# not with a weak flame
	_two(50.0)
	world.flame.fuel = 20.0
	_fell(b)
	_go(120)
	check.call(b.down and b.rise == 0.0, "a weak flame lifts")


func _throw_to_the_fallen() -> void:
	_two(300.0)
	_fell(b)
	_go(30)
	var husk := _husk(b.pos + Vector2(120, 0))
	var fuel := world.flame.fuel
	world.events.clear()
	_throw(b.pos + Vector2(0, 100))
	_go(70)
	check.call(not b.down and world.flame.in_hand(b) and b.hp == 3 and b.hot_t > 0.0, "the flame thrown to the fallen does not save them")
	check.call(world.flame.fuel < fuel - Flame.REVIVE and husk.hp < husk.max_hp, "that costs nothing, or does not burst")
	check.call(_names().has("saved") and world.freeze == 0, "nobody hears of it")
	# too weak: it falls to the floor instead
	_two(300.0)
	_fell(b)
	world.flame.fuel = 25.0
	check.call(Bond.target(world, a, b.pos) == null, "a weak flame locks on the fallen")
	# who throws it and falls before it arrives has still saved both
	_two(300.0)
	_fell(b)
	_go(100)
	_throw(b.pos)
	_fell(a)
	_go(60)
	check.call(world.over == "" and not b.down and a.down, "a last throw saves nobody")


func _mercy() -> void:
	_two(300.0)
	_fell(b)
	_fell(a)
	_go(130)
	check.call(world.over == "" and not a.down and b.down, "no mercy for the last who lies by the flame")
	world.flame.fuel = 90.0
	_fell(a)
	_go(130)
	check.call(world.over == "" and a.down, "nothing left to try for two on the floor, or mercy twice")
	_go(60 * 4)
	check.call(world.over == "dead", "mercy twice in a run")
	# but a kill from the floor buys it back
	_two(300.0)
	world.mercy = false
	_fell(b)
	_fell(a)
	world.spawn("husk", a.pos + Vector2(50, 0), 0).hp = 4
	_go(40)
	_go(3, _pad(a.pos + Vector2(50, 0), Pad.STRIKE))
	_go(150)
	check.call(world.over == "" and not a.down, "a kill from the floor buys no mercy")


func _hunt() -> void:
	_two(300.0)
	check.call(Bond.prey(world, b.pos + Vector2(-120, 0)) == a, "a foe near the middle does not hunt the bearer")
	check.call(Bond.prey(world, b.pos + Vector2(-60, 0)) == b, "a foe goes past a hero to the bearer")
	var husk := _husk(a.pos.lerp(b.pos, 0.35) + Vector2(0, 90))
	husk.go("chase")
	world.events.clear()
	world.flame.take(world, b, true)
	Bond._turn_heads(world, b)
	check.call(_names().has("turn") and husk.t < 0.0, "a pass turns nobody round")
	world.flame.drop(world)
	check.call(Bond.prey(world, a.pos + Vector2(20, 0)) == a, "a lying flame has a bearer")


func _call() -> void:
	_two()
	world.events.clear()
	_go(1, Pad.new(), _pad(a.pos, Pad.THROW))
	check.call(b.call_t > 0.0 and _names().count("beckon") == 1 and world.flame.in_hand(a), "a friend can't call")
	for i in 8:
		_go(2)
		_go(2, Pad.new(), _pad(a.pos, Pad.THROW))
	check.call(_names().count("beckon") == 1, "%d calls in half a second" % _names().count("beckon"))
	_fell(b)
	_go(60)
	world.events.clear()
	_go(1, Pad.new(), _pad(a.pos, Pad.THROW))
	check.call(_names().has("beckon"), "the fallen can't call")


# The last one left lies in the dark: the flame comes to them.
func _left_alone() -> void:
	_two()
	b.pos = world.dungeon.rooms[1].center()
	_fell(b)
	_go(60)
	world.flame.fuel = 10.0
	world.farewell(a)
	_go(120)
	check.call(world.over == "" and not b.down, "whoever is left alone on the floor is stuck")


# With one hero here, all is as it was.
func _alone() -> void:
	_two(0.0, 1)
	_go(90)
	check.call(Bond.target(world, a, a.pos + Vector2(60, 0)) == null and Packs.worth(3.0, 2, 1) == 3.0, "alone, there is a friend")
	var from := a.pos
	_fell(a)
	_go(30, _pad(a.pos, Pad.THROW, Vector2.RIGHT))
	check.call(a.pos.distance_to(from) < 3.0 and a.call_t == 0.0 and a.rise > 0.3, "alone, a fallen hero calls")
	_go(50)
	check.call(not a.down and a.max_hp == 5, "alone, the light lifts nobody")
