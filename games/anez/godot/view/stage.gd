class_name Stage
extends RefCounted
## Scenes for pictures and tests, asked for in the address: see _read_address in main.gd.

const STARTS: Array[String] = ["usual", "boarded", "depot", "cars", "dusk"]

# for ?petrol, by gate: across the street from here to there, and on to here
const LINES: Array[Array] = [
	[Vector2(17.5, 20.5), Vector2(17.5, 27.5), Vector2(22.5, 25.5)], [Vector2(26.5, 15.5), Vector2(33.5, 15.5), Vector2(31.5, 19.5)],
	[Vector2(42.5, 20.5), Vector2(42.5, 27.5), Vector2(38.5, 25.5)], [], [Vector2(26.5, 33.5), Vector2(33.5, 33.5), Vector2(31.5, 30.5)], [],
]

var dev: Dictionary
var _laid := false
var _lit := false
var _hot := false
var _shell := -1.0  # seconds since the staged shell was fired


func _init(dev_: Dictionary) -> void:
	dev = dev_


## ?dev=shell: a packed street, one shell into it after two seconds. &hold=0.5 stops the world that long after it.
func pack(world: World) -> void:
	world.total = 0
	world.spawned = -1
	world.generator = 1e6
	world.barrels = []
	world.immortal = true
	world.players[0].pos = Vector2(25, 24)
	for i in int(dev.get("crowd", "260") as String):
		world.horde.add(Vector2(18.0 - randf() * 13.0, randf_range(20.4, 27.6)), Horde.WALKER, randf_range(1.8, 2.6))


## ?kind=storm: this kind of night, whatever the luck says. Before the day or the night is begun.
func choose(world: World) -> void:
	if dev.has("kind"):
		world.wish = Kinds.named(dev.kind as String)


## ?stop=2&start=depot: down a road first.
func travel(world: World) -> void:
	var stop := clampi(int(dev.get("stop", "1") as String), 1, 40)
	if dev.has("start"):
		world.wish_start = maxi(0, STARTS.find(dev.start as String))
		stop = maxi(stop, 2)
	if stop > 1:
		world.way = 1 << (stop - 1)
		world.arrive()


## ?dev=roads: in the bus, before the two signs. ?dev=lost: a run that has just ended, after ?at seconds of night 2,
## and in the dark since second ?out.
func end(world: World, which: String) -> void:
	travel(world)
	world.all_killed = 812
	if which == "roads":
		world.night = World.NIGHTS
		world._begin_day()
		world._begin_bus()
		world.horde = Horde.new()
		world._get_in(world.players)
		return
	world.night = 2
	world.back = int(dev.get("back", "0") as String)
	choose(world)
	world._begin_day()
	world._begin_night()
	world.time = float(dev.get("at", "60") as String)
	if dev.has("out"):  # it went dark then, and the cans are still out there
		world.fuel = 0.0
		world.out_at = float(dev.out as String)
		world.blackouts = [Vector2(world.out_at, world.time)]
	for i in 40:
		world._add_body(world.gates().pick_random() as int, 0.0)
	world.players[0].alive = false


## ?kept=2.3: a run that can go on at stop 2, day 3, and a record, on the title. Nothing of it is saved.
func fill(book: Book) -> void:
	if not dev.has("kept"):
		return
	var two := (dev.kept as String).split(".")
	book.run = {"luck": 77, "way": 1 << (clampi(int(two[0]), 1, 30) - 1), "at": Keep.DAY, "night": int(two[-1]), "fuel": 8, "planks": 4}
	book.best = Book.far(int(two[0]), 2, 1, 1840)


## ?at=30: lightnings that would have been before that are over.
func skip(world: World) -> void:
	while world.struck < Kinds.STRIKES.size() and Kinds.STRIKES[world.struck] + Kinds.STRIKE_LATE < world.time:
		world.struck += 1


## The order for the staged shell, or null when there is none. True in `halted` once the picture is there.
func order(world: World) -> Order:
	if dev.get("dev", "") != "shell":
		return null
	var o := Order.new()
	o.aim = world.players[0].pos + Vector2(-8, 0)
	if _shell >= 0.0:
		_shell += World.STEP
	elif Eye.around(world.horde, world.players[0].pos) > 0 and _front(world) > 25.0 - 7.0:
		_shell = 0.0
		o.fire = true
	return o


func halted() -> bool:
	return dev.has("hold") and _shell >= float(dev.hold as String)


func _front(world: World) -> float:
	var out := 0.0
	for i in world.horde.count:
		if absf(world.horde.z[i] - 24.0) < 1.5:
			out = maxf(out, world.horde.x[i])
	return out


## ?petrol=6: a trail across every way they come and along to the generator, lit after six seconds. ?water=6: hydrant 0 runs, and
## its lamp falls into it after six. ?hotcar=3: the car next to them burns after three.
func _soak(world: World) -> void:
	var g := world.ground
	var late := world.time - float(dev.get("at", "0") as String)
	if dev.has("petrol"):
		if not _laid:
			_laid = true
			for gate: int in world.gates():
				var line: Array = LINES[gate]
				if line:
					g.trail(line[0] as Vector2, line[1] as Vector2)
					g.trail(line[1] as Vector2, line[2] as Vector2)
		elif late > float(dev.petrol as String) and not _lit:
			_lit = true
			for gate: int in world.gates():
				if LINES[gate]:
					g.light(LINES[gate][0] as Vector2, 1.2)
	if dev.has("water"):
		if not 0 in g.open:
			g.open_hydrant(0)
		if late > float(dev.water as String) and not g.lamps.has(3):
			g.fell(3, Vector2(0.25, 0.97))
	if dev.has("hotcar") and late > float(dev.hotcar as String) and not _hot:
		_hot = true
		g.set_hot(0)


func before_step(world: World, playing: bool) -> void:
	if playing:
		_soak(world)
	if world.phase != World.NIGHT:
		return
	if dev.has("crowd") and playing and dev.get("dev", "") != "shell":
		while world.horde.count < mini(int(dev.crowd as String), World.MOST):
			world._add_body(world.gates().pick_random() as int, 1.0)
	if dev.has("alarm") and world.time > float(dev.alarm as String) + float(dev.get("at", "0") as String) and world.noises.cars:
		dev.erase("alarm")
		world.noises.howl(world.noises.cars[0], world)
	var unlucky := world.player(int(dev.get("down", "-1") as String))
	if unlucky and world.time > 6.0:
		dev.erase("down")
		world.hurt_player(unlucky, 500.0, Vector2.RIGHT)
