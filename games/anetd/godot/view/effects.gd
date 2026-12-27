extends Node2D
## Short-lived things: scraps of cloth, rings, sparks of gold, bolts, floating words.
## Bits come from a fixed pool; when it is full the oldest make room.

const POOL := 460

class Bit:
	var part := "dot"
	var pos := Vector2.ZERO
	var speed := Vector2.ZERO
	var left := 0.0
	var life := 1.0
	var size := 1.0
	var grow := 0.0
	## Its height as a part of its length: a streak.
	var thin := 1.0
	var turn := 0.0
	var spin := 0.0
	var color := Color.WHITE
	## Added to what is behind it, instead of drawn over it.
	var light := false
	## How much the wind carries it, and how fast it falls.
	var carried := 0.0
	var fall := 0.0
	## Flies to the gold counter in the second half of its life.
	var to_gold := false

var battle: Battle
var atlas: Atlas
## Where the gold counter is, in field coordinates.
var gold_at := Vector2(200, 30)
signal gold_landed

var _bits: Array[Bit] = []
var _next := 0
var _bolts: Array[Dictionary] = []
var _words: Array[Dictionary] = []
## Big thin rings; the small ones are bits.
var _waves: Array[Dictionary] = []
var _pops_now := 0
## Bursts in the last moment: many at once get fewer sparks each. The same for hits that glance off and that bite.
var _busy := 0.0
var _dull := 0.0
var _rich := 0.0
## When darts last turned or took lightning: a whole ring of them gets one flash.
var _turned_at := -1.0
var _charged_at := -1.0
var _time := 0.0
var _bolt_layer := Node2D.new()
var _word_layer := Node2D.new()


func _ready() -> void:
	material = Bake.premult()
	var add := CanvasItemMaterial.new()
	add.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	_bolt_layer.material = add
	_bolt_layer.draw.connect(_draw_bolts)
	_word_layer.draw.connect(_draw_words)
	add_child(_bolt_layer)
	add_child(_word_layer)
	for i in POOL:
		_bits.append(Bit.new())


func update(delta: float) -> void:
	_time += delta
	_pops_now = 0
	_busy = maxf(0.0, _busy - delta * 5.0)
	_dull = maxf(0.0, _dull - delta * 24.0)
	_rich = maxf(0.0, _rich - delta * 16.0)
	var wind := battle.wind * 130.0
	for bit in _bits:
		if bit.left <= 0.0:
			continue
		bit.left -= delta
		if bit.to_gold and bit.left < bit.life * 0.55:
			var way := 1.0 - bit.left / (bit.life * 0.55)
			bit.pos = bit.pos.lerp(gold_at, minf(1.0, way * way * delta * 22.0))
			if bit.left <= 0.0:
				gold_landed.emit()
		else:
			bit.speed = bit.speed.lerp(wind * bit.carried, minf(1.0, delta * 3.0))
			bit.speed.y += bit.fall * delta
			bit.pos += bit.speed * delta
		bit.turn += bit.spin * delta
		bit.size += bit.grow * delta
	for bolt in _bolts:
		bolt.left -= delta
	_bolts = _bolts.filter(func(bolt: Dictionary) -> bool: return bolt.left > 0.0)
	for ring in _waves:
		ring.left -= delta
	_waves = _waves.filter(func(ring: Dictionary) -> bool: return ring.left > 0.0)
	for word in _words:
		word.left -= delta
		word.pos.y -= 26.0 * delta
	_words = _words.filter(func(word: Dictionary) -> bool: return word.left > 0.0)
	queue_redraw()
	_bolt_layer.queue_redraw()
	_word_layer.queue_redraw()


func _bit(part: String, at: Vector2, speed: Vector2, life: float, size: float, color: Color, light := false) -> Bit:
	var bit := _bits[_next]
	_next = (_next + 1) % POOL
	bit.part = part
	bit.pos = at
	bit.speed = speed
	bit.life = life
	bit.left = life
	bit.size = size
	bit.color = color
	bit.light = light
	bit.grow = 0.0
	bit.thin = 1.0
	bit.turn = randf() * TAU
	bit.spin = 0.0
	bit.carried = 0.0
	bit.fall = 0.0
	bit.to_gold = false
	return bit


