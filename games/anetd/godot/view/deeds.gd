extends Node2D
## Draws what towers do together, and what the chosen, moved or new one would do where it is held:
## arcs between lanterns, shared gifts, the line of a lance, the way of fireworks and embers.
## Nothing here changes the game.

## A new partner: an arc has just snapped on, or a tower has come into the light.
signal joined(arc: bool)

var battle: Battle
## What is asked about: {kind, stats, spot, which (0 this wind, 1 the next), mover (Tower or null), strength}, or empty.
var subject := {}
var _time := 0.0
var _light := Node2D.new()
var _partners: Array[Tower] = []
var _partners_kind := ""
var _flash := 0.0
## The line of a lance, which takes some work to find.
var _sight: Array = []
var _sight_of: Array = []


func _ready() -> void:
	var add := CanvasItemMaterial.new()
	add.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	_light.material = add
	_light.draw.connect(_draw_light)
	add_child(_light)


func update(delta: float, now: Dictionary) -> void:
	_time += delta
	_flash = move_toward(_flash, 0.0, delta * 2.5)
	subject = now
	var there: Array[Tower] = []
	var arcs := false
	if not now.is_empty() and now.moving:
		arcs = now.kind == "lantern" and (now.stats.aura <= 0.0 or _fenced(now))
		if arcs:
			there = Bonds.partners(battle, now.stats, now.spot, true, now.mover)
		elif now.kind == "lantern":
			there = Bonds.lit(battle, now.stats, now.spot, true, now.mover)
		if there.size() > _partners.size() or there.any(func(tower: Tower) -> bool: return tower not in _partners):
			_flash = 1.0
			joined.emit(arcs)
	_partners = there
	queue_redraw()
	_light.queue_redraw()


## Would a chain lantern nearby reach this one?
func _fenced(now: Dictionary) -> bool:
	return not Bonds.partners(battle, now.stats, now.spot, true, now.mover).is_empty()


# ---------------------------------------------------------------- lights: arcs and beams

func _draw_light() -> void:
	# drawn once before the first update
	if battle == null:
		return
	for fence in battle.fences():
		var worn: bool = subject.get("moving", false) and subject.mover in [fence.a, fence.b]
		_arc(fence.a.pos, fence.b.pos, 0.35 if worn else 0.8, 1.0 if fence.fork <= 0 else 1.5, fence.a.pos.x)
	for tower in battle.towers:
		if tower.kind == "lantern" and tower.stats.beam > 0.0 and tower.sail >= 1.0:
			_beam(tower.pos, tower.stats.beam, Arms.beam_angle(battle, tower), 0.3)
	if subject.is_empty() or subject.kind != "lantern":
		return
	if subject.moving or subject.stats.fence > 0.0:
		for other in _joined_to():
			var to := _place(other)
			_arc(subject.spot, to, 0.75 + _flash, 1.2 + 1.5 * _flash, 3.0)
			for cut in Bonds.cuts(battle.outlook.routes[subject.which], subject.spot, to):
				var at := battle.outlook.routes[subject.which].at(cut)
				_light.draw_circle(at, 13.0 + 16.0 * _flash, Color(Look.STORM, 0.3), true, -1.0, true)
				_light.draw_arc(at, 17.0 + 26.0 * _flash, 0, TAU, 32, Color(1, 1, 1, 0.75), 1.8, true)
	if subject.stats.beam > 0.0 and not (subject.mover and subject.mover.stats.beam > 0.0 and not subject.moving):
		_beam(subject.spot, subject.stats.beam, _time * TAU / Tuning.BEAM_TURN, 0.3)


func _joined_to() -> Array[Tower]:
	return Bonds.partners(battle, subject.stats, subject.spot, subject.which == 1 or subject.moving, subject.mover)


func _place(tower: Tower) -> Vector2:
	return tower.plan if subject.which == 1 or tower.sail < 1.0 or subject.moving else tower.pos


