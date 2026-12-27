class_name Actors
extends Node2D
# Everything that stands upright, drawn from the back of the room to the front.

var stage: Stage
var looks := {}
var _list: Array[Dictionary] = []


func _init(owner_stage: Stage) -> void:
	stage = owner_stage
	material = Art.flat


func look(id: int) -> Look:
	if not looks.has(id):
		looks[id] = Look.new()
	return looks[id]


func advance(dt: float) -> void:
	var world := stage.world
	var middle := stage.camera.position
	_list.clear()
	for foe in world.foes:
		var p := stage.place(foe.id, foe.pos)
		look(foe.id).follow(stage, p, foe.lit, dt)
		_list.append({"y": p.y, "p": p, "foe": foe})
	for hero in world.here:
		var p := stage.place(-1 - hero.id, hero.pos)
		look(-1 - hero.id).follow(stage, p, world.is_lit(hero.pos), dt)
		look(-1 - hero.id).heat = _heat(world, hero)
		_list.append({"y": p.y, "p": p, "hero": hero})
	var around := Rect2(middle - Vector2(700, 460), Vector2(1400, 920))
	for i in world.dungeon.pillars.size():
		var p := world.dungeon.pillars[i]
		if around.has_point(p) and _known(p):
			look(100000 + i).follow(stage, p, _shines_on(p), dt)
			_list.append({"y": p.y, "p": p, "pillar": i})
	for room in world.dungeon.rooms:
		if around.has_point(room.brazier) and room.seen:
			look(200000 + room.id).follow(stage, room.brazier, room.lit or _shines_on(room.brazier), dt)
			_list.append({"y": room.brazier.y, "p": room.brazier, "room": room})
	for i in world.candles.size():
		var candle := world.candles[i]
		if around.has_point(candle.pos) and world.dungeon.rooms[candle.room].seen:
			look(300000 + i).follow(stage, candle.pos, candle.left > 0.0 or _shines_on(candle.pos), dt)
			_list.append({"y": candle.pos.y, "p": candle.pos, "candle": i})
	for gift in world.gifts:
		_list.append({"y": gift.pos.y, "p": gift.pos, "gift": gift})
	for dish in world.dishes:
		_list.append({"y": dish.pos.y, "p": dish.pos, "dish": dish})
	if world.flame.state == Flame.LYING:
		_list.append({"y": world.flame.pos.y - (2.0 if world.flame.z < 5.0 else -3.0), "p": world.flame.pos, "flame": true})
	_list.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return a.y < b.y)
	queue_redraw()


# What a loose flame does to a blade in two hands: 1 warm while it still stands, down to -1 when it is nearly gone.
func _heat(world: World, hero: Hero) -> float:
	if not Loose.open(world):
		return 0.0
	return -Loose.chill(world, hero) if world.flame.loose > Loose.ALONE else minf(1.0, 1.0 - 0.5 * world.flame.loose / Loose.ALONE)


func _known(p: Vector2) -> bool:
	var room := stage.world.dungeon.room_at(p)
	return room != null and room.seen


# A pillar stands in its own shadow, so ask about the side that faces the flame.
func _shines_on(p: Vector2) -> bool:
	return stage.world.is_lit(p + p.direction_to(stage.world.flame.pos) * 22.0)


func _draw() -> void:
	var world := stage.world
	if world == null:
		return
	var time := world.time
	for one in _list:
		var p: Vector2 = one.p
		if one.has("foe"):
			var foe: Foe = one.foe
			if stage.cam_near(p):
				Figures.foe(self, p, foe, look(foe.id), time if foe.state != "frozen" else float(foe.id))
				Feasts.ice(self, p, foe, stage.time)
				if foe.state == "drink" and foe.kind == "drinker":
					_stream(stage.flame_place(), p + Vector2(0, -90))
		elif one.has("hero"):
			var hero: Hero = one.hero
			if hero.id != stage.my_id:
				_glow(p, hero, look(-1 - hero.id).level)
			Figures.hero(self, p, hero, look(-1 - hero.id), time)
			Figures.swoosh(self, p + Vector2(0, -12), hero, look(-1 - hero.id).heat)
		elif one.has("pillar"):
			_pillar(p, look(100000 + one.pillar))
		elif one.has("room"):
			_brazier(p, one.room, look(200000 + one.room.id))
		elif one.has("candle"):
			var candle := world.candles[one.candle]
			var boss: bool = world.dungeon.rooms[candle.room].kind == "boss"
			Bosses.candle(self, p, candle.left, Tasks.BELL_CANDLE_LIFE if boss else Tasks.CANDLE_LIFE, look(300000 + one.candle), time)
		elif one.has("gift"):
			_gift(p, one.gift)
		elif one.has("dish"):
			Feasts.dish(self, p, one.dish.feed, Larder.near(stage).get("id", -1) == one.dish.id, stage.time)
		else:
			stage.lamp.draw_flame(self)
	stage.ground.signs(self)
	Bonds.over(self)


