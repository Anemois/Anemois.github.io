class_name Hud
extends Control
# Life, flame, depth, relics, the boss, and one line of help.

var stage: Stage
var party: Party
var tips := Tips.new()
# a menu lies over it
var covered := false
var banner := ""
var banner_t := 0.0
# a second line under it: the law of a floor, or what a relic does
var under := ""
# something about friends or the line, in a quieter voice than a banner
var note := ""
var note_t := 0.0
var _hp := 0.0
var _boss := 0.0
var _hurt := 0.0
# the wick as it was before it last changed, and how long ago
var _wick := Flame.FULL
var _wick_was := Flame.FULL
var _wick_t := 9.0
# 0 to 1: the flame does not burn down now
var _rest := 0.0


func _init(shown: Stage) -> void:
	stage = shown
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func announce(text: String, more := "", seconds := 2.8) -> void:
	banner = text
	under = more
	banner_t = seconds


# The name of the floor and its law.
func arrive() -> void:
	announce(Place.NAMES[stage.world.place], Place.LAWS[stage.world.place], 4.2)


func say(text: String) -> void:
	note = text
	note_t = 4.0


func hear(e: Dictionary) -> void:
	tips.hear(e, stage.world, stage.my_id)
	if e.name == "relic" and e.id == stage.my_id:
		announce(Relics.NAMES[e.relic])
	elif e.name == "fed":
		announce(e.to, Feeds.NAMES[e.feed] + (" drives out " + Feeds.NAMES[e.out] if e.out != "" else " burns in the flame"), 3.4)
	elif e.name == "heart":
		announce("Old Blood", "One more life")
	elif e.name == "oil":
		announce("Deep Oil", "The flame burns half as fast on this floor")
	elif e.name == "joined" and e.id != stage.my_id:
		say("A friend has come down to you")
	elif e.name == "left" and party.shared():
		say("One of you is gone")
	elif e.name == "left" and party.host != null:
		say("Your friend is gone")
	elif e.name == "saved":
		if e.id == stage.my_id:
			announce("On your feet", "Your friend threw you the flame", 3.2)
		elif e.by == stage.my_id:
			announce("Caught", "They stand again.  Now you are in the dark", 3.2)
		else:
			announce("Caught", "Thrown to the fallen, and they stand", 3.2)
	elif e.name == "regrow" and e.why == "pass":
		say("Fresh hands.  The wick grows back")
	elif e.name == "lifted":
		say("Your friend lifted you up" if e.id == stage.my_id else "They stand again")
	elif e.name == "frost" and not e.has("bite"):
		say("The cold took one of your lives, for good" if e.id == stage.my_id else "The cold took a life from your friend, for good")
	elif e.name == "hurt" and e.id == stage.my_id:
		_hurt = 1.0


func advance(dt: float) -> void:
	var half := stage.get_viewport_rect().size * 0.5 / stage.camera.zoom - Vector2(20, 20)
	tips.view = Rect2(stage.camera.position - half, half * 2.0)
	tips.advance(stage.world, stage.me(), dt)
	banner_t = maxf(0.0, banner_t - dt)
	note_t = maxf(0.0, note_t - dt)
	if party != null and party.trouble() != "":
		note = party.trouble()
		note_t = 0.5
	_hurt = maxf(0.0, _hurt - dt * 2.0)
	_wick_t += dt
	if stage.world.flame.wick != _wick:
		_wick_was = _wick if _wick_t > 0.8 or signf(stage.world.flame.wick - _wick) != signf(_wick - _wick_was) else _wick_was
		_wick = stage.world.flame.wick
		_wick_t = 0.0
	_hp = lerpf(_hp, stage.me().hp, minf(1.0, dt * 8.0))
	if stage.world.boss != null:
		_boss = lerpf(_boss, float(stage.world.boss.hp) / stage.world.boss.max_hp, minf(1.0, dt * 6.0))
	queue_redraw()


