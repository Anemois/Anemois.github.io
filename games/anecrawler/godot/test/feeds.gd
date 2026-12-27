class_name FeedsTest
extends RefCounted
# What the flame eats: slots, the three faces of each feed, what pairs do, and the same on a guest's screen.

var check: Callable
var world: World
var a: Hero
var b: Hero


func _init(with: Callable) -> void:
	check = with


func all() -> void:
	_slots()
	_places()
	_rime()
	_pitch()
	_thunder()
	_pairs()
	_twice()
	_laws()
	_guest()


# The first room with one or two heroes in it, and a flame that ate this.
func _room(fed: Array, gap := 240.0, players := 1) -> void:
	world = World.new(7, players)
	world.foes.clear()
	world.flame.fed.assign(fed)
	var middle := world.dungeon.rooms[0].center()
	a = world.heroes[0]
	a.pos = middle + Vector2(-gap * 0.5, 60)
	if players > 1:
		b = world.heroes[1]
		b.pos = middle + Vector2(gap * 0.5, 60)
	_go(1)
	world.events.clear()


func _go(steps: int, one := Pad.new()) -> void:
	var pads: Array[Pad] = [one, Pad.new()]
	for i in steps:
		world.step(pads)


func _pad(aim: Vector2, buttons := 0) -> Pad:
	var pad := Pad.new()
	pad.aim = aim
	pad.buttons = buttons
	return pad


func _throw(at: Vector2, steps := 45) -> void:
	_go(1, _pad(at, Pad.THROW))
	_go(steps, _pad(at))


func _heard(name: String) -> int:
	return world.events.filter(func(e: Dictionary) -> bool: return e.name == name).size()


# A husk that only stands there, however long it is left alone.
func _husk(at: Vector2, hp := 14) -> Foe:
	var foe := world.spawn("husk", at, 0)
	foe.awake = true
	foe.hp = hp
	foe.max_hp = hp
	foe.go("chase")
	foe.t = -99.0
	return foe


func _pools() -> Array[Dictionary]:
	return world.coals.filter(func(coal: Dictionary) -> bool: return coal.get("wide", 0.0) > 30.0)


func _slots() -> void:
	_room([])
	var room := world.dungeon.rooms[0]
	for pair: Array in [[Feeds.RIME, Feeds.PITCH], [Feeds.THUNDER, Feeds.RIME], [Feeds.PITCH]]:
		room.feeds.assign(pair)
		world.light_room(room)
		check.call(world.dishes.size() == pair.size(), "%d dishes instead of %s" % [world.dishes.size(), pair])
		for dish in world.dishes:
			check.call(not world.dungeon.is_solid(dish.pos), "a dish stands in a wall")
		a.pos = world.dishes[0].pos + Vector2(0, 26)
		world.flame.state = Flame.HELD
		_go(2)
		_go(1, _pad(a.pos, Pad.USE))
		world.freeze = 0
		check.call(world.dishes.is_empty() and world.flame.fed[-1] == pair[0], "the flame did not eat %s, but has %s" % [pair[0], world.flame.fed])
		check.call(world.flame.in_hand(a), "to feed it, the flame was put down")
		_go(2)
	check.call(world.flame.fed == Array([Feeds.THUNDER, Feeds.PITCH], TYPE_STRING, "", null), "the third did not drive out the oldest: %s" % [world.flame.fed])
	check.call(Feeds.title(world.flame.fed) == "Wildfire", "it is called " + Feeds.title(world.flame.fed))
	# thrown onto the dish
	room.feeds.assign([Feeds.RIME])
	world.light_room(room)
	a.pos = world.dishes[0].pos + Vector2(-110, 30)
	_go(2)
	_throw(world.dishes[0].pos, 60)
	check.call(world.flame.fed[-1] == Feeds.RIME, "a flame thrown onto a dish eats nothing")


