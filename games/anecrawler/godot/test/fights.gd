class_name FightsTest
extends RefCounted
# The groups of enemies, the thief, the flame set down, and what a floor makes of them.

var check: Callable


func _init(with: Callable) -> void:
	check = with


func all() -> void:
	_mix()
	_groups()
	_thief()
	_plucks()
	_moths()
	_set_down()
	_guard()
	_stamp()
	_safe_places()
	_gutters()
	_snatched()
	_out_of_reach()
	_round_rock()
	_cold()
	_keys()


func _idle(world: World, steps: int, pad := Pad.new()) -> void:
	for i in steps:
		world.step([pad] as Array[Pad])


func _names(world: World) -> Array:
	return world.events.map(func(e: Dictionary) -> String: return e.name)


# What fights are made of, over many floors: at most a third mainly husks, never the same group twice in a row.
func _mix() -> void:
	for crowd: int in [1, 2]:
		var fights := 0
		var husky := 0
		var same := 0
		var uses := {}
		for i in 40:
			for depth: int in [1, 2, 3]:
				var world := World.new(700 + i, crowd, depth, Place.ALL[i % 4])
				var before := ""
				for room in world.dungeon.rooms:
					if room.twin >= 0 and room.twin < room.id:
						# behind the other door of a fork: test/forks.gd
						continue
					if room.kind == "side":
						same += int(room.pack == world.dungeon.rooms[room.parent].pack)
					if room.kind != "fight":
						continue
					if room.task == Tasks.RIFT:
						# brings foes of its own (rifts.gd)
						before = ""
						continue
					var kinds: Array[String] = []
					for foe in world.foes:
						if foe.room == room.id:
							kinds.append(foe.kind)
					if kinds.is_empty():
						kinds = Packs.foes(room.pack, Packs.worth(room.budget, depth, crowd), crowd)
					var all := 0.0
					var husks := 0.0
					for kind in kinds:
						all += Packs.PRICE[kind]
						husks += Packs.PRICE[kind] if kind == "husk" else 0.0
					var use := room.pack
					fights += 1
					husky += int(husks > all * 0.5)
					same += int(use == before)
					uses[use] = uses.get(use, 0) + 1
					before = use
		print("fights for %d: mainly husks %.0f%%, neighbours with the same group %d of %d, %s" % [crowd, 100.0 * husky / fights, same, fights, uses])
		check.call(husky * 3 <= fights, "%d of %d fights are mainly husks" % [husky, fights])
		check.call(same == 0, "%d fights are the same as the one before" % same)
		check.call(uses.size() == Packs.ALL.size(), "not every group comes: %s" % [uses])


# Every group can be won by a bot that looks at who is there, alone and in a pair.
func _groups() -> void:
	for pack: String in Packs.ALL:
		if pack == Packs.WATCH:
			continue
		for players: int in [1, 2]:
			var world := World.new(61 + players, players, players, Place.HALLS)
			world.god = true
			Debug.apply(world, {"at": pack, "god": "1"})
			var room := world.dungeon.room_at(world.heroes[0].pos)
			check.call(room != null and room.pack == pack and world.foes.any(func(foe: Foe) -> bool: return foe.room == room.id), "at=%s leads nowhere" % pack)
			for side in world.dungeon.rooms:
				side.lit = side.lit or side.kind == "side"
			var bots: Array[Bot] = []
			for hero in world.heroes:
				bots.append(Bot.new(hero))
			var steps := 0
			while not room.lit and steps < 60 * 90:
				steps += 1
				var pads: Array[Pad] = []
				for bot in bots:
					pads.append(bot.think(world))
				world.step(pads)
				world.events.clear()
			check.call(room.lit, "%d bots can't win against %s: %s" % [players, pack, world.foes.filter(func(foe: Foe) -> bool: return foe.room == room.id).map(func(foe: Foe) -> String: return "%s %s" % [foe.kind, foe.state])])


