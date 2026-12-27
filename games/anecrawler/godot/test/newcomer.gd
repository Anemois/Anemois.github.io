extends SceneTree
# Not a test: first runs of a bot that plays like somebody who has never seen the game, and what such a player could see
# before the first blow of each fight. It reads the same tips as a player and does what they say. Frozen on 12-24: change
# the game, not the bot.   print=1 shows each run.
#   ~/.cache/anemois-godot/Godot_* --headless --path games/anecrawler/godot --script res://test/newcomer.gd -- runs=20 from=9000

# the room that a first run should get to, the start room not counted
const GOAL := 5
const LIMIT := 60 * 60 * 9
# half the screen in the world, 1280 x 720 with the camera on the hero
const SCREEN := Vector2(470, 264)


# Slow, never dashes, walks up and swings with pauses, aims badly, holds the flame, and believes what it reads.
class Newcomer extends Bot:
	# to notice something, and to answer a wind-up it was told to look out for
	const NOTICE := 30
	const ANSWER := 20

	var tips := Tips.new()
	var dice := RandomNumberGenerator.new()
	# foe id -> steps it has been in sight
	var _seen := {}
	var _raised := {}
	var _read := 0
	var _reading := ""
	var _advice := {}
	var _rest := 0
	var _swings := 0
	var _off := 0.0
	var _room := -1
	var _kinds := {}
	var _alone := 0
	var _back := 0
	var _fell := 0


	func _init(who: Hero) -> void:
		super(who)
		style = BotWay.HOLD


	func hear(world: World) -> void:
		for e in world.events:
			tips.hear(e, world, hero.id)
			if e.name == "lit":
				_rest = 120
		tips.advance(world, hero, World.DT)
		_read = _read + 1 if tips.text == _reading and tips.alpha > 0.5 else 0
		_reading = tips.text
		# about four words a second, and half a second to look down there
		if tips.text != "" and _read == 30 + 15 * tips.text.split(" ", false).size():
			_understand(tips.text.to_lower())


	func _understand(text: String) -> void:
		if text.contains("step") or text.contains("walk out"):
			_advice["step"] = true
		if text.contains("doorway"):
			_advice["door"] = true
		if text.contains("in the dark"):
			_advice["dark"] = true
		if text.contains("right click") and text.contains("throw"):
			_advice["throw"] = 1
		if text.contains("set the flame down"):
			_advice["set"] = 1


	# Only what it has noticed.
	func _target(world: World) -> Foe:
		var best: Foe = null
		for foe in world.foes:
			if foe.hp <= 0 or _seen.get(foe.id, 0) < NOTICE or foe.kind == "daw" and foe.state in ["chase", "flee"]:
				continue
			if foe.kind == "warden" and _advice.has("dark") and (foe.lit or world.flame.in_hand(hero)):
				continue
			var gap := hero.pos.distance_to(foe.pos)
			if gap < 330.0 and world.dungeon.clear_line(hero.pos, foe.pos) and (best == null or gap < hero.pos.distance_to(best.pos)):
				best = foe
		return best


	# It leaves the sealed doors for another day.
	func next_room(world: World) -> Room:
		for door in world.dungeon.doors:
			var room := world.dungeon.rooms[door.b]
			if not room.lit and not room.shunned and not door.shut and world.dungeon.rooms[door.a].lit and room.kind != "side" and world.dungeon.rooms[0].lit:
				return room
		return world.dungeon.rooms[0] if not world.dungeon.rooms[0].lit else null


	func think(world: World) -> Pad:
		hear(world)
		for foe in world.foes:
			var off := (foe.pos - hero.pos).abs()
			var there := foe.awake and off.x < SCREEN.x and off.y < SCREEN.y and world.dungeon.clear_line(hero.pos, foe.pos)
			# in the dark it takes twice as long
			_seen[foe.id] = _seen.get(foe.id, 0) + (2 if foe.lit else 1) * 0.5 if there else 0.0
		if hero.down:
			return _on_the_floor(world)
		_fell = 0
		gives_in = _advice.has("dark")
		var pad := super.think(world)
		var mine := world.flame.in_hand(hero)
		var here := world.dungeon.room_at(hero.pos)
		var foe := _target(world)
		var bowl := here != null and here.task == Tasks.VIGIL and not here.lit
		var told := pad.buttons
		pad.buttons = told & Pad.STRIKE
		# a new kind of room makes it stop and look
		if here != null and here.id != _room:
			_room = here.id
			_rest = maxi(_rest, 40 if _kinds.has(here.task) else 150)
			_kinds[here.task] = true
		_rest -= 1
		if _rest > 0 and foe == null:
			pad.move = Vector2.ZERO
			return pad
		_fight(world, pad, foe)
		if here != null and here.task == Tasks.RIFT and not here.lit or bowl or world.gift_near(hero) >= 0 or gives_in and way == BotWay.AWAY and mine:
			# what the signs of the room ask for, only now and then
			if _presses % 72 < 24:
				pad.buttons |= told & (Pad.USE | Pad.THROW)
		elif not mine:
			# picks the flame up again after a while, or when told
			_alone += 1
			if _alone > (60 if tips.text.contains("take it back") or tips.text.to_lower().contains("pick it up") else 170):
				pad.move = _way(world, world.flame.pos)
				if hero.pos.distance_to(world.flame.pos) < 90.0 and _presses % 30 < 3:
					pad.buttons |= Pad.THROW
					pad.aim = world.flame.pos
		if mine:
			_alone = 0
			if foe != null and _presses % 30 < 3:
				if _advice.get("throw", 0) == 1 and hero.pos.distance_to(foe.pos) < 260.0:
					_advice["throw"] = 2
					pad.aim = foe.pos + Vector2(dice.randf_range(-50, 50), dice.randf_range(-50, 50))
					pad.buttons = Pad.THROW
				elif _advice.get("set", 0) == 1:
					_advice["set"] = 2
					pad.buttons = Pad.USE
		pad.buttons &= ~Pad.DASH
		return pad


	func _fight(world: World, pad: Pad, foe: Foe) -> void:
		if foe == null:
			_swings = 0
			return
		# four swings, each nearly half a second after the last, then a breath
		var beat := _presses % 130
		if beat % 25 == 0:
			_off = dice.randfn(0.0, 0.4)
		if beat > 100 or beat % 25 > 3:
			pad.buttons &= ~Pad.STRIKE
		pad.aim = hero.pos + (foe.pos - hero.pos).rotated(_off)
		var near := 0
		for other in world.foes:
			var gap := other.pos.distance_to(hero.pos)
			near += int(other.hp > 0 and other.awake and gap < 150.0 and other.kind == "husk")
			if other.state != "windup" or gap > (330.0 if other.kind == "shade" else 130.0):
				_raised.erase(other.id)
				continue
			if not _raised.has(other.id):
				_raised[other.id] = [0, dice.randf() < 0.65]
			_raised[other.id][0] += 1
			if _advice.has("step") and _raised[other.id][1] and _raised[other.id][0] > ANSWER:
				var away := other.pos.direction_to(hero.pos)
				pad.move = away.orthogonal() if other.kind == "shade" else away
				if world.dungeon.is_solid(hero.pos + pad.move * 40.0):
					pad.move = away.orthogonal()
		if near >= 3 and _advice.has("door") and _back <= 0:
			_back = 150
		_back -= 1
		var here := world.dungeon.room_at(hero.pos)
		if _back > 0 and here != null and here.entry != Vector2.ZERO and here.entry.distance_to(hero.pos) > 30.0:
			pad.move = _way(world, here.entry)


	# Down there it needs a moment, then it tries what the line at the bottom says.
	func _on_the_floor(world: World) -> Pad:
		var pad := Pad.new()
		_fell += 1
		_presses += 1
		if _fell < 45:
			return pad
		var text := tips.text.to_lower()
		if text.contains("crawl"):
			pad.move = _way(world, _bowl(world) if text.contains("bowl") else world.flame.pos)
		if text.contains("ankle"):
			var best: Foe = null
			for foe in world.foes:
				if foe.hp > 0 and foe.awake and (best == null or foe.pos.distance_to(hero.pos) < best.pos.distance_to(hero.pos)):
					best = foe
			if best != null:
				pad.aim = best.pos + Vector2(dice.randf_range(-12, 12), dice.randf_range(-12, 12))
				if not text.contains("crawl"):
					pad.move = _way(world, best.pos) if best.pos.distance_to(hero.pos) > 40.0 else Vector2.ZERO
				if _presses % 20 < 3:
					pad.buttons |= Pad.STRIKE
		return pad


	func _bowl(world: World) -> Vector2:
		var best := world.dungeon.rooms[0].brazier
		for room in world.dungeon.rooms:
			if room.lit and room.brazier.distance_to(hero.pos) < best.distance_to(hero.pos):
				best = room.brazier
		return best


