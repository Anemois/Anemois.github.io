class_name Dive
extends Node2D
## The way from one depth to another. It moves the whole picture (zoom) and closes and opens a round veil over
## it. The first time in a new depth it is an event of about two seconds, after that well under one.

const FIRST := 2.6
const QUICK := 0.75

class Bubble:
	var way := Vector2.ZERO
	var far := 0.0
	var wide := 0.0


## the veil is closed: now the place can change
signal turned(to: int)
signal done(to: int)

var veil := ColorRect.new()
var look := ShaderMaterial.new()
var bubbles: Array[Bubble] = []
var from := 0
var to := 0
var first := false
var age := -1.0
var half := false
var size := Vector2(1280, 720)
var middle := Vector2(640, 330)
var goal := Vector2(640, 330)
var rng := RandomNumberGenerator.new()


func _init() -> void:
	look.shader = preload("res://scene/dive.gdshader")
	veil.material = look
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(veil)
	visible = false


func fit(area: Vector2) -> void:
	size = area
	veil.size = area
	look.set_shader_parameter("size", area)


func busy() -> bool:
	return age >= 0.0


func start(now: int, next: int, hole: Vector2, new_one: bool) -> void:
	from = now
	to = next
	first = new_one
	age = 0.0
	half = false
	middle = hole
	visible = true
	bubbles.clear()
	for i in 60 if first else 16:
		var one := Bubble.new()
		one.way = Vector2.from_angle(rng.randf() * TAU)
		one.far = rng.randf()
		one.wide = rng.randf_range(4.0, 15.0)
		bubbles.append(one)


func long() -> float:
	return FIRST if first else QUICK


func advance(delta: float) -> void:
	if not busy():
		return
	age += delta
	if not half and age >= long() * 0.5:
		half = true
		middle = size * Vector2(0.5, 0.45)
		turned.emit(to)
	if age >= long():
		age = -1.0
		visible = false
		done.emit(to)
		return
	var t := age / long() * 2.0
	var closing := t < 1.0
	# while the new place still grows, the veil hides its edges
	var open := 1.35 * pow(1.0 - t, 1.6) if closing else (t - 1.0) * 0.88 + maxf(0.0, t - 1.5) * 1.1
	look.set_shader_parameter("middle", middle)
	look.set_shader_parameter("open", open)
	look.set_shader_parameter("tint", TINTS[maxi(from, to) - 1])
	look.set_shader_parameter("haze", sin(PI * t * 0.5))
	queue_redraw()


## The haze of the water one passes through.
const TINTS: Array[Color] = [Color("0e2c1c"), Color("0b0a2e")]


## How the picture below is moved: the old place rushes past, the new one settles.
func view() -> Transform2D:
	if not busy():
		return Transform2D.IDENTITY
	var t := age / long() * 2.0
	var sinking := to > from
	var zoom := 1.0
	if t < 1.0:
		zoom = 1.0 + (1.7 if sinking else -0.12) * t * t
	else:
		zoom = 1.0 - 0.12 * pow(maxf(0.0, 1.5 - t) * 2.0, 2.0) if sinking else 1.0 + 0.8 * pow(2.0 - t, 2.5)
	return Transform2D(0.0, Vector2.ONE * zoom, 0.0, middle - middle * zoom)


func _draw() -> void:
	if not busy():
		return
	var t := age / long()
	var shown := sin(PI * t)
	for one in bubbles:
		# sinking: they come up past the eye. Rising: they fall behind.
		var way := fposmod(one.far + t * (1.5 if first else 0.9) * (1.0 if to > from else -1.0), 1.0)
		var near := way * way
		var at := size * 0.5 + one.way * size.x * 0.62 * near
		var wide := one.wide * (0.3 + 2.4 * near)
		var ink := Color(0.86, 0.96, 1.0, shown * 0.75 * smoothstep(0.0, 0.2, way) * smoothstep(1.0, 0.8, way))
		draw_circle(at, wide, Color(ink, ink.a * 0.10))
		draw_arc(at, wide, 0.0, TAU, 24, Color(ink, ink.a * 0.8), 1.0 + wide * 0.06, true)
		draw_arc(at, wide * 0.68, -2.6, -1.5, 8, ink, 1.2 + wide * 0.09, true)