# A plain room with only a daw in it, and me with the flame beside its bowl.
func _with_daw() -> World:
	# a floor where the bowl of this room stands far from its middle
	var world := World.new(6)
	Debug.enter(world, world.dungeon.rooms[1], Packs.THIEVES)
	world.foes.clear()
	world.god = true
	var daw := world.spawn("daw", world.dungeon.rooms[1].center() + Vector2(150, 40), 1)
	world.heroes[0].pos = world.dungeon.rooms[1].center() + Vector2(-60, 60)
	daw.awake = true
	daw.go("chase")
	return world


func _thief() -> void:
	var world := _with_daw()
	var hero := world.heroes[0]
	var daw := world.foes[0]
	_idle(world, 80)
	check.call(world.flame.thief < 0 and world.flame.in_hand(hero) and daw.state == "chase", "a daw takes the flame out of a hand")
	world.flame.drop(world)
	world.events.clear()
	var warned := -1
	for i in 400:
		_idle(world, 1)
		if warned < 0 and _names(world).has("cry"):
			warned = i
		if world.flame.thief >= 0:
			check.call(warned >= 0 and i - warned > 36, "a daw gives no warning: %d" % (i - warned))
			break
	check.call(world.flame.thief == daw.id, "a daw leaves a lying flame alone")
	var from := world.flame.pos
	var far := hero.pos.distance_to(from)
	_idle(world, 100)
	check.call(world.flame.pos.distance_to(hero.pos) > far + 90.0 and world.flame.pos.distance_to(daw.pos) < 4.0 and world.is_lit(daw.pos), "a daw does not carry the flame off")
	var pad := Pad.new()
	hero.pos = daw.pos + Vector2(-30, 0)
	pad.buttons = Pad.THROW | Pad.USE
	_idle(world, 2, pad)
	check.call(world.flame.thief == daw.id, "the flame is taken out of a daw's claws by hand")
	daw.hurt(world, 3, Vector2.RIGHT, 100.0, 0)
	check.call(world.flame.thief < 0 and world.flame.state == Flame.LYING and world.flame.burning and world.flame.z == 0.0, "a blow does not free the flame")
	_idle(world, 1)
	hero.pos = world.flame.pos
	_idle(world, 1, Pad.new())
	_idle(world, 1, pad)
	check.call(world.flame.in_hand(hero), "a flame that a daw dropped can't be taken")
	# a bowl is out of its reach, the Homing Wick is stronger, and a lit room is not its place
	world = _with_daw()
	hero = world.heroes[0]
	hero.relics.append(Relics.RETURN)
	world.flame.drop(world)
	for i in 400:
		_idle(world, 1)
		if world.flame.thief >= 0:
			break
	_idle(world, 60)
	pad.buttons = Pad.THROW
	_idle(world, 1, pad)
	check.call(world.flame.thief < 0 and world.flame.state == Flame.RETURNING, "the Homing Wick does not call the flame out of the claws")
	_idle(world, 90)
	world.light_room(world.dungeon.rooms[1])
	_idle(world, 90)
	check.call(world.foes.is_empty() and world.kills == 0, "a daw stays in a lit room")


# A daw near the place where a throw comes down has it before the floor does, and no fire bursts. One further off has not,
# and a flame that stands upright it leaves alone until it gutters.
func _plucks() -> void:
	for gap: float in [150.0, 330.0]:
		var world := _with_daw()
		var hero := world.heroes[0]
		var daw := world.foes[0]
		var to := hero.pos + Vector2(120, 0)
		daw.pos = to + Vector2(0, -gap) if not world.dungeon.is_solid(to + Vector2(0, -gap)) else to + Vector2(gap, 0)
		check.call((Daw.catcher(world, to) == daw) == (gap < Daw.PLUCK), "the sign for a throw %d px from a daw is wrong" % int(gap))
		world.flame.throw(world, hero, to)
		_idle(world, 34)
		check.call((world.flame.thief == daw.id and _names(world).has("pluck") and not _names(world).has("burst")) == (gap < Daw.PLUCK), "a daw %d px from the throw: thief %d" % [int(gap), world.flame.thief])
	var world := _with_daw()
	world.flame.set_down(world, world.heroes[0])
	world.events.clear()
	_idle(world, int(60 * Loose.ALONE) - 6)
	check.call(not _names(world).has("cry"), "a daw dares to touch a flame that stands")
	_idle(world, 180)
	check.call(_names(world).has("steal"), "a daw leaves a guttering flame alone")


