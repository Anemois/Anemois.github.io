extends RefCounted
## Order 1: tonight's plan stands in the street. That the outlines fit the boards at hand and can be filled by somebody who
## clicks roughly, that a finished wall holds as one, that everybody sees the same, and that the voice agrees. Run by run.gd.

var expect: Callable


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/plan.gd").new()
	t.expect = expect_
	t._fits()
	t._snaps()
	t._one_wall()
	t._kept()
	t._dry()
	t._car()
	t._can()
	t._post()
	t._honest()
	t._dark()
	t._joined()
	t._guest()
	t._wins()


static func day(kind: int, luck := 7, which := 2) -> World:
	var world := World.new(1, luck)
	world.night = which
	world.wish = kind
	world._begin_day()
	world.events.clear()
	return world


## Somebody clicks near each outline, off by up to a metre and with the boards the wrong way round.
static func fill(world: World, dice: RandomNumberGenerator) -> int:
	var clicks := 0
	var p := world.players[0]
	while clicks < 40:
		var open := Plan.missing(world)
		if open.is_empty() or world.planks <= 0:
			break
		clicks += 1
		p.pos = open[0][0] + Vector2(1.2, 1.2)
		p.last = Order.new()
		var o := Order.new()
		o.aim = open[0][0] + Vector2.from_angle(dice.randf() * TAU) * dice.randf()
		o.turn = 1 - (open[0][1] as int)
		o.fire = true
		world._player(p, o)
	return clicks


func _fits() -> void:
	var wrong := 0
	var most := 0
	var slow := 0
	var loose := 0
	var dice := RandomNumberGenerator.new()
	dice.seed = 5
	for luck in range(1, 41):
		for kind: int in [Kinds.PLAIN, Kinds.ROAD, Kinds.RUNNERS, Kinds.STORM]:
			var world := day(kind, luck, 1 if kind == Kinds.PLAIN else 2)
			world.crates = []
			var many := Plan.missing(world).size()
			most = maxi(most, many)
			wrong += int(many == 0 or many > world.planks)
			slow += int(fill(world, dice) > many)
			wrong += Plan.missing(world).size()
			loose += world.boards.filter(func(b: World.Boards) -> bool: return b.wall == 0).size()
	expect.call(wrong == 0 and most <= 8, "outlines: never more than the boards at hand, and %d at most" % most)
	expect.call(slow == 0 and loose == 0, "a click a metre off fills one each time, and all of it is braced walls then")
	var world := day(Kinds.RUNNERS)
	var two := Plan.walls(world).size()
	world.planks += 4
	expect.call(two == 2 and Plan.walls(world).size() == 3, "more boards found: a third wall shows itself")
	world.planks = 1
	expect.call(Plan.walls(world).size() == 1, "too few boards: only the first wall is left to do")


func _snaps() -> void:
	var world := day(Kinds.ROAD)
	var spot := Plan.missing(world)[0]
	var near: Array = Plan.snap(world, spot[0] + Vector2(-1.0, 0.8), 1 - (spot[1] as int))
	var far: Array = Plan.snap(world, Vector2(20, 24), 0)
	expect.call(near[0] == spot[0] and near[1] == spot[1] and far[0] == Vector2(20, 24) and far[1] == 0, "boards jump into an outline near the mouse and turn by themselves; elsewhere they go where one clicks")


	for one in Plan.missing(world):
		world.place(one[0] as Vector2, one[1] as int, world.players[0])
	expect.call(Plan.snap(world, spot[0] + Vector2(-1.2, 0), 1).is_empty(), "a click too many right beside a filled one costs no board")


static func _through(world: World, b: World.Boards) -> int:
	world.phase = World.NIGHT
	world.fuel = 50.0
	var hits := 0
	while b in world.boards and hits < 9999:
		world.hurt_boards(b.cells[0], 5.0, Vector2.RIGHT)
		hits += 1
	return hits


func _one_wall() -> void:
	var world := day(Kinds.ROAD)
	var one: Array = Plan.walls(world)[0]
	var p := world.players[0]
	world.place(one[0][0] as Vector2, one[0][1] as int, p)
	var loose := _through(world, world.boards[0])
	world = day(Kinds.ROAD)
	p = world.players[0]
	var told := 0
	for spot: Array in one:
		expect.call(told == 0, "a wall with a gap is no wall yet") if spot == one[-1] else null
		world.place(spot[0] as Vector2, spot[1] as int, p)
		for e in world.events:
			told += int(e.what == "braced")
		world.events.clear()
	var id := world.boards[0].wall
	expect.call(told == 1 and id > 0 and world.boards.all(func(b: World.Boards) -> bool: return b.wall == id), "the last gap is shut: one wall, and it is said once")
	world.phase = World.NIGHT
	world.fuel = 50.0
	world.hurt_boards(world.boards[0].cells[0], 300.0, Vector2.RIGHT)
	var health := world.boards.map(func(b: World.Boards) -> int: return roundi(b.health))
	expect.call(health.min() == health.max() and health[0] < World.BOARDS_HEALTH, "a blow to one of its boards is shared by all %s" % [health])
	var braced := _through(world, world.boards[0])
	expect.call(braced > loose * 1.8 * one.size() and world.boards.is_empty(), "it takes %d blows instead of %d, and then all of it falls at once" % [braced, loose])
	world = day(Kinds.ROAD)
	for spot: Array in one:
		world.place(spot[0] as Vector2, spot[1] as int, world.players[0])
	world.take_back(one[0][0] as Vector2)
	expect.call(world.boards.all(func(b: World.Boards) -> bool: return b.wall == 0) and Plan.missing(world)[0][0] == one[0][0], "whoever takes a board back has loose ones again, and the outline")
	world = day(Kinds.ROAD)
	world.place(one[0][0] as Vector2, one[0][1] as int, world.players[0])
	world.phase = World.NIGHT
	world.fuel = 0.0
	var before := world.boards[0].health
	world.hurt_boards(world.boards[0].cells[0], 5.0, Vector2.RIGHT)
	expect.call(is_equal_approx(before - world.boards[0].health, 5.0 * World.WILD), "without light they tear at boards %.1f times as hard" % World.WILD)