func _draw() -> void:
	if stage.world == null:
		return
	var world := stage.world
	var hero := stage.me()
	if _hurt > 0.0:
		draw_texture_rect(Art.glow, Rect2(-size * 0.6, size * 2.2), false, Color(0.7, 0.1, 0.03, _hurt * 0.25))
	_life(hero)
	_fuel(world)
	Larder.sockets(self, hero)
	Type.write(self, "%s   %s" % [Type.roman(world.depth), Place.NAMES[world.place]], Vector2(size.x - 36, 50), 23, Art.BONE, 1.0)
	_track(world)
	for i in hero.relics.size():
		var p := Vector2(58 + i * 54, 142)
		draw_circle(p, 21.0, Color(Art.INK, 0.9))
		draw_arc(p, 21.0, 0.0, TAU, 28, Color(Art.EMBER, 0.8), 2.0)
		Glyphs.relic(self, hero.relics[i], p, 13.0, Art.BONE)
	_friends(world, 190.0 if hero.relics.size() > 0 else 136.0)
	_boss_bar(world)
	Eyes.edge(self)
	_find_flame(world)
	if party != null and party.host != null and world.here.size() < 4 and not covered:
		Type.write(self, "Friends join with", Vector2(size.x - 36, 126), 20, Art.DIM, 1.0)
		Type.write(self, party.code, Vector2(size.x - 27, 162), 34, Art.GOLD, 1.0, Type.wide)
	var gift := world.gift_near(hero)
	if gift >= 0:
		var relic: String = world.gifts[gift].relic
		_plate(Vector2(size.x * 0.5, size.y - 84), Vector2(940, 134))
		Type.write(self, Relics.NAMES[relic], Vector2(size.x * 0.5, size.y - 108), 32, Art.GOLD)
		Type.write(self, Relics.TEXT[relic] if not hero.relics.has(relic) else "You have it already:  one more life instead", Vector2(size.x * 0.5, size.y - 72), 22, Art.BONE)
		Type.write(self, "E  take it, and leave the others" if world.here.size() == 1 else "E  take it.  One for each of you", Vector2(size.x * 0.5, size.y - 38), 20, Art.EMBER)
	elif not Larder.near(stage).is_empty():
		Larder.plate(self, Larder.near(stage))
	elif not covered and tips.text != "" and tips.alpha > 0.0:
		var wide := Type.bold.get_string_size(tips.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 25).x
		_plate(Vector2(size.x * 0.5, size.y - 69), Vector2(wide + 130.0, 58), tips.alpha)
		Type.write(self, tips.text, Vector2(size.x * 0.5, size.y - 60), 25, Color(Art.BONE, tips.alpha))
	if banner_t > 0.0 and not covered:
		var a := minf(1.0, banner_t)
		Type.write(self, banner.to_upper(), Vector2(size.x * 0.5, size.y * 0.27), 50, Color(Art.BONE, a), 0.5, Type.wide)
		if under != "":
			Type.write(self, under, Vector2(size.x * 0.5, size.y * 0.27 + 38), 26, Color(Art.EMBER, a))
	if note_t > 0.0 and not covered:
		Type.write(self, note, Vector2(size.x * 0.5, size.y * (0.4 if banner_t > 0.0 else 0.335)), 26, Color(Art.EMBER, minf(1.0, note_t * 2.0)))
	if stage.aims:
		_cross(hero)


# The run as a line: a mark for each floor, and on this one a dot for each room up to the boss.
func _track(world: World) -> void:
	var y := 78.0
	var x := size.x - 44.0
	for depth in range(World.LAST_DEPTH, 0, -1):
		var now := depth == world.depth
		var tint := Art.GOLD if now else (Art.BONE if depth < world.depth else Art.DIM * 0.75)
		tint.a = 1.0
		Glyphs.boss(self, world.bosses_of[depth - 1], Vector2(x, y), 10.0, tint)
		x -= 24.0
		if now:
			for i in range(world.dungeon.rooms.size() - 1, -1, -1):
				var room := world.dungeon.rooms[i]
				if room.kind == "side" or room.kind == "boss" or room.twin >= 0 and room.twin < room.id:
					continue
				if room.twin >= 0:
					# a fork: both rooms above each other, and the way not taken goes out
					for one: Room in [room, world.dungeon.rooms[room.twin]]:
						var at := Vector2(x, y + (-7.0 if one == room else 7.0))
						if one.lit:
							draw_circle(at, 4.0, Art.EMBER)
						else:
							draw_arc(at, 3.5, 0.0, TAU, 12, Color(Art.DIM, 0.25 if one.shunned else 1.0), 1.5)
					x -= 14.0
					continue
				if room.lit:
					draw_circle(Vector2(x, y), 4.0, Art.EMBER)
				else:
					draw_arc(Vector2(x, y), 3.5, 0.0, TAU, 12, Art.DIM, 1.5)
				x -= 14.0
			x -= 6.0
		else:
			draw_line(Vector2(x + 7, y), Vector2(x - 1, y), Art.DIM, 1.5)
			x -= 14.0


