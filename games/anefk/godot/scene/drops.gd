class_name Drops
extends Node2D
## The golden light that waits for a hand: molten light on the Pool, a goldfin circling in the Kelp, a star
## hanging in the Dark.

const WIDE := 62.0
## how large each one is drawn
const DRAWN: Array[float] = [74.0, 74.0, 104.0]

class Drop:
	var at := Vector2.ZERO
	var from := Vector2.ZERO
	var goal := Vector2.ZERO
	var heading := 0.0
	var age := 0.0
	var beat := 0.0


## one has washed in
signal landed(at: Vector2)

var all: Array[Drop] = []
var area := Rect2(100, 100, 1000, 500)
var where := 0
## 1 while another one plays: the ones that wait step back
var back := 0.0
var looks: Array[ShaderMaterial] = []
## warm light around a waiting goldfin, or it is lost among the starfish
var halo := Node2D.new()
var rng := RandomNumberGenerator.new()


func _init() -> void:
	for shader: Shader in [preload("res://scene/gold/drop.gdshader"), preload("res://scene/gold/goldfin.gdshader"), preload("res://scene/gold/goldstar.gdshader")]:
		looks.append(Textures.shaded(shader))
	material = looks[0]
	halo.material = Textures.additive()
	halo.show_behind_parent = true
	halo.draw.connect(paint_halo)
	add_child(halo)


## Another place: those of the rules come in anew, as what they are there.
func go_to(place: int) -> void:
	where = place
	material = looks[place]
	all.clear()
	queue_redraw()


## Comes in from outside.
func add() -> void:
	var drop := Drop.new()
	var turn := rng.randf() * TAU
	for tries in 12:
		turn = rng.randf() * TAU
		drop.goal = area.get_center() + Vector2(cos(turn), sin(turn)) * area.size * 0.5 * rng.randf_range(0.3, 0.72)
		var free := true
		for other in all:
			free = free and other.goal.distance_to(drop.goal) > 150.0
		if free:
			break
	drop.from = area.get_center() + Vector2(cos(turn), sin(turn)) * area.size * 0.62
	if where == 2:
		# sinks out of the black from just above
		drop.from = drop.goal - Vector2(0.0, 70.0)
	drop.at = drop.from
	drop.beat = rng.randf()
	all.append(drop)


func at(point: Vector2) -> int:
	for i in all.size():
		if all[i].age > 0.3 and all[i].at.distance_to(point) < WIDE:
			return i
	return -1


func advance(delta: float) -> void:
	for drop in all:
		var before := drop.age
		drop.age += delta
		drop.beat = fposmod(drop.beat + delta * [0.16, 1.1, 0.22][where], 1.0)
		var t := clampf(drop.age / 2.6, 0.0, 1.0)
		var to := drop.from.lerp(drop.goal, 1.0 - pow(1.0 - t, 3.0))
		if where == 1:
			to += Vector2.from_angle(drop.age * 1.15) * Vector2(34.0, 24.0) * t
			var way := to - drop.at
			if way.length_squared() > 0.01:
				drop.heading = lerp_angle(drop.heading, way.angle(), 1.0 - exp(-8.0 * delta))
		else:
			to += Vector2(sin(drop.age * 0.7), cos(drop.age * 0.9)) * 7.0
		drop.at = to
		if before < 1.2 and drop.age >= 1.2:
			landed.emit(drop.at)
	if all:
		queue_redraw()


func _draw() -> void:
	halo.queue_redraw()
	for drop in all:
		var wide := DRAWN[where] * minf(1.0, drop.age * 1.5)
		var squash := Vector2.ONE
		if where == 0:
			var wave := 0.04 * sin(drop.age * 2.6) + 0.30 * exp(-drop.age * 1.3) * sin(drop.age * 9.0)
			squash = Vector2(1.0 + wave, 1.0 - wave)
		draw_set_transform(drop.at, drop.heading, squash)
		draw_rect(Rect2(-wide, -wide, wide * 2.0, wide * 2.0), Color(drop.beat, 0.85, 0.0, minf(1.0, drop.age * 2.0) * (1.0 - 0.75 * back)))


func paint_halo() -> void:
	if where != 1:
		return
	for drop in all:
		var seen := minf(1.0, drop.age) * (1.0 - back)
		var wide := 118.0 + 10.0 * sin(drop.age * 2.4)
		halo.draw_texture_rect(Textures.glow, Rect2(drop.at.x - wide, drop.at.y - wide, wide * 2.0, wide * 2.0), false, Color(1.0, 0.66, 0.20, 0.62 * seen))
		var t := fposmod(drop.age * 0.45, 1.0)
		halo.draw_arc(drop.at, 34.0 + 46.0 * t, 0.0, TAU, 48, Color(1.0, 0.82, 0.42, 0.8 * (1.0 - t) * seen), 2.4, true)
