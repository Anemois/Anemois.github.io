class_name Debug
extends RefCounted
# Jumps to any situation from the page's address, on localhost only:
#   ?play=1        skip the title          ?seed=5  ?floor=2  ?players=2
#   ?at=boss       or gift, stairs, a room number, or a lone husk, shade, warden, snuffer, daw
#   ?at=huddle     or guard, ring, thieves, swarm, eclipse, bargain: that group in a plain fight, you just inside its door
#   ?at=vigil      or candles, ambush, side, pair, bell, drinker     ?place=cistern|bellows|tinder|halls   ?boss=pair|bell|drinker
#   ?at=rift       the room that a chasm splits (players=2: with a friend)
#   ?at=fork       the two doors behind the lit first room
#   ?at=fallen     a friend lies hurt in the dark across a fighting room, you hold the flame;  ?at=pass  foes between you and a friend.
#                  Both with players=2 (the friend is a bot) or, in two tabs, in the address of both the host and the guest.
#   ?at=down       alone on the floor among husks, the flame too weak to lift you
#   ?at=stamp      husks run at a flame that lies loose, you stand by (god=1 keeps you alive; without bot=1 nobody helps it)
#   ?at=longing    the flame has been in your hands for long and wants your friend's (players=2)
#   ?at=char       the flame lies and is about to burn down its wick (god=1);  ?at=mend  a friend is about to mend it (players=2, bot=1)
#   ?at=end        or won: the last screen, after three husks at once
#   ?at=feed       by a lit bowl with a choice of two    ?feeds=rime,thunder  what the flame has eaten
#   ?host=1 opens the game to friends at once   ?join=CODE   ?server=ws://...   ?lag=150 (ms, both ways)
#   ?relics=return,orbit   ?fuel=30   ?wick=40   ?hp=2   ?time=5 (a gust of the Bellows comes at 5.8)   ?god=1   ?bot=1 (plays by itself)


static func params() -> Dictionary:
	var out := {}
	if DisplayServer.get_name() == "headless":
		out = {"play": "1", "bot": "1", "god": "1", "seed": "3", "relics": "return,edge,spit"}
		for arg in OS.get_cmdline_user_args():
			out[arg.get_slice("=", 0)] = arg.get_slice("=", 1)
		return out
	if not OS.has_feature("web"):
		return out
	var search := str(JavaScriptBridge.eval("['localhost','127.0.0.1'].includes(location.hostname) ? location.search : ''", true))
	for pair in search.trim_prefix("?").split("&", false):
		var parts := pair.split("=")
		out[parts[0]] = parts[1] if parts.size() > 1 else "1"
	return out


static var _here := -1
static var _next := 0


static func _on_localhost() -> bool:
	if _here < 0:
		_here = int(OS.has_feature("web") and str(JavaScriptBridge.eval("location.hostname", true)) in ["localhost", "127.0.0.1"])
	return _here == 1


# Leaves something in window.ane for test/friends.mjs to read.
static func tell(what: String, value: Variant) -> void:
	if _on_localhost():
		JavaScriptBridge.eval("(window.ane ??= {})[%s] = %s" % [JSON.stringify(what), JSON.stringify(value)], true)


static func report(main: Node) -> void:
	if not _on_localhost() or Time.get_ticks_msec() < _next:
		return
	_next = Time.get_ticks_msec() + 200
	var world: World = main.world
	tell("now", {"page": main.menu.page, "me": world.mine, "mirror": world.mirror, "depth": world.depth, "time": world.time, "over": world.over, "kills": world.kills,
		"heroes": world.here.map(func(hero: Hero) -> Array: return [hero.id, roundi(hero.pos.x), roundi(hero.pos.y), hero.hp, hero.down]),
		"foes": world.foes.map(func(foe: Foe) -> Array: return [foe.id, foe.kind, roundi(foe.pos.x), roundi(foe.pos.y), foe.hp]),
		"flame": [world.flame.state, world.flame.holder, roundi(world.flame.pos.x), roundi(world.flame.pos.y)],
		"sent": main.party.host.size if main.party.host != null else 0, "delay": main.party.guest.clock.delay if main.party.guest != null else 0.0})


static func apply(world: World, p: Dictionary) -> void:
	world.god = p.has("god")
	if p.has("at") and str(p.at) in ["won", "end"] and int(p.get("floor", "1")) == 3:
		var others := Place.ALL.filter(func(one: String) -> bool: return one != world.place)
		world.passed.assign([others[0], others[1], world.place])
		world.time = 1043.0
		world.kills = 97
	var hero := world.heroes[0]
	if p.has("relics"):
		for relic: String in str(p.relics).split(","):
			hero.relics.append(relic)
	if p.has("feeds"):
		world.flame.fed.assign(Array(str(p.feeds).split(",", false)).filter(func(one: String) -> bool: return Feeds.ALL.has(one)))
	if p.has("at"):
		_go(world, str(p.at))
	if p.has("fuel"):
		world.flame.fuel = float(p.fuel)
	if p.has("wick"):
		world.flame.wick = clampf(float(p.wick), Wick.LEAST, Flame.FULL)
		world.flame.fuel = minf(world.flame.fuel, world.flame.wick)
	if p.has("time"):
		world.time = float(p.time)
	if p.has("hp"):
		hero.hp = int(p.hp)


