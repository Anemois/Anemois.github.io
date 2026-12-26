class_name Outlines
extends Node3D
## Tonight's plan as it stands in the street by day: pale barricades where boards are still missing, a frame around the
## car that matters, light over the can that is worth the walk, and somebody pale who stands where one is wanted at night
## and shows what to do there. A wall flashes once when its last gap is shut.

const MOST := 72
const FLASH := 1.1  # seconds
const LOOK := 0.25  # between two looks at which car is the one
const SHOVE := 1.8  # seconds from one shove at the car to the next

var car := -1  # the one that matters now, see Plan.car
var now := false  # and it is time to set it off
var can := Vector2.ZERO  # the one worth the walk

var _cells: MultiMeshInstance3D
var _frame: MultiMeshInstance3D
var _body: MultiMeshInstance3D  # of whoever stands there
var _post: Array[Vector2] = []
var _flash: Array[Array] = []  # cells with the turn of each, age
var _new: Array[Vector2] = []  # walls just finished, and for how long: a guest hears of one a moment before its boards know
var _look := 0.0


func _init() -> void:
	var s := Shapes.new()
	Props.boards_on(s, Transform3D.IDENTITY, 0)
	# its place on the ground
	s.box(Vector3(0, 0.02, 0), Vector3(1.0, 0.02, 1.5), Color(1, 1, 1, 0.45))
	for side: float in [-0.8, 0.8]:
		s.box(Vector3(0, 0.03, side), Vector3(1.0, 0.03, 0.12), Color.WHITE)
	_cells = Shapes.multi(s.mesh(Shapes.paint("plan")), MOST)
	add_child(_cells)
	var f := Shapes.new()
	for x: float in [-2.15, 2.15]:
		for z: float in [-1.15, 1.15]:
			f.box(Vector3(x, 0.05, z), Vector3(0.12, 1.75, 0.12), Color.WHITE)
	for y: float in [0.05, 1.75]:
		for side: float in [-1.0, 1.0]:
			f.box(Vector3(0, y, side * 1.15), Vector3(4.4, 0.12, 0.12), Color.WHITE)
			f.box(Vector3(side * 2.15, y, 0), Vector3(0.12, 0.12, 2.3), Color.WHITE)
	_frame = Shapes.multi(f.mesh(Shapes.paint("plan")), 1)
	add_child(_frame)
	var p := Shapes.new()
	p.box(Vector3(0, 0.55, 0), Vector3(0.60, 0.80, 0.42), Color.WHITE)
	p.box(Vector3(0, 1.40, 0), Vector3(0.46, 0.44, 0.44), Color.WHITE)
	p.box(Vector3(0.16, 1.00, 0.62), Vector3(0.12, 0.14, 1.00), Color.WHITE)
	for side: float in [-1.0, 1.0]:
		p.box(Vector3(side * 0.16, 0, 0), Vector3(0.22, 0.55, 0.28), Color.WHITE)
		p.box(Vector3(side * 0.40, 0.70, 0.12), Vector3(0.17, 0.55, 0.30), Color.WHITE)
	# a ring of dashes around the feet: here
	for k in 16:
		var way := Vector2.from_angle(k * TAU / 16.0) * 1.05
		p.box(Vector3(way.x, 0.03, way.y), Vector3(0.22, 0.03, 0.22), Color.WHITE)
	var pale := Shapes.paint("plan")
	pale.render_priority = 2  # over the chevrons
	_body = Shapes.multi(p.mesh(pale), 1)
	add_child(_body)


func clear() -> void:
	_flash.clear()
	_new.clear()


func take(events: Array[Dictionary]) -> void:
	for e in events:
		if e.what == "braced":
			_new.append(Vector2(e.id as int, 0.0))


