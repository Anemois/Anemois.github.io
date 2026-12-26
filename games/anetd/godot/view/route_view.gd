extends Node2D
## Draws the route, wide where the air is slow, and the ghost of where the next wind will take it. Both show by their own
## look where balloons will crowd and where they race: the ghost is as wide as the river will be, its dots drift like the
## kind that leads the next wave, and long quick streaks rush down the rapids. The weak place itself is only pointed out
## when Battle.shows_weak says so.

## How far the ribbon goes on to the left: wide windows see further than the field.
const BEFORE := 900.0
const STEPS := 64
const HALF := 42.0
## The ghost: half its width in calm air, at least and at most, and the time between two dots in pixels of calm air.
const PALE := Vector3(20.0, 12.0, 35.0)
const BEAT := 24.0
## The rapids are so much narrower than the rest, here and in air.gdshader.
const NARROW := 0.6
## So many streaks rush down them at once.
const RUSHING := 11
## Its edges are smoothed over so many points on both sides.
const SOFT := 5

var battle: Battle
var atlas: Atlas
## The wind of a ship that the player looks at, shown instead of the next one.
var asked: Variant = null
## The weak places that are pointed out at the moment: no words may cover them.
var pointed: Array[Rect2] = []
var _ribbon := MeshInstance2D.new()
var _mesh := ArrayMesh.new()
var _dots := Node2D.new()
## The bed of the ghost, under its dots. Smooth edges need normal blending.
var _bed := Node2D.new()
var _ghost := Route.new()
var _ghost_wave := -1
var _ghost_wind := Vector2.ZERO
var _ghost_shown := 0.0
## Its two edges, and how the leaders of its wave ride on it.
var _edges: Array[PackedVector2Array] = [PackedVector2Array(), PackedVector2Array()]
var _ghost_ride := Route.DRIFTS
var _built := Vector2(9, 9)
var _time := 0.0
## The player's gust: 1 when it blows, fading, while the streaks run backwards.
var gust := 0.0
var _back := 0.0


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
	if gust > 0.0:
		_back += delta * 1100.0 * smoothstep(0.0, 0.5, gust)
		gust = maxf(0.0, gust - delta / 1.5)
		_ribbon.material.set_shader_parameter("back", _back)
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
		var rapids := battle.route.rapids
		_ribbon.material.set_shader_parameter("rapids", (rapids + Vector2.ONE * BEFORE) / long if rapids.y > 0.0 else -Vector2.ONE)
	# while the wind turns, the ghost still shows where it is turning to
	var show_wave := battle.wave if battle.phase == Battle.Phase.BREAK else battle.wave + 1
	if asked != null:
		show_wave = Courses.first_wave(battle)
	var next: Vector2 = battle.wind_of(show_wave) if asked == null else asked
	if show_wave != _ghost_wave or next != _ghost_wind or battle.route.headwind != _ghost.headwind:
		_ghost_wave = show_wave
		_ghost_wind = next
		_ghost_shown = 0.0
		_ghost.headwind = battle.route.headwind
		_ghost.build(next)
		_trim_ghost()
	_ghost_shown = move_toward(_ghost_shown, 1.0, delta * (0.8 if asked == null else 1.8))
	pointed.clear()
	if _again():
		for kind: String in Waves.leads(battle.wave):
			_point(battle.route, kind)
	elif _ghost_wind.distance_to(battle.wind) >= 0.02:
		for kind: String in Waves.leads(_ghost_wave):
			if _points_out(kind):
				_point(_ghost, kind)
	_dots.queue_redraw()
	_bed.queue_redraw()


func _point(route: Route, kind: String) -> void:
	var stretch := Mood.stretch(route, kind)
	if stretch.y > 0.0:
		var from := route.at(stretch.x)
		pointed.append(Rect2(from, Vector2.ZERO).expand(route.at((stretch.x + stretch.y) / 2.0)).expand(route.at(stretch.y)).grow(20.0))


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


