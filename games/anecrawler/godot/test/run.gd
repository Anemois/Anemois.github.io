extends SceneTree
# The game's own tests. Ends with quit(1) on a failure.

var failed := false


func _initialize() -> void:
	# only a part of them: add  -- rules, -- friends or -- show
	if OS.get_cmdline_user_args().has("show"):
		await _show()
		quit(0)
		return
	if OS.get_cmdline_user_args().has("loud"):
		LoudTest.new(check).all(true)
		quit(1 if failed else 0)
		return
	if OS.get_cmdline_user_args().has("forks"):
		ForksTest.new(check).all(true)
		quit(1 if failed else 0)
		return
	if OS.get_cmdline_user_args().has("friends"):
		FriendsTest.new(check).all()
		quit(1 if failed else 0)
		return
	if OS.get_cmdline_user_args().has("feeds"):
		FeedsTest.new(check).all()
		quit(1 if failed else 0)
		return
	if OS.get_cmdline_user_args().has("rules"):
		FightsTest.new(check).all()
		RulesTest.new(check).all()
		BondsTest.new(check).all()
		WickTest.new(check).all()
		RiftsTest.new(check).all()
		FirstsTest.new(check).all()
		FeedsTest.new(check).all()
		quit(1 if failed else 0)
		return
	_floors()
	_flame()
	_light_rules()
	_revive()
	_relics()
	_tips()
	FightsTest.new(check).all()
	RulesTest.new(check).all()
	BondsTest.new(check).all()
	WickTest.new(check).all()
	RiftsTest.new(check).all()
	FirstsTest.new(check).all()
	LoudTest.new(check).all()
	ForksTest.new(check).all()
	FeedsTest.new(check).all()
	for players in [1, 2]:
		for i in 4:
			_run(players, 100 + i)
	FriendsTest.new(check).all()
	await _show()
	quit(1 if failed else 0)


func check(ok: bool, what: String) -> void:
	if not ok:
		failed = true
		push_error("TEST: " + what)


func _floors() -> void:
	for i in 120:
		var world := World.new(i, 1, i % 3 + 1, Place.ALL[i / 3 % 4])
		var d := world.dungeon
		for j in d.doors.size():
			d.open_door(j)
		for room in d.rooms:
			check(room.rect.position.x > 0 and room.rect.position.y > 0 and room.rect.end.x < Dungeon.W and room.rect.end.y < Dungeon.H,
				"room %d of seed %d is outside" % [room.id, i])
			var way := d.paths.get_id_path(Dungeon.tile_of(world.heroes[0].pos), Dungeon.tile_of(room.brazier) + Vector2i(1, 0))
			check(not way.is_empty(), "seed %d: room %d can't be reached" % [i, room.id])
			check(not d.is_solid(room.brazier), "seed %d: brazier in a wall" % i)
			for pillar in d.pillars:
				check(pillar.distance_to(room.brazier) > 60.0, "seed %d: brazier in a pillar" % i)
		for way in d.ways:
			check(not d.is_solid(way) and d.soil_at(way) != Dungeon.WATER, "seed %d: stairs in a wall or water" % i)
		for candle in world.candles:
			check(not d.is_solid(candle.pos), "seed %d: a candle in a wall" % i)
			check(not d.paths.get_id_path(Dungeon.tile_of(world.heroes[0].pos), Dungeon.tile_of(candle.pos)).is_empty(), "seed %d: a candle out of reach" % i)
		# the first floor is too short for all of them
		var missing := [Tasks.VIGIL, Tasks.CANDLES, Tasks.AMBUSH].filter(func(task: String) -> bool:
			return not d.rooms.any(func(room: Room) -> bool: return room.task == task)).size()
		check(missing <= (1 if i % 3 == 0 else 0), "seed %d: %d kinds of room are missing" % [i, missing])
		for foe in world.foes:
			check(not d.is_solid(foe.pos), "seed %d: %s in a wall" % [i, foe.kind])


func _idle(world: World, steps: int, pad := Pad.new()) -> void:
	var pads: Array[Pad] = []
	for hero in world.heroes:
		pads.append(pad)
	for i in steps:
		world.step(pads)


# An empty, seen world to try rules in.
func _bare() -> World:
	var world := World.new(7)
	world.foes.clear()
	return world


