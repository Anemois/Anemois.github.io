extends Node2D
## Draws the route, wide where the air is slow, and the ghost of where the next wind will take it.

## How far the ribbon goes on to the left: wide windows see further than the field.
const BEFORE := 900.0
const STEPS := 64
const HALF := 42.0

var battle: Battle
var atlas: Atlas
## The wind of a ship that the player looks at, shown instead of the next one.
var asked: Variant = null
var _ribbon := MeshInstance2D.new()
var _mesh := ArrayMesh.new()
var _dots := Node2D.new()
## The bed of the ghost, under its dots. Smooth edges need normal blending.
var _bed := Node2D.new()
var _ghost := Route.new()
var _ghost_wave := -1
var _ghost_wind := Vector2.ZERO
var _ghost_shown := 0.0
var _built := Vector2(9, 9)
var _time := 0.0


func _ready() -> void:
	_ribbon.mesh = _mesh
	_ribbon.material = ShaderMaterial.new()
	_ribbon.material.shader = preload("res://view/air.gdshader")
	add_child(_ribbon)
	_bed.draw.connect(_draw_bed)
	add_child(_bed)
	_dots.material = Bake.premult()
	_dots.draw.connect(_draw_ghost)
	add_child(_dots)


func update(delta: float) -> void:
	_time += delta
	if battle.wind != _built:
		_built = battle.wind
		var long := battle.route.length + BEFORE
		_lay(long)
		var clock := PackedFloat32Array()
		for i in STEPS + 1:
			var d := long * i / STEPS - BEFORE
			clock.append(battle.route.trip(d) if d > 0.0 else d / battle.route.flow[0])
		_ribbon.material.set_shader_parameter("length", long)
		_ribbon.material.set_shader_parameter("clock", clock)
	# while the wind turns, the ghost still shows where it is turning to
	var show_wave := battle.wave if battle.phase == Battle.Phase.BREAK else battle.wave + 1
	var next: Vector2 = battle.wind_of(show_wave) if asked == null else asked
	if show_wave != _ghost_wave or next != _ghost_wind or battle.route.headwind != _ghost.headwind:
		_ghost_wave = show_wave
		_ghost_wind = next
		_ghost_shown = 0.0
		_ghost.headwind = battle.route.headwind
		_ghost.build(next)
	_ghost_shown = move_toward(_ghost_shown, 1.0, delta * (0.8 if asked == null else 1.8))
	_dots.queue_redraw()
	_bed.queue_redraw()


## The ribbon as a strip of our own: a Line2D this wide tears open in a sharp bend.
func _lay(long: float) -> void:
	var points := battle.route.points
	var normals := battle.route.normals
	var start := points[0] + Vector2(-BEFORE, 40)
	var side := (points[0] - start).normalized().orthogonal() * HALF
	var spots := PackedVector2Array([start + side, start - side])
	var uvs := PackedVector2Array([Vector2(0, 0), Vector2(0, 1)])
	var left := _room(normals, -1.0)
	var right := _room(normals, 1.0)
	for i in points.size():
		var along := (BEFORE + minf(i * Route.GAP, battle.route.length)) / long
		spots.append(points[i] + normals[i] * left[i])
		spots.append(points[i] - normals[i] * right[i])
		uvs.append(Vector2(along, 0))
		uvs.append(Vector2(along, 1))
	var arrays := []
	arrays.resize(Mesh.ARRAY_MAX)
	arrays[Mesh.ARRAY_VERTEX] = spots
	arrays[Mesh.ARRAY_TEX_UV] = uvs
	_mesh.clear_surfaces()
	_mesh.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLE_STRIP, arrays, [], {}, Mesh.ARRAY_FLAG_USE_2D_VERTICES)


## How wide the strip may be on one side: in a bend its inner edge may not reach past the bend's own middle,
## or it would fold over itself. It narrows and widens again gently.
func _room(normals: PackedVector2Array, side: float) -> PackedFloat32Array:
	var room := PackedFloat32Array()
	var last := normals.size() - 1
	for i in last + 1:
		var turn := normals[maxi(i - 1, 0)].angle_to(normals[mini(i + 1, last)]) / 2.0 * side
		room.append(minf(HALF, 0.85 * Route.GAP / maxf(turn, 0.01)))
	for i in range(1, last + 1):
		room[i] = minf(room[i], room[i - 1] + 2.0)
	for i in range(last - 1, -1, -1):
		room[i] = minf(room[i], room[i + 1] + 2.0)
	return room


## One bold, pale band with clear edges, that runs in from the left when it is new.
func _draw_bed() -> void:
	if battle == null or _ghost_wind.distance_to(battle.wind) < 0.02:
		return
	var shown := maxi(3, int(_ghost.points.size() * smoothstep(0.0, 1.0, _ghost_shown)))
	var strength := 1.0 if asked == null else 1.4
	_bed.draw_polyline(_ghost.points.slice(0, shown), Color(Look.NEXT, 0.13 * strength), 40.0, true)
	for side: float in [-20.0, 20.0]:
		var edge := PackedVector2Array()
		for i in shown:
			edge.append(_ghost.points[i] + _ghost.normals[i] * side)
		_bed.draw_polyline(edge, Color(Look.NEXT, 0.5 * strength), 1.8, true)


func _draw_ghost() -> void:
	if battle != null and battle.flies("last"):
		# Last light: gold dust along the stretch that pays double
		var from := battle.route.length * Pennants.LAST_PART
		for i in 26:
			var d := lerpf(from, battle.route.length - 20.0, i / 25.0)
			for side: float in [-31.0, 31.0]:
				atlas.put(_dots, "dot", battle.route.at(d, side), Bake.fade(Pennants.LIST["last"].color, 0.55 + 0.3 * sin(_time * 2.0 + i)), Vector2.ONE * 0.26)
	if _ghost_wind.distance_to(battle.wind) < 0.02:
		return
	var tint := Bake.fade(Look.NEXT, (0.72 if asked == null else 1.0) * _ghost_shown)
	# the dots drift like balloons will: close together where it will be slow
	var air := fmod(_time * 16.0, 24.0)
	var whole := _ghost.trip(_ghost.length)
	while air < whole * smoothstep(0.0, 1.0, _ghost_shown):
		atlas.put(_dots, "dot", _ghost.at(_ghost.after(air)), tint, Vector2.ONE * (0.36 if asked == null else 0.5))
		air += 24.0