# What could be seen of each foe of a room before anybody struck there.
class Watch extends RefCounted:
	var room := -1
	var since := 0.0
	var entered := {}
	var seen := {}
	var struck := {}
	# seconds from stepping in to the first blow, and foes shown for half a second or not before their own first blow
	var waits: Array[float] = []
	var shown := 0
	var hidden := 0
	var eyes: Script = load("res://view/eyes.gd") if ResourceLoader.exists("res://view/eyes.gd") else null
	# steps with a tip about a foe, and those in which none of its kind was in the picture
	var told := 0
	var astray := 0
	var _names := {}


	func step(world: World, hero: Hero, tips: Tips) -> void:
		var here := world.dungeon.room_at(hero.pos)
		if here != null and not entered.has(here.id) and not here.lit:
			entered[here.id] = true
			room = here.id
			since = world.time
		_words(world, hero, tips)
		for foe in world.foes:
			var off := (foe.pos - hero.pos).abs()
			var inside := off.x < SCREEN.x and off.y < SCREEN.y
			var clear: bool = inside and foe.lit
			if eyes != null:
				clear = clear or eyes.call("open", world, foe, hero)
			if clear:
				seen[foe.id] = seen.get(foe.id, 0.0) + World.DT
			if foe.state != "strike" or struck.has(foe.id) or foe.kind not in ["husk", "shade", "warden"]:
				continue
			struck[foe.id] = true
			if room >= 0 and foe.room == room:
				waits.append(world.time - since)
				room = -1
			if seen.get(foe.id, 0.0) >= 0.5:
				shown += 1
			else:
				hidden += 1


	func _words(world: World, hero: Hero, tips: Tips) -> void:
		if tips.text == "" or tips.alpha < 0.5:
			return
		if _names.is_empty():
			for table: String in ["FOES", "BLOWS"]:
				var lines: Dictionary = (tips.get_script() as Script).get_script_constant_map().get(table, {})
				for kind: String in lines:
					if kind in ["husk", "shade", "warden", "snuffer", "daw"]:
						_names[lines[kind]] = kind
		if not _names.has(tips.text):
			return
		told += 1
		var kind: String = _names[tips.text]
		astray += int(not world.foes.any(func(foe: Foe) -> bool:
			return foe.kind == kind and foe.hp > 0 and foe.awake and absf(foe.pos.x - hero.pos.x) < SCREEN.x and absf(foe.pos.y - hero.pos.y) < SCREEN.y))


