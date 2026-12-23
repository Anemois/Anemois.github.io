class_name Fx
extends Node2D
## Light over the water: sparks, rings, and numbers that float up.

class Spark:
	var at := Vector2.ZERO
	var speed := Vector2.ZERO
	var life := 1.0
	var fade := 1.0
	var wide := 10.0
	var color := Color.WHITE


class Ring:
	var at := Vector2.ZERO
	var age := 0.0
	var life := 0.5
	var wide := 60.0
	var color := Color.WHITE


class Note:
	var at := Vector2.ZERO
	var age := 0.0
	var life := 1.3
	var text := ""
	var small := ""
	var big := 26
	var punch := 1.0
	var color := Color.WHITE


const MOST_SPARKS := 220

var sparks: Array[Spark] = []
var rings: Array[Ring] = []
var notes: Array[Note] = []
var light: Node2D
var words: Node2D
## a breath of gold over the whole picture, 0 to 1, fades
var flash := 0.0
var size := Vector2(1280, 720)
var rng := RandomNumberGenerator.new()


func _init() -> void:
	light = Node2D.new()
	light.material = Textures.additive()
	light.draw.connect(paint_light)
	add_child(light)
	words = Node2D.new()
	words.draw.connect(paint_words)
	add_child(words)


func burst(at: Vector2, amount: int, color: Color, speed: float, wide := 11.0) -> void:
	for i in amount:
		if sparks.size() >= MOST_SPARKS:
			return
		var spark := Spark.new()
		spark.at = at
		spark.speed = Vector2.from_angle(rng.randf() * TAU) * speed * rng.randf_range(0.25, 1.0)
		spark.fade = rng.randf_range(0.9, 1.9)
		spark.wide = wide * rng.randf_range(0.6, 1.2)
		spark.color = color
		sparks.append(spark)


func ring(at: Vector2, wide: float, color: Color, life := 0.55) -> void:
	var one := Ring.new()
	one.at = at
	one.wide = wide
	one.color = color
	one.life = life
	rings.append(one)


func note(at: Vector2, text: String, color: Color, big := 26, life := 1.3) -> Note:
	var one := Note.new()
	one.at = at
	one.text = text
	one.color = color
	one.big = big
	one.life = life
	notes.append(one)
	return one


func advance(delta: float) -> void:
	var slow := exp(-2.4 * delta)
	flash = maxf(0.0, flash - delta * 1.6)
	for i in range(sparks.size() - 1, -1, -1):
		var spark := sparks[i]
		spark.life -= spark.fade * delta
		spark.speed *= slow
		spark.at += spark.speed * delta
		if spark.life <= 0.0:
			sparks[i] = sparks[-1]
			sparks.pop_back()
	for i in range(rings.size() - 1, -1, -1):
		rings[i].age += delta
		if rings[i].age >= rings[i].life:
			rings.remove_at(i)
	for i in range(notes.size() - 1, -1, -1):
		var one := notes[i]
		one.age += delta
		one.punch = maxf(0.0, one.punch - delta * 5.0)
		one.at.y -= 30.0 * delta * clampf(one.age * 1.5, 0.2, 1.0)
		if one.age >= one.life:
			notes.remove_at(i)
	light.queue_redraw()
	words.queue_redraw()


func paint_light() -> void:
	if flash > 0.0:
		light.draw_rect(Rect2(Vector2.ZERO, size), Color(1.0, 0.72, 0.30, 0.42 * flash * flash))
	for spark in sparks:
		var wide := spark.wide * (0.5 + spark.life * 0.5)
		light.draw_texture_rect(Textures.glow, Rect2(spark.at.x - wide, spark.at.y - wide, wide * 2.0, wide * 2.0), false,
			Color(spark.color, minf(spark.life * 1.6, 1.0)))
	for one in rings:
		var t := one.age / one.life
		light.draw_arc(one.at, one.wide * (0.25 + 0.75 * (1.0 - pow(1.0 - t, 2.5))), 0.0, TAU, 48,
			Color(one.color, (1.0 - t) * 0.7), 1.0 + 3.0 * (1.0 - t), true)


func paint_words() -> void:
	var font := Style.bold()
	for one in notes:
		var fade := clampf((one.life - one.age) * 2.2, 0.0, 1.0) * minf(one.age * 12.0, 1.0)
		var scale_by := 1.0 + one.punch * 0.22
		words.draw_set_transform(one.at, 0.0, Vector2.ONE * scale_by)
		# a soft shadow, or the numbers drown in the moon
		var wide := font.get_string_size(one.text, HORIZONTAL_ALIGNMENT_LEFT, -1, one.big).x * 0.5 + one.big * 1.1
		var tall := one.big * 1.25 + (14.0 if one.small else 0.0)
		words.draw_texture_rect(Textures.glow, Rect2(-wide, -one.big * 0.35 - tall + (8.0 if one.small else 0.0), wide * 2.0, tall * 2.0), false, Color(Style.INK, 0.62 * fade))
		Style.text(words, font, Vector2.ZERO, one.text, one.big, Color(one.color, fade), HORIZONTAL_ALIGNMENT_CENTER)
		if one.small:
			Style.text(words, font, Vector2(0.0, 23.0), one.small, 17 if one.big < 44 else 21, Color(one.color, fade * 0.95), HORIZONTAL_ALIGNMENT_CENTER)
