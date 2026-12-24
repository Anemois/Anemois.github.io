class_name Art
extends RefCounted
# Colours and the few textures everything shares, made once in code.

const INK := Color(0.035, 0.03, 0.04)
const BONE := Color(0.93, 0.87, 0.75)
const RUST := Color(0.78, 0.27, 0.11)
const EMBER := Color(1.0, 0.56, 0.2)
# for sparks that add light: many of them together turn yellow by themselves
const HOT := Color(0.9, 0.36, 0.1)
const GOLD := Color(1.0, 0.82, 0.48)
const COLD := Color(0.62, 0.82, 0.95)
const DIM := Color(0.50, 0.46, 0.42)

static var glow: Texture2D
static var falloff: Texture2D
static var splat: Texture2D
static var add: CanvasItemMaterial
static var flat: CanvasItemMaterial


static func prepare() -> void:
	if glow != null:
		return
	glow = _disc([0.0, 0.25, 0.6, 1.0], [Color(1, 1, 1, 1), Color(1, 1, 1, 0.5), Color(1, 1, 1, 0.1), Color(1, 1, 1, 0)], 64)
	falloff = _disc([0.0, 1.0], [Color.WHITE, Color.BLACK], 256)
	splat = _splat()
	add = CanvasItemMaterial.new()
	add.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	add.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED
	flat = CanvasItemMaterial.new()
	flat.light_mode = CanvasItemMaterial.LIGHT_MODE_UNSHADED


static func _disc(offsets: Array, colors: Array, size: int) -> GradientTexture2D:
	var ramp := Gradient.new()
	ramp.offsets = PackedFloat32Array(offsets)
	ramp.colors = PackedColorArray(colors)
	var texture := GradientTexture2D.new()
	texture.gradient = ramp
	texture.width = size
	texture.height = size
	texture.fill = GradientTexture2D.FILL_RADIAL
	texture.fill_from = Vector2(0.5, 0.5)
	texture.fill_to = Vector2(1.0, 0.5)
	return texture


# A ragged blot of ash.
static func _splat() -> ImageTexture:
	var noise := FastNoiseLite.new()
	noise.frequency = 0.09
	var image := Image.create(64, 64, false, Image.FORMAT_RGBA8)
	for y in 64:
		for x in 64:
			var p := Vector2(x - 31.5, y - 31.5) / 32.0
			var v := 0.62 - p.length() + noise.get_noise_2d(p.normalized().x * 26.0, p.normalized().y * 26.0) * 0.8 * p.length() + noise.get_noise_2d(x * 2.0, y * 2.0) * 0.25
			image.set_pixel(x, y, Color(1, 1, 1, clampf(v * 9.0, 0.0, 1.0)))
	return ImageTexture.create_from_image(image)


static func disc(on: CanvasItem, p: Vector2, r: float, color: Color) -> void:
	on.draw_texture_rect(glow, Rect2(p.x - r, p.y - r, r * 2.0, r * 2.0), false, color)


# A tongue of fire standing on p.
static func fire(on: CanvasItem, p: Vector2, size: float, time: float, lean := 0.0) -> void:
	var colors := [Color(0.85, 0.25, 0.07), EMBER, Color(1.0, 0.86, 0.5), Color(1.0, 0.98, 0.88)]
	for layer in 4:
		var s := size * (1.0 - layer * 0.235)
		# too small to be drawn as a shape: far from the origin its corners would be rounded into one another
		if s < 4.0:
			break
		var points := PackedVector2Array()
		for i in 13:
			var a := PI * (i / 12.0)
			# round below, pointed above
			var y := -(1.0 - cos(a)) * 0.5
			var wide := sin(a) * (0.42 + 0.2 * y) * (1.0 + 0.6 * y)
			var wave := sin(time * 11.0 + y * 5.0 + layer * 1.3) * 0.12 * -y + sin(time * 17.0 + y * 9.0) * 0.06 * -y
			points.append(Vector2(wide + wave + lean * y * y, y * 1.45 + 0.12) * s)
		for i in range(11, 0, -1):
			var a := PI * (i / 12.0)
			var y := -(1.0 - cos(a)) * 0.5
			var wide := sin(a) * (0.42 + 0.2 * y) * (1.0 + 0.6 * y)
			var wave := sin(time * 11.0 + y * 5.0 + layer * 1.3) * 0.12 * -y + sin(time * 17.0 + y * 9.0) * 0.06 * -y
			points.append(Vector2(-wide + wave + lean * y * y, y * 1.45 + 0.12) * s)
		for i in points.size():
			points[i] += p
		on.draw_colored_polygon(points, colors[layer])


# A cut-out shape: a lit rim on the side the light comes from, ink on top.
static func cut(on: CanvasItem, points: PackedVector2Array, body: Color, rim: Color, side: Vector2) -> void:
	on.draw_colored_polygon(Transform2D(0.0, side) * points, rim)
	on.draw_colored_polygon(points, body)
