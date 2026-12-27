class_name Ground
extends Node2D
# What lies flat on the floor: ash, scorch marks, the shadows of figures, warnings of blows, rings of cold, the stairs.

const MARKS := 48

var stage: Stage
# {pos, r, turn, color, heat}
var marks: Array[Dictionary] = []


func _init(owner_stage: Stage) -> void:
	stage = owner_stage
	material = Art.flat


func mark(p: Vector2, r: float, color: Color, heat := 0.0) -> void:
	marks.append({"pos": p, "r": r, "turn": randf() * TAU, "color": color, "heat": heat})
	if marks.size() > MARKS:
		marks.pop_front()


func _process(dt: float) -> void:
	for one in marks:
		one.heat = maxf(0.0, one.heat - dt * 0.7)
	queue_redraw()


func _draw() -> void:
	var world := stage.world
	if world == null:
		return
	for one in marks:
		draw_set_transform(one.pos, one.turn, Vector2.ONE * one.r / 32.0)
		draw_texture(Art.splat, Vector2(-32, -32), one.color)
		if one.heat > 0.0:
			draw_texture(Art.splat, Vector2(-32, -32), Hues.glow(Color(1.0, 0.42, 0.1, one.heat * 0.8)))
	draw_set_transform(Vector2.ZERO)
	_stairs(world)
	_gates(world)
	Rifts.under(self)
	_tasks(world)
	_coals(world)
	_shadows(world)
	Alarm.ring(self)
	for foe in world.foes:
		if foe.state == "lift":
			Alarm.foot(self, foe)
		_warning(foe, stage.place(foe.id, foe.pos))
	for ring in world.rings:
		var r: float = ring.r
		# from one side of the gap round to the other
		var wide: float = ring.get("wide", 0.0)
		var from: float = ring.get("gap", 0.0) + wide
		var to := from + TAU - 2.0 * wide
		draw_arc(ring.pos, r, from, to, 56, Color(Art.COLD, 0.22), 26.0)
		draw_arc(ring.pos, r, from, to, 56, Color(Art.COLD, 0.95), 5.0)
		draw_arc(ring.pos, r - 12.0, from, to, 56, Color(Art.COLD, 0.4), 2.0)
	_landing(world)
	_breath(world)
	Bonds.under(self)


# Where the coming gust will take the flame.
func _breath(world: World) -> void:
	var wind := Wind.phase(world)
	if wind < 0.0 or world.flame.nest or not world.flame.burning:
		return
	var way := Wind.way(world)
	var side := way.orthogonal() * 15.0
	for i in 4:
		var p := stage.flame_place() + way * (46.0 + 30.0 * i + 10.0 * fmod(stage.time * 3.0, 1.0))
		var tint := Color(Art.BONE, clampf(wind * 2.0 - i * 0.3, 0.0, 0.8))
		draw_polyline(PackedVector2Array([p - way * 13.0 - side, p, p - way * 13.0 + side]), tint, 4.0)


# Where a throw would land, drawn as a few thin strokes.
func _landing(world: World) -> void:
	var hero := stage.me()
	if not world.flame.in_hand(hero) or hero.down or not stage.aims or stage.lock >= 0:
		return
	var way := (stage.aim_at - hero.pos).limit_length(Flame.RANGE)
	if way.length() < 70.0:
		return
	var p := hero.pos + way
	var solid := world.dungeon.is_solid(p) or world.dungeon.soil_at(p) == Dungeon.WATER
	for i in 6:
		var a := stage.time * 0.5 + i * TAU / 6.0
		draw_arc(p, 26.0, a, a + 0.55, 6, Color(Art.COLD if solid else Art.EMBER, 0.55), 2.5)
	if not solid:
		Feasts.promise(self, stage, p)