func _init() -> void:
	var options := {"runs": "20", "from": "9000", "print": "0"}
	for arg in OS.get_cmdline_user_args():
		options[arg.get_slice("=", 0)] = arg.get_slice("=", 1)
	var reached := 0
	var died: Array[float] = []
	var rooms: Array[int] = []
	var by := {}
	var watch := Watch.new()
	var falls := 0
	var rose := 0
	for i in range(int(options.from), int(options.from) + int(options.runs)):
		var world := World.new(i, 1, 1, Place.HALLS)
		var bot := Newcomer.new(world.heroes[0])
		bot.dice.seed = i
		var most := 0
		var steps := 0
		watch.room = -1
		for one: Dictionary in [watch.entered, watch.seen, watch.struck]:
			one.clear()
		while world.over == "" and world.depth == 1 and steps < LIMIT:
			steps += 1
			var pad := bot.think(world)
			world.events.clear()
			world.step([pad] as Array[Pad])
			watch.step(world, world.heroes[0], bot.tips)
			for e in world.events:
				falls += int(e.name == "down")
				rose += int(e.name == "stand")
			var here := world.dungeon.room_at(world.heroes[0].pos)
			if here != null and here.kind != "side":
				most = maxi(most, here.step)
		reached += int(most >= GOAL or world.depth > 1)
		rooms.append(most)
		died.append(world.time)
		var end := world.heroes[0].fell_to if world.over == "dead" else ("went down" if world.depth > 1 else "slow")
		by[end] = by.get(end, 0) + 1
		if options.print == "1":
			print("  %d: room %d, %d s, %s, %d kills, %s" % [i, most, world.time, end, world.kills, world.dungeon.rooms[most].task + " " + world.dungeon.rooms[most].pack])
	var list := rooms.duplicate()
	list.sort()
	died.sort()
	watch.waits.sort()
	print("newcomers %s to %d: %d of %s reach room %d;  furthest room %s (median %d), median end at %d s, %s;  fell %d times, rose %d" % [options.from,
		int(options.from) + int(options.runs) - 1, reached, options.runs, GOAL, rooms, list[list.size() / 2], died[died.size() / 2], by, falls, rose])
	if not watch.waits.is_empty():
		print("  first blow after %.1f s (median; a tenth sooner than %.1f, soonest %.1f), %d fights;  foes shown for half a second before their first blow: %d of %d (%.0f%%)" % [watch.waits[watch.waits.size() / 2],
			watch.waits[watch.waits.size() / 10], watch.waits[0], watch.waits.size(), watch.shown, watch.shown + watch.hidden, 100.0 * watch.shown / (watch.shown + watch.hidden)])
	print("  the tip spoke of a foe for %.0f s, for %.0f s of these it was not in the picture" % [watch.told / 60.0, watch.astray / 60.0])
	quit(0)