# Into a flame that stands upright a moth flies and burns; from a hand it drinks.
func _moths() -> void:
	for stands: bool in [true, false]:
		var world := _with_daw()
		world.foes.clear()
		if stands:
			world.flame.set_down(world, world.heroes[0])
		var moth := world.spawn("snuffer", world.flame.pos + Vector2(60, 0), 1)
		moth.awake = true
		moth.go("chase")
		_idle(world, 90)
		check.call((moth.hp <= 0) == stands, "a moth at a flame that %s has %d life" % ["stands" if stands else "is held", moth.hp])


func _set_down() -> void:
	var world := World.new(9, 1, 1, Place.BELLOWS)
	world.foes.clear()
	var hero := world.heroes[0]
	var held := world.flame.radius()
	var pad := Pad.new()
	pad.buttons = Pad.USE
	_idle(world, 1, pad)
	check.call(world.flame.state == Flame.LYING and world.flame.poise == 1 and world.flame.pos.distance_to(hero.pos) < 40.0 and not _names(world).has("burst"), "E does not set the flame down")
	check.call(world.flame.radius() > held * 1.05, "a flame set down stands no taller")
	var at := world.flame.pos
	_idle(world, 60 * 10)
	check.call(world.flame.pos.distance_to(at) < 1.0, "the wind moves a flame that was set down")
	_idle(world, 1, pad)
	check.call(world.flame.in_hand(hero) and world.flame.poise == 0, "E does not take it up again")
	pad.buttons = Pad.THROW
	pad.aim = hero.pos + Vector2(120, 0)
	_idle(world, 1, pad)
	_idle(world, 60)
	check.call(world.flame.poise == -1 and world.flame.radius() < held * 0.8, "a thrown flame does not burn low")


func _guard() -> void:
	var world := _with_daw()
	world.foes.clear()
	var room := world.dungeon.rooms[1]
	var stone := world.spawn("warden", room.brazier + Vector2(0, 70), 1)
	world.heroes[0].pos = room.brazier + Vector2(-36, 0)
	_idle(world, 200)
	check.call(room.kindle == 0.0 and not room.lit, "a bowl catches while a warden guards it")
	stone.hp = 0
	_idle(world, 120)
	check.call(room.lit, "a bowl stays cold after its warden is broken")


# A plain room with me beside a flame that was just set down, and one husk this far from it.
func _with_husk(gap := 170.0) -> World:
	var world := _with_daw()
	world.foes.clear()
	world.flame.set_down(world, world.heroes[0])
	var husk := world.spawn("husk", world.flame.pos + Vector2(gap, 0), 1)
	husk.awake = true
	husk.go("chase")
	world.events.clear()
	return world


# A husk leaves me alone for a flame on the floor, warns, and stamps on it. A blow stops it.
func _stamp() -> void:
	var world := _with_husk()
	var hero := world.heroes[0]
	var from := world.flame.pos
	var warned := -1
	var fell := -1
	hero.pos += Vector2(-60, 0)
	var fuel := world.flame.fuel
	for i in 240:
		_idle(world, 1)
		if warned < 0 and _names(world).has("telegraph"):
			warned = i
		if _names(world).has("stamp"):
			fell = i
			break
	check.call(fell > 0 and warned >= 42 and fell - warned >= 24, "no husk stamps on a loose flame, or without a warning: %d, %d" % [warned, fell])
	check.call(fuel - world.flame.fuel > Loose.BITE and hero.hp == hero.max_hp and not _names(world).has("hurt"), "a stamp takes %.1f" % (fuel - world.flame.fuel))
	_idle(world, 30)
	check.call(world.flame.pos.distance_to(from) > 60.0 and world.flame.pos.distance_to(hero.pos) > 60.0, "a stamped flame stays where it is")
	# whoever stands beside it is hurt too
	world = _with_husk()
	_idle(world, 200)
	check.call(_names(world).has("stamp") and _names(world).has("hurt"), "a stamp hurts nobody who stands by the flame")
	world = _with_husk(30.0)
	for i in 120:
		_idle(world, 1)
		if world.foes[0].state == "lift":
			break
	check.call(world.foes[0].state == "lift", "no foot is raised")
	world.foes[0].hurt(world, 3, Vector2.RIGHT, 100.0, 0)
	_idle(world, 50)
	check.call(not _names(world).has("stamp") and world.foes[0].state != "lift", "a blow does not stop a stamp")