## Wide where the air will be slow, and no wider than its bends allow.
func _trim_ghost() -> void:
	var leads := Waves.leads(_ghost_wave)
	_ghost_ride = Route.HANGS if "swift" in leads else Route.RIDES.get(leads[0], Route.DRIFTS)
	var last := _ghost.points.size() - 1
	var halves := PackedFloat32Array()
	for i in last + 1:
		var sum := 0.0
		for k in range(i - SOFT, i + SOFT + 1):
			sum += clampf(PALE.x * pow(1.0 / _ghost.flow[clampi(k, 0, last)], 0.65), PALE.y, PALE.z)
		var d := i * Route.GAP
		var races := smoothstep(_ghost.rapids.x - 40.0, _ghost.rapids.x + 16.0, d) * smoothstep(_ghost.rapids.y + 40.0, _ghost.rapids.y - 16.0, d)
		halves.append(sum / (2 * SOFT + 1) * lerpf(1.0, NARROW, races if not _ghost.is_calm() else 0.0))
	for k in 2:
		var side := -1.0 if k == 0 else 1.0
		var room := _room(_ghost.normals, side)
		_edges[k].clear()
		for i in last + 1:
			_edges[k].append(_ghost.points[i] - _ghost.normals[i] * side * minf(halves[i], room[i]))


## One bold, pale band with clear edges, that runs in from the left when it is new.
func _draw_bed() -> void:
	if battle == null:
		return
	if battle.phase == Battle.Phase.FIGHT:
		for kind: String in Waves.leads(battle.wave):
			if battle.shows_weak(battle.wave, kind):
				_weak(battle.route, kind, Look.ACCENT, 0.55, 1.0)
	if _again():
		for kind: String in Waves.leads(battle.wave):
			_weak(battle.route, kind, Look.ACCENT, 1.0, _ghost_shown)
	if _ghost_wind.distance_to(battle.wind) < 0.02 or _edges[0].is_empty():
		return
	var shown := maxi(3, int(_ghost.points.size() * smoothstep(0.0, 1.0, _ghost_shown)))
	var strength := 1.0 if asked == null else 1.4
	var corners := PackedInt32Array()
	for i in shown - 1:
		corners.append_array([i, i + 1, shown + i, i + 1, shown + i + 1, shown + i])
	RenderingServer.canvas_item_add_triangle_array(_bed.get_canvas_item(), corners, _edges[0].slice(0, shown) + _edges[1].slice(0, shown), [Color(Look.NEXT, 0.13 * strength)])
	for edge in _edges:
		_bed.draw_polyline(edge.slice(0, shown), Color(Look.NEXT, 0.5 * strength), 1.8, true)
	_rush(smoothstep(0.5, 1.0, _ghost_shown) * strength)
	for kind: String in Waves.leads(_ghost_wave):
		if _points_out(kind):
			_weak(_ghost, kind, Look.NEXT, 1.0, smoothstep(0.5, 1.0, _ghost_shown))


## Whether the ghost says where this kind will be weak: at the first meeting, and for a ship that is looked at.
func _points_out(kind: String) -> bool:
	return asked != null or battle.shows_weak(_ghost_wave, kind)


## Streaks of air on the ghost: short and slow ones all along it, long quick ones down its rapids.
func _rush(strength: float) -> void:
	if _ghost.is_calm() or strength <= 0.0:
		return
	var whole := _ghost.trip(_ghost.length)
	for i in 11:
		var d := _ghost.after(fposmod(i * whole / 11.0 + _time * 60.0, whole))
		_streak(d, 9.0, _lane(i), 0.35 * strength)
	var from := _ghost.rapids.x - 26.0
	var long := _ghost.rapids.y + 26.0 - from
	for i in RUSHING:
		var run := i * 0.618 + _time * (1.5 + 0.12 * (i % 3))
		var part := fposmod(run, 1.0)
		_streak(from + long * part, 44.0, _lane(i + int(run) * 7) * NARROW, strength * minf(1.0, 1.7 * sin(part * PI)), 2.6)


static func _lane(i: int) -> float:
	return (fposmod(sin(i * 91.7) * 437.5, 1.0) - 0.5) * 20.0


func _streak(d: float, long: float, lane: float, seen: float, thick := 2.0) -> void:
	var line := PackedVector2Array()
	for i in 5:
		line.append(_ghost.at(d - long + long * i / 4.0, lane))
	_bed.draw_polyline(line, Color(Look.NEXT.lightened(0.4), seen), thick, true)


## A lost wave is thought over: the same river, so there is no ghost of the next one to look at.
func _again() -> bool:
	return battle.phase == Battle.Phase.BREAK and battle.tries > 0 and _ghost_wind.distance_to(battle.wind) < 0.02


