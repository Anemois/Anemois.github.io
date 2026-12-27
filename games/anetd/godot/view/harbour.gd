extends Node2D
## The harbour on the right with its lighthouse, and far islands behind everything.

const SIZE := Vector2i(300, 440)
const PLACE := Vector2(1062, 150)
const LAMP := Vector2(1164, 207)
const FLAGS: Array[Vector2] = [Vector2(1207, 262), Vector2(1256, 288), Vector2(1100, 318)]

var battle: Battle
var texture: Texture2D
var atlas: Atlas
## 1: all lives, 0: none. Follows smoothly.
var light := 1.0
var flicker := 0.0
## Seconds it stays out after a lost wave.
var dark := 0.0
## Runs from 1 to 0 while the beam sweeps after a cleared wave.
var sweep := 0.0
## The player's gust leans flags and flame over: 1 when it blows, fading.
var gust := 0.0
var _time := 0.0
## Smooth-edged lines need the normal blending, the baked pictures the premultiplied one.
var _plain := Node2D.new()


func _ready() -> void:
	material = Bake.premult()
	_plain.draw.connect(_draw_flags)
	add_child(_plain)


func update(delta: float) -> void:
	_time += delta
	dark = maxf(0.0, dark - delta)
	var goal := 0.0 if dark > 0.0 else 0.15 + 0.85 * battle.lives / float(battle.most_lives())
	light = move_toward(light, goal, delta * (4.0 if dark > 0.0 else 0.8))
	flicker = move_toward(flicker, 0.0, delta * 1.6)
	gust = move_toward(gust, 0.0, delta / 1.6)
	sweep = move_toward(sweep, 0.0, delta / 1.9)
	queue_redraw()
	_plain.queue_redraw()


func _draw_flags() -> void:
	for i in FLAGS.size():
		# the newest pennants fly from the masts
		var number := battle.pennants.size() - 1 - i
		_flag(FLAGS[i], [Look.ROSE, Look.ACCENT, Look.ROSE][i] if number < 0 else Pennants.LIST[battle.pennants[number]].color, i)


func _draw() -> void:
	# far islands: flat shapes in the haze
	for island: Array in [[Vector2(210, 545), 1.0], [Vector2(610, 590), 0.6], [Vector2(905, 552), 0.8]]:
		var sway := Vector2(0, sin(_time * 0.4 + island[1] * 9.0) * 3.0)
		_far_island(island[0] + sway, island[1])

	var glow := light * (1.0 - 0.7 * flicker)
	# the beam: one slow sweep over the field when a wave is cleared
	if sweep > 0.0:
		var turn := lerpf(PI * 0.80, PI * 1.12, 1.0 - sweep)
		var bright := sin(sweep * PI) * 0.5
		var a := Vector2.from_angle(turn - 0.09) * 1300
		var b := Vector2.from_angle(turn + 0.09) * 1300
		draw_polygon([LAMP, LAMP + a, LAMP + (a + b) / 2, LAMP + b],
			[Bake.glow(Color("ffe2a0"), bright), Color(0, 0, 0, 0), Bake.glow(Color("ffe2a0"), bright * 0.4), Color(0, 0, 0, 0)])
	draw_texture_rect(texture, Rect2(PLACE, SIZE), false)

	var blown := smoothstep(0.0, 0.6, gust)
	var lamp := LAMP + Vector2(-13, 2) * blown
	atlas.put(self, "glow", lamp, Bake.glow(Color("ffc873"), 0.25 + 0.95 * glow), Vector2(1.0 + 0.35 * blown, 1.0 - 0.2 * blown) * (1.6 + 1.3 * glow + 0.05 * sin(_time * 2.2)))
	atlas.put(self, "glow", lamp, Bake.glow(Color("fff3d0"), 0.3 + glow), Vector2(1.0 + 0.8 * blown, 1.0 - 0.3 * blown) * 0.42)
	draw_set_transform(Vector2.ZERO)