# Not out of a hand, not in a bowl.
func _safe_places() -> void:
	var world := _with_husk()
	world.flame.take(world, world.heroes[0])
	_idle(world, 300)
	check.call(not _names(world).has("lure") and not _names(world).has("stamp") and not _names(world).has("gutter"), "a held flame is stamped on or gutters")
	world = World.new(21)
	var room: Room = world.dungeon.rooms.filter(func(one: Room) -> bool: return one.task == Tasks.VIGIL)[0]
	world.foes.clear()
	world.god = true
	world.heroes[0].pos = room.brazier + Vector2(-50, 0)
	_idle(world, 1)
	world.flame.drop(world)
	_idle(world, 2)
	var husk := world.spawn("husk", room.brazier + Vector2(120, 0), room.id)
	husk.awake = true
	husk.go("chase")
	room.wave = 9
	_idle(world, 300)
	check.call(world.flame.nest and world.flame.loose == 0.0 and not _names(world).has("stamp") and not _names(world).has("gutter"), "a flame in a bowl is not safe")


# Alone on the floor it burns down faster and faster. A hand gives it its strength back, though not at once.
func _gutters() -> void:
	var spent: Array[float] = []
	for lies: bool in [false, true]:
		var world := _with_husk()
		world.foes.clear()
		if not lies:
			world.flame.take(world, world.heroes[0])
		var reach := world.flame.radius()
		for seconds: float in [1.9, 4.1]:
			var fuel := world.flame.fuel
			_idle(world, int(seconds * 60.0))
			spent.append(fuel - world.flame.fuel)
		if not lies:
			continue
		check.call(_names(world).count("gutter") >= 2 and world.flame.radius() < reach * 0.75, "nothing shows that the flame gutters")
		world.flame.take(world, world.heroes[0])
		var tired := world.flame.loose
		_idle(world, 30)
		check.call(world.flame.loose < tired and world.flame.loose > 0.0, "a hand mends the flame at once, or never")
		_idle(world, 300)
		check.call(world.flame.loose == 0.0, "a flame stays tired")
	# and the blade in two hands grows cold with it
	var wounds: Array[int] = []
	for seconds: float in [0.5, 6.0]:
		var world := _with_husk()
		world.foes.clear()
		_idle(world, int(seconds * 60.0))
		var husk := world.spawn("husk", world.heroes[0].pos + Vector2(40, 0), 1)
		world.heroes[0].swing = 2
		world.heroes[0]._strike(world, Hero.HEAVY)
		wounds.append(husk.max_hp - husk.hp)
	check.call(wounds[0] == Hero.HEAVY[4] and wounds[1] <= Hero.HEAVY[4] / 2, "a guttering flame leaves the blade warm: %s" % [wounds])
	check.call(absf(spent[2] - spent[0]) < 0.3 and spent[3] > spent[1] + 12.0, "a loose flame does not gutter: %s" % [spent])


# Taken from under a raised foot it flares and throws them back. Taken a moment earlier it does not.
func _snatched() -> void:
	var pad := Pad.new()
	pad.buttons = Pad.THROW
	for late: bool in [false, true]:
		var world := _with_husk(60.0)
		var husk := world.foes[0]
		for i in 200:
			_idle(world, 1)
			if husk.state == ("lift" if late else "lure"):
				break
		var from := husk.pos
		_idle(world, 1, pad)
		_idle(world, 12)
		check.call(world.flame.in_hand(world.heroes[0]), "the flame can't be snatched")
		check.call(_names(world).has("flare") == late, "a flame taken %s flares: %s" % ["in time" if late else "early", _names(world).has("flare")])
		if late:
			check.call(husk.state == "reel" and husk.pos.distance_to(from) > 30.0 and husk.max_hp - husk.hp <= 3, "the flare throws nobody back: %s, %d" % [husk.state, husk.max_hp - husk.hp])


