class_name Props
extends Node3D
## Things that come and go: barricades, barrels, crates, the generator, the bell, the bus, and by day the
## chevrons and the barricade in your hand.

const MARKS := 240
const CANS := 16

var _paint := Shapes.paint("street")
var _boards: Dictionary = {}  # id -> node
var _braced: Dictionary = {}  # id -> drawn as part of a finished wall
var _shaking: Dictionary = {}  # id -> strength
var _barrels: Array[MeshInstance3D] = []
var _crates: Array[MeshInstance3D] = []
var _marks: MultiMeshInstance3D
var _ghost := MeshInstance3D.new()
var _ghost_paint := Shapes.paint("ghost")
var _generator: MeshInstance3D
var _bus: MeshInstance3D
var _cans: MultiMeshInstance3D
var _crate_mesh: Array[Mesh] = []
var _age := 0.0


func _init() -> void:
	var barrel := Shapes.new()
	barrel.drum(Vector3.ZERO, 0.38, 0.98, Color(0.50, 0.09, 0.07))
	barrel.drum(Vector3(0, 0.36, 0), 0.40, 0.24, Color(0.88, 0.86, 0.78))
	barrel.drum(Vector3(0, 0.90, 0), 0.40, 0.08, Color(0.36, 0.07, 0.06))
	for i in Block.BARRELS.size():
		_barrels.append(_add(barrel.mesh(_paint)))

	# planks, shells, health
	for c: Color in [Color(0.72, 0.52, 0.28), Color(0.62, 0.16, 0.13), Color(0.85, 0.87, 0.84)]:
		var s := Shapes.new()
		s.box(Vector3.ZERO, Vector3(0.95, 0.55, 0.7), c)
		s.box(Vector3(0, 0.55, 0), Vector3(1.02, 0.12, 0.77), c.darkened(0.2))
		if _crate_mesh.size() == 0:
			for k in 3:
				s.box(Vector3(-0.1 + k * 0.1, 0.67 + k * 0.08, -0.2 + k * 0.2), Vector3(1.3, 0.08, 0.18), Color(0.85, 0.66, 0.40))
		elif _crate_mesh.size() == 1:
			for k in 4:
				s.box(Vector3(-0.3 + k * 0.2, 0.67, 0), Vector3(0.12, 0.26, 0.12), Color(0.92, 0.70, 0.22))
		else:
			s.box(Vector3(0, 0.67, 0), Vector3(0.5, 0.03, 0.16), Color(0.85, 0.10, 0.10))
			s.box(Vector3(0, 0.67, 0), Vector3(0.16, 0.035, 0.5), Color(0.85, 0.10, 0.10))
		_crate_mesh.append(s.mesh(_paint))
	for i in 7:
		_crates.append(_add(_crate_mesh[0]))

	var g := Shapes.new()
	g.box(Vector3(0, 0, 0), Vector3(2.0, 0.14, 2.0), Color(0.55, 0.52, 0.42))
	g.box(Vector3(0, 0.14, 0), Vector3(1.6, 0.95, 1.1), Color(0.86, 0.50, 0.10))
	g.box(Vector3(0, 1.09, 0), Vector3(1.3, 0.12, 0.8), Color(0.20, 0.20, 0.22))
	g.box(Vector3(-0.45, 1.2, 0), Vector3(0.16, 0.6, 0.16), Color(0.25, 0.25, 0.27))
	g.box(Vector3(0.3, 0.45, 0.56), Vector3(0.6, 0.35, 0.05), Color(0.12, 0.12, 0.14))
	g.box(Vector3(0.45, 1.21, 0.2), Vector3(0.18, 0.14, 0.18), Color(0.4, 1.0, 0.5), Shapes.LAMP)
	_generator = _add(g.mesh(_paint))
	_generator.position = Vector3(Block.GENERATOR.x, 0, Block.GENERATOR.y)

	var bell := Shapes.new()
	bell.box(Vector3.ZERO, Vector3(0.14, 1.9, 0.14), Color(0.35, 0.24, 0.16))
	bell.box(Vector3(0.3, 1.8, 0), Vector3(0.8, 0.1, 0.12), Color(0.35, 0.24, 0.16))
	bell.box(Vector3(0.5, 1.35, 0), Vector3(0.42, 0.36, 0.42), Color(0.90, 0.68, 0.22))
	bell.box(Vector3(0.5, 1.30, 0), Vector3(0.54, 0.08, 0.54), Color(0.90, 0.68, 0.22))
	_add(bell.mesh(_paint)).position = Vector3(Block.BELL.x, 0, Block.BELL.y)

	var b := Shapes.new()
	b.box(Vector3(0, 0.35, 0), Vector3(2.7, 1.1, 7.6), Color(0.83, 0.84, 0.80))
	b.box(Vector3(0, 1.0, 0), Vector3(2.74, 0.22, 7.64), Color(0.16, 0.42, 0.40))
	b.box(Vector3(0, 1.45, 0), Vector3(2.6, 0.85, 7.4), Color(1.0, 0.80, 0.50), Shapes.GLOWING)
	b.box(Vector3(0, 2.3, 0), Vector3(2.7, 0.25, 7.6), Color(0.83, 0.84, 0.80))
	for z in 6:
		b.box(Vector3(0, 1.4, -3.7 + z * 1.48), Vector3(2.72, 0.95, 0.14), Color(0.7, 0.71, 0.68))
	for z: float in [-2.4, 2.3]:
		b.box(Vector3(0, 0, z), Vector3(2.8, 0.9, 0.95), Color(0.07, 0.07, 0.08))
	_bus = _add(b.mesh(_paint))

	var can := Shapes.new()
	var red := Color(0.95, 0.13, 0.07)
	can.box(Vector3.ZERO, Vector3(0.74, 0.86, 0.34), red)
	can.box(Vector3(0, 0.30, 0), Vector3(0.77, 0.22, 0.37), Color(1.0, 0.80, 0.18))
	can.box(Vector3(-0.12, 0.98, 0), Vector3(0.44, 0.09, 0.12), red.darkened(0.3))
	for x: float in [-0.29, 0.05]:
		can.box(Vector3(x, 0.86, 0), Vector3(0.09, 0.14, 0.12), red.darkened(0.3))
	can.box(Vector3(0.27, 0.86, 0), Vector3(0.17, 0.22, 0.17), Color(0.12, 0.12, 0.13))
	_cans = Shapes.multi(can.mesh(_paint), CANS + 4)
	add_child(_cans)
	for i in CANS + 4:
		_cans.multimesh.set_instance_color(i, Color.WHITE)
	_marks = Shapes.multi(Shapes.ground_quad(Shapes.paint("mark")), MARKS)
	add_child(_marks)
	var plank := Shapes.new()
	plank.box(Vector3.ZERO, Vector3(3.0, 1.0, 0.3), Color.WHITE)
	_ghost.mesh = plank.mesh(_ghost_paint)
	add_child(_ghost)