func _far_island(at: Vector2, size: float) -> void:
	var color := Bake.fade(Color(0.45, 0.24, 0.43) * Skies.of(battle.height).tint, 0.45)
	draw_set_transform(at, 0.0, Vector2.ONE * size)
	# grass on top, rock below, and a few trees and roofs against the sky
	draw_colored_polygon([Vector2(-66, 0), Vector2(-54, -5), Vector2(52, -5), Vector2(68, 0), Vector2(50, 10), Vector2(38, 12),
		Vector2(22, 34), Vector2(12, 38), Vector2(2, 62), Vector2(-10, 40), Vector2(-24, 34), Vector2(-36, 14), Vector2(-54, 9)], color)
	draw_colored_polygon([Vector2(-14, -5), Vector2(-14, -17), Vector2(-4, -27), Vector2(6, -17), Vector2(6, -5)], color)
	draw_colored_polygon([Vector2(6, -5), Vector2(6, -13), Vector2(14, -20), Vector2(22, -13), Vector2(22, -5)], color)
	for tree: Array in [[-40.0, 9.0], [-28.0, 7.0], [36.0, 10.0]]:
		draw_colored_polygon([Vector2(tree[0] - tree[1] * 0.6, -5), Vector2(tree[0], -5 - tree[1] * 2.2), Vector2(tree[0] + tree[1] * 0.6, -5)], color)
	draw_set_transform(Vector2.ZERO)


## A pennant that streams with the wind and hangs in calm air.
func _flag(at: Vector2, color: Color, number: int) -> void:
	var wind := battle.wind.lerp(Vector2(-1.2, -0.12), smoothstep(0.0, 0.6, gust))
	var force := wind.length()
	var way := (wind + Vector2(0.05, 0.28 * (1.0 - force))).normalized()
	var side := way.orthogonal()
	var top := PackedVector2Array()
	var bottom := PackedVector2Array()
	for i in 7:
		var along := i / 6.0
		var wave := sin(_time * (3.0 + 7.0 * force) - i * 1.1 + number) * (1.0 + 3.0 * force) * along
		var spot := at + way * (30.0 * along) + side * wave
		top.append(spot + side * 6.0 * (1.0 - along))
		bottom.append(spot - side * 6.0 * (1.0 - along) + way * 0.4)
	for i in 6:
		_plain.draw_primitive([top[i], top[i + 1], bottom[i + 1], bottom[i]], [color, color, color, color], [])
	bottom.reverse()
	top.append_array(bottom)
	top.append(top[0])
	_plain.draw_polyline(top, Look.INK, 1.3, true)


