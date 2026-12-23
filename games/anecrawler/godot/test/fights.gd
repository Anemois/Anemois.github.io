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
	_set_down()
	_guard()
	_keys()


func _idle(world: World, steps: int, pad := Pad.new()) -> void:
	for i in steps:
		world.step([pad] as Array[Pad])


func _names(world: World) -> Array:
	return world.events.map(func(e: Dictionary) -> String: return e.name)


# What fights are made of, over many floors: at most a third mainly husks, never the same use of the flame twice in a row.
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
					if room.kind == "side":
						same += int(Packs.use(room.pack) == Packs.use(world.dungeon.rooms[room.parent].pack))
					if room.kind != "fight":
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
					var use := Packs.use(room.pack)
					fights += 1
					husky += int(husks > all * 0.5)
					same += int(use == before)
					uses[use] = uses.get(use, 0) + 1
					before = use
		print("fights for %d: mainly husks %.0f%%, neighbours with the same use %d of %d, %s" % [crowd, 100.0 * husky / fights, same, fights, uses])
		check.call(husky * 3 <= fights, "%d of %d fights are mainly husks" % [husky, fights])
		check.call(same == 0, "%d fights ask for the same as the one before" % same)
		check.call(uses.size() == 4, "not every use of the flame is asked for: %s" % [uses])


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
	var world := World.new(21)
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