# A hand too short says so, once for each press.
func _out_of_reach() -> void:
	var world := _with_husk()
	world.foes.clear()
	var hero := world.heroes[0]
	hero.pos = world.flame.pos + Vector2(0, 0)
	world.flame.pos += Vector2(200, 0)
	for button: int in [Pad.THROW, Pad.USE]:
		world.events.clear()
		var pad := Pad.new()
		pad.buttons = button
		_idle(world, 20, pad)
		var told := world.events.filter(func(e: Dictionary) -> bool: return e.name == "far")
		check.call(told.size() == 1 and told[0].why == "too far", "out of reach, and told: %s" % [told])
		_idle(world, 20)


# A daw with rock between it and the flame flies round it or gives up, but never hangs there.
func _round_rock() -> void:
	var tried := 0
	for i in 60:
		var world := World.new(300 + i)
		var room := world.dungeon.rooms[1]
		world.foes.clear()
		world.god = true
		var ends: Array[Vector2] = []
		for j in 60:
			var a := world.some_tile(room)
			var b := world.some_tile(room)
			var mid := a.lerp(b, 0.5)
			if a.distance_to(b) > 160.0 and world.dungeon.is_solid(mid) and not world.dungeon.clear_line(a, b):
				ends = [a, b]
				break
		if ends.is_empty():
			continue
		tried += 1
		world.heroes[0].pos = ends[1]
		_idle(world, 1)
		world.flame.drop(world)
		var daw := world.spawn("daw", ends[0], 1)
		daw.awake = true
		daw.go("dive")
		var hung := 0
		var most := 0
		for j in 200:
			var was := daw.pos
			_idle(world, 1)
			if daw.state != "dive":
				break
			hung = hung + 1 if daw.pos.distance_to(was) < 0.8 else 0
			most = maxi(most, hung)
		check.call(most <= 14 and daw.state != "dive", "seed %d: a daw hangs against rock for %d steps, %s" % [300 + i, most, daw.state])
		if tried >= 8:
			break
	check.call(tried >= 4, "no rock to fly round: %d" % tried)


# With the flame out the cold bites, though not beside a burning bowl.
func _cold() -> void:
	for near: bool in [false, true]:
		var world := _with_husk()
		var hero := world.heroes[0]
		world.foes.clear()
		world.god = false
		world.flame.hurt(world, 200.0)
		if near:
			hero.pos = world.dungeon.rooms[0].center() + Vector2(-90, 76)
			world.light_room(world.dungeon.rooms[0])
		_idle(world, int(60 * World.BITE_EVERY * 2.3))
		check.call(hero.hp == hero.max_hp - (0 if near else 2), "the cold leaves %d lives, near a bowl: %s" % [hero.hp, near])


# Keys that are still pressed when a page comes up must do no harm.
func _keys() -> void:
	var menu := Menu.new()
	menu.party = Party.new()
	var chosen: Array[String] = []
	menu.chosen.connect(func(what: String) -> void: chosen.append(what))
	menu.open(Menu.WAIT)
	menu._order.assign(["back"])
	menu.typed(_key(KEY_ENTER))
	check.call(chosen.is_empty(), "Enter after the letters of a code goes back")
	menu.typed(_key(KEY_DOWN))
	menu.typed(_key(KEY_ENTER))
	check.call(chosen == ["back"], "on the waiting page nothing can be chosen: %s" % [chosen])
	chosen.clear()
	menu.open(Menu.END)
	menu.time = 5.0
	menu._order.assign(["again", "title"])
	for key: Key in [KEY_W, KEY_A, KEY_S, KEY_D, KEY_SPACE]:
		menu.typed(_key(key))
	check.call(chosen.is_empty() and menu._pick == 0, "the keys to run and dash choose at the end: %s, %d" % [chosen, menu._pick])
	menu.typed(_key(KEY_ENTER))
	check.call(chosen == ["again"], "Enter at the end chooses nothing")
	menu.free()


func _key(code: Key) -> InputEventKey:
	var event := InputEventKey.new()
	event.physical_keycode = code
	event.pressed = true
	return event