## rich: in its weak place. The whole layer bursts into gold.
func pop(at: Vector2, color: Color, rich := false) -> void:
	_pops_now += 1
	if rich and _pops_now < 5:
		bite(at)
	var ring := _bit("ring", at, Vector2.ZERO, 0.28, 0.45, color.lightened(0.4))
	ring.grow = 3.2
	_bit("glow", at, Vector2.ZERO, 0.16, 0.75, color.lightened(0.5), true)
	# fewer scraps each when many pop at once
	for i in (6 if _pops_now < 5 else 3 if _pops_now < 14 else 1):
		var scrap := _bit("scrap", at, Vector2.from_angle(randf() * TAU) * randf_range(90, 230), randf_range(0.5, 0.95), randf_range(0.55, 1.05), color.lightened(randf() * 0.35))
		scrap.spin = randf_range(-12, 12)
		scrap.carried = 1.0
		scrap.fall = 230.0
	if _pops_now < 12:
		var coin := _bit("coin", at, Vector2(randf_range(-20, 20), -60), 0.95, 0.5, Color.WHITE)
		coin.to_gold = true
		coin.turn = 0.0


## A hit that does next to nothing: the dart itself bounces off and tumbles away, dull, or a dull streak skids off
## sideways. The balloon stays as it is. On shut plates it is cold steel.
func graze(at: Vector2, way: float, steel: bool, dart: bool) -> void:
	if _dull > 6.0:
		return
	_dull += 1.0
	var side := 1.0 if randf() < 0.5 else -1.0
	var off := way + side * randf_range(1.0, 1.7)
	var edge := at - Vector2.from_angle(way) * 15.0 + Vector2.from_angle(off) * 12.0
	var color := Color("ccd4ea") if steel else Color("b3a6c2")
	if dart:
		var lost := _bit("dart", edge, Vector2.from_angle(off) * randf_range(150, 210), 0.55, 0.62, color)
		lost.turn = off
		lost.spin = side * randf_range(9.0, 14.0)
		lost.fall = 330.0
	for i in 2 if _dull < 4.0 else 1:
		var skid := _bit("spark", edge, Vector2.from_angle(off + 0.5 * i * side) * (260.0 - 90.0 * i), 0.3, 1.5, color)
		skid.turn = off + 0.5 * i * side
		skid.thin = 0.3


## A hit in the weak place that did not pop yet: it bites, warm and golden.
func bite(at: Vector2) -> void:
	if _rich > 6.0:
		return
	_rich += 1.0
	_bit("glow", at, Vector2.ZERO, 0.2, 0.7, Look.ACCENT, true).grow = 1.6
	_bit("ring", at, Vector2.ZERO, 0.3, 0.5, Look.ACCENT).grow = 3.0
	for i in 5 if _rich < 3.0 else 3:
		var spark := _bit("spark", at, Vector2.from_angle(randf() * TAU) * randf_range(120, 230), randf_range(0.3, 0.5), 0.75, Color("ffe08a"), true)
		spark.spin = 6.0
		spark.fall = 120.0


## Shoulder to shoulder: the hit on one goes into the next.
func knock(from: Vector2, to: Vector2) -> void:
	_bit("ring", (from + to) / 2.0, Vector2.ZERO, 0.22, 0.3, Look.ACCENT).grow = 3.4
	for i in 2:
		_bit("spark", (from + to) / 2.0, (to - from).normalized().rotated(randf_range(-0.7, 0.7)) * 190.0, 0.25, 0.6, Look.ACCENT, true).spin = 6.0


func plates(at: Vector2) -> void:
	for i in 7:
		var piece := _bit("scrap", at, Vector2.from_angle(randf() * TAU) * randf_range(120, 260), 0.8, randf_range(0.8, 1.3), Color("aab0cc"))
		piece.spin = randf_range(-14, 14)
		piece.fall = 520.0
	_bit("ring", at, Vector2.ZERO, 0.3, 0.5, Color("e9ecff")).grow = 3.6


func burst(at: Vector2) -> void:
	_bit("glow", at, Vector2.ZERO, 0.5, 2.0, Color("ffcf8a"), true).grow = 6.0
	for i in 2:
		_waves.append({"at": at, "left": 0.6 + i * 0.25, "life": 0.6 + i * 0.25, "size": 190.0 + i * 70.0})
	for i in 46:
		var scrap := _bit("scrap", at + Vector2(randf_range(-80, 80), randf_range(-26, 26)), Vector2.from_angle(randf() * TAU) * randf_range(80, 360),
			randf_range(0.8, 1.7), randf_range(0.8, 1.7), [Color("f1a27c"), Color("7b52a8"), Look.ACCENT, Look.ROSE][i % 4])
		scrap.spin = randf_range(-10, 10)
		scrap.carried = 1.0
		scrap.fall = 170.0