# In every room there is a place for both dishes that one can walk to, also beside relics, water and a chasm.
func _places() -> void:
	for i in 40:
		var all := World.new(i, 1, i % 3 + 1, Place.ALL[i % 4])
		for j in all.dungeon.doors.size():
			all.dungeon.open_door(j)
		for room in all.dungeon.rooms:
			if room.kind == "boss":
				continue
			room.feeds.assign([Feeds.RIME, Feeds.PITCH])
			all.dishes.clear()
			if room.gift:
				all._offer(room)
			Feeds.serve(all, room)
			for dish in all.dishes:
				var way := all.dungeon.paths.get_id_path(Dungeon.tile_of(room.brazier) + Vector2i(1, 0), Dungeon.tile_of(dish.pos))
				check.call(not all.dungeon.is_solid(dish.pos) and not way.is_empty(), "seed %d, room %d: a dish out of reach" % [i, room.id])
			check.call(all.dishes[0].pos.distance_to(all.dishes[1].pos) > 50.0, "seed %d, room %d: two dishes in one place" % [i, room.id])


func _rime() -> void:
	# held: whoever is in its light goes slower
	var gone: Array[float] = []
	for fed: Array in [[], [Feeds.RIME]]:
		_room(fed)
		var foe := _husk(a.pos + Vector2(200, 0))
		foe.t = 0.0
		var from := foe.pos
		_go(40, _pad(a.pos + Vector2(50, 0)))
		gone.append(from.distance_to(foe.pos))
	check.call(gone[1] < gone[0] * 0.75, "in the light of rime they walk %.0f instead of %.0f" % [gone[1], gone[0]])
	# thrown: nobody is wounded, all are ice, and both hands break it
	_room([Feeds.RIME])
	var one := _husk(a.pos + Vector2(180, 0))
	var two := _husk(a.pos + Vector2(200, 50))
	_throw(a.pos + Vector2(180, 10), 34)
	check.call(one.state == "frozen" and two.state == "frozen", "thrown rime does not freeze: %s, %s" % [one.state, two.state])
	check.call(one.hp == 14 and two.hp == 14, "thrown rime wounds")
	a.pos = one.pos + Vector2(-60, 0)
	_go(14, _pad(one.pos, Pad.STRIKE))
	check.call(one.hp <= 0, "a heavy blow does not shatter a frozen husk: %d" % one.hp)
	check.call(_heard("shatter") > 0 and two.hp < 14, "the splinters hurt nobody")
	# it lets go again
	_room([Feeds.RIME])
	one = _husk(a.pos + Vector2(180, 0))
	_throw(one.pos, 45)
	_go(int(Feeds.ICE * 60.0) + 10)
	check.call(one.state != "frozen", "the ice never thaws")
	# to a friend: whoever stands near the catcher
	_room([Feeds.RIME], 300.0, 2)
	one = _husk(b.pos + Vector2(0, -80))
	_throw(b.pos, 40)
	check.call(world.flame.in_hand(b) and one.state == "frozen", "a caught flame of rime freezes nobody: " + one.state)


func _pitch() -> void:
	_room([Feeds.PITCH])
	world.dungeon.rooms[0].lit = false
	var pad := _pad(a.pos + Vector2(200, 0))
	pad.move = Vector2.RIGHT
	_go(40, pad)
	check.call(world.coals.size() >= 3, "pitch leaves no trail: %d" % world.coals.size())
	_room([Feeds.PITCH])
	var foe := _husk(a.pos + Vector2(200, 0), 60)
	_throw(foe.pos, 40)
	check.call(_pools().size() == 1, "thrown pitch leaves %d pools" % _pools().size())
	a.pos = world.flame.pos + Vector2(-50, 0)
	_go(9, _pad(a.pos, Pad.THROW))
	check.call(world.flame.in_hand(a), "the flame can't be fetched from its pool")
	var before := foe.hp
	foe.pos = _pools()[0].pos
	_go(100)
	check.call(foe.hp < before - 4, "the pool does not burn on after the flame: %d of %d" % [foe.hp, before])
	_room([Feeds.PITCH], 320.0, 2)
	_throw(b.pos, 40)
	check.call(world.flame.in_hand(b) and world.coals.size() > 6, "no fence between friends: %d" % world.coals.size())