# Each way down with the sign of where it leads, big enough to be read from the other end of the room.
func _stairs(world: World) -> void:
	if world.boss == null or not world.dungeon.rooms[world.boss.room].seen:
		return
	var open := world.stairs_open
	for i in world.dungeon.ways.size():
		var p := world.dungeon.ways[i]
		draw_rect(Rect2(p.x - 46, p.y - 34, 92, 68), Art.INK)
		for j in 5:
			var tint := Color(0.62, 0.40, 0.22) * (1.0 - j * 0.2) if open else Color(0.16, 0.17, 0.2)
			tint.a = 1.0
			if open:
				draw_rect(Rect2(p.x - 38 + j * 4, p.y + 20 - j * 12, 76 - j * 8, 8), tint)
			else:
				draw_line(p + Vector2(-34 + j * 17, -28), p + Vector2(-34 + j * 17, 28), tint, 5.0)
		draw_rect(Rect2(p.x - 46, p.y - 34, 92, 68), Art.BONE * (0.9 if open else 0.25), false, 2.5)
		if not open:
			continue
		Art.disc(self, p, 90.0 + 8.0 * sin(stage.time * 3.0), Color(1.0, 0.55, 0.2, 0.28))
		if world.leave_way == i:
			draw_arc(p, 62.0, -PI * 0.5, -PI * 0.5 + TAU * minf(1.0, world.leave_t / World.LEAVE_TIME), 48, Art.GOLD, 7.0)


# The names float over everything, so they are drawn by the figures' layer.
func signs(on: CanvasItem) -> void:
	var world := stage.world
	if not world.stairs_open:
		return
	for i in world.ways.size():
		var p := world.dungeon.ways[i] + Vector2(0, -62)
		var near := stage.me().pos.distance_to(world.dungeon.ways[i]) < 190.0
		Art.disc(on, p, 62.0, Color(0.02, 0.015, 0.02, 0.9))
		on.draw_circle(p, 25.0, Art.INK)
		on.draw_arc(p, 25.0, 0.0, TAU, 32, Art.GOLD if near else Art.EMBER, 3.0)
		Glyphs.place(on, world.ways[i], p, 15.0, Art.GOLD if near else Art.BONE)
		Type.write(on, Place.NAMES[world.ways[i]], p + Vector2(0, -38), 21, Art.GOLD if near else Art.BONE)
		if near:
			Type.write(on, Place.LAWS[world.ways[i]], p + Vector2(0, -66), 16, Art.EMBER)


# Side doors: what is behind them, what they cost, and how far the seal has melted.
func _gates(world: World) -> void:
	for door in world.dungeon.doors:
		if not door.toll or door.open or not world.dungeon.rooms[door.a].seen:
			continue
		var p := Dungeon.gate(door) - Vector2(door.dir) * 46.0
		var ready: bool = world.dungeon.rooms[door.a].lit
		var tint := Art.EMBER if ready else Art.DIM * 0.7
		tint.a = 1.0
		draw_circle(p, 27.0, Color(Art.INK, 0.92))
		draw_arc(p, 27.0, 0.0, TAU, 36, Color(tint, 0.8), 2.5)
		if door.warm > 0.0:
			draw_arc(p, 27.0, -PI * 0.5, -PI * 0.5 + TAU * door.warm, 36, Art.GOLD, 6.0)
		Glyphs.prize(self, world.dungeon.rooms[door.b].prize, p, 14.0, Art.GOLD if ready else Art.DIM)


