class_name Rocks
extends Node2D
## The wet stones around the pool. They stand back as the pool grows, so a puddle becomes a basin.

class Rock:
	var at := Vector2.ZERO
	var out := Vector2.ZERO
	var wide := 0.0
	var tall := 1.0
	var turn := 0.0
	var info := Color.WHITE


var rocks: Array[Rock] = []
var area := Vector2.ZERO
var drawn := -1.0


func _init() -> void:
	material = Textures.shaded(preload("res://scene/pool/rock.gdshader"))


## Where the open water is when the floor has opened this far (0 to 1); creatures and motes stay in it.
static func water(size: Vector2, open: float) -> Rect2:
	var back := smoothstep(0.0, 1.0, open)
	var room := Vector2(size.x * lerpf(0.62, 0.90, back), (size.y - 90.0) * lerpf(0.72, 0.90, back))
	return Rect2(size * Vector2(0.5, 0.435) - room * 0.5, room)


## The middle of the dark that opens in the floor, clear of the moon.
static func hole(size: Vector2) -> Vector2:
	return size * Vector2(0.40, 0.49)


func fit(size: Vector2) -> void:
	area = size
	rocks.clear()
	drawn = -1.0
	var rng := RandomNumberGenerator.new()
	rng.seed = 21
	var middle := size * Vector2(0.5, 0.46)
	# the outer ones last, so they lie on top
	for ring in 3:
		var amount := [30, 26, 22][ring] as int
		for i in amount:
			var rock := Rock.new()
			var a := TAU * (i + rng.randf_range(-0.3, 0.3)) / amount + ring * 0.1
			# a superellipse: rounder than the window, squarer than an ellipse
			var way := Vector2(cos(a), sin(a))
			var square := pow(pow(absf(way.x), 3.0) + pow(absf(way.y), 3.0), -1.0 / 3.0)
			var far := 0.80 + ring * 0.13 + rng.randf_range(-0.035, 0.05)
			rock.at = middle + way * square * size * 0.5 * far
			rock.out = way * square * size * Vector2(0.17, 0.25)
			rock.wide = rng.randf_range(48.0, 84.0) * (1.0 + ring * 0.32)
			rock.tall = rng.randf_range(0.72, 1.0)
			rock.turn = rng.randf_range(-0.35, 0.35)
			var lit := clampf(1.15 - (rock.at - size * Vector2(0.665, 0.3)).length() / size.x * 0.95, 0.35, 1.0)
			rock.info = Color(rng.randf(), lit, 0.0, 1.0)
			rocks.append(rock)


func show_open(open: float) -> void:
	drawn = open
	queue_redraw()


func _draw() -> void:
	var back := smoothstep(0.0, 1.0, drawn)
	for i in rocks.size():
		var rock := rocks[i]
		# the inner stones go under one by one
		var wide := rock.wide * (1.0 - 0.35 * back * float(i % 3) * 0.5)
		draw_set_transform(rock.at + rock.out * back * (0.75 + 0.5 * float(i % 4) / 3.0), rock.turn)
		draw_rect(Rect2(-wide * 1.2, -wide * rock.tall * 1.2, wide * 2.4, wide * rock.tall * 2.4), rock.info)