## Lightning that stands: jagged anew ten times a second.
func _arc(a: Vector2, b: Vector2, strength: float, thick: float, salt: float) -> void:
	a.y -= 12.0
	b.y -= 12.0
	var parts := maxi(3, int(a.distance_to(b) / 17.0))
	var side := (b - a).normalized().orthogonal()
	var beat := floorf(_time * 11.0)
	var line := PackedVector2Array()
	for i in parts + 1:
		var part := i / float(parts)
		var off := (fposmod(sin(i * 91.7 + beat * 37.3 + salt) * 4373.5, 1.0) - 0.5) * 11.0 * minf(1.0, 5.0 * minf(part, 1.0 - part))
		line.append(a.lerp(b, part) + side * off)
	_light.draw_polyline(line, Color(0.25, 0.36, 1.0, 0.28 * strength), 10.0 * thick)
	_light.draw_polyline(line, Color(Look.STORM, 0.6 * strength), 3.0 * thick)
	_light.draw_polyline(line, Color(1, 1, 1, 0.8 * strength), 1.2 * thick, true)


func _beam(at: Vector2, far: float, angle: float, strength: float) -> void:
	at.y -= 16.0
	var warm := Color("ffe9a8")
	for wide: float in [Tuning.BEAM_WIDE, Tuning.BEAM_WIDE * 0.45]:
		var points := PackedVector2Array([at])
		var colors := PackedColorArray([Color(warm, strength)])
		for i in 7:
			points.append(at + Vector2.from_angle(angle + wide * (i / 3.0 - 1.0)) * far)
			colors.append(Color(warm, 0.0))
		_light.draw_polygon(points, colors)


# ---------------------------------------------------------------- what it would do

func _draw() -> void:
	if subject.is_empty():
		return
	var stats: Dictionary = subject.stats
	var spot: Vector2 = subject.spot
	var strength: float = subject.strength
	var route := battle.outlook.routes[subject.which]
	var wind := battle.outlook.winds[subject.which]
	var ink := Look.NEXT if subject.which == 1 else Look.ACCENT
	# some would only be in the way while a tower is moved
	var still: bool = strength >= 1.0 and not subject.moving
	match subject.kind:
		"needler":
			if stats.breaks:
				_line_of_sight(stats, spot, ink, strength)
			elif stats.darts > 1 and still:
				_fan(stats, spot, route, wind, ink)
		"mortar":
			var d := _middle(route, spot + wind * float(stats.drift), stats.range)
			if d > 0.0:
				var spots := Arms.bursts(route, wind, stats, spot, d)
				for i in spots.size() if spots.size() > 1 else 0:
					# they light up one after another, as they will go off
					var beat := fposmod(_time * 1.1 - i * 0.12, 1.0)
					draw_circle(spots[i], stats.blast, Color(Look.ROSE, (0.07 + 0.13 * maxf(0.0, 1.0 - beat * 3.0)) * strength), true, -1.0, true)
					draw_arc(spots[i], stats.blast, 0, TAU, 48, Color(Look.ROSE, (0.45 + 0.5 * maxf(0.0, 1.0 - beat * 3.0)) * strength), 1.5, true)
				if stats.rides:
					var pace := Tuning.LAYER_SPEED[2] * Ascent.hurry(battle.wave, battle.summit)
					_along(route, d, route.ahead(d, pace * float(stats.ember_time)), Color("ff9a55"), strength)
				if stats.ember > 0.0 and still:
					_fire(route.at(d), stats)
		"bellows":
			var d := _middle(route, spot + wind * float(stats.drift), stats.range)
			if stats.fling > 0.0 and d > 0.0:
				_along(route, d, maxf(0.0, d - float(stats.fling) * 0.67), Color("d9b0ff"), strength)
			elif stats.whirl > 0.0 and d > 0.0 and still:
				# from both sides into one clump
				_along(route, maxf(0.0, d - float(stats.whirl) * 1.3), d - 8.0, Color("d9b0ff"), strength)
				_along(route, minf(route.length, d + float(stats.whirl) * 1.3), d + 8.0, Color("d9b0ff"), strength)
			elif d > 0.0 and still:
				_along(route, d, maxf(0.0, d - float(stats.push) * 1.4), Look.ICE if stats.chill > 0.0 else Look.CREAM, strength)
		"lantern":
			if stats.aura <= 0.0 and still:
				_chain(route, stats, spot)
			if stats.fence > 0.0:
				_dashes(spot, stats.fence, Color(Look.STORM, 0.55 * strength))
			elif subject.moving:
				for other in battle.towers:
					if other != subject.mover and other.kind == "lantern" and other.stats.fence > 0.0:
						_dashes(_place(other), other.stats.fence, Color(Look.STORM, 0.4))
			if stats.beam > 0.0:
				_dashes(spot, stats.beam, Color(Look.ACCENT, 0.4 * strength))
	_gifts(stats, spot, strength)
	_rules(spot, strength)


