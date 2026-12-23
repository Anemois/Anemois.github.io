extends SceneTree
# Not a test: compares ways to play, to see whether the flame is worth using. Takes a few minutes:
#   ~/.cache/anemois-godot/Godot_* --headless --path games/anecrawler/godot --script res://test/styles.gd

const RUNS := 8


class Holder extends Bot:
	func think(world: World) -> Pad:
		var pad := super.think(world)
		if world.flame.in_hand(hero):
			pad.buttons &= ~Pad.THROW
		return pad


class Thrower extends Bot:
	func _leave_it(world: World) -> bool:
		for foe in world.foes:
			if foe.hp > 0 and foe.awake and foe.kind != "warden" and foe.pos.distance_to(world.flame.pos) < 260.0 \
					and world.flame.burning and world.flame.fuel > 45.0:
				return true
		return super._leave_it(world)


	func think(world: World) -> Pad:
		var pad := super.think(world)
		var foe := _target(world)
		if foe != null and world.flame.in_hand(hero) and world.flame.fuel > 50.0 and hero.pos.distance_to(foe.pos) < 200.0:
			pad.aim = foe.pos
			if world.tick % 24 < 3:
				pad.buttons |= Pad.THROW
		return pad


func _init() -> void:
	for style: String in ["never throws", "throws at the boss", "throws in every fight"]:
		var by_boss := 0
		var by_others := 0
		var won := 0
		for i in RUNS:
			# hits are counted without dying, so that every run is as long
			var hits := _play(style, 100 + i, true)
			by_boss += hits.x
			by_others += hits.y
			won += _play(style, 100 + i, false).z
		print("%s: %.1f hits by the boss, %.1f by the rest, wins %d of %d" % [style, float(by_boss) / RUNS, float(by_others) / RUNS, won, RUNS])
	quit(0)


func _play(style: String, world_seed: int, god: bool) -> Vector3i:
	var world := World.new(world_seed)
	world.god = god
	var bot: Bot
	match style:
		"never throws":
			bot = Holder.new(world.heroes[0])
		"throws in every fight":
			bot = Thrower.new(world.heroes[0])
		_:
			bot = Bot.new(world.heroes[0])
	var hits := Vector3i.ZERO
	for i in 60 * 1500:
		var pads: Array[Pad] = [bot.think(world)]
		world.step(pads)
		for event in world.events:
			if event.name == "hurt":
				if event.by in ["drinker", "ring", "dusk", "glare", "bell"]:
					hits.x += 1
				else:
					hits.y += 1
		world.events.clear()
		if world.over != "":
			break
	hits.z = 1 if world.over == "won" else 0
	return hits
