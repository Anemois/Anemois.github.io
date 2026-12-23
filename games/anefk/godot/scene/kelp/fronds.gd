class_name Fronds
extends Node2D
## Kelp seen from above: long strips that stream with the current. Built once; the shader moves them.

const JOINTS := 14

class Frond:
	var at := Vector2.ZERO
	var long := 0.0
	var wide := 0.0
	var angle := 0.0
	var info := Color.WHITE


var all: Array[Frond] = []


func _init() -> void:
	material = Textures.shaded(preload("res://scene/kelp/frond.gdshader"))


func clear() -> void:
	all.clear()
	queue_redraw()


## bright: 0 a dark outline, 1 full light. soft: how far out of focus, 0 to 1.
func grow(at: Vector2, long: float, wide: float, angle: float, bright: float, soft := 0.0) -> void:
	var one := Frond.new()
	one.at = at
	one.long = long
	one.wide = wide
	one.angle = angle
	# the last number: how many blades fit on the strip
	one.info = Color(fposmod(all.size() * 0.618, 1.0), bright, soft, clampf(long / (wide * 0.62) / 60.0, 0.0, 1.0))
	all.append(one)
	queue_redraw()


func _draw() -> void:
	for one in all:
		var order := PackedInt32Array()
		var points := PackedVector2Array()
		var skin := PackedVector2Array()
		for i in JOINTS:
			var t := float(i) / (JOINTS - 1)
			# a slight bow, so that no two run quite parallel
			var way := Vector2.from_angle(one.angle + sin(t * 2.6 + one.info.r * 6.0) * 0.10)
			var spot := one.at + way * one.long * t
			var side := way.orthogonal() * one.wide
			points.append_array([spot - side, spot + side])
			skin.append_array([Vector2(t, 0.0), Vector2(t, 1.0)])
			if i > 0:
				var n := i * 2
				order.append_array([n - 2, n - 1, n, n - 1, n + 1, n])
		RenderingServer.canvas_item_add_triangle_array(get_canvas_item(), order, points, PackedColorArray([one.info]), skin)