## A firework going off.
func blast(at: Vector2, radius: float) -> void:
	var small := radius < 60.0
	_bit("glow", at, Vector2.ZERO, 0.3, radius / 34.0, Color("ffcf8a"), true)
	_waves.append({"at": at, "left": 0.35, "life": 0.35, "size": radius})
	_busy += 1.0
	for i in (12 if small else 26 if _busy < 1.5 else 13):
		var way := Vector2.from_angle(TAU * i / (12.0 if small else 13.0)) * radius * (3.6 if i < 13 else 2.2)
		var spark := _bit("spark", at, way, randf_range(0.4, 0.65), 0.75, [Look.ACCENT, Look.ROSE, Look.CREAM][i % 3], true)
		spark.spin = 7.0
		spark.carried = 0.7
		spark.fall = 60.0


func crack(at: Vector2, radius: float) -> void:
	_bit("ring", at, Vector2.ZERO, 0.3, 0.3, Look.ICE).grow = radius / 28.0 / 0.3
	for i in 6:
		var flake := _bit("flake", at, Vector2.from_angle(TAU * i / 6 + randf()) * radius * 3.0, 0.4, 0.7, Color("e9fbff"), true)
		flake.spin = 5.0


## The cold jumps over from a brittle pop to those it hits.
func frost(at: Vector2, others: PackedVector2Array) -> void:
	for other in others:
		_line(PackedVector2Array([at, at.lerp(other, 0.5) + (other - at).orthogonal() * randf_range(-0.18, 0.18), other]), 1.0, Look.ICE, 0.32)
		_bit("flake", other, Vector2(0, -26), 0.5, 1.1, Color("e9fbff"), true).spin = 3.0
		_bit("glow", other, Vector2.ZERO, 0.3, 0.7, Look.ICE, true)


## A dart comes out of a lantern's light with lightning on it.
func charged(at: Vector2) -> void:
	if _time - _charged_at < 0.05:
		return
	_charged_at = _time
	_bit("glow", at, Vector2.ZERO, 0.2, 0.45, Look.STORM, true).grow = 1.2
	for i in 2:
		_bit("spark", at, Vector2.from_angle(randf() * TAU) * randf_range(50, 130), 0.28, 0.6, Color.WHITE, true).spin = 7.0


## A dart is caught by a breath and turns up the river.
func turned(at: Vector2) -> void:
	if _time - _turned_at > 0.1:
		_turned_at = _time
		_bit("ring", at, Vector2.ZERO, 0.3, 0.2, Look.CREAM).grow = 2.0
		_bit("glow", at, Vector2.ZERO, 0.22, 0.55, Color("ffe9b8"), true)


## Lightning in the smoke.
func woken(at: Vector2) -> void:
	_bit("glow", at, Vector2.ZERO, 0.45, 1.5, Look.STORM, true).grow = 2.6
	_bit("glow", at, Vector2.ZERO, 0.2, 1.2, Color.WHITE, true)
	_waves.append({"at": at, "left": 0.45, "life": 0.45, "size": 92.0})
	for i in 8:
		_bit("spark", at, Vector2.from_angle(TAU * i / 8.0 + randf()) * randf_range(140, 260), 0.4, 0.8, Color("dfe8ff"), true).spin = 7.0


## All that a whirl holds feel the same wound.
func echo(at: Vector2, others: PackedVector2Array) -> void:
	_bit("glow", at, Vector2.ZERO, 0.25, 1.1, Color("c79bff"), true)
	for other in others:
		_line(PackedVector2Array([at, other]), 0.8, Color("d5a6ff"), 0.22)


## A whirl lets go: the air streams back up the route, from this distance along it.
func fling(d: float, far: float) -> void:
	_waves.append({"at": battle.route.at(d), "left": 0.4, "life": 0.4, "size": 120.0})
	for i in 26:
		var from := d - far * 0.6 * randf()
		var way := battle.route.at(from - 12.0) - battle.route.at(from + 12.0)
		var air := _bit("air", battle.route.at(from, randf_range(-26, 26)), way.normalized() * randf_range(260, 520), randf_range(0.35, 0.7), randf_range(0.8, 1.3), Color("ecd4ff"))
		air.turn = way.angle()