static func _go(world: World, at: String) -> void:
	if at in ["fallen", "pass", "longing"]:
		_friends(world, at)
		return
	if at == "feed":
		_dishes(world)
		return
	if at == "stamp":
		_stamped(world)
		return
	if at == "down":
		_felled(world)
		return
	if at == "char":
		_charred(world)
		return
	if at == "mend":
		_friends(world, "longing")
		world.flame.wick = 45.0
		world.flame.fuel = 40.0
		return
	var rooms := world.dungeon.rooms
	var target := rooms[1]
	if at.is_valid_int():
		target = rooms[clampi(int(at), 0, rooms.size() - 1)]
	elif at == "gift":
		target = rooms.filter(func(room: Room) -> bool: return room.gift)[0]
	elif at in ["boss", "stairs", "won", "end", "pair", "bell", "drinker"]:
		target = rooms[world.boss.room]
	elif at in ["vigil", "candles", "ambush", "rift"]:
		if not rooms.any(func(room: Room) -> bool: return room.task == at):
			# the first floor lacks one of them, the next has all
			world.depth = 2
			world._build()
			rooms = world.dungeon.rooms
		for room in rooms:
			if room.task == at:
				target = room
	elif at == "fork":
		target = rooms[world.dungeon.forks[0].from]
	elif at == "side":
		target = rooms.filter(func(room: Room) -> bool: return room.kind == "side")[0]
		target = rooms[target.parent]
	elif Packs.ALL.has(at):
		var fights := rooms.filter(func(room: Room) -> bool: return room.kind == "fight" and room.task == Tasks.FIGHT)
		enter(world, fights[mini(2, fights.size()) - 1], at)
		return
	else:
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != 1)
		world.spawn(at, target.center() + Vector2(120, 30), 1)
	if at in ["side", "fork"]:
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != target.id)
		world.light_room(target)
	var up := target.parent
	while up >= 0:
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != up)
		world.light_room(rooms[up])
		up = rooms[up].parent
	var p := target.entry + target.entry.direction_to(target.center()) * 70.0
	for hero in world.heroes:
		hero.pos = p + Vector2(0, 34 * hero.id)
	world.flame.pos = p
	world.gifts.clear()
	if at == "gift":
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != target.id)
		world.light_room(target)
		world.heroes[0].pos = target.brazier + Vector2(0, 150)
	elif at == "fork":
		world.heroes[0].pos = target.brazier + Vector2(0, 70)
		world.flame.pos = world.heroes[0].pos
	elif at == "side":
		for door in world.dungeon.doors:
			if door.toll and door.a == target.id:
				hero_to(world, Dungeon.gate(door) - Vector2(door.dir) * 130.0)
	elif at == "stairs" or at == "won":
		for foe in world.bosses:
			foe.hp = 0
			world.kill(foe, Vector2.UP)
		world.freeze = 0
		world.heroes[0].pos = world.dungeon.rooms[world.boss.room].center() + Vector2(0, -60)
		if at == "won":
			world.over = "won"
	elif at == "end":
		var hero := world.heroes[0]
		hero.fell_to = "husk"
		for by: String in ["husk", "shade", "husk", "husk", "husk"]:
			Lesson.note(world, hero, by)
			hero.wounds[-1].husks = 3
		world.over = "dead"


# Everyone just inside the door of this room, all before it lit, and this group in it.
static func enter(world: World, room: Room, pack: String) -> void:
	var up := room.parent
	while up >= 0:
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != up)
		world.light_room(world.dungeon.rooms[up])
		up = world.dungeon.rooms[up].parent
	world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != room.id)
	room.pack = pack
	world.people(room)
	world.gifts.clear()
	var p := room.entry + room.entry.direction_to(room.center()) * 40.0
	for hero in world.heroes:
		hero.pos = world.dungeon.slide(p + Vector2(0, 34 * hero.id), Vector2.ZERO, Hero.RADIUS)
		hero.told = hero.pos
	world.flame.state = Flame.HELD
	world.flame.pos = p
	world.flame.fuel = 75.0
	world.events.clear()


static func hero_to(world: World, p: Vector2) -> void:
	world.heroes[0].pos = world.dungeon.slide(p, Vector2.ZERO, Hero.RADIUS)


# A fight in the second room with a friend on its far side.
static func _friends(world: World, at: String) -> void:
	var room := world.dungeon.rooms[2]
	for up in 2:
		world.light_room(world.dungeon.rooms[up])
	world.gifts.clear()
	world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room > 2)
	var here := _spots(world, room)
	world.heroes[0].pos = here[0]
	world.flame.pos = here[0]
	world.flame.fuel = 80.0
	var way := here[0].direction_to(here[1])
	if at == "longing":
		world.flame.yearn = Bond.RIPE - 0.5
	for i in 4 if at == "pass" else 3:
		var p := here[0].lerp(here[1], 0.45 + 0.13 * i) + way.orthogonal() * (26.0 if i % 2 == 0 else -26.0)
		world.spawn("shade" if i == 3 else "husk", world.dungeon.slide(p, Vector2.ZERO, 14.0), room.id)
	for hero in world.heroes.slice(1):
		arrive(world, hero, at)