## What the pennants make of this spot.
func _rules(spot: Vector2, strength: float) -> void:
	var planned: bool = subject.which == 1 or subject.moving
	if battle.flies("close"):
		for other in Pennants.around(battle, spot, Pennants.CLOSE_FAR, planned, subject.mover):
			draw_line(spot, _place(other), Color(Pennants.LIST.close.color, 0.85 * strength), 3.0, true)
	if battle.flies("lone"):
		var others := Pennants.around(battle, spot, Pennants.LONE_FAR, planned, subject.mover)
		var color: Color = Pennants.LIST.lone.color if others.is_empty() else Color(Look.SOFT, 0.5)
		_dashes(spot, Pennants.LONE_FAR, Color(color, (0.9 if others.is_empty() else 0.35) * strength))
		for other in others:
			draw_dashed_line(spot, _place(other), Color(Look.BAD, 0.45 * strength), 1.5, 6.0, true, true)
	if battle.flies("loose"):
		# so far off the current does not tug at it
		var tugged := battle.outlook.standings[subject.which].near_river(spot)
		_dashes(spot, Pennants.TUG_FAR, Color(Look.BAD if tugged else Pennants.LIST.loose.color, 0.8 * strength))
	if battle.flies("tail") and subject.kind in ["needler", "mortar"]:
		# an arrow where shots fly with the wind, longer when they gain more
		var wind := battle.outlook.winds[subject.which]
		if wind.length() > 0.05:
			var color: Color = Pennants.LIST.tail.color
			var way := wind.normalized()
			for i in 3:
				_arrow(spot + way * (44.0 + i * 13.0), way, Color(color, strength * (0.95 - 0.25 * i)))


## Who is in the light, and what they share.
func _gifts(stats: Dictionary, spot: Vector2, strength: float) -> void:
	var planned: bool = subject.which == 1 or subject.moving
	if subject.kind == "lantern" and stats.aura > 0.0:
		var there := Bonds.lit(battle, stats, spot, planned, subject.mover)
		var pool := Bonds.pool(there) if stats.gathers else 0
		for tower in there:
			var at := _place(tower)
			draw_dashed_line(spot, at, Color(Look.ACCENT, 0.35 * strength), 1.5, 6.0, true, true)
			draw_arc(at + Vector2(0, 6), 27.0, 0, TAU, 40, Color(Look.ACCENT, 0.9 * strength), 2.0, true)
			_icons(at + Vector2(0, -38), pool, Bonds.gift(tower.kind, tower.stats))
		return
	# the other way round: which light does it stand in, and what would it get there
	var own := Bonds.gift(subject.kind, stats)
	var pool := 0
	for beacon in battle.towers:
		if beacon == subject.mover or beacon.kind != "lantern" or beacon.stats.aura <= 0.0:
			continue
		var at := _place(beacon)
		if spot.distance_to(at) <= beacon.stats.aura:
			draw_arc(at, beacon.stats.aura, 0, TAU, 96, Color(Look.ACCENT, 0.6 * strength), 1.5, true)
			draw_dashed_line(spot, at, Color(Look.ACCENT, 0.5 * strength), 1.5, 6.0, true, true)
			if beacon.stats.gathers:
				pool |= own | Bonds.pool(Bonds.lit(battle, beacon.stats, at, planned, subject.mover))
	_icons(spot + Vector2(0, 46), pool, own)


