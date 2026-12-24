class_name Omens
extends Node3D
## What the street shows of tonight before it comes: far lightning and lamps that flicker, a crowd waiting at the edge
## of town, runners crossing the ends of the streets. At night the lightning itself.

const WAITING := 150  # bodies at each edge before a herd
const BEFORE_ROAD := 60
const EDGE: Array[Rect2] = [Rect2(-6, 20.6, 7.6, 6.8), Rect2(27, -6, 6, 7.6), Rect2(58.4, 20.6, 7.6, 6.8)]

var flash := 0.0  # of lightning: white over everything
var dim := 1.0  # of the lamps
var gloom := 0.0  # 1 under a storm
var rumble := 0.0  # of many feet far away
var thunder := 0.0  # above 0 for one frame: how loud
var _people: Crowd
var _there := World.new(0)  # only its bodies are used
var _shown := -1  # day and kind they stand there for
var _next := 3.0
var _run := 2.0


func _init() -> void:
	_people = Crowd.new()
	add_child(_people)
	_there.horde = Horde.new()


func take(events: Array[Dictionary]) -> void:
	for e in events:
		if e.what == "strike":
			flash = 1.0
		elif e.what == "flare":
			flash = maxf(flash, 0.6)
		elif e.what in ["day", "night"]:
			_shown = -1


func draw(dt: float, world: World, clock: float, day: float) -> void:
	thunder = 0.0
	rumble = 0.0
	flash = maxf(0.0, flash - dt * (1.1 if flash < 0.5 else 2.6))
	var storm := world.kind == Kinds.STORM and world.phase in [World.DAY, World.NIGHT]
	gloom = move_toward(gloom, float(storm), dt * 0.7)
	dim = 1.0
	if storm:
		_next -= dt
		if world.phase == World.DAY:
			if _next < 0.0:
				_next = randf_range(4.0, 8.0)
				flash = randf_range(0.25, 0.42)
				thunder = randf_range(0.25, 0.45)
			dim = 0.15 if sin(clock * 5.0) + sin(clock * 13.7) + sin(clock * 31.0) > 1.3 else 1.0
		elif world.omen() >= 0.0:
			dim = 0.12 if fmod(clock, 0.24) < 0.12 else 0.9
	_edge(dt, world)
	_people.visible = world.phase == World.DAY and _there.horde.count > 0
	if _people.visible:
		_people.draw(_there, 1.0)
	if world.phase == World.DAY and world.kind == Kinds.HERD:
		rumble = 0.10 + 0.06 * sin(clock * 0.7) + 0.12 * (1.0 - day)


## Those who can be seen by day at the end of the streets they will come through.
func _edge(dt: float, world: World) -> void:
	if world.phase != World.DAY:
		return
	var h := _there.horde
	var want := world.night * 10 + world.kind
	if want != _shown:
		_shown = want
		h = Horde.new()
		_there.horde = h
		if world.kind in [Kinds.HERD, Kinds.ROAD]:
			for gate: int in world.gates():
				var area := EDGE[gate]
				for i in (WAITING if world.kind == Kinds.HERD else BEFORE_ROAD):
					h.add(area.position + Vector2(randf(), randf()) * area.size, Horde.WALKER, 0.0)
					var way := area.get_center().direction_to(Block.GENERATOR)
					h.wx[-1] = way.x
					h.wz[-1] = way.y
	if world.kind == Kinds.RUNNERS:
		_run -= dt
		if _run < 0.0:
			_run = randf_range(1.2, 3.0)
			_dash(h)
	for i in range(h.count - 1, -1, -1):
		h.x[i] += h.vx[i] * dt
		h.z[i] += h.vz[i] * dt
		h.ox[i] = h.x[i]
		h.oz[i] = h.z[i]
		h.health[i] -= dt if h.kind[i] == Horde.RUNNER else 0.0
		if h.health[i] <= 0.0:
			h.remove(i)


## One or two of them run across the end of a street, from house to house.
func _dash(h: Horde) -> void:
	var area := EDGE[randi() % 3]
	var along := Vector2.DOWN if area.size.x > 7.0 else Vector2.RIGHT
	along *= 1.0 if randf() < 0.5 else -1.0
	for i in randi_range(1, 3):
		var from := area.get_center() - along * (5.5 + i * 1.1) + along.orthogonal() * randf_range(-3.0, 3.0)
		h.add(from, Horde.RUNNER, 0.0)
		h.vx[-1] = along.x * 6.5
		h.vz[-1] = along.y * 6.5
		h.wx[-1] = along.x
		h.wz[-1] = along.y
		h.health[-1] = 2.1  # seconds it is there
