class_name Signs
extends RefCounted
# What lies behind a door for the flame to eat, over the dark, so that it can be read from the middle of the room. The two
# doors of a fork have large signs, with the eyes of whoever leads the group in there.

static func draw(on: Eyes) -> void:
	var stage := on.stage
	var world := stage.world
	var dungeon := world.dungeon
	var here := stage.me().pos
	for i in dungeon.doors.size():
		var door := dungeon.doors[i]
		var room := dungeon.rooms[door.b]
		var from := dungeon.rooms[door.a]
		if door.toll or room.lit or not from.seen or room.feeds.is_empty():
			continue
		var p := Dungeon.gate(door)
		if not stage.cam_near(p) and dungeon.room_at(here) != from:
			continue
		var fork := Forks.at(world, room)
		if fork.is_empty() or from.id != fork.from:
			if not from.shunned:
				var at := p - Vector2(door.dir) * 40.0
				_small(on, at, room.feeds, _clear(world, at) * (1.0 if from.lit else 0.5))
		elif fork.state == Forks.OPEN:
			_large(on, door, room, 1.0 if from.lit else 0.6, stage.time + i)
		elif fork.way != room.id:
			_lost(on, p - Vector2(door.dir) * 14.0, room.feeds[0], fork.state == Forks.WAITS, stage.time)


# It fades for whoever stands under it or its words, wherever on the screen it is drawn. Foes count too.
static func _clear(world: World, p: Vector2) -> float:
	var least := INF
	for hero in world.here:
		least = minf(least, Geometry2D.get_closest_point_to_segment(hero.pos + Vector2(0, -18), p + Vector2(0, -36), p + Vector2(0, 76)).distance_to(hero.pos + Vector2(0, -18)))
	for foe in world.foes:
		if foe.awake and foe.hp > 0:
			least = minf(least, 30.0 + Geometry2D.get_closest_point_to_segment(foe.pos, p + Vector2(0, -36), p + Vector2(0, 76)).distance_to(foe.pos))
	return clampf((least - 62.0) / 75.0, 0.06, 1.0)


static func _plate(on: CanvasItem, p: Vector2, r: float, tint: Color, a: float) -> void:
	on.draw_circle(p, r, Color(Art.INK, 0.9 * a))
	on.draw_arc(p, r, 0.0, TAU, 40, Color(tint, 0.9 * a), maxf(2.0, r * 0.09))


static func _small(on: CanvasItem, p: Vector2, feeds: Array[String], a: float) -> void:
	for i in feeds.size():
		var at := p + Vector2((i - (feeds.size() - 1) * 0.5) * 44.0, 0)
		var tint: Color = Feeds.COLORS[feeds[i]]
		Art.disc(on, at, 40.0, Color(tint, 0.3 * a))
		_plate(on, at, 18.0, tint, a)
		Glyphs.feed(on, feeds[i], at, 10.0, Color(tint, a))


# Pulled in from the edge of the screen, so that both signs of a fork are seen from the middle of the room.
static func _inside(on: Eyes, p: Vector2) -> Vector2:
	var view := on.get_canvas_transform()
	var size := on.get_viewport_rect().size
	var at := view * p
	if not Rect2(Vector2.ZERO, size).grow(700.0).has_point(at):
		return p
	return view.affine_inverse() * at.clamp(Vector2(90, 170), size - Vector2(90, 225))


static func _large(on: Eyes, door: Dictionary, room: Room, a: float, time: float) -> void:
	var tint: Color = Feeds.COLORS[room.feeds[0]]
	var beat := 0.5 + 0.5 * sin(time * 2.6)
	# along the wall the sign and the eyes stand side by side, in a side wall one above the other
	var flat: bool = door.dir.y != 0
	var at_door := Dungeon.gate(door) - Vector2(door.dir) * 30.0
	var middle := _inside(on, at_door)
	a *= _clear(on.stage.world, middle)
	if middle.distance_to(at_door) > 24.0:
		# a tooth that points to the door
		var way := middle.direction_to(at_door)
		var tip := middle + way * 96.0
		on.draw_colored_polygon(PackedVector2Array([tip, tip - way * 17.0 + way.orthogonal() * 13.0, tip - way * 17.0 - way.orthogonal() * 13.0]), Color(tint, (0.6 + 0.4 * beat) * a))
	var p := middle + (Vector2(-34, 0) if flat else Vector2(0, 26))
	Art.disc(on, middle, 170.0, Color(tint, (0.34 + 0.14 * beat) * a))
	_plate(on, p, 33.0 + 1.5 * beat, tint, a)
	Glyphs.feed(on, room.feeds[0], p, 19.0, Color(tint, a))
	Type.write(on, Feeds.NAMES[room.feeds[0]], p + Vector2(0, 58), 22, Color(tint.lerp(Color.WHITE, 0.25), a))
	Type.write(on, Feeds.HINTS[room.feeds[0]], p + Vector2(0, 80), 17, Color(Art.BONE, 0.85 * a))
	for foe in on.stage.world.foes:
		if foe.room == room.id and Eyes.TINTS.has(foe.kind):
			var at := middle + (Vector2(40, 0) if flat else Vector2(0, -42))
			on.draw_circle(at, 25.0, Color(Art.INK, 0.9 * a))
			Eyes.pair(on, at, foe, 0.1 if fmod(time, 3.3) < 0.12 else 1.0, a, 1.5)
			break


# The way not taken: its sign gone out behind the bars, or still trembling while it waits for somebody to come out.
static func _lost(on: CanvasItem, p: Vector2, feed: String, waits: bool, time: float) -> void:
	if waits:
		p += Vector2(sin(time * 47.0), cos(time * 39.0)) * 1.8
	var tint := Art.EMBER if waits else Color(0.42, 0.42, 0.45)
	var a := 0.6 + 0.4 * sin(time * 8.0) if waits else 0.6
	_plate(on, p, 24.0, tint, a)
	Glyphs.feed(on, feed, p, 13.0, Color(0.5, 0.5, 0.53, a))
	on.draw_line(p + Vector2(-17, 17), p + Vector2(17, -17), Color(tint, a), 3.0)
