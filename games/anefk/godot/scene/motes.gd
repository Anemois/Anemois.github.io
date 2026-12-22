class_name Motes
extends Node2D
## The drifting plankton. The hand gathers it and creatures nibble at it (a nibbled mote drifts in again
## elsewhere, so they never take anything from the player).

const COLOR := Color(0.83, 0.95, 0.50)
const CATCH := 50.0

var places := PackedVector2Array()
var speeds := PackedVector2Array()
## 0 to 1 while a new one fades in
var ages := PackedFloat32Array()
var seeds := PackedFloat32Array()
var held: Array[bool] = []
var next := 0.0
var time := 0.0
var area := Rect2(100, 100, 1000, 500)
var rng := RandomNumberGenerator.new()


func _init() -> void:
	material = Textures.additive()


func fill(amount: int) -> void:
	while places.size() < amount:
		add(spot())


func spot() -> Vector2:
	var turn := rng.randf() * TAU
	return area.get_center() + Vector2(cos(turn), sin(turn)) * area.size * 0.5 * sqrt(rng.randf_range(0.02, 1.0))


func add(at: Vector2) -> void:
	places.append(at)
	speeds.append(Vector2.from_angle(rng.randf() * TAU) * 14.0)
	ages.append(0.0)
	seeds.append(rng.randf() * 100.0)
	held.append(false)


func remove(i: int) -> void:
	var last := places.size() - 1
	places[i] = places[last]
	speeds[i] = speeds[last]
	ages[i] = ages[last]
	seeds[i] = seeds[last]
	held[i] = held[last]
	places.resize(last)
	speeds.resize(last)
	ages.resize(last)
	seeds.resize(last)
	held.resize(last)


## A creature ate this one: it drifts in again somewhere else.
func nibble(i: int) -> void:
	places[i] = spot()
	ages[i] = 0.0


func nearest(to: Vector2, within: float) -> int:
	var best := -1
	var best_far := within * within
	for i in places.size():
		var far := places[i].distance_squared_to(to)
		if far < best_far and not held[i] and ages[i] > 0.8:
			best = i
			best_far = far
	return best


## pull: how far the lantern reaches, 0 when nobody holds it.
func advance(delta: float, lantern: Vector2, pull: float) -> void:
	time += delta
	next -= delta
	if next <= 0.0:
		next += Balance.MOTE_EVERY
		if places.size() < Balance.MOTE_MAX:
			add(spot())
	var middle := area.get_center()
	for i in places.size():
		ages[i] = minf(ages[i] + delta * 0.9, 1.0)
		var at := places[i]
		var speed := speeds[i]
		var to := lantern - at
		var far := to.length()
		held[i] = pull > 0.0 and far < CATCH
		if pull > 0.0 and far < pull:
			# inwards, and around: a spiral
			var way := to / maxf(far, 1.0)
			var inwards := clampf((far - 20.0) * 5.0, -60.0, 260.0)
			var wish := way * inwards + way.orthogonal() * (70.0 + 60.0 * (1.0 - far / pull))
			speed = speed.lerp(wish, 1.0 - exp(-7.0 * delta))
		else:
			var turn := seeds[i] + time * 0.35 + at.x * 0.006
			var wish := Vector2(cos(turn), sin(turn * 1.3 + at.y * 0.007)) * 15.0
			var out := (at - middle) / (area.size * 0.5)
			if out.length_squared() > 1.0:
				wish -= out * 30.0
			speed = speed.lerp(wish, 1.0 - exp(-1.6 * delta))
		speeds[i] = speed
		places[i] = at + speed * delta
	queue_redraw()


func _draw() -> void:
	for i in places.size():
		var shine := ages[i] * (0.75 + 0.25 * sin(time * 2.2 + seeds[i]))
		var wide := 27.0 if not held[i] else 34.0
		var at := places[i]
		draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, Color(COLOR, 0.6 * shine))
		draw_texture_rect(Textures.glow, Rect2(at.x - 8.5, at.y - 8.5, 17.0, 17.0), false, Color(1.0, 1.0, 0.85, shine))
