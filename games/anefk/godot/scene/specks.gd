class_name Specks
extends Node2D
## Many small specks that a vertex shader moves, so they cost no script time: drift in the kelp, snow in the dark.

var most := 0
var wide := 0.0
var look: ShaderMaterial


func _init(shader: Shader, amount: int, size: float, color: Color) -> void:
	most = amount
	wide = size
	look = ShaderMaterial.new()
	look.shader = shader
	look.set_shader_parameter("tint", color)
	material = look


func fit(area: Vector2) -> void:
	look.set_shader_parameter("size", area)
	# the shader puts them all over the screen, wherever they are drawn
	RenderingServer.canvas_item_set_custom_rect(get_canvas_item(), true, Rect2(-area, area * 3.0))
	queue_redraw()


func _draw() -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = 8
	for i in most:
		draw_texture_rect(Textures.glow, Rect2(-wide, -wide, wide * 2.0, wide * 2.0), false,
			Color(rng.randf(), rng.randf(), rng.randf(), rng.randf()))