func _tasks(world: World) -> void:
	for room in world.dungeon.rooms:
		if room.lit or not room.seen:
			continue
		if room.task == Tasks.VIGIL:
			# a wide ring that fills while the flame lies in the bowl
			draw_arc(room.brazier, 58.0, 0.0, TAU, 56, Color(Art.EMBER, 0.28), 9.0)
			draw_arc(room.brazier, 58.0, -PI * 0.5, -PI * 0.5 + TAU * room.kindle, 56, Art.EMBER, 9.0)
			for i in 12:
				var way := Vector2.from_angle(-PI * 0.5 + i * TAU / 12.0)
				draw_line(room.brazier + way * 50.0, room.brazier + way * 66.0, Art.INK, 3.0)
		elif room.kindle > 0.0 and room.task != Tasks.RIFT:
			draw_arc(room.brazier, 40.0, -PI * 0.5, -PI * 0.5 + TAU * room.kindle, 40, Art.EMBER, 5.0)
			draw_arc(room.brazier, 40.0, 0.0, TAU, 40, Color(Art.EMBER, 0.2), 2.0)
		if Tasks.guarded(world, room):
			# what keeps the bowl cold
			for foe in world.foes:
				if foe.kind == "warden" and foe.room == room.id and foe.hp > 0:
					draw_line(room.brazier, stage.place(foe.id, foe.pos), Color(Art.COLD, 0.10 + 0.04 * sin(stage.time * 3.0)), 5.0)
			for i in 6:
				draw_arc(room.brazier, 34.0, i * TAU / 6.0 + stage.time * 0.2, (i + 0.6) * TAU / 6.0 + stage.time * 0.2, 6, Color(Art.COLD, 0.55), 3.0)
	for candle in world.candles:
		var room: Room = world.dungeon.rooms[candle.room]
		if room.lit or not room.seen:
			continue
		var full := Tasks.BELL_CANDLE_LIFE if room.kind == "boss" else Tasks.CANDLE_LIFE
		draw_arc(candle.pos, 27.0, 0.0, TAU, 36, Color(Art.EMBER if candle.left > 0.0 else Art.COLD, 0.35), 2.0)
		if candle.left > 0.0:
			Art.disc(self, candle.pos, 96.0, Color(1.0, 0.45, 0.13, 0.3))
			draw_arc(candle.pos, 27.0, -PI * 0.5, -PI * 0.5 + TAU * minf(1.0, candle.left / full), 36, Art.GOLD if candle.left > 4.0 or fmod(stage.time, 0.3) < 0.18 else Art.RUST, 5.0)


func _coals(world: World) -> void:
	for coal in world.coals:
		if coal.has("pitch"):
			Feasts.pitch(self, coal, stage.time)
			continue
		var part: float = coal.left / coal.full
		Art.disc(self, coal.pos, coal.reach * (0.6 + 0.2 * part), Color(1.0, 0.42, 0.1, 0.5 * minf(1.0, part * 2.0)))
		if coal.burn:
			Art.fire(self, coal.pos + Vector2(0, 5), maxf(6.0, 24.0 * minf(1.0, part * 2.0)), stage.time + coal.pos.x)
		else:
			draw_circle(coal.pos, 5.0, Art.GOLD)


# Long shadows, away from the flame, as in a cut print.
func _shadows(world: World) -> void:
	var flame := stage.flame_place()
	var reach := world.flame.radius()
	for foe in world.foes:
		if foe.kind != "shade" and foe.kind != "dusk" or foe.lit:
			_shadow(stage.place(foe.id, foe.pos), foe.radius * (0.9 if foe.kind != "snuffer" else 0.5), flame, reach, foe.lit)
	for hero in world.here:
		_shadow(stage.place(-1 - hero.id, hero.pos), 11.0, flame, reach, world.flame.holder != hero.id or world.flame.state != Flame.HELD)


func _shadow(p: Vector2, wide: float, flame: Vector2, reach: float, long: bool) -> void:
	draw_set_transform(p, 0.0, Vector2(1.0, 0.5))
	draw_circle(Vector2.ZERO, wide * 1.25, Color(0, 0, 0, 0.5))
	draw_set_transform(Vector2.ZERO)
	var gap := p.distance_to(flame)
	if not long or gap > reach or gap < 12.0:
		return
	var way := flame.direction_to(p)
	var side := way.orthogonal() * wide
	var tall := minf(40.0 + gap * 0.9, reach - gap + 30.0)
	var dark := Color(0.01, 0.005, 0.01, 0.8 * (1.0 - 0.6 * gap / reach))
	draw_polygon(PackedVector2Array([p - side, p + side, p + side * 1.7 + way * tall, p - side * 1.7 + way * tall]),
		PackedColorArray([dark, dark, Color(dark, 0.0), Color(dark, 0.0)]))


