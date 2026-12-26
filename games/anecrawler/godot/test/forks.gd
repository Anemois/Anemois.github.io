class_name ForksTest
extends RefCounted
# Two doors, one choice (sim/forks.gd).

var _check: Callable


func _init(check: Callable) -> void:
	_check = check


func all(tell := false) -> void:
	_floors(tell)
	_choice()
	_nobody_is_locked_in()
	_guest()
	_whole()


func _floors(tell: bool) -> void:
	var met := {1: 0, 2: 0, 3: 0}
	var two := {1: 0, 2: 0, 3: 0}
	for i in 210:
		var depth := i % 3 + 1
		var world := World.new(5000 + i, 1, depth, Place.ALL[i / 3 % 4])
		var d := world.dungeon
		var name := "seed %d floor %d" % [5000 + i, depth]
		_check.call(d.forks.size() >= 1, name + " has no fork")
		two[depth] += int(d.forks.size() > 1)
		if depth == 1:
			_check.call(d.forks[0].from == 0 and d.forks[0].ways[0] == 1, name + ": the first choice is not behind the start")
			_check.call(d.rooms[2].feeds.size() == 2, name + ": no choice of two in the second room")
		_check.call(d.rooms.any(func(room: Room) -> bool: return room.gift), name + " has no relic")
		var count := world.boss.room
		for j in range(1, count):
			var room := d.rooms[j]
			met[depth] += int(not room.feeds.is_empty())
			_check.call(room.feeds.size() < 2 or room.feeds[0] != room.feeds[1], name + ": a choice of the same")
		for fork in d.forks:
			var a := d.rooms[fork.ways[0]]
			var b := d.rooms[fork.ways[1]]
			_check.call(a.feeds.size() == 1 and b.feeds.size() == 1 and a.feeds[0] != b.feeds[0], name + ": the same behind both doors")
			_check.call(a.pack != b.pack, name + ": the same group behind both doors")
			_check.call(a.step == b.step and b.id > count and b.task == Tasks.FIGHT and b.kind == "fight", name + ": a strange twin")
			for id: int in [fork.from, fork.ways[0], fork.to]:
				_check.call(d.rooms[id].task != Tasks.RIFT, name + ": a fork beside the rift")
			for room in d.rooms:
				_check.call(room.kind != "side" or not fork.ways.has(room.parent), name + ": a side room that may never be seen")
			_check.call(fork.into.min() >= 0 and fork.out.min() >= 0 and d.rooms[fork.to].entries.size() == 2, name + ": a door is missing")
			# both ways lead on when the others are shut
			for k in 2:
				var other: int = 1 - k
				for j in d.doors.size():
					d.open_door(j)
				d.close_door(fork.into[other])
				d.close_door(fork.out[other])
				var way := d.paths.get_id_path(Dungeon.tile_of(d.rooms[fork.from].entry if fork.from > 0 else world.heroes[0].pos), Dungeon.tile_of(world.boss.pos))
				_check.call(not way.is_empty(), name + ": no way on through door %d" % k)
	for depth: int in met:
		if tell:
			print("floor %d: %.1f feeds met, two forks on %d of 70" % [depth, met[depth] / 70.0, two[depth]])
		_check.call(met[depth] / 70.0 > 3.5, "too few feeds on floor %d" % depth)


func _steps(world: World, n: int) -> void:
	for i in n:
		var pads: Array[Pad] = []
		for hero in world.heroes:
			pads.append(Pad.new())
		world.step(pads)


func _at_fork(players: int) -> World:
	var world := World.new(77, players)
	world.god = true
	world.light_room(world.dungeon.rooms[0])
	world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room == world.boss.room or foe.room == world.dungeon.rooms[1].twin)
	return world


func _choice() -> void:
	for k in 2:
		var world := _at_fork(1)
		var d := world.dungeon
		var fork := d.forks[0]
		var mine := d.rooms[fork.ways[k]]
		var other := d.rooms[fork.ways[1 - k]]
		_check.call(d.doors[fork.into[0]].open and d.doors[fork.into[1]].open, "both doors open behind the start")
		# a look round the corner decides nothing
		world.heroes[0].pos = mine.entry
		_steps(world, 5)
		_check.call(fork.state == Forks.OPEN, "a foot in the door already decides")
		world.heroes[0].pos = mine.brazier + Vector2(0, 40)
		_steps(world, 5)
		_check.call(fork.state == Forks.SHUT and fork.way == mine.id, "the flame does not decide")
		_check.call(not d.doors[fork.into[1 - k]].open and d.doors[fork.into[k]].open, "the wrong door fell")
		_check.call(world.events.any(func(e: Dictionary) -> bool: return e.name == "shut"), "nobody hears the door")
		_check.call(not world.foes.any(func(foe: Foe) -> bool: return foe.room == other.id), "somebody still hunts behind the shut door")
		world.foes = world.foes.filter(func(foe: Foe) -> bool: return foe.room == world.boss.room)
		_steps(world, 200)
		_check.call(mine.lit and not other.lit, "the chosen bowl does not catch")
		_check.call(d.doors[fork.out[k]].open and not d.doors[fork.out[1 - k]].open, "the way on is not open")
		world.light_room(d.rooms[fork.to])
		_check.call(not d.doors[fork.out[1 - k]].open and not d.doors[fork.into[1 - k]].open, "the other room opens from behind")
		_check.call(d.rooms[fork.to].entry == d.rooms[fork.to].entries[k], "the next room is entered from the wrong side")