# Beside a lit bowl that offers two of the three.
static func _dishes(world: World) -> void:
	var room := world.dungeon.rooms[1]
	world.light_room(world.dungeon.rooms[0])
	world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != room.id)
	room.gift = false
	room.feeds.assign([Feeds.ALL[world.seed_id % 3], Feeds.ALL[(world.seed_id + 1) % 3]])
	world.light_room(room)
	for hero in world.heroes:
		hero_to_one(world, hero, room.brazier + Vector2(0, 80 + 34 * hero.id))
	world.flame.pos = world.heroes[0].pos


static func hero_to_one(world: World, hero: Hero, p: Vector2) -> void:
	hero.pos = world.dungeon.slide(p, Vector2.ZERO, Hero.RADIUS)
	hero.told = hero.pos


# The flame set down in the middle of a room with husks all round it.
static func _stamped(world: World) -> void:
	var room: Room = world.dungeon.rooms.filter(func(one: Room) -> bool: return one.kind == "fight" and one.task == Tasks.FIGHT)[1]
	enter(world, room, Packs.HUDDLE)
	var middle := room.center()
	for i in 40:
		var p := world.spot(room)
		if p.distance_to(room.brazier) > 130.0 and p.distance_to(room.center()) < 260.0:
			middle = p
			break
	hero_to(world, middle)
	world.flame.pos = world.heroes[0].pos
	world.flame.set_down(world, world.heroes[0])
	hero_to(world, middle + Vector2(-95, 40))
	var n := 0
	for foe in world.foes:
		if foe.room == room.id:
			foe.pos = world.dungeon.slide(middle + Vector2.from_angle(n * 1.3 - 0.8) * (130.0 + 40.0 * n), Vector2.ZERO, foe.radius)
			foe.awake = true
			foe.go("chase")
			n += 1


# On the floor, with something still to try.
static func _felled(world: World) -> void:
	var room: Room = world.dungeon.rooms.filter(func(one: Room) -> bool: return one.kind == "fight" and one.task == Tasks.FIGHT)[1]
	enter(world, room, Packs.HUDDLE)
	hero_to(world, room.brazier + Vector2(0, 110))
	world.flame.pos = world.heroes[0].pos
	world.flame.fuel = 24.0
	for foe in world.foes:
		if foe.room == room.id:
			foe.awake = true
			foe.go("chase")
	world.god = false
	world.heroes[0].hurt(world, 9, Vector2.LEFT, "husk")


# The flame about to burn down its wick, and somebody in the way.
static func _charred(world: World) -> void:
	_stamped(world)
	var hero := world.heroes[0]
	world.flame.loose = Loose.ALONE - 0.3
	for foe in world.foes:
		if foe.awake:
			foe.pos = world.dungeon.slide(world.flame.pos + world.flame.pos.direction_to(foe.pos) * 260.0, Vector2.ZERO, foe.radius)
	hero_to(world, world.flame.pos + Vector2(-150, 60))


# Puts a friend in place: on the host's screen a bot, on a guest's own screen the guest.
static func arrive(world: World, hero: Hero, at: String) -> void:
	if not at in ["fallen", "pass", "longing", "mend"] or hero.id == 0:
		return
	hero.pos = world.dungeon.slide(_spots(world, world.dungeon.rooms[2])[1] + Vector2(0, 34 * (hero.id - 1)), Vector2.ZERO, Hero.RADIUS)
	hero.told = hero.pos
	if at == "fallen":
		hero.hp = 0
		hero.down = true
		hero.down_t = 2.0
		hero.chill = 0.3


# The two places furthest apart in a room that see each other and are still within a throw.
static func _spots(world: World, room: Room) -> Array[Vector2]:
	var best: Array[Vector2] = [room.brazier + Vector2(-60, 60), room.brazier + Vector2(60, 60)]
	var dice := RandomNumberGenerator.new()
	dice.seed = 4
	for i in 400:
		var ends: Array[Vector2] = []
		for j in 2:
			var tile := Vector2i(dice.randi_range(room.rect.position.x + 1, room.rect.end.x - 2), dice.randi_range(room.rect.position.y + 1, room.rect.end.y - 2))
			ends.append((Vector2(tile) + Vector2(0.5, 0.5)) * Dungeon.TILE)
		var gap := ends[0].distance_to(ends[1])
		if gap > best[0].distance_to(best[1]) and gap < 440.0 and absf(ends[0].y - ends[1].y) < 190.0 and not world.dungeon.is_solid(ends[0]) and not world.dungeon.is_solid(ends[1]) \
				and world.dungeon.clear_line(ends[0], ends[1]) and ends[1].distance_to(room.brazier) > 90.0:
			best = ends
	return best