func _kept() -> void:
	var world := day(Kinds.ROAD)
	for spot in Plan.missing(world):
		world.place(spot[0] as Vector2, spot[1] as int, world.players[0])
	var walls := world.boards.map(func(b: World.Boards) -> int: return b.wall)
	var kept: Dictionary = JSON.parse_string(JSON.stringify(Keep.of(world, Keep.DAY, 2)))
	var again := World.new(1, 3)
	Keep.restore(again, kept)
	expect.call(again.boards.map(func(b: World.Boards) -> int: return b.wall) == walls and walls.min() > 0, "a kept run still has its walls")
	for b: Array in kept.boards:
		b.resize(4)
	again = World.new(1, 3)
	var fine := Keep.restore(again, kept)
	expect.call(fine and again.boards.size() == walls.size(), "and one kept before there were walls still loads")


func _dry() -> void:
	var world := day(Kinds.STORM)
	var wet := world.restart_time()
	for with: int in 2:
		if with:
			for spot in Plan.missing(world):
				world.place(spot[0] as Vector2, spot[1] as int, world.players[0])
		world.out_at = 10.0
		world.time = 20.0
		if not with:
			wet = world.restart_time()
			world.time = 0.0
	expect.call(world.sheltered() and wet > 5.0 and world.restart_time() == Kinds.CRANK, "boards all around the generator keep it dry: %.1f s to start it instead of %.1f" % [world.restart_time(), wet])
	expect.call(world._free(Block.GENERATOR + Vector2(0, 1.5)), "and there is room inside")


func _car() -> void:
	var without := 0
	for luck in range(1, 60):
		var one := day(Kinds.HERD, luck)
		var car := Plan.car(one)
		without += int(car < 0 or not car in one.noises.cars or Noises.car_middle(car).distance_to(Block.GENERATOR) <= Kinds.LED_FAR or Plan.missing(one).size() > 0)
	expect.call(without == 0, "a herd: one car stands out, far enough from the generator, and no boards are asked for")
	var world := day(Kinds.HERD)
	world._begin_night()
	var car := Plan.car(world)
	var early := Plan.call_now(world, car)
	for i in 60:
		world.horde.add(Noises.car_middle(car) + Vector2.from_angle(i) * 6.0, Horde.WALKER, 1.0)
	var now := Plan.call_now(world, Plan.car(world))
	world.noises.howl(Plan.car(world), world)
	world.quiet = 14
	expect.call(not early and now and not Plan.call_now(world, Plan.car(world)), "it says when: not in an empty street, and not while another one howls")
	expect.call(Plan.car(day(Kinds.ROAD)) == -1, "no car stands out when boards hold the night")


## The can that glows is the one the voice names.
func _can() -> void:
	var wrong := 0
	for luck in range(1, 31):
		var world := day(Kinds.PLAIN, luck, 1)
		var can := Plan.can(world, world.players[0])
		var said := Advice.now(world, 0, {})
		var at := Vector2(can.x, can.y)
		if at == world.strays.can:
			at = Noises.car_middle(world.strays.car)
		wrong += int(not can or said.at != at)
	expect.call(wrong == 0, "the can that glows is the one the voice names, on 30 first days")


## Somebody pale stands where one is wanted: on a free spot, near the generator but for the car and the far walls.
func _post() -> void:
	var wrong := ""
	for luck in range(1, 40):
		for kind in [Kinds.ROAD, Kinds.RUNNERS, Kinds.STORM, Kinds.HERD]:
			var world := day(kind, luck)
			var post := Plan.post(world)
			if post.size() != 2 or Block.grid()[Block.cell_of(post[0])] != Block.OPEN:
				wrong += " %s %d" % [Kinds.NAMES[kind], luck]
	expect.call(wrong == "", "every plan has a place to stand that is free:" + wrong)
	var plain := day(Kinds.PLAIN, 7, 1)
	var night := day(Kinds.STORM)
	night._begin_night()
	expect.call(Plan.post(plain).is_empty() and Plan.post(night).is_empty(), "nobody pale stands there on the first day or at night")