# A friend can always be found, also far from any light.
func _glow(p: Vector2, hero: Hero, level: float) -> void:
	var tint: Color = Figures.SCARVES[hero.id % 4][1]
	Art.disc(self, p + Vector2(0, -6 if hero.down else -24), 54.0, Color(tint, lerpf(0.42, 0.14, level)))


func _pillar(p: Vector2, how: Look) -> void:
	var rim := how.rim()
	var body := how.body(Color(0.36, 0.25, 0.18))
	var foot := PackedVector2Array([p + Vector2(-20, 4), p + Vector2(-12, 11), p + Vector2(12, 11), p + Vector2(20, 4), p + Vector2(17, -8), p + Vector2(-17, -8)])
	Art.cut(self, foot, body, rim, how.side)
	var shaft := PackedVector2Array([p + Vector2(-13, 4), p + Vector2(13, 4), p + Vector2(12, -64), p + Vector2(-12, -64)])
	Art.cut(self, shaft, body, rim, how.side * 1.4)
	# carved strokes on the bright side
	var flip := signf(how.side.x) if absf(how.side.x) > 0.5 else 0.0
	for i in 7:
		var y := -4.0 - i * 9.0
		var x := 11.0 * flip
		draw_line(p + Vector2(x, y), p + Vector2(x - (13.0 - (i % 3) * 3.0) * (flip if flip != 0.0 else 1.0), y - 3.0), Color(rim, how.level * 0.85), 2.0)
	var cap := PackedVector2Array([p + Vector2(-19, -62), p + Vector2(19, -62), p + Vector2(21, -73), p + Vector2(12, -80), p + Vector2(-12, -80), p + Vector2(-21, -73)])
	Art.cut(self, cap, body, rim, how.side)


func _brazier(p: Vector2, room: Room, how: Look) -> void:
	var rim := how.rim()
	var body := how.body(Color(0.34, 0.2, 0.13))
	var foot := PackedVector2Array([p + Vector2(-13, 8), p + Vector2(13, 8), p + Vector2(6, -10), p + Vector2(-6, -10)])
	var bowl := PackedVector2Array([p + Vector2(-22, -20), p + Vector2(22, -20), p + Vector2(14, -7), p + Vector2(-14, -7)])
	Art.cut(self, foot, body, rim, how.side)
	Art.cut(self, bowl, body, rim, how.side)
	draw_line(p + Vector2(-22, -20), p + Vector2(22, -20), rim, 3.0)
	if room.lit:
		Art.disc(self, p + Vector2(0, -38), 80.0 + 5.0 * sin(stage.time * 7.0), Color(1.0, 0.45, 0.12, 0.33))
		Art.fire(self, p + Vector2(0, -20), 46.0, stage.time)
	elif room.kindle > 0.0:
		Art.fire(self, p + Vector2(0, -19), 10.0 + 22.0 * room.kindle, stage.time)
	else:
		for i in 4:
			draw_line(p + Vector2(-15 + i * 9, -21), p + Vector2(-9 + i * 8, -26), Art.INK, 4.0)
		draw_line(p + Vector2(-14, -22), p + Vector2(12, -26), rim * 0.8, 1.5)


func _gift(p: Vector2, gift: Dictionary) -> void:
	var closest := stage.world.gift_near(stage.me())
	var near: bool = closest >= 0 and stage.world.gifts[closest].id == gift.id
	var base := PackedVector2Array([p + Vector2(-17, 7), p + Vector2(17, 7), p + Vector2(13, -12), p + Vector2(-13, -12)])
	Art.cut(self, base, Color(0.12, 0.08, 0.07), Color(1.0, 0.68, 0.36), Vector2(0, -2.5))
	var at := p + Vector2(0, -38 + sin(stage.time * 2.6 + gift.id) * 4.0)
	Art.disc(self, at, 44.0 if near else 30.0, Color(1.0, 0.5, 0.18, 0.55 if near else 0.3))
	draw_circle(at, 17.0, Art.INK)
	draw_arc(at, 17.0, 0.0, TAU, 28, Art.GOLD if near else Art.EMBER, 2.5)
	Glyphs.relic(self, gift.relic, at, 11.0, Art.GOLD if near else Art.BONE)


# Fire being drawn out of the flame into the drinker's mouth.
func _stream(from: Vector2, to: Vector2) -> void:
	var points := PackedVector2Array()
	for i in 13:
		var u := i / 12.0
		points.append(from.lerp(to, u) + Vector2(sin(stage.time * 14.0 - u * 9.0) * 8.0 * sin(u * PI), -30.0 * sin(u * PI)))
	draw_polyline(points, Color(1.0, 0.36, 0.08, 0.4), 15.0)
	draw_polyline(points, Color(1.0, 0.72, 0.3, 0.95), 5.0)
