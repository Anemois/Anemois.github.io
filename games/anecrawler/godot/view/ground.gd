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
			draw_texture(Art.splat, Vector2(-32, -32), Color(1.0, 0.42, 0.1, one.heat * 0.8))
	draw_set_transform(Vector2.ZERO)
	_stairs(world)
	_shadows(world)
	for foe in world.foes:
		_warning(foe, stage.place(foe.id, foe.pos))
	for ring in world.rings:
		var r: float = ring.r
		draw_arc(ring.pos, r, 0.0, TAU, 56, Color(Art.COLD, 0.22), 26.0)
		draw_arc(ring.pos, r, 0.0, TAU, 56, Color(Art.COLD, 0.95), 5.0)
		draw_arc(ring.pos, r - 12.0, 0.0, TAU, 56, Color(Art.COLD, 0.4), 2.0)
	for room in world.dungeon.rooms:
		if not room.lit and room.kindle > 0.0:
			draw_arc(room.brazier, 40.0, -PI * 0.5, -PI * 0.5 + TAU * room.kindle, 40, Art.EMBER, 5.0)
			draw_arc(room.brazier, 40.0, 0.0, TAU, 40, Color(Art.EMBER, 0.2), 2.0)
	_landing(world)
	for hero in world.heroes:
		if hero.down:
			draw_arc(hero.pos, 34.0, -PI * 0.5, -PI * 0.5 + TAU * hero.rise, 32, Art.GOLD, 5.0)
			draw_arc(hero.pos, 34.0, 0.0, TAU, 32, Color(Art.RUST, 0.5), 2.0)


# Where a throw would land, drawn as a few thin strokes.
func _landing(world: World) -> void:
	var hero := stage.me()
	if not world.flame.in_hand(hero) or hero.down or not stage.aims:
		return
	var way := (stage.aim_at - hero.pos).limit_length(Flame.RANGE)
	if way.length() < 70.0:
		return
	var p := hero.pos + way
	var solid := world.dungeon.is_solid(p)
	for i in 6:
		var a := stage.time * 0.5 + i * TAU / 6.0
		draw_arc(p, 26.0, a, a + 0.55, 6, Color(Art.COLD if solid else Art.EMBER, 0.55), 2.5)


func _stairs(world: World) -> void:
	var p := world.dungeon.stairs
	if not world.dungeon.rooms[world.boss.room if world.boss != null else 0].seen:
		return
	var open := world.stairs_open
	draw_rect(Rect2(p.x - 46, p.y - 34, 92, 68), Art.INK)
	for i in 5:
		var tint := Color(0.62, 0.40, 0.22) * (1.0 - i * 0.2) if open else Color(0.16, 0.17, 0.2)
		tint.a = 1.0
		if open:
			draw_rect(Rect2(p.x - 38 + i * 4, p.y + 20 - i * 12, 76 - i * 8, 8), tint)
		else:
			draw_line(p + Vector2(-34 + i * 17, -28), p + Vector2(-34 + i * 17, 28), tint, 5.0)
	draw_rect(Rect2(p.x - 46, p.y - 34, 92, 68), Art.BONE * (0.9 if open else 0.25), false, 2.5)
	if open:
		Art.disc(self, p, 90.0 + 8.0 * sin(stage.time * 3.0), Color(1.0, 0.55, 0.2, 0.28))


# Long shadows, away from the flame, as in a cut print.
func _shadows(world: World) -> void:
	var flame := stage.flame_place()
	var reach := world.flame.radius()
	for foe in world.foes:
		if foe.kind != "shade" or foe.lit:
			_shadow(stage.place(foe.id, foe.pos), foe.radius * (0.9 if foe.kind != "snuffer" else 0.5), flame, reach, foe.lit)
	for hero in world.heroes:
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
				_wedge(p, 72.0, foe.strike, 0.95, foe.t / (0.52 if foe.lit else 0.38), tint)
		"shade":
			if foe.state == "windup":
				_lane(p, foe.strike, 375.0, 13.0, foe.t / 0.52, tint)
		"warden":
			if foe.state == "windup":
				_circle(foe.get("spot"), Warden.REACH, foe.t / 0.8, tint)
		"drinker":
			if foe.state == "windup":
				_wedge(p, 152.0, foe.strike, 1.25, foe.t / 0.68, tint)
			elif foe.state == "aim":
				_lane(p, foe.strike, 440.0, 34.0, foe.t / 0.75, tint)
			elif foe.state == "gather":
				_circle(p, 58.0, foe.t / 0.85, Art.COLD)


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