## The player's gust runs up the river to this place.
func gust(d: float) -> void:
	var long := battle.route.length - d
	for i in 54:
		var from := d + long * i / 54.0
		var way := (battle.route.at(from - 12.0) - battle.route.at(from + 12.0)).normalized()
		var air := _bit("air", battle.route.at(from, randf_range(-44, 44)), way * randf_range(300, 640), randf_range(0.5, 1.15), randf_range(0.8, 1.6), Color("fff4dc"))
		air.turn = way.angle()
	_waves.append({"at": battle.route.at(d), "left": 0.7, "life": 0.7, "size": 130.0})


## A harpoon has pulled at a balloon here.
func drag(at: Vector2, angle: float) -> void:
	_bit("air", at, Vector2.from_angle(angle) * -260.0, 0.35, 1.0, Look.STORM).turn = angle


## An arc between two lanterns strikes what crosses it.
func strike(at: Vector2, a: Vector2, b: Vector2) -> void:
	bolt(PackedVector2Array([a + Vector2(0, -12), at, b + Vector2(0, -12)]), 0.9)
	_bit("ring", at, Vector2.ZERO, 0.25, 0.4, Look.STORM).grow = 4.0
	for i in 4:
		_bit("spark", at, Vector2.from_angle(randf() * TAU) * randf_range(90, 200), 0.3, 0.7, Color.WHITE, true).spin = 6.0


## A beam has just caught some balloons.
func lit(at: Vector2) -> void:
	_bit("glow", at, Vector2.ZERO, 0.35, 0.9, Color("ffe08f"), true)


func puff(tower: Tower) -> void:
	var cold: bool = tower.stats.chill > 0.0
	var around: bool = tower.stats.cone > PI
	var color := Look.ICE if cold else Look.CREAM
	for i in (18 if around else 11):
		var turn := TAU * i / 18.0 if around else tower.aim + randf_range(-0.55, 0.55)
		var way := Vector2.from_angle(turn)
		var air := _bit("air" if i % 3 or not cold else "flake", tower.pos + way * 26, way * randf_range(330, 560), randf_range(0.35, 0.55), randf_range(0.7, 1.15), color)
		air.turn = turn
		air.carried = 0.6
	for i in 5:
		var turn := tower.aim + randf_range(-0.4, 0.4)
		_bit("glow", tower.pos + Vector2.from_angle(turn) * 34, Vector2.from_angle(turn) * randf_range(200, 330), 0.45, 0.35, Color(color, 1.0), true).grow = 1.1


## What was still in the air when a wave was lost floats up and away.
func fly_off(balloons: Array) -> void:
	for entry: Array in balloons.slice(0, 80):
		var part: String = entry[2] if entry[2] in ["swift", "airship"] else "plain%d" % mini(entry[1], 5)
		var bit := _bit(part, entry[0], Vector2(randf_range(-20, 60), randf_range(-60, -10)), randf_range(1.0, 1.9), 1.0, Color.WHITE)
		bit.turn = randf_range(-0.1, 0.1)
		bit.spin = randf_range(-0.15, 0.15)
		bit.carried = 0.5
		bit.fall = -110.0


func muzzle(tower: Tower) -> void:
	_bit("glow", tower.pos + Vector2.from_angle(tower.aim) * 28, Vector2.ZERO, 0.1, 0.5, Color("ffe0a8"), true)


func placed(at: Vector2) -> void:
	_bit("ring", at + Vector2(0, 12), Vector2.ZERO, 0.4, 0.5, Look.CREAM).grow = 3.0
	for i in 8:
		_bit("dot", at + Vector2(0, 14), Vector2.from_angle(TAU * i / 8.0) * Vector2(150, 60), 0.4, 0.4, Look.CREAM)


## A tower that missed the route now has a good place.
func solved(at: Vector2) -> void:
	_bit("ring", at, Vector2.ZERO, 0.55, 0.5, Look.NEXT).grow = 3.0
	for i in 7:
		_bit("spark", at, Vector2.from_angle(TAU * i / 7.0) * 110.0, 0.5, 0.6, Look.NEXT, true).spin = 3.0


## Air left behind by a tower that sails.
func wake(tower: Tower) -> void:
	var back := (tower.sail_from - tower.plan).normalized()
	var air := _bit("glow", tower.pos + Vector2(randf_range(-16, 16), 26) + back * 14.0, back * 40.0, 0.7, 0.3, Color(Look.CREAM, 1.0) * 0.45, true)
	air.grow = 0.5
	air.carried = 0.3