func _nobody_is_locked_in() -> void:
	var world := _at_fork(2)
	var d := world.dungeon
	var fork := d.forks[0]
	var way := d.rooms[fork.ways[0]]
	var other := d.rooms[fork.ways[1]]
	world.heroes[1].pos = other.center() + Vector2(0, 70)
	# thrown through the door, it decides too
	world.heroes[0].pos = d.rooms[0].center()
	world.flame.state = Flame.LYING
	world.flame.pos = way.brazier + Vector2(0, 60)
	_steps(world, 10)
	_check.call(fork.state == Forks.WAITS and fork.way == way.id and d.doors[fork.into[1]].open, "the door falls behind a friend")
	# the flame brought over there does nothing any more
	world.flame.pos = other.brazier + Vector2(0, 40)
	_steps(world, 150)
	_check.call(not other.lit and other.kindle == 0.0 and d.doors[fork.into[1]].open, "both bowls of a fork can be lit")
	world.flame.pos = way.brazier + Vector2(0, 60)
	world.heroes[1].pos = Dungeon.gate(d.doors[fork.into[1]])
	_steps(world, 5)
	_check.call(d.doors[fork.into[1]].open, "the door falls on a friend")
	world.heroes[1].pos = d.rooms[0].center() + Vector2(0, 40)
	_steps(world, 5)
	_check.call(fork.state == Forks.SHUT and not d.doors[fork.into[1]].open, "the door waits for nobody")
	# somebody slipped in on a slow line
	world.heroes[1].pos = other.center() + Vector2(0, 70)
	_steps(world, 3)
	_check.call(d.doors[fork.into[1]].open, "a friend is locked in")


func _guest() -> void:
	for seed_no in 12:
		var world := World.new(300 + seed_no, 2, seed_no % 3 + 1)
		var guest := World.new(1, 0)
		guest.add_hero()
		guest.add_hero()
		guest.mirror = true
		guest.depth = world.depth
		guest.place = world.place
		guest.bosses_of = world.bosses_of.duplicate()
		guest.crowd = world.crowd
		guest.rng.state = world.seed_state
		guest._next_id = world.seed_id
		guest.grow()
		var same := world.dungeon.rooms.size() == guest.dungeon.rooms.size() and world.dungeon.grid == guest.dungeon.grid
		_check.call(same and str(world.dungeon.forks) == str(guest.dungeon.forks), "a guest grows another floor")
		if not same:
			continue
		for i in world.dungeon.rooms.size():
			_check.call(world.dungeon.rooms[i].feeds == guest.dungeon.rooms[i].feeds and world.dungeon.rooms[i].pack == guest.dungeon.rooms[i].pack, "a guest sees another sign")
		var fork := world.dungeon.forks[0]
		world.light_room(world.dungeon.rooms[fork.from])
		world.light_room(world.dungeon.rooms[fork.ways[seed_no % 2]])
		_steps(world, 3)
		var row: Array = JSON.parse_string(JSON.stringify(Wire.world_row(world, 0.0))).k
		guest.dungeon.rooms[fork.from].lit = true
		guest.open(fork.into[0])
		guest.open(fork.into[1])
		for i in row.size():
			Forks.put(guest, i, int(row[i][0]), int(row[i][1]))
		var shut: int = fork.into[1 - seed_no % 2]
		_check.call(not guest.dungeon.doors[shut].open and guest.dungeon.doors[fork.into[seed_no % 2]].open, "a guest sees the wrong door shut")


# A bot that can't die goes the whole way, through the first doors and through the second ones.
func _whole() -> void:
	for k in 6:
		var depth := k / 2 + 1
		var world := World.new(610 + k, 1, depth)
		world.god = true
		var bot := Bot.new(world.heroes[0])
		bot.turns = k % 2 == 1
		while world.depth == depth and world.over == "" and world.time < 600.0:
			var pads: Array[Pad] = [bot.think(world)]
			world.flame.fuel = maxf(world.flame.fuel, 40.0)
			if world.boss.awake and world.time > 240.0:
				world.boss.hp = mini(world.boss.hp, 6)
			world.step(pads)
			world.events.clear()
			if world.stairs_open:
				break
		_check.call(world.stairs_open, "seed %d floor %d: a bot is lost by door %d (forks %s)" % [610 + k, depth, k % 2, str(world.dungeon.forks.map(func(f: Dictionary) -> Array: return [f.ways, f.way, f.state]))])
		for fork in world.dungeon.forks:
			_check.call(fork.way == fork.ways[k % 2], "the bot took the other door")