func _thunder() -> void:
	_room([Feeds.THUNDER])
	var one := _husk(a.pos + Vector2(60, 0))
	var two := _husk(a.pos + Vector2(170, 0))
	_go(12, _pad(one.pos, Pad.STRIKE))
	check.call(one.hp < 14 and two.hp < 14, "a quick blow does not leap on: %d, %d" % [one.hp, two.hp])
	_room([Feeds.THUNDER])
	var foes: Array[Foe] = []
	for off: Vector2 in [Vector2(300, 0), Vector2(235, -85), Vector2(150, -120), Vector2(60, -140)]:
		foes.append(_husk(a.pos + off, 40))
		# rooted to the spot
		foes[-1].go("reel")
		foes[-1].t = -99.0
	# a short throw leaps once, a far one all the way, and what is drawn before it is what it does
	check.call(Feeds.chain_from(world, foes[0].pos, 0.0).size() == 1 and Feeds.chain_from(world, foes[0].pos, 1.0).size() == 4, "the leaps do not grow with the throw")
	var said := Feeds.chain_from(world, foes[0].pos, Cast.force(a.pos.distance_to(foes[0].pos))).map(func(foe: Foe) -> int: return foe.id)
	_throw(foes[0].pos, 20)
	var went: Array[int] = []
	var beats := 0
	for i in 160:
		_go(1)
		beats += int(world.flame.beat > 0.0)
		for id in world.flame.burned:
			if not went.has(id):
				went.append(id)
	check.call(went == Array(said, TYPE_INT, "", null) and beats >= 20, "it leapt to %s, and %s was drawn; %d steps on them" % [went, said, beats])
	check.call(foes.all(func(foe: Foe) -> bool: return foe.hp < 40), "the leaps reached %s" % [foes.map(func(foe: Foe) -> int: return foe.hp)])
	check.call(world.flame.state == Flame.LYING and world.flame.pos.distance_to(foes[3].pos) < 60.0, "it lies %.0f from the last" % world.flame.pos.distance_to(foes[3].pos))
	_room([Feeds.THUNDER], 300.0, 2)
	_throw(b.pos, 40)
	check.call(not world.rope.is_empty(), "no lightning between friends")
	one = _husk((a.pos + b.pos) * 0.5, 40)
	_go(30)
	check.call(one.hp < 40, "the rope strikes nobody")
	_go(200)
	check.call(world.rope.is_empty(), "the rope never ends")


func _pairs() -> void:
	# rime and thunder: whoever it leaps to is ice
	_room([Feeds.RIME, Feeds.THUNDER])
	var foes: Array[Foe] = []
	for i in 3:
		foes.append(_husk(a.pos + Vector2(310 - i * 110, 0)))
	_throw(foes[0].pos, 130)
	check.call(foes.all(func(foe: Foe) -> bool: return foe.state == "frozen"), "hail freezes %s" % [foes.map(func(foe: Foe) -> String: return foe.state)])
	# pitch and thunder: a pool under each leap
	_room([Feeds.THUNDER, Feeds.PITCH])
	for i in 3:
		_husk(a.pos + Vector2(310 - i * 110, 0), 60)
	_throw(a.pos + Vector2(310, 0), 130)
	check.call(world.coals.size() >= 3, "wildfire leaves %d pools" % world.coals.size())
	# rime and pitch: first the ice, then the fire bursts it
	_room([Feeds.RIME, Feeds.PITCH])
	var foe := _husk(a.pos + Vector2(200, 0), 60)
	_throw(foe.pos, 40)
	check.call(foe.state == "frozen", "black ice does not freeze: " + foe.state)
	_go(60)
	check.call(_heard("shatter") > 0 and foe.hp < 57, "its fire does not shatter the frozen")


func _twice() -> void:
	_room([Feeds.RIME, Feeds.RIME])
	var one := _husk(a.pos + Vector2(190, 0))
	var far := _husk(one.pos + Vector2(270, 0))
	_throw(one.pos, 36)
	check.call(far.state != "frozen", "the burst itself reaches too far")
	far.pos = one.pos + Vector2(32, 0)
	_go(3)
	check.call(far.state == "frozen", "deep ice does not spread")
	_room([Feeds.PITCH, Feeds.PITCH])
	_throw(a.pos + Vector2(200, 0), 40)
	var wide := Blaze.wide(_pools()[0])
	_go(120)
	check.call(Blaze.wide(_pools()[0]) > wide + 10.0, "a deep pool does not creep")
	_room([Feeds.THUNDER, Feeds.THUNDER])
	for i in 6:
		_husk(a.pos + Vector2(100 + 70 * (i % 4), -60 + 75 * (i / 4)), 40)
	_throw(a.pos + Vector2(310, -60), 260)
	check.call(_heard("leap") > Feeds.LEAPS, "the storm leaps only %d times" % _heard("leap"))