## The gifts as small signs. The ones that the tower itself brings have a ring.
func _icons(at: Vector2, gifts: int, own: int) -> void:
	var shown := [Bonds.CHILL, Bonds.BURN, Bonds.BREAK].filter(func(gift: int) -> bool: return gifts & gift)
	for i in shown.size():
		var spot := at + Vector2((i - (shown.size() - 1) / 2.0) * 23.0, 0)
		draw_circle(spot, 10.5, Color(Look.INK, 0.92), true, -1.0, true)
		if own & shown[i]:
			draw_arc(spot, 10.5, 0, TAU, 28, Look.ACCENT, 1.8, true)
		match shown[i]:
			Bonds.CHILL:
				for k in 3:
					var way := Vector2.from_angle(PI * k / 3.0 + PI / 6.0) * 6.5
					draw_line(spot - way, spot + way, Look.ICE, 1.8, true)
			Bonds.BURN:
				draw_colored_polygon([spot + Vector2(0, -7.5), spot + Vector2(5, 1), spot + Vector2(3, 6), spot + Vector2(-3, 6), spot + Vector2(-5, 1)], Color("ff9a45"))
				draw_circle(spot + Vector2(0, 2.8), 2.4, Color("ffe6a0"), true, -1.0, true)
			Bonds.BREAK:
				for side: float in [-1.0, 1.0]:
					draw_colored_polygon([spot + Vector2(side * 1.2, -6), spot + Vector2(side * 6.5, -5), spot + Vector2(side * 5.5, 2), spot + Vector2(side * 1.6, 7),
						spot + Vector2(side * 2.6, 1)], Color("cfd6ee"))


func _line_of_sight(stats: Dictionary, spot: Vector2, ink: Color, strength: float) -> void:
	var asked := [stats, spot, subject.which, battle.changes]
	if asked != _sight_of:
		_sight_of = asked
		_sight = battle.outlook.sight(subject.which, stats, spot)
	if _sight[1] <= 0.0:
		return
	var way: Vector2 = _sight[0]
	var far: float = 1400.0 if stats.far else stats.range
	var end := spot + way * far
	if not Tuning.SKY.has_point(end):
		for i in 100:
			end = spot + way * far * (1.0 - i / 100.0)
			if Tuning.SKY.has_point(end):
				break
	draw_line(spot + way * 30.0, end, Color(ink, 0.16 * strength), Arms.LINE * 2.0)
	draw_line(spot + way * 30.0, end, Color(ink, 0.8 * strength), 1.6, true)
	var points := battle.outlook.routes[subject.which].points
	for i in range(0, points.size(), 5):
		var to := points[i] - spot
		if absf(to.cross(way)) < Arms.LINE and to.dot(way) > 0.0 and to.dot(way) < spot.distance_to(end):
			draw_circle(points[i], 5.0, Color(ink, 0.9 * strength), true, -1.0, true)
			if stats.drag > 0.0:
				var pull := points[maxi(i - 6, 0)] - points[i]
				if pull.dot(way) < 0.0:
					_arrow(points[i], pull.normalized(), Color(ink, strength))