func _light_up(dt: float, world: World) -> void:
	for i in range(_new.size() - 1, -1, -1):
		var cells: Array[Vector3] = []  # middle and turn
		for b in world.boards:
			if b.wall == int(_new[i].x):
				for c in b.cells:
					cells.append(Vector3(Block.centre(c).x, Block.centre(c).y, b.turn))
		_new[i].y += dt
		if cells:
			_flash.append([cells, 0.0])
		if cells or _new[i].y > 0.6:
			_new.remove_at(i)


func draw(dt: float, world: World, me: Fighter, said: Dictionary, clock: float, on: bool) -> void:
	_look -= dt
	if _look <= 0.0 or world.phase > World.NIGHT:
		_look = LOOK
		car = Plan.car(world)
		now = Plan.call_now(world, car)
		_post = Plan.post(world)
		var best := Plan.can(world, me, can) if me and not me.carrying and Jobs.mine(world, me.id, Fighter.PETROL) else Vector3.ZERO
		can = Vector2(best.x, best.y)
	if said.get("what", "") == "can" and world.phase == World.DAY:
		can = said.at  # never another one than the voice names
	_light_up(dt, world)
	var n := 0
	if on and world.phase == World.DAY:
		var used := {}
		for spot in Plan.missing(world):
			for c in Plan.cells(spot):
				if world.grid[c] == Block.OPEN and not used.has(c):
					used[c] = true
					n = _cell(n, Block.centre(c), spot[1] as int, 1.0, 0.0)
	for i in range(_flash.size() - 1, -1, -1):
		_flash[i][1] += dt
		var strong := 1.0 - (_flash[i][1] as float) / FLASH
		if strong <= 0.0:
			_flash.remove_at(i)
			continue
		for c: Vector3 in _flash[i][0]:
			n = _cell(n, Vector2(c.x, c.y), int(c.z), 0.0, strong, 1.0 + 0.25 * (1.0 - strong))
	_cells.multimesh.visible_instance_count = n
	_stand(clock, on)
	_frame.visible = on and car >= 0
	if car >= 0:
		var at := Noises.car_middle(car)
		var beat := 1.0 + (0.10 * absf(sin(clock * 7.0)) if now else 0.04 * sin(clock * 3.0))
		_frame.multimesh.set_instance_transform(0, Transform3D(Basis(Vector3.UP, Street.car_turn(car)) * Basis.from_scale(Vector3.ONE * beat), Vector3(at.x, 0, at.y)))
		_frame.multimesh.set_instance_custom_data(0, Color(0.0, 1.4, 0.0, 1.0))


## Whoever stands there looks at what matters. Beside the car they lean into it again and again.
func _stand(clock: float, on: bool) -> void:
	_body.visible = on and _post.size() == 2
	if not _body.visible:
		return
	var way := _post[0].direction_to(_post[1])
	var at := _post[0]
	var lean := 0.0
	if car >= 0:
		var beat := fmod(clock, SHOVE) / SHOVE
		lean = sin(clampf(beat * 3.0, 0.0, 1.0) * PI)
		at += way * lean * 0.7
	else:
		lean = 0.06 * sin(clock * 2.4)
	var turned := Basis(Vector3.UP, atan2(way.x, way.y)) * Basis(Vector3.RIGHT, lean * 0.45) * Basis.from_scale(Vector3.ONE * 1.2)
	_body.multimesh.set_instance_transform(0, Transform3D(turned, Vector3(at.x, 0, at.y)))
	_body.multimesh.set_instance_custom_data(0, Color(at.x, 1.9, 0.0, 0.0))


func _cell(n: int, at: Vector2, turn: int, strong: float, flash: float, wide := 1.0) -> int:
	if n >= MOST:
		return n
	var basis_ := Basis(Vector3.UP, 0.0 if turn == 0 else PI * 0.5) * Basis.from_scale(Vector3(1.0, wide, wide))
	_cells.multimesh.set_instance_transform(n, Transform3D(basis_, Vector3(at.x, 0, at.y)))
	_cells.multimesh.set_instance_custom_data(n, Color(at.x + at.y, strong, flash, 0.0))
	return n + 1
