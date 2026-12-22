class_name Debug
extends RefCounted
# Jumps to any situation from the page's address, on localhost only:
#   ?play=1        skip the title          ?seed=5  ?floor=2  ?players=2
#   ?at=boss       or gift, stairs, a room number, or a lone husk, shade, warden, snuffer
#   ?relics=return,orbit   ?fuel=30   ?hp=2   ?god=1   ?bot=1 (plays by itself)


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


static func apply(world: World, p: Dictionary) -> void:
	world.god = p.has("god")
	var hero := world.heroes[0]
	if p.has("relics"):
		for relic: String in str(p.relics).split(","):
			hero.relics.append(relic)
	if p.has("at"):
		_go(world, str(p.at))
	if p.has("fuel"):
		world.flame.fuel = float(p.fuel)
	if p.has("hp"):
		hero.hp = int(p.hp)


static func _go(world: World, at: String) -> void:
	var rooms := world.dungeon.rooms
	var target := rooms[1]
	if at.is_valid_int():
		target = rooms[clampi(int(at), 0, rooms.size() - 1)]
	elif at == "gift":
		target = rooms[2]
	elif at == "boss" or at == "stairs":
		target = rooms[world.boss.room]
	else:
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room != 1)
		world.spawn(at, target.center() + Vector2(120, 30), 1)
	var up := target.parent
	while up >= 0:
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
	elif at == "stairs":
		world.boss.hp = 0
		world.kill(world.boss, Vector2.UP)
		world.freeze = 0
