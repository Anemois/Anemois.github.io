class_name Debug
extends RefCounted
# Jumps to any situation from the page's address, on localhost only:
#   ?play=1        skip the title          ?seed=5  ?floor=2  ?players=2
#   ?at=boss       or gift, stairs, a room number, or a lone husk, shade, warden, snuffer
#   ?at=vigil      or candles, ambush, side, pair, bell, drinker     ?place=cistern|bellows|tinder|halls   ?boss=pair|bell|drinker
#   ?at=end        or won: the last screen
#   ?host=1 opens the game to friends at once   ?join=CODE   ?server=ws://...   ?lag=150 (ms, both ways)
#   ?relics=return,orbit   ?fuel=30   ?hp=2   ?time=5 (a gust of the Bellows comes at 5.8)   ?god=1   ?bot=1 (plays by itself)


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
	if p.has("at"):
		_go(world, str(p.at))
	if p.has("fuel"):
		world.flame.fuel = float(p.fuel)
	if p.has("time"):
		world.time = float(p.time)
	if p.has("hp"):
		hero.hp = int(p.hp)


static func _go(world: World, at: String) -> void:
	var rooms := world.dungeon.rooms
	var target := rooms[1]
	if at.is_valid_int():
		target = rooms[clampi(int(at), 0, rooms.size() - 1)]
	elif at == "gift":
		target = rooms[2]
	elif at in ["boss", "stairs", "won", "end", "pair", "bell", "drinker"]:
		target = rooms[world.boss.room]
	elif at in ["vigil", "candles", "ambush"]:
		for room in rooms:
			if room.task == at:
				target = room
	elif at == "side":
		target = rooms.filter(func(room: Room) -> bool: return room.kind == "side")[0]
		target = rooms[target.parent]
	else:
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != 1)
		world.spawn(at, target.center() + Vector2(120, 30), 1)
	if at == "side":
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
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != 2)
		world.light_room(target)
		world.heroes[0].pos = target.brazier + Vector2(0, 150)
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
		world.heroes[0].fell_to = world.boss.kind
		world.over = "dead"


static func hero_to(world: World, p: Vector2) -> void:
	world.heroes[0].pos = world.dungeon.slide(p, Vector2.ZERO, Hero.RADIUS)
