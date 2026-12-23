class_name Stage
extends RefCounted
## Scenes for pictures and tests, asked for in the address: see _read_address in main.gd.

var dev: Dictionary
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


func before_step(world: World, playing: bool) -> void:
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