# A dark band that fades out to both sides, so that text reads on any floor.
func _plate(p: Vector2, area: Vector2, alpha := 1.0) -> void:
	var dark := Color(0.02, 0.015, 0.02, 0.78 * alpha)
	var none := Color(dark, 0.0)
	for flip: float in [-1.0, 1.0]:
		var x := area.x * 0.5 * flip
		var y := area.y * 0.5
		draw_polygon(PackedVector2Array([p + Vector2(0, -y), p + Vector2(x * 0.7, -y), p + Vector2(x, -y), p + Vector2(x, y), p + Vector2(x * 0.7, y), p + Vector2(0, y)]),
			PackedColorArray([dark, dark, none, none, dark, dark]))


# The pointer: four strokes that open while the blade is out.
func _cross(hero: Hero) -> void:
	var p := get_local_mouse_position()
	var gap := 6.0 + (7.0 if hero.swing > 0 else 0.0)
	for i in 4:
		var way := Vector2.from_angle(PI * 0.25 + i * PI * 0.5)
		draw_line(p + way * gap, p + way * (gap + 10.0), Art.INK, 6.0)
		draw_line(p + way * (gap + 1.0), p + way * (gap + 9.0), Art.BONE, 2.5)


func _life(hero: Hero) -> void:
	for i in hero.max_hp:
		var p := Vector2(48 + i * 31, 92)
		var shape := PackedVector2Array([p + Vector2(0, -15), p + Vector2(10, -2), p + Vector2(4, 14), p + Vector2(-6, 13), p + Vector2(-10, -3)])
		var full := i < hero.hp
		draw_colored_polygon(Transform2D(0.0, Vector2(0, 2)) * shape, Art.INK)
		draw_colored_polygon(shape, Art.RUST.lerp(Color(1.0, 0.45, 0.2), 0.4) if full else Color(0.13, 0.11, 0.11))
		if not full and i < _hp:
			draw_colored_polygon(shape, Color(1, 1, 1, clampf(_hp - i, 0.0, 1.0)))
		shape.append(shape[0])
		draw_polyline(shape, Art.BONE if full else Art.DIM * 0.6, 2.0)


# Each friend in the colour of their scarf: their life, and an arrow at the edge when they are out of sight.
func _friends(world: World, y: float) -> void:
	for hero in world.here:
		if hero.id == stage.my_id:
			continue
		var tint: Color = Figures.SCARVES[hero.id % 4][1]
		var p := Vector2(44, y)
		y += 30.0
		draw_circle(p, 10.0, Art.INK)
		draw_circle(p, 7.5 if not hero.down else 4.0, tint)
		if hero.down:
			Bonds.ring(self, p, 11.0, 1.0 - hero.chill, tint, 4.0)
			Type.write(self, "fallen" if hero.rise <= 0.0 else "stands up", p + Vector2(24, 7), 20, tint, 0.0)
			y += 6.0
		else:
			for i in hero.max_hp:
				var spot := Rect2(p.x + 20 + i * 15, p.y - 8, 10, 16)
				draw_rect(spot.grow(2.0), Art.INK)
				draw_rect(spot, tint if i < hero.hp else Color(0.16, 0.14, 0.14))
		if world.flame.holder == hero.id and world.flame.state in [Flame.HELD, Flame.ORBIT]:
			Art.fire(self, p + Vector2(36 + (hero.max_hp * 15 if not hero.down else 90), 9), 15.0, stage.time)
		var at := stage.get_viewport_transform() * stage.place(-1 - hero.id, hero.pos)
		if not Rect2(Vector2.ZERO, size).grow(-10.0).has_point(at):
			# beside the sign of the flame, when they carry it
			_point_to(at, _edge(at) + Vector2(0, 46.0 if world.flame.holder == hero.id else 0.0), tint, hero)


# Where the screen ends on the way to something, clear of the signs in the upper corners.
func _edge(at: Vector2) -> Vector2:
	var p := at.clamp(Vector2(60, 110), size - Vector2(60, 150))
	if p.y < 230.0 and (p.x < 290.0 or p.x > size.x - 230.0):
		p.y = 230.0
	return p