func _flame() -> void:
	var world := _bare()
	var hero := world.heroes[0]
	var pad := Pad.new()
	pad.aim = hero.pos + Vector2(120, 0)
	pad.buttons = Pad.THROW
	_idle(world, 1, pad)
	check(world.flame.state == Flame.FLYING, "the flame does not fly")
	_idle(world, 60)
	check(world.flame.state == Flame.LYING, "the flame does not land")
	check(world.flame.pos.distance_to(hero.pos + Vector2(120, 0)) < 8.0, "the flame lands elsewhere")
	hero.pos = world.flame.pos + Vector2(60, 0)
	_idle(world, 2, pad)
	check(world.flame.in_hand(hero), "the flame can't be taken back")
	hero.relics.append(Relics.RETURN)
	pad.aim = hero.pos + Vector2(-200, 0)
	_idle(world, 1)
	_idle(world, 1, pad)
	_idle(world, 60)
	check(world.flame.state == Flame.LYING and world.flame.pos.distance_to(hero.pos) > 120.0, "the second throw")
	_idle(world, 1, pad)
	_idle(world, 80)
	check(world.flame.in_hand(hero), "the Homing Wick does not call the flame")
	var fuel := world.flame.fuel
	hero.pos = world.dungeon.rooms[0].center() + Vector2(-200, 60)
	_idle(world, 120)
	check(world.flame.fuel < fuel, "the flame does not burn down")
	world.flame.hurt(world, 200.0)
	check(not world.flame.burning and world.flame.radius() == 0.0, "the flame can't go out")
	world.light_room(world.dungeon.rooms[0])
	hero.pos = world.dungeon.rooms[0].brazier + Vector2(0, 40)
	_idle(world, 3)
	check(world.flame.burning, "a lit brazier does not relight the flame")
	check(world.dungeon.doors[0].open, "a lit room does not open its door")


func _light_rules() -> void:
	var world := _bare()
	var at := world.dungeon.rooms[0].center()
	var hero := world.heroes[0]
	hero.pos = at + Vector2(-120, 60)
	_idle(world, 1)
	for kind: String in ["husk", "shade", "warden", "snuffer", "drinker"]:
		var foe := world.spawn(kind, at + Vector2(60, 60), 0)
		foe.max_hp = 50
		foe.hp = 50
		check(world.is_lit(foe.pos), "the flame does not light the room")
		var worked := foe.hurt(world, 3, Vector2.RIGHT, 0.0, 0)
		check(worked == (kind != "warden"), "%s in the light" % kind)
		world.flame.burning = false
		worked = foe.hurt(world, 3, Vector2.RIGHT, 0.0, 0)
		check(worked == (kind != "shade" and kind != "drinker"), "%s in the dark" % kind)
		world.flame.burning = true
		world.foes.clear()
	# also with the flame arm against a wall, or the flame thrown onto a pillar
	var wall := world.dungeon.rooms[0].rect
	hero.pos = Vector2(wall.position.x * Dungeon.TILE + Hero.RADIUS + 1.0, at.y)
	var left := Pad.new()
	left.aim = hero.pos + Vector2(-100, 0)
	_idle(world, 30, left)
	check(world.is_lit(hero.pos + Vector2(60, 0)), "the flame goes dark along a wall")
	var pillar := world.dungeon.pillars[0]
	world.flame.pos = world.dungeon.slide(pillar, Vector2.ZERO, 6.0)
	check(world.is_lit(world.flame.pos + pillar.direction_to(world.flame.pos) * 40.0), "the flame goes dark in a pillar")
	hero.pos = at + Vector2(-120, 60)
	_idle(world, 1)
	var outside := Vector2(wall.position.x - 2.5, wall.position.y + 4) * Dungeon.TILE
	check(not world.is_lit(outside), "light goes through walls")
	# a husk is faster in the dark
	var gone: Array[float] = []
	for burning: bool in [true, false]:
		hero.pos = at + Vector2(-110, 100)
		world.flame.burning = burning
		var husk := world.spawn("husk", at + Vector2(180, 100), 0)
		husk.awake = true
		husk.go("chase")
		_idle(world, 40)
		gone.append(at.x + 180.0 - husk.pos.x)
		world.foes.clear()
	check(gone[1] > gone[0] * 1.8, "a husk does not mind the light")