func _warning(foe: Foe, p: Vector2) -> void:
	var tint := Art.RUST.lerp(Color(1.0, 0.45, 0.25), 0.5 + 0.5 * sin(stage.time * 26.0))
	match foe.kind:
		"husk":
			if foe.state == "windup":
				_wedge(p, 72.0, foe.strike, 0.95, foe.t / (foe as Husk).windup(stage.world), tint)
		"shade":
			if foe.state == "windup":
				_lane(p, foe.strike, 375.0, 13.0, foe.t / 0.52, tint)
		"warden":
			if foe.state == "windup":
				_circle(foe.get("spot"), Warden.REACH, foe.t / 0.8, tint)
		"dusk":
			if foe.state == "windup":
				_lane(p, foe.strike, 420.0, 22.0, foe.t / 0.7, tint)
			elif foe.state == "swap":
				_circle(p, 46.0, foe.t / Twin.SWAP_TIME, Art.COLD)
		"glare":
			if foe.state == "windup":
				_circle(foe.get("spot"), Twin.REACH, foe.t / 0.9, tint)
			elif foe.state == "swap":
				_circle(p, 46.0, foe.t / Twin.SWAP_TIME, Art.COLD)
		"daw":
			# the way it will come down
			if foe.state == "cry" and stage.world.flame.state == Flame.LYING:
				var to := stage.flame_place()
				_lane(p, (to - p).angle(), p.distance_to(to), 9.0, foe.t / Daw.CRY, Birds.EYE)
				draw_arc(to, 26.0, 0.0, TAU, 28, Color(Birds.EYE, 0.8), 3.0)
		"bell":
			_bell(foe as Bell, p, tint)
		"drinker":
			if foe.state == "windup":
				_wedge(p, 152.0, foe.strike, 1.25, foe.t / 0.68, tint)
			elif foe.state == "aim":
				_lane(p, foe.strike, 440.0, 34.0, foe.t / 0.75, tint)
			elif foe.state == "gather":
				_circle(p, 58.0, foe.t / 0.85, Art.COLD)


func _bell(bell: Bell, p: Vector2, tint: Color) -> void:
	match bell.state:
		"slam":
			_circle(p, Bell.REACH, bell.t / 0.9, tint)
		"toll":
			_circle(p, 60.0, bell.t / 0.8, Art.COLD)
			# the way through the next ring
			for flip: float in [-1.0, 1.0]:
				var way := Vector2.from_angle(bell.gap + Bell.GAP * flip)
				draw_polyline_colors(PackedVector2Array([p + way * 50.0, p + way * 330.0]), PackedColorArray([Color(Art.COLD, 0.9), Color(Art.COLD, 0.0)]), 3.0)
		"snuff":
			_lane(p, (bell.spot - p).angle(), p.distance_to(bell.spot), 14.0, bell.t / Bell.SNUFF_TIME, Art.COLD)
			_circle(bell.spot, 34.0, bell.t / Bell.SNUFF_TIME, Art.COLD)


func _wedge(p: Vector2, r: float, angle: float, half: float, part: float, tint: Color) -> void:
	for step: Array in [[1.0, 0.16], [clampf(part, 0.05, 1.0), 0.3]]:
		var points := PackedVector2Array([p])
		for i in 13:
			points.append(p + Vector2.from_angle(angle + lerpf(-half, half, i / 12.0)) * r * step[0])
		draw_colored_polygon(points, Color(tint, step[1]))
	draw_arc(p, r, angle - half, angle + half, 20, Color(tint, 0.95), 3.0)


func _lane(p: Vector2, angle: float, length: float, wide: float, part: float, tint: Color) -> void:
	var way := Vector2.from_angle(angle)
	var side := way.orthogonal() * wide
	var none := Color(tint, 0.0)
	var some := Color(tint, 0.4)
	for far: float in [length, length * clampf(part, 0.05, 1.0)]:
		draw_polygon(PackedVector2Array([p - side, p + side, p + side + way * far, p - side + way * far]), PackedColorArray([some, some, none, none]))
	for flip: float in [-1.0, 1.0]:
		draw_polyline_colors(PackedVector2Array([p + side * flip, p + side * flip + way * length]), PackedColorArray([Color(tint, 0.95), none]), 2.5)


func _circle(p: Vector2, r: float, part: float, tint: Color) -> void:
	draw_circle(p, r, Color(tint, 0.13))
	draw_circle(p, r * clampf(part, 0.0, 1.0), Color(tint, 0.24))
	draw_arc(p, r, 0.0, TAU, 44, Color(tint, 0.95), 3.0)