class Painter extends Node2D:

	func _draw() -> void:
		# the island
		var rock: PackedVector2Array = [Vector2(18, 226), Vector2(296, 232), Vector2(284, 268), Vector2(250, 300), Vector2(232, 350),
			Vector2(196, 372), Vector2(170, 432), Vector2(146, 392), Vector2(120, 352), Vector2(84, 322), Vector2(52, 276), Vector2(26, 256)]
		_fill(rock, Color("5a3d6e"), Color("33204a"), 2.4)
		draw_colored_polygon([Vector2(20, 228), Vector2(120, 230), Vector2(112, 290), Vector2(134, 360), Vector2(84, 322), Vector2(52, 276)], Color(0.62, 0.40, 0.58, 0.55))
		draw_colored_polygon([Vector2(170, 240), Vector2(214, 240), Vector2(196, 320), Vector2(170, 400), Vector2(160, 310)], Color(0.55, 0.34, 0.54, 0.35))
		_fill([Vector2(12, 222), Vector2(60, 214), Vector2(298, 216), Vector2(298, 234), Vector2(200, 240), Vector2(90, 238), Vector2(20, 234)], Color("c98f72"), Color("9b5f5c"), 2.0)
		# the pier the route ends at
		for x in [16, 34, 52]:
			draw_line(Vector2(x, 224), Vector2(x + 2, 252), Look.INK, 5)
			draw_line(Vector2(x, 224), Vector2(x + 2, 251), Look.WOOD, 2.6)
		_fill([Vector2(0, 219), Vector2(84, 219), Vector2(84, 227), Vector2(0, 227)], Look.WOOD_LIGHT, Look.WOOD, 1.6)
		# masts for the flags
		for mast: Vector2 in [Vector2(145, 112), Vector2(194, 138), Vector2(38, 168)]:
			draw_line(mast + Vector2(0, -8), Vector2(mast.x, 220), Look.INK, 4.5)
			draw_line(mast + Vector2(0, -7), Vector2(mast.x, 220), Look.WOOD_LIGHT, 2.2)
			draw_circle(mast + Vector2(0, -9), 3.4, Look.INK)
			draw_circle(mast + Vector2(0, -9), 2.2, Look.BRASS)
		# houses
		_house(Rect2(150, 178, 42, 42), Color("a85f6b"), 22)
		_house(Rect2(196, 164, 46, 54), Color("7d5590"), 26)
		_house(Rect2(246, 184, 38, 34), Color("b57463"), 18)
		# the lighthouse
		_fill([Vector2(80, 222), Vector2(90, 76), Vector2(114, 76), Vector2(126, 222)], Color("fff0da"), Color("c99a9c"), 2.4)
		for band: Array in [[102.0, 128.0], [156.0, 184.0]]:
			var l1: float = lerpf(90, 80, (band[0] - 76) / 146.0)
			var r1: float = lerpf(114, 126, (band[0] - 76) / 146.0)
			var l2: float = lerpf(90, 80, (band[1] - 76) / 146.0)
			var r2: float = lerpf(114, 126, (band[1] - 76) / 146.0)
			draw_polygon([Vector2(l1, band[0]), Vector2(r1, band[0]), Vector2(r2, band[1]), Vector2(l2, band[1])],
				[Color("e8707a"), Color("b9475f"), Color("a03c57"), Color("dd6272")])
		_window(Rect2(98, 136, 9, 12))
		_window(Rect2(98, 88, 8, 10))
		_fill([Vector2(94, 222), Vector2(94, 202), Vector2(102, 195), Vector2(111, 202), Vector2(111, 222)], Look.WOOD, Look.INK, 1.6)
		_fill([Vector2(82, 70), Vector2(122, 70), Vector2(119, 78), Vector2(85, 78)], Look.INK, Look.INK, 1.0)
		_fill([Vector2(90, 46), Vector2(114, 46), Vector2(114, 70), Vector2(90, 70)], Color("fff2c4"), Color("ffc766"), 2.2)
		draw_line(Vector2(98, 46), Vector2(98, 70), Look.INK, 1.4)
		draw_line(Vector2(106, 46), Vector2(106, 70), Look.INK, 1.4)
		_fill([Vector2(84, 47), Vector2(102, 28), Vector2(120, 47)], Color("d95a70"), Color("8e3553"), 2.2)
		draw_circle(Vector2(102, 27), 3.6, Look.INK)
		draw_circle(Vector2(102, 27), 2.4, Look.BRASS)


	## A shape shaded from its top colour down to its bottom colour, with an outline.
	func _fill(points: PackedVector2Array, top: Color, bottom: Color, width: float) -> void:
		var high := INF
		var low := -INF
		for p in points:
			high = minf(high, p.y)
			low = maxf(low, p.y)
		var colors := PackedColorArray()
		for p in points:
			colors.append(top.lerp(bottom, (p.y - high) / (low - high)))
		draw_polygon(points, colors)
		var closed := points.duplicate()
		closed.append(points[0])
		closed.append(points[1])
		draw_polyline(closed, Look.INK, width)


	func _house(area: Rect2, color: Color, roof: float) -> void:
		var a := area.position
		var b := area.end
		_fill([a, Vector2(b.x, a.y), b, Vector2(a.x, b.y)], color, color.darkened(0.35), 2.0)
		_fill([Vector2(a.x - 5, a.y + 1), Vector2((a.x + b.x) / 2, a.y - roof), Vector2(b.x + 5, a.y + 1)], Color("5b3a78"), Color("452a5f"), 2.0)
		_window(Rect2(a.x + 7, a.y + 9, 9, 11))
		_window(Rect2(b.x - 16, a.y + 9, 9, 11))
		if area.size.y > 50:
			_window(Rect2(a.x + 7, a.y + 30, 9, 11))


	func _window(area: Rect2) -> void:
		draw_rect(area.grow(3.5), Color(1.0, 0.75, 0.4, 0.22))
		draw_rect(area.grow(1.4), Look.INK)
		draw_rect(area, Color("ffd684"))
