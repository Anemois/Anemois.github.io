class_name Hud
extends Control
# Life, flame, depth, relics, the boss, and one line of help.

var stage: Stage
var tips := Tips.new()
var banner := ""
var banner_t := 0.0
var _hp := 0.0
var _boss := 0.0
var _hurt := 0.0


func _init(shown: Stage) -> void:
	stage = shown
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func announce(text: String) -> void:
	banner = text
	banner_t = 2.8


func hear(e: Dictionary) -> void:
	tips.hear(e, stage.world, stage.my_id)
	if e.name == "relic":
		announce(Relics.NAMES[e.relic])
	elif e.name == "hurt" and e.id == stage.my_id:
		_hurt = 1.0


func advance(dt: float) -> void:
	tips.advance(stage.world, stage.me(), dt)
	banner_t = maxf(0.0, banner_t - dt)
	_hurt = maxf(0.0, _hurt - dt * 2.0)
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
	Type.write(self, "DEPTH " + Type.roman(world.depth), Vector2(size.x - 36, 52), 24, Art.BONE, 1.0)
	Type.write(self, Type.clock(world.time), Vector2(size.x - 36, 80), 20, Art.DIM, 1.0)
	for i in hero.relics.size():
		var p := Vector2(58 + i * 54, 142)
		draw_circle(p, 21.0, Color(Art.INK, 0.9))
		draw_arc(p, 21.0, 0.0, TAU, 28, Color(Art.EMBER, 0.8), 2.0)
		Glyphs.relic(self, hero.relics[i], p, 13.0, Art.BONE)
	_boss_bar(world)
	_find_flame(world)
	var gift := world.gift_near(hero.pos)
	if gift >= 0:
		var relic: String = world.gifts[gift].relic
		_plate(Vector2(size.x * 0.5, size.y - 84), Vector2(940, 134))
		Type.write(self, Relics.NAMES[relic], Vector2(size.x * 0.5, size.y - 108), 32, Art.GOLD)
		Type.write(self, Relics.TEXT[relic], Vector2(size.x * 0.5, size.y - 72), 22, Art.BONE)
		Type.write(self, "E  take it, and leave the others", Vector2(size.x * 0.5, size.y - 38), 20, Art.EMBER)
	elif tips.text != "" and tips.alpha > 0.0:
		var wide := Type.bold.get_string_size(tips.text, HORIZONTAL_ALIGNMENT_LEFT, -1, 25).x
		_plate(Vector2(size.x * 0.5, size.y - 69), Vector2(wide + 130.0, 58), tips.alpha)
		Type.write(self, tips.text, Vector2(size.x * 0.5, size.y - 60), 25, Color(Art.BONE, tips.alpha))
	if banner_t > 0.0:
		var a := minf(1.0, minf(banner_t, (2.8 - banner_t) * 4.0))
		Type.write(self, banner.to_upper(), Vector2(size.x * 0.5, size.y * 0.27), 50, Color(Art.BONE, a), 0.5, Type.wide)
	if stage.aims:
		_cross(hero)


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
	if flame.burning:
		Art.disc(self, p + Vector2(6, -4), 28.0, Color(1.0, 0.45, 0.1, 0.5))
		Art.fire(self, p + Vector2(6, 6), 17.0 + 10.0 * part, stage.time)
	else:
		draw_circle(p + Vector2(6, 0), 5.0, Art.DIM)


func _boss_bar(world: World) -> void:
	if world.boss == null or not world.boss.awake or world.boss.hp <= 0:
		return
	var wide := 460.0
	var p := Vector2(size.x * 0.5 - wide * 0.5, 66)
	Type.write(self, "THE DRINKER", Vector2(size.x * 0.5, 50), 24, Art.BONE, 0.5, Type.wide)
	draw_rect(Rect2(p, Vector2(wide, 9)), Color(Art.INK, 0.9))
	draw_rect(Rect2(p, Vector2(wide * _boss, 9)), Art.BONE)
	draw_rect(Rect2(p, Vector2(wide * world.boss.hp / world.boss.max_hp, 9)), Art.EMBER if (world.boss as Drinker).open() else Art.RUST)
	draw_rect(Rect2(p, Vector2(wide, 9)), Color(Art.BONE, 0.5), false, 1.5)


# A small flame at the edge of the screen when the real one is out of sight.
func _find_flame(world: World) -> void:
	var at := stage.get_viewport_transform() * stage.flame_place()
	var frame := Rect2(Vector2.ZERO, size)
	if frame.has_point(at):
		return
	var p := at.clamp(Vector2(60, 110), size - Vector2(60, 150))
	Art.disc(self, p, 34.0, Color(1.0, 0.45, 0.1, 0.6))
	Art.fire(self, p + Vector2(0, 8), 22.0, stage.time)