func _point_to(at: Vector2, p: Vector2, tint: Color, hero: Hero) -> void:
	var way := p.direction_to(at)
	var side := way.orthogonal()
	if hero.call_t > 0.0:
		# calls for the flame, somewhere out there
		var wave := fmod(Bond.CALL_TIME - hero.call_t, 0.5) / 0.5
		Art.disc(self, p, 90.0, Color(tint, 0.7 * (1.0 - wave)))
		draw_arc(p, 24.0 + 40.0 * wave, 0.0, TAU, 36, Color(tint, 1.0 - wave), 6.0)
		var from := p - way * 46.0
		draw_circle(from, 19.0, Art.INK)
		draw_arc(from, 17.0, 0.0, TAU, 28, tint, 4.0)
		Art.fire(self, from + Vector2(0, 9), 19.0, stage.time)
	Art.disc(self, p, 36.0, Color(tint, 0.45))
	draw_colored_polygon(PackedVector2Array([p + way * 24.0, p + side * 13.0 - way * 8.0, p - side * 13.0 - way * 8.0]), Art.INK)
	draw_colored_polygon(PackedVector2Array([p + way * 20.0, p + side * 9.5 - way * 5.5, p - side * 9.5 - way * 5.5]), tint)
	if hero.down:
		Bonds.ring(self, p, 30.0, 1.0 - hero.chill, tint if hero.chill < 0.65 or fmod(stage.time, 0.4) < 0.25 else Art.COLD, 5.0)


func _fuel(world: World) -> void:
	var flame := world.flame
	var p := Vector2(38, 46)
	var part := flame.fuel / Flame.FULL
	var weak := flame.fuel < Flame.REVIVE
	draw_rect(Rect2(p + Vector2(20, -7), Vector2(204, 12)), Color(Art.INK, 0.9))
	var tint := Art.EMBER if not weak or fmod(stage.time, 0.5) < 0.3 else Color(0.8, 0.2, 0.08)
	draw_rect(Rect2(p + Vector2(22, -5), Vector2(200 * part, 8)), tint)
	draw_rect(Rect2(p + Vector2(22, -5), Vector2(200 * part, 3)), Color(Art.GOLD, 0.8))
	# below this notch the flame can't lift anyone up again
	draw_rect(Rect2(p + Vector2(22 + 2.0 * Flame.REVIVE, -11), Vector2(2, 20)), Art.BONE)
	draw_rect(Rect2(p + Vector2(20, -7), Vector2(204, 12)), Color(Art.BONE, 0.5), false, 1.5)
	_charred(p + Vector2(22, -5), flame)
	_rest = move_toward(_rest, 1.0 if world.quiet and flame.burning else 0.0, stage.get_process_delta_time() * 3.0)
	if _rest > 0.0:
		# nothing burns away now: the bar lies still in a frame of its own
		var calm := Color(Art.GOLD, _rest * (0.7 + 0.2 * sin(stage.time * 1.6)))
		draw_rect(Rect2(p + Vector2(15, -12), Vector2(214, 22)), calm, false, 2.5)
		Type.write(self, "at rest", p + Vector2(240, 6), 20, calm, 0.0)
	if flame.burning:
		Art.disc(self, p + Vector2(6, -4), 28.0, Hues.glow(Color(1.0, 0.45, 0.1, 0.5)))
		Art.fire(self, p + Vector2(6, 6), 17.0 + 10.0 * part, stage.time, 0.0, Hues.fire())
	else:
		draw_circle(p + Vector2(6, 0), 5.0, Art.DIM)