## Lights up the stretch where a kind is weak: arrows race along the rapids, the lull lies still.
func _weak(route: Route, kind: String, color: Color, strength: float, shown: float) -> void:
	var stretch := Mood.stretch(route, kind)
	if stretch.y <= 0.0 or shown <= 0.0:
		return
	var line := PackedVector2Array()
	for i in 25:
		line.append(route.at(lerpf(stretch.x, stretch.y, i / 24.0)))
	for width: float in [58.0, 44.0, 26.0]:
		_bed.draw_polyline(line, Color(color, 0.13 * strength * shown), width, true)
	var racing := kind == "plated"
	for i in 5:
		var part := fposmod(i / 5.0 + (_time * 0.45 if racing else 0.0), 1.0)
		var d := lerpf(stretch.x, stretch.y, part)
		var way := (route.at(d + 4.0) - route.at(d - 4.0)).normalized()
		var ink := Color(color, 0.85 * strength * shown * (sin(part * PI) if racing else 1.0))
		if racing:
			var side := way.orthogonal() * 12.0
			for lead: float in [0.0, 11.0]:
				_bed.draw_polyline([route.at(d) - way * (8.0 + lead) + side, route.at(d) + way * (6.0 - lead), route.at(d) - way * (8.0 + lead) - side], ink, 3.0, true)


func _draw_ghost() -> void:
	if battle != null and battle.flies("last"):
		# Last light: gold dust along the stretch that pays double
		var from := battle.route.length * Pennants.LAST_PART
		for i in 26:
			var d := lerpf(from, battle.route.length - 20.0, i / 25.0)
			for side: float in [-31.0, 31.0]:
				atlas.put(_dots, "dot", battle.route.at(d, side), Bake.fade(Pennants.LIST["last"].color, 0.55 + 0.3 * sin(_time * 2.0 + i)), Vector2.ONE * 0.26)
	if _again():
		for kind: String in Waves.leads(battle.wave):
			_waiting(kind, _ghost_shown)
	if _ghost_wind.distance_to(battle.wind) < 0.02:
		return
	var tint := Bake.fade(Look.NEXT, (0.72 if asked == null else 1.0) * _ghost_shown)
	# the dots drift like the leaders of that wave will: shoulder to shoulder where these are slow
	var air := fmod(_time * 16.0, BEAT)
	var whole := _ghost.trip(_ghost.length, _ghost_ride) * smoothstep(0.0, 1.0, _ghost_shown)
	while air < whole:
		# side by side they fill the river, as a crowd does
		var d := _ghost.after(air, _ghost_ride)
		var crowded := clampf(1.4 - 0.12 * BEAT * _ghost.rides[_ghost_ride][int(d / Route.GAP)], 0.0, 1.0)
		atlas.put(_dots, "dot", _ghost.at(d, crowded * _lane(int((_time * 16.0 - air) / BEAT + 400.5))), tint, Vector2.ONE * (0.36 if asked == null else 0.5))
		air += BEAT
	for kind: String in Waves.leads(_ghost_wave):
		if _points_out(kind):
			_waiting(kind, smoothstep(0.6, 1.0, _ghost_shown))


## The balloons that will be weak there, already in their place: a crowd that bunches, kites that hang, plates that are off.
func _waiting(kind: String, shown: float) -> void:
	var stretch := Mood.stretch(_ghost, kind)
	if stretch.y <= 0.0:
		return
	var tint := Bake.fade(Color.WHITE, 0.92 * shown)
	for i in 3:
		var beat := _time * 1.7 + i * 2.1
		var at := _ghost.at(lerpf(stretch.x, stretch.y, 0.2 + 0.3 * i)) + Vector2(0, 2.5 * sin(beat))
		if kind == "plain":
			# shoulder to shoulder
			at = _ghost.at((stretch.x + stretch.y) / 2.0 + (i - 1) * 27.0, 7.0 if i == 1 else -7.0) + Vector2(1.5 * sin(beat * 2.0), 0)
			atlas.put(_dots, "plain2", at, tint, Vector2.ONE * 0.8)
		elif kind == "swift":
			atlas.put(_dots, "swift", at, Bake.fade(Tuning.LAYER_COLOR[2].lightened(0.12), 0.92 * shown), Vector2.ONE * 0.8, 0.1 + 0.12 * sin(beat))
		else:
			# the plates slide off to both sides, again and again
			var off := maxf(0.0, sin(_time * 1.6 + i * 0.7))
			atlas.put(_dots, "plain2", at, tint, Vector2.ONE * 0.8)
			atlas.put(_dots, "plate", at + Vector2(0, 15.0 * off), Bake.fade(Color.WHITE, 0.92 * shown * (1.0 - off)), Vector2.ONE * (0.8 + 0.25 * off), 0.5 * off)