func upgraded(at: Vector2) -> void:
	_bit("ring", at, Vector2.ZERO, 0.5, 0.5, Look.ACCENT).grow = 3.4
	_bit("glow", at, Vector2.ZERO, 0.4, 1.4, Look.ACCENT, true)
	for i in 10:
		_bit("spark", at + Vector2(randf_range(-22, 22), randf_range(0, 20)), Vector2(0, randf_range(-130, -50)), randf_range(0.5, 0.9), 0.6, Look.ACCENT, true).spin = 3.0


func leak(at: Vector2) -> void:
	_bit("glow", at, Vector2.ZERO, 0.5, 1.5, Look.BAD, true)
	_bit("ring", at, Vector2.ZERO, 0.5, 0.6, Look.BAD).grow = 3.0


## Lightning along these points, made jagged.
func bolt(line: PackedVector2Array, thick: float) -> void:
	if line.size() < 2 or _bolts.size() > 24:
		return
	var jagged := PackedVector2Array()
	for i in line.size() - 1:
		var a := line[i]
		var b := line[i + 1]
		var parts := clampi(int(a.distance_to(b) / 15.0), 2, 14)
		var side := (b - a).normalized().orthogonal()
		for k in parts:
			jagged.append(a.lerp(b, k / float(parts)) + side * (0.0 if k == 0 else randf_range(-7.5, 7.5)))
	jagged.append(line[line.size() - 1])
	_line(jagged, thick, Look.STORM, 0.2)
	for i in range(1, mini(line.size(), 9)):
		_bit("glow", line[i], Vector2.ZERO, 0.2, 0.7 * thick, Look.STORM, true)


func _line(points: PackedVector2Array, thick: float, color: Color, life: float) -> void:
	if _bolts.size() < 40:
		_bolts.append({"points": points, "left": life, "life": life, "thick": thick, "color": color})


func word(at: Vector2, text: String, color: Color) -> void:
	if _words.size() < 12:
		_words.append({"pos": at, "text": text, "left": 1.2, "color": color})


func _draw() -> void:
	# what the wind carries through the whole picture
	var force := battle.wind.length()
	if force > 0.05:
		var way := battle.wind.normalized()
		for i in 16:
			var start := Vector2(fposmod(i * 397.0 + _time * battle.wind.x * 330.0, 1480.0) - 100.0, fposmod(i * 211.0 + _time * battle.wind.y * 330.0, 820.0) - 50.0)
			var seen := 0.5 + 0.5 * sin(_time * 0.9 + i * 2.1)
			atlas.put(self, "glow", start, Bake.glow(Look.CREAM, 0.16 * force * seen), Vector2(0.9 + force, 0.035), way.angle())
	for bit in _bits:
		if bit.left <= 0.0:
			continue
		var part := bit.left / bit.life
		var seen := minf(1.0, part * 2.2) if not bit.to_gold else 1.0
		var tint := Bake.glow(bit.color, part) if bit.light else Bake.fade(bit.color, seen)
		atlas.put(self, bit.part, bit.pos, tint, Vector2(1.0, bit.thin) * maxf(0.05, bit.size), bit.turn)
	draw_set_transform(Vector2.ZERO)


func _draw_bolts() -> void:
	for bolt in _bolts:
		var part: float = bolt.left / bolt.life
		_bolt_layer.draw_polyline(bolt.points, Color(Color(bolt.color).darkened(0.35), 0.4 * part), 11.0 * bolt.thick)
		_bolt_layer.draw_polyline(bolt.points, Color(bolt.color, 0.9 * part), 4.5 * bolt.thick, true)
		_bolt_layer.draw_polyline(bolt.points, Color(1, 1, 1, part), 1.8 * bolt.thick, true)


func _draw_words() -> void:
	for ring in _waves:
		var part: float = ring.left / ring.life
		_word_layer.draw_arc(ring.at, ring.size * (1.0 - part * part), 0, TAU, 72, Color(1.0, 0.89, 0.69, part), 1.0 + 3.0 * part, true)
	var font := ThemeDB.fallback_font
	for word in _words:
		var seen := minf(1.0, word.left * 2.0)
		var at: Vector2 = word.pos + Vector2(-120, 0)
		_word_layer.draw_string_outline(font, at, word.text, HORIZONTAL_ALIGNMENT_CENTER, 240, 21, 7, Color(Look.INK, seen))
		_word_layer.draw_string(font, at, word.text, HORIZONTAL_ALIGNMENT_CENTER, 240, 21, Color(word.color, seen))
