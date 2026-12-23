class_name Place
extends RefCounted
## One depth to look at: what is painted under the creatures, over them, and how its water behaves.
## World shows one at a time; a hidden place costs nothing.

var below := Node2D.new()
var above := Node2D.new()
## the surface pass: reads the screen, bends it with the ripples
var surface: ShaderMaterial
var size := Vector2(1280, 720)
## where creatures and motes stay
var area := Rect2(100, 100, 1000, 500)
## where one sinks further down
var hole := Vector2(640, 330)
## the colour of the motes, how strongly creatures glow, and where the water carries things
var tint := Color(0.83, 0.95, 0.50)
var glow := 1.0
var current := Vector2.ZERO


func fit(to: Vector2) -> void:
	size = to
	surface.set_shader_parameter("size", to)


## Called when the place comes into view and when it goes.
func show(on: bool) -> void:
	below.visible = on
	above.visible = on


func advance(_delta: float, _pool: Pool) -> void:
	pass


## A full-screen part that never takes a click.
static func sheet(look: Material) -> ColorRect:
	var made := ColorRect.new()
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	made.material = look
	return made


static func picture(of: Still, look: Material = null) -> TextureRect:
	var made := TextureRect.new()
	made.texture = of.get_texture()
	made.expand_mode = TextureRect.EXPAND_IGNORE_SIZE
	made.mouse_filter = Control.MOUSE_FILTER_IGNORE
	made.material = look
	return made