func _add(mesh: Mesh) -> MeshInstance3D:
	var node := MeshInstance3D.new()
	node.mesh = mesh
	add_child(node)
	return node


func take(events: Array[Dictionary]) -> void:
	for e in events:
		if e.what == "crack":
			_shaking[e.id] = 1.0


func draw(dt: float, world: World, part: float, clock: float) -> void:
	_draw_boards(dt, world)
	_draw_cans(world, part, clock)
	for i in _barrels.size():
		_barrels[i].visible = i < world.barrels.size()
		if _barrels[i].visible:
			var at := world.barrels[i]
			var hop := 0.12 if world.fuses.has(at) else 0.0
			_barrels[i].position = Vector3(at.x, hop, at.y)
	for i in _crates.size():
		_crates[i].visible = i < world.crates.size()
		if _crates[i].visible:
			var at: Vector2 = world.crates[i][0]
			_crates[i].mesh = _crate_mesh[world.crates[i][1]]
			_crates[i].position = Vector3(at.x, 0.1 + 0.08 * sin(Time.get_ticks_msec() * 0.004 + i), at.y)
			_crates[i].rotation.y = Time.get_ticks_msec() * 0.0008 + i
	var rattle := 0.02 if world.lit() else 0.0
	_generator.position.y = randf() * rattle
	_bus.visible = world.bus_in > 0.0
	_bus.position = Effects.bus_at(world)
	# everything is drawn once at the very start, so no shader has to be made ready in the middle of a fight
	_age += dt
	_marks.visible = world.phase == World.DAY or _age < 0.5
	if world.routes_new:
		world.routes_new = false
		_draw_marks(world)


## Those lying around, and those in somebody's arms.
func _draw_cans(world: World, part: float, clock: float) -> void:
	var n := 0
	for c in world.cans.slice(0, CANS):
		var size := 1.35 if world.big(int(c.z)) else 1.0
		var turn := Basis(Vector3.UP, clock * 0.9 + c.x) * Basis.from_scale(Vector3.ONE * size)
		_cans.multimesh.set_instance_transform(n, Transform3D(turn, Vector3(c.x, 0.12 + 0.10 * sin(clock * 3.0 + c.x), c.y)))
		n += 1
	for p in world.players:
		if p.carrying and p.alive:
			var at := p.seen(part) + p.aim * 0.5
			var turn := Basis(Vector3.UP, atan2(p.aim.x, p.aim.y)) * Basis.from_scale(Vector3.ONE * (1.1 if world.big(p.carrying) else 0.9))
			_cans.multimesh.set_instance_transform(n, Transform3D(turn, Vector3(at.x, 0.62 + 0.04 * sin(clock * 9.0), at.y)))
			n += 1
	_cans.multimesh.visible_instance_count = n


