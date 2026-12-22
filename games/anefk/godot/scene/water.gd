class_name Water
extends ColorRect
## The surface: keeps the ripples and hands them to the shader.

const MOST := 12
const LIFE := 3.2

var ripples := PackedVector4Array()
var used := 0
var surface: ShaderMaterial


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE
	ripples.resize(MOST)
	surface = Textures.shaded(preload("res://scene/water.gdshader"))
	material = surface


func fit(area: Vector2) -> void:
	size = area
	surface.set_shader_parameter("size", area)
	surface.set_shader_parameter("moon", moon())


func moon() -> Vector2:
	return Vector2(size.x * 0.665, size.y * 0.335)


func ripple(at: Vector2, strength: float) -> void:
	var slot := used
	if used < MOST:
		used += 1
	else:
		# the oldest one makes room
		slot = 0
		for i in MOST:
			if ripples[i].z * (2.0 - ripples[i].w) > ripples[slot].z * (2.0 - ripples[slot].w):
				slot = i
	ripples[slot] = Vector4(at.x, at.y, 0.0, strength)


func advance(delta: float) -> void:
	var i := 0
	while i < used:
		ripples[i].z += delta
		if ripples[i].z > LIFE:
			used -= 1
			ripples[i] = ripples[used]
		else:
			i += 1
	surface.set_shader_parameter("ripples", ripples)
	surface.set_shader_parameter("ripple_count", used)