func _revive() -> void:
	for fuel: float in [90.0, 20.0]:
		var world := _bare()
		var hero := world.heroes[0]
		# somebody it still has to be strong against
		world.spawn("daw", hero.pos + Vector2(200, 0), 0).awake = true
		world.flame.fuel = fuel
		hero.hurt(world, 9, Vector2.RIGHT, "test")
		check(hero.down, "a hero can't fall")
		_idle(world, 140)
		check(hero.down == (fuel < 35.0), "revive with fuel %d" % int(fuel))
		check(world.over == "", "the end comes at once with fuel %d" % int(fuel))
		_idle(world, 60 * 9)
		check((world.over == "dead") == (fuel < 35.0), "the end with fuel %d" % int(fuel))
	var pair := World.new(7, 2)
	pair.foes.clear()
	pair.heroes[1].pos = pair.dungeon.rooms[1].center() + Vector2(60, 0)
	pair.heroes[1].hurt(pair, 9, Vector2.RIGHT, "test")
	_idle(pair, 200)
	check(pair.heroes[1].down and pair.over == "", "a friend far from the flame waits")
	pair.heroes[0].pos = pair.heroes[1].pos + Vector2(40, 0)
	_idle(pair, 120)
	check(not pair.heroes[1].down, "carrying the flame to a friend does not help")


func _relics() -> void:
	# Tinder Blade
	var world := _bare()
	var hero := world.heroes[0]
	hero.relics.append(Relics.EDGE)
	world.flame.drop(world)
	world.flame.pos = hero.pos + Vector2(50, 0)
	var pad := Pad.new()
	pad.move = Vector2.RIGHT
	pad.buttons = Pad.DASH
	_idle(world, 14, pad)
	check(hero.edge_t > 0.0, "dashing through the flame does not light the blade")
	# Tame Star: the flame circles and both hands are free
	world = _bare()
	hero = world.heroes[0]
	hero.relics.append(Relics.ORBIT)
	pad = Pad.new()
	pad.buttons = Pad.USE
	_idle(world, 2, pad)
	check(world.flame.state == Flame.ORBIT, "the flame does not circle")
	pad.buttons = Pad.STRIKE
	_idle(world, 2, pad)
	check(hero.swing == 2, "no heavy swing while the flame circles")
	# Coal Tongue
	world = _bare()
	hero = world.heroes[0]
	hero.relics.append(Relics.SPIT)
	_idle(world, 8, pad)
	check(world.bolts.size() == 1, "a swing spits no coal")
	# Open Palm and Black Shroud
	var wounds: Array[int] = []
	for relic: String in ["", Relics.SHROUD]:
		world = World.new(7)
		world.foes.clear()
		hero = world.heroes[0]
		hero.relics.append(relic)
		var husk := world.spawn("husk", hero.pos + Vector2(50, 0), 0)
		husk.lit = true
		world.flame.burning = false
		world.flame.state = Flame.LYING
		hero.swing = 2
		hero._strike(world, Hero.HEAVY)
		wounds.append(husk.max_hp - husk.hp)
	check(wounds[1] == wounds[0] * 2 and wounds[0] > 0, "the Black Shroud does not double: %s" % [wounds])
	world = _bare()
	hero = world.heroes[0]
	hero.relics.append(Relics.CATCH)
	world.flame.drop(world)
	var near := world.spawn("husk", hero.pos + Vector2(60, 0), 0)
	world.flame.take(world, hero)
	check(near.hp < near.max_hp, "catching the flame does not burst")