func _draw_boards(dt: float, world: World) -> void:
	var seen := {}
	for b in world.boards:
		seen[b.id] = true
		if not _boards.has(b.id):
			_boards[b.id] = _add(_boards_mesh(b))
			_braced[b.id] = b.wall > 0
		elif _braced[b.id] != (b.wall > 0):
			_braced[b.id] = b.wall > 0
			_boards[b.id].mesh = _boards_mesh(b)
		var node: MeshInstance3D = _boards[b.id]
		var hit: float = _shaking.get(b.id, 0.0)
		_shaking[b.id] = maxf(0.0, hit - dt * 4.0)
		var worn := 1.0 - b.health / World.BOARDS_HEALTH
		# it leans and sinks as it gives way
		node.position = Vector3(b.at.x, 0, b.at.y) + Vector3(randf() - 0.5, 0, randf() - 0.5) * 0.12 * hit
		node.rotation = Vector3(worn * 0.5 if b.turn == 0 else 0.0, 0, -worn * 0.5 if b.turn == 1 else 0.0)
		node.scale.y = 1.0 - worn * 0.35
	for id: int in _boards.keys():
		if not seen.has(id):
			_boards[id].queue_free()
			_boards.erase(id)
			_braced.erase(id)


func _boards_mesh(b: World.Boards) -> Mesh:
	var s := Shapes.new()
	for c in b.cells:
		var at := Block.centre(c) - b.at
		boards_on(s, Transform3D(Basis(Vector3.UP, 0.0 if b.turn == 0 else PI * 0.5), Vector3(at.x, 0, at.y)), c, b.wall > 0)
	return s.mesh(_paint)


## One metre of a barricade. A braced one has steel along it and struts to both sides: from above, one bright line.
static func boards_on(s: Shapes, where: Transform3D, seed_: int, braced := false) -> void:
	var from := s.size()
	var wood := Color(0.66, 0.47, 0.27)
	for k in 3:
		s.box(Vector3(0, 0.18 + k * 0.33, 0.06 * (k % 2)), Vector3(1.06, 0.24, 0.09), wood.darkened(0.09 * ((seed_ + k) % 3)))
	s.box(Vector3(-0.32, 0, -0.1), Vector3(0.12, 1.25, 0.12), wood.darkened(0.3))
	s.box(Vector3(0.32, 0, -0.1), Vector3(0.12, 1.15, 0.12), wood.darkened(0.3))
	s.box(Vector3(0, 0.45, 0.13), Vector3(1.0, 0.16, 0.05), Color(0.85, 0.62, 0.12))
	if braced:
		var steel := Color(0.86, 0.90, 0.94)
		s.box(Vector3(0, 1.22, 0), Vector3(1.08, 0.16, 0.34), steel)
		s.box(Vector3(0, 0.72, 0.16), Vector3(1.06, 0.14, 0.06), steel)
		for side: float in [-1.0, 1.0]:
			var strut := s.size()
			s.box(Vector3.ZERO, Vector3(0.12, 1.35, 0.12), steel.darkened(0.35))
			s.turned(strut, Transform3D(Basis(Vector3.RIGHT, side * -0.55), Vector3(0, 0, side * 0.72)))
	s.turned(from, where)


## A chevron every metre and a half along each way, over a smoothed line.
func _draw_marks(world: World) -> void:
	var n := 0
	var used := {}
	for way in world.routes:
		var walked := 0.0
		for i in range(2, way.size() - 2):
			var here := (way[i - 2] + way[i - 1] + way[i] + way[i + 1] + way[i + 2]) / 5.0
			var ahead := (way[i - 1] + way[i] + way[i + 1] + way[i + 2] + way[mini(i + 3, way.size() - 1)]) / 5.0
			walked += here.distance_to(ahead)
			if i % 2 or n >= MARKS:
				continue
			# where several ways run together, one row is enough
			var spot := Vector2i(roundi(here.x / 1.6), roundi(here.y / 1.6))
			if used.has(spot):
				continue
			used[spot] = true
			var to := here.direction_to(ahead)
			var warn := 1.0 if world.grid[Block.cell_of(way[i])] == Block.BOARDS or world.grid[Block.cell_of(way[i + 1])] == Block.BOARDS else 0.0
			var turn := Basis(Vector3.UP, atan2(to.x, to.y)) * Basis.from_scale(Vector3(3.4, 1, 1.7) if world.kind == Kinds.ROAD else Vector3(1.7, 1, 1.5))
			_marks.multimesh.set_instance_transform(n, Transform3D(turn, Vector3(here.x, 0.07, here.y)))
			_marks.multimesh.set_instance_custom_data(n, Color(walked, warn, 1.0, 1.0 if world.kind == Kinds.RUNNERS else 0.0))
			n += 1
	_marks.multimesh.visible_instance_count = n


## The barricade in your hand, by day.
func ghost(world: World, mouse: Vector2, way: int, on: bool, me: Vector2) -> void:
	var spot := Plan.snap(world, mouse, way) if on else []
	_ghost.visible = not spot.is_empty()
	if spot.is_empty():
		return
	var at: Vector2 = spot[0]
	var turn: int = spot[1]
	var middle := Block.centre(Block.cell_of(at))
	var fits := world.planks > 0 and World.near_enough(me, mouse, at) and not world.board_cells(at, turn).is_empty()
	_ghost.position = Vector3(middle.x, 0, middle.y)
	_ghost.rotation.y = 0.0 if turn == 0 else PI * 0.5
	_ghost_paint.set_shader_parameter("tint", Vector4(1.0, 0.72, 0.2, 0.45) if fits else Vector4(0.9, 0.08, 0.05, 0.35))