## What the voice claims is so.
func _honest() -> void:
	var world := day(Kinds.ROAD)
	fill(world, RandomNumberGenerator.new())
	world._begin_night()
	world.horde = Horde.new()
	world.fuel = 50.0
	world.time = 10.0
	var p := world.players[0]
	p.pos = Vector2(world.cans[0].x, world.cans[0].y) + Vector2(4, 0)
	var said: Array[String] = [Advice.now(world, 0, {}).get("text", "")]
	for b in world.boards:
		b.wall = 0
	said.append(Advice.now(world, 0, {}).get("text", ""))
	for i in 40:
		world.horde.add(Block.GENERATOR + Vector2.from_angle(i) * 9.0, Horde.WALKER, 1.0)
	said.append(Advice.now(world, 0, {}).get("text", ""))
	expect.call(said[0].begins_with("THE WALL HOLDS") and said[1].begins_with("QUIET NOW") and said[2] != "" and not "QUIET" in said[2], "quiet is only said when it is quiet, and a wall that holds is named (%s)" % [said])
	world.horde = Horde.new()
	world.power = false
	world.fuel = 0.0
	world.cans = []
	expect.call(Advice.now(world, 0, {}).get("what", "") != "fix", "nobody is told to start the light with an empty tank")
	world = day(Kinds.STORM)
	world.fuel = 32.0
	world.time = world.day_time - 3.0
	var early: String = Advice.now(world, 0, {"build": 2}).get("what", "")
	world.fuel = world.tank()
	var full: String = Advice.now(world, 0, {"build": 2}).get("text", "")
	expect.call(early != "bell" and full.begins_with("TANK FULL"), "the bell is only named when the petrol is in (%s, %s)" % [early, full])


## A wall is no way around petrol: in the dark it falls in seconds.
func _dark() -> void:
	var worn: Array[float] = []
	for fuel: float in [50.0, 0.0]:
		var world := day(Kinds.STORM)
		fill(world, RandomNumberGenerator.new())
		world._begin_night()
		world.fuel = fuel
		world._light()
		world.hurt_boards(world.boards[0].cells[0], 100.0, Vector2.RIGHT)
		worn.append(World.BOARDS_HEALTH - world.boards[0].health)
	expect.call(worn[0] > 0.0 and worn[1] > worn[0] * 5.0, "without light they tear a wall down many times as fast (%.1f, %.1f)" % worn)


## A guest who comes at night gets the job nobody does, and nobody's is claimed before it was seen.
func _joined() -> void:
	var world := World.new(1, 7)
	world.night = 2
	world.wish = Kinds.HERD
	world._begin_day()
	world._begin_night()
	world.add_player(1)
	var quiet := Jobs.told(world, 1)
	world.remove_player(1)
	world._set_off(world.noises.cars[0], world.players[0])
	world.add_player(1)
	var late := World.new(2, 7)
	late._begin_night()
	late._set_off(late.noises.cars[0] if late.noises.cars else 0, late.players[0])
	expect.call(late.players[0].job == Fighter.NOISE and late.players[1].job == Fighter.PETROL, "and who has done nothing yet takes the other job when it is left over")
	expect.call(not quiet.contains("YELLOW") and world.players[1].job == Fighter.PETROL and Jobs.told(world, 1) == "FILL THE TANK. YELLOW CALLS THEM", "who joins at night hears what the other really does: %s" % Jobs.told(world, 1))


func _guest() -> void:
	var wire: RefCounted = load("res://test/friends.gd").new(expect, 14)
	var w: World = wire.host.world
	w.night = 2
	w.wish = Kinds.RUNNERS
	w._begin_day()
	w.immortal = true
	var l: RefCounted = wire.join(1)
	wire.run(1.0)
	var copy: World = l.mirror.world
	var first := Plan.missing(w)
	var same := str(first) == str(Plan.missing(copy)) and first.size() > 0
	for spot: Array in Plan.walls(w)[0]:
		w.place(spot[0] as Vector2, spot[1] as int, w.players[0])
	wire.run(1.0)
	expect.call(same and str(Plan.missing(w)) == str(Plan.missing(copy)) and copy.boards.size() > 0 and copy.boards.all(func(b: World.Boards) -> bool: return b.wall > 0) and l.counts.get("braced", 0) == 1, "a guest sees the same outlines, and the wall when it is done")


## A little of the table: what the street shows holds, petrol and shooting alone doesn't.
func _wins() -> void:
	var plans: GDScript = load("res://test/plans.gd")
	var text := ""
	var fine := true
	for kind in [Kinds.ROAD, Kinds.STORM, Kinds.HERD]:
		var plan: Dictionary = plans.play(2, 5601, kind, Bot.AUTO)
		var lazy: Dictionary = plans.play(2, 5601, kind, Bot.LAZY)
		fine = fine and plan.held and not lazy.held
		text += "  %s %d, %d s" % [Kinds.NAMES[kind], plan.at, lazy.at]
	expect.call(fine, "what the street shows holds, petrol and shooting alone doesn't:" + text)