# Draws every situation for a while: a broken shape prints an error, which the check looks for.
# Nobody is told to use a flame that a friend is carrying.
func _tips() -> void:
	var world := World.new(7, 2)
	for hero in world.heroes:
		var tips := Tips.new()
		tips.advance(world, hero, World.DT)
		var bearer := world.flame.holder == hero.id
		check(tips.text.contains("Bring the flame") == bearer, "the first tip of hero %d is: %s" % [hero.id, tips.text])
		check(tips.text.contains("friend") != bearer, "the first tip of hero %d is: %s" % [hero.id, tips.text])
	world.light_room(world.dungeon.rooms[0])
	var late := Tips.new()
	late.known = ["friend", "fork"]
	late.advance(world, world.heroes[1], World.DT)
	check(late.text == "", "a friend who comes later is told: " + late.text)
	# in a vigil's bowl the flame has to stay where it is
	for nest: bool in [false, true]:
		var alone := World.new(7)
		alone.foes.clear()
		alone.light_room(alone.dungeon.rooms[0])
		alone.flame.state = Flame.LYING
		alone.flame.nest = nest
		var tips := Tips.new()
		tips.known = ["throw", "strike", "light", "light2"]
		tips.advance(alone, alone.heroes[0], World.DT)
		check(tips.text.contains("take it back") != nest, "with the flame in a bowl (%s) the tip is: %s" % [nest, tips.text])
	# the wick: what happened first, then the way back that there is
	for players: int in [1, 2]:
		var burnt := World.new(7, players)
		burnt.foes.clear()
		var tips := Tips.new()
		Wick.blacken(burnt, 20.0)
		tips.hear(burnt.events[-1], burnt, 0)
		var said: Array[String] = []
		for i in 60 * 15:
			tips.advance(burnt, burnt.heroes[0], World.DT)
			if not said.has(tips.text):
				said.append(tips.text)
		check(said.any(func(text: String) -> bool: return text.contains("burns down its wick")), "nobody explains the wick: %s" % [said])
		check(said.any(func(text: String) -> bool: return text.contains("mend" if players == 2 else "mends")) and said.any(func(text: String) -> bool: return text.contains("friend")) == (players == 2), "the way back is not told to %d: %s" % [players, said])


func _show() -> void:
	# nothing is in the tree before the first frame
	await process_frame
	Type.prepare()
	var stage := Stage.new()
	var hud := Hud.new(stage)
	root.add_child(stage)
	root.add_child(hud)
	for at: String in ["husk", "shade", "warden", "snuffer", "boss", "gift", "stairs", "4", "vigil", "candles", "ambush", "rift", "side", "pair", "bell", "fallen", "pass",
			"daw", "huddle", "guard", "ring", "thieves", "swarm", "eclipse", "bargain", "stamp", "longing", "char", "mend", "down", "fork", "feed"]:
		for level in [1, 3]:
			var place := Place.ALL[(at.length() + level) % 4]
			var world := World.new(40 + level, level, level, place, at if at in ["pair", "bell"] else "")
			Debug.apply(world, {"at": at, "god": "1", "relics": "orbit,edge,trail,bank" if level == 1 else "return,spit,catch,golf,feast"})
			var bots: Array[Bot] = []
			for hero in world.heroes:
				bots.append(Bot.new(hero))
			stage.show_world(world)
			for i in 260:
				stage.remember()
				var pads: Array[Pad] = []
				for bot in bots:
					pads.append(bot.think(world))
				world.step(pads)
				for e in world.events:
					stage.show_event(e)
					hud.hear(e)
				world.events.clear()
				stage.advance(World.DT, 1.0, world.heroes[0].pos)
				hud.advance(World.DT)
				await process_frame
	stage.queue_free()
	hud.queue_free()


# Whole runs by a bot that can't die.
func _run(players: int, run_seed: int) -> void:
	var world := World.new(run_seed, players, 1, "")
	world.god = true
	var bots: Array[Bot] = []
	for hero in world.heroes:
		bots.append(Bot.new(hero))
		if run_seed % 3 > 0:
			hero.relics.append_array(Relics.ALL.slice((hero.id * 3 + run_seed * 4) % 10, (hero.id * 3 + run_seed * 4) % 10 + 3))
	var steps := 0
	while world.over == "" and steps < 60 * 60 * 24:
		steps += 1
		var pads: Array[Pad] = []
		for bot in bots:
			pads.append(bot.think(world))
		world.step(pads)
		world.events.clear()
	print("bot run: seed %d, %d players, %s on floor %d after %d s, %d kills, %s" % [run_seed, players, world.over, world.depth, steps / 60, world.kills, world.passed])
	if world.over != "won":
		var hero := world.heroes[0]
		check(false, "seed %d with %d players: stuck on floor %d at %s, room %s, fuel %d, boss %s" % [run_seed, players, world.depth, hero.pos,
			world.dungeon.room_at(hero.pos), world.flame.fuel, world.boss.state])