# The part of the bar that has burnt away: black and cracked, smoking where it ends. What has just gone crumbles, what
# has just grown back glows.
func _charred(p: Vector2, flame: Flame) -> void:
	var end := 2.0 * flame.wick
	var new := maxf(0.0, 1.0 - _wick_t / 1.3)
	if flame.wick < Flame.FULL:
		var edge := PackedVector2Array([p + Vector2(end, -3)])
		for i in 5:
			edge.append(p + Vector2(end + (3.5 if i % 2 == 0 else -2.0), -3 + (i + 0.5) * 2.8))
		edge.append_array([p + Vector2(end, 11), p + Vector2(203, 11), p + Vector2(203, -3)])
		draw_colored_polygon(edge, Color(0.13, 0.10, 0.10))
		var x := ceilf((end + 5.0) / 20.0) * 20.0
		while x < 199.0:
			draw_polyline(PackedVector2Array([p + Vector2(x, -3), p + Vector2(x + 4, 1), p + Vector2(x - 2, 5), p + Vector2(x + 2, 11)]), Color(0.42, 0.33, 0.30), 1.5)
			x += 20.0
		var pulse := 0.6 + 0.4 * sin(stage.time * 4.0)
		draw_polyline(edge.slice(0, 7), Art.RUST.lerp(Art.EMBER, pulse), 2.5)
		for i in 4:
			var u := fmod(stage.time * 0.45 + i * 0.25, 1.0)
			Art.disc(self, p + Vector2(end + 3.0 + sin(stage.time * 2.0 + i * 2.0) * 4.0 * u, -4.0 - 26.0 * u), 5.0 + 7.0 * u, Color(0.6, 0.55, 0.52, 0.55 * (1.0 - u)))
	if new <= 0.0 or absf(_wick_was - flame.wick) < 5.0:
		return
	var low := minf(_wick_was, flame.wick) * 2.0
	var wide := absf(_wick_was - flame.wick) * 2.0
	if _wick_was < flame.wick:
		Art.disc(self, p + Vector2(low + wide * 0.5, 4), wide * 0.6 + 30.0, Color(Art.GOLD, 0.8 * new))
		draw_rect(Rect2(p + Vector2(low, -4.0 * new), Vector2(wide * minf(1.0, _wick_t * 4.0), 8.0 + 8.0 * new)), Art.GOLD.lerp(Color.WHITE, new))
		return
	# four bits that glow, turn black and fall
	for i in 4:
		var fall := 90.0 * _wick_t * _wick_t * (0.7 + 0.25 * i)
		var at := p + Vector2(low + wide * (i + 0.5) / 4.0 + (i - 1.5) * 9.0 * _wick_t, 4.0 + fall)
		var tint := Art.GOLD.lerp(Color(0.05, 0.03, 0.03), minf(1.0, _wick_t * 1.6))
		draw_colored_polygon(Transform2D((i - 1.5) * 1.7 * _wick_t, at) * PackedVector2Array([Vector2(-wide * 0.12, -5), Vector2(wide * 0.11, -4), Vector2(wide * 0.13, 5), Vector2(-wide * 0.1, 4)]), Color(tint, minf(1.0, new * 2.0)))


func _boss_bar(world: World) -> void:
	if world.boss == null or not world.boss.awake or world.boss.hp <= 0:
		return
	var names := {"drinker": "THE DRINKER", "bell": "THE COLD BELL", "dusk": "DUSK", "glare": "GLARE"}
	var n := world.bosses.size()
	var wide := 460.0 if n == 1 else 250.0
	for i in n:
		var foe := world.bosses[i]
		var middle := size.x * 0.5 + (i - (n - 1) * 0.5) * (wide + 36.0)
		var p := Vector2(middle - wide * 0.5, 66)
		var open := foe.hp > 0 and foe.open()
		Type.write(self, names[foe.kind], Vector2(middle, 50), 24, Art.BONE if foe.hp > 0 else Art.DIM * 0.7, 0.5, Type.wide)
		draw_rect(Rect2(p, Vector2(wide, 9)), Color(Art.INK, 0.9))
		if n == 1:
			draw_rect(Rect2(p, Vector2(wide * _boss, 9)), Art.BONE)
		draw_rect(Rect2(p, Vector2(wide * maxf(0.0, foe.hp) / foe.max_hp, 9)), Art.EMBER if open else Art.RUST * 0.8)
		draw_rect(Rect2(p, Vector2(wide, 9)), Color(Art.GOLD if open else Art.BONE, 1.0 if open else 0.5), false, 2.5 if open else 1.5)


# A small flame at the edge of the screen when the real one is out of sight.
func _find_flame(world: World) -> void:
	var at := stage.get_viewport_transform() * stage.flame_place()
	var frame := Rect2(Vector2.ZERO, size)
	if frame.has_point(at):
		return
	var p := _edge(at)
	Art.disc(self, p, 34.0, Color(1.0, 0.45, 0.1, 0.6))
	Art.fire(self, p + Vector2(0, 8), 22.0, stage.time, 0.0, Hues.fire())