func _laws() -> void:
	# at a rift the flame stays by its plate, whatever it ate
	for feed: String in Feeds.ALL:
		var rift: World = null
		for i in 40:
			rift = World.new(i, 1, 2)
			if rift.dungeon.rooms.any(func(room: Room) -> bool: return room.task == Tasks.RIFT):
				break
		var room: Room = rift.dungeon.rooms.filter(func(one: Room) -> bool: return one.task == Tasks.RIFT)[0]
		rift.foes.clear()
		rift.flame.fed.assign([feed, feed])
		room.wave = 99
		var plate := Rift.sun(room)
		var hero := rift.heroes[0]
		hero.pos = plate + Vector2(0, 40)
		var foe := rift.spawn("husk", rift.dungeon.slide(plate + Vector2(0, -80), Vector2.ZERO, 14.0), room.id)
		foe.awake = true
		foe.t = -99.0
		rift.flame.state = Flame.LYING
		rift.flame.pos = plate
		rift.flame.land(rift)
		var pads: Array[Pad] = [Pad.new()]
		for i in 40:
			rift.step(pads)
		check.call(rift.flame.pos.distance_to(plate) < Rift.PLATE, "%s left its plate" % feed)
	# a boss is slowed, not frozen
	var deep := World.new(5, 1, 1, Place.HALLS, "drinker")
	deep.flame.fed.assign([Feeds.RIME])
	Feeds.freeze(deep, deep.boss)
	check.call(deep.boss.state != "frozen" and Feeds.pace(deep, deep.boss) < 0.9, "a boss freezes")


# The host throws rime, the guest sees the same.
func _guest() -> void:
	var table := FriendsTest.new(check)
	table.table(7, 1)
	var host := table.seats[0]
	var guest := table.seats[1]
	var run := func(frames: int) -> void: table.run(frames / 60.0)
	var world_h := host.world
	world_h.flame.fed.assign([Feeds.RIME, Feeds.THUNDER])
	world_h.dungeon.rooms[0].feeds.assign([Feeds.PITCH])
	world_h.light_room(world_h.dungeon.rooms[0])
	var foe := world_h.spawn("husk", world_h.heroes[0].pos + Vector2(0, -90), 0)
	Feeds.freeze(world_h, foe)
	world_h.rope = {"a": 0, "b": 1, "left": 3.0}
	Feeds.pool(world_h, world_h.heroes[0].pos + Vector2(90, 0), 60.0, 5.0, 0)
	run.call(25)
	var there := guest.world.foe_by(foe.id)
	check.call(guest.world.flame.fed == world_h.flame.fed, "the guest's flame has eaten %s" % [guest.world.flame.fed])
	check.call(guest.world.dishes.size() == 1 and guest.world.dishes[0].feed == Feeds.PITCH, "the guest sees %d dishes" % guest.world.dishes.size())
	check.call(there != null and there.state == "frozen", "the guest does not see the ice")
	check.call(not guest.world.rope.is_empty(), "the guest does not see the rope")
	check.call(guest.world.coals.any(func(coal: Dictionary) -> bool: return coal.has("pitch")), "the guest sees no pool")
	# whose heavy blow breaks it
	var me := guest.me()
	Feeds.freeze(world_h, foe)
	foe.t = 0.0
	me.pos = foe.pos + Vector2(-50, 0)
	run.call(12)
	guest.pad.aim = foe.pos
	guest.pad.buttons = Pad.STRIKE
	run.call(3)
	guest.pad.buttons = 0
	run.call(40)
	check.call(foe.hp <= 0, "a guest's heavy blow does not shatter the ice: %d, %s" % [foe.hp, foe.state])
	# and feeds the flame from over there
	me.pos = guest.world.dishes[0].pos + Vector2(0, 24)
	world_h.flame.take(world_h, world_h.heroes[1])
	run.call(25)
	guest.pad.aim = me.pos
	guest.pad.buttons = Pad.USE
	run.call(3)
	guest.pad.buttons = 0
	run.call(40)
	check.call(world_h.flame.fed == Array([Feeds.THUNDER, Feeds.PITCH], TYPE_STRING, "", null) and guest.world.flame.fed == world_h.flame.fed, "fed by a guest: %s, seen as %s" % [world_h.flame.fed, guest.world.flame.fed])