## The darts of a Flurry, on their way.
func _fan(stats: Dictionary, spot: Vector2, route: Route, wind: Vector2, ink: Color) -> void:
	var carried := wind * float(stats.drift)
	var d := _middle(route, spot + carried, stats.range)
	# right on the river it looks up the route, at those who come
	if d > 0.0 and route.at(d).distance_to(spot) < 45.0:
		d = maxf(0.0, d - 80.0)
	var aim := (route.at(d) - spot).angle() if d >= 0.0 else 0.0
	var round_it: bool = stats.fan > 6.0
	for i in int(stats.darts):
		var turn: float = stats.fan * (i / float(stats.darts) if round_it else i / (stats.darts - 1.0) - 0.5)
		var end := Vector2.from_angle(aim + turn) * float(stats.range) + carried
		draw_line(spot + end * 0.24, spot + end, Color(ink, 0.3), 1.6, true)
		_arrow(spot + end * lerpf(0.3, 1.0, fposmod(_time * 1.3, 1.0)), end.normalized(), Color(ink, 0.9))


## Where embers glow. A fire that is fed grows.
func _fire(at: Vector2, stats: Dictionary) -> void:
	var color := Color("ff9a55")
	draw_circle(at, stats.ember, Color(color, 0.2 + 0.05 * sin(_time * 7.0)), true, -1.0, true)
	draw_arc(at, stats.ember, 0, TAU, 48, Color(color, 0.85), 1.8, true)
	if stats.feeds:
		var most := Arms.FED_SIZE * Arms.FED_MOST
		draw_arc(at, stats.ember + most * fposmod(_time * 0.6, 1.0), 0, TAU, 56, Color(color, 0.6), 1.8, true)
		_dashes(at, stats.ember + most, Color(color, 0.7))


## Lightning through as many balloons as it can reach, if they come as close together as they often do.
func _chain(route: Route, stats: Dictionary, spot: Vector2) -> void:
	var d := _middle(route, spot, stats.range)
	if d < 0.0:
		return
	var line := PackedVector2Array([spot + Vector2(0, -26)])
	var count := int(stats.jumps)
	for i in count:
		var side := 9.0 if i % 2 else -9.0
		line.append(route.at(clampf(d + (i - (count - 1) / 2.0) * float(stats.jump) * 0.5, 0.0, route.length), side))
	draw_polyline(line, Color(Look.STORM, 0.25), 6.0, true)
	draw_polyline(line, Color(1, 1, 1, 0.6), 1.6, true)
	for i in range(1, line.size()):
		draw_circle(line[i], 6.0, Color(Look.INK, 0.5), true, -1.0, true)
		draw_circle(line[i], 4.4, Look.STORM, true, -1.0, true)


## Arrows that run along the route from one distance to another.
func _along(route: Route, from: float, to: float, color: Color, strength: float) -> void:
	var line := PackedVector2Array()
	for i in 41:
		line.append(route.at(lerpf(from, to, i / 40.0)))
	draw_polyline(line, Color(color, 0.22 * strength), 22.0, true)
	var step := 46.0 * signf(to - from)
	var count := int(absf(to - from) / 46.0)
	for i in count:
		var d := from + step * (i + fposmod(_time * 1.4, 1.0))
		var way := (route.at(d + step * 0.1) - route.at(d - step * 0.1)).normalized()
		_arrow(route.at(d), way, Color(color, strength * minf(1.0, minf(i + 0.4, count - i) * 0.6)))


func _arrow(at: Vector2, way: Vector2, color: Color) -> void:
	var side := way.orthogonal() * 7.0
	draw_polyline([at - way * 7.0 + side, at, at - way * 7.0 - side], color, 2.6, true)


func _dashes(center: Vector2, radius: float, color: Color) -> void:
	var lines := PackedVector2Array()
	var count := int(radius * TAU / 18.0)
	for i in count:
		lines.append(center + Vector2.from_angle(TAU * i / count) * radius)
		lines.append(center + Vector2.from_angle(TAU * (i + 0.5) / count) * radius)
	draw_multiline(lines, color, 1.6)


## How far along the route its nearest place to this reach's middle is, or -1 when the route misses the reach.
func _middle(route: Route, center: Vector2, radius: float) -> float:
	var best := -1.0
	var least := radius * radius
	for i in route.points.size():
		var away := route.points[i].distance_squared_to(center)
		if away < least:
			least = away
			best = i * Route.GAP
	return best
