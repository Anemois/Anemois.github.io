class_name Textures
## Pictures made in code at the start: a soft round glow and three kinds of seamless noise.

static var glow: GradientTexture2D
static var noise: ImageTexture
static var cells: ImageTexture
static var web: ImageTexture


static func make() -> void:
	if glow:
		return
	var fade := Gradient.new()
	fade.offsets = PackedFloat32Array([0.0, 0.16, 0.40, 0.70, 1.0])
	fade.colors = PackedColorArray([Color(1, 1, 1, 1), Color(1, 1, 1, 0.66), Color(1, 1, 1, 0.26), Color(1, 1, 1, 0.07), Color(1, 1, 1, 0)])
	glow = GradientTexture2D.new()
	glow.gradient = fade
	glow.fill = GradientTexture2D.FILL_RADIAL
	glow.fill_from = Vector2(0.5, 0.5)
	glow.fill_to = Vector2(1.0, 0.5)
	glow.width = 128
	glow.height = 128

	var soft := FastNoiseLite.new()
	soft.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	soft.seed = 4
	soft.frequency = 0.012
	soft.fractal_octaves = 4
	noise = pack(soft)

	# the distance to the nearest of many scattered points: pebbles, caustics
	var points := FastNoiseLite.new()
	points.noise_type = FastNoiseLite.TYPE_CELLULAR
	points.seed = 9
	points.frequency = 0.045
	points.fractal_type = FastNoiseLite.FRACTAL_NONE
	points.cellular_distance_function = FastNoiseLite.DISTANCE_EUCLIDEAN
	points.cellular_return_type = FastNoiseLite.RETURN_DISTANCE
	cells = ImageTexture.create_from_image(points.get_seamless_image(256, 256))
	# dark lines halfway between the points
	points.frequency = 0.03
	points.cellular_return_type = FastNoiseLite.RETURN_DISTANCE2_SUB
	web = ImageTexture.create_from_image(points.get_seamless_image(256, 256))


## Four different noises in one picture, one per colour, so that a shader gets them all in one look.
static func pack(from: FastNoiseLite) -> ImageTexture:
	var side := 256
	var data := PackedByteArray()
	data.resize(side * side * 4)
	for channel in 4:
		from.seed += 11
		var one := from.get_seamless_image(side, side).get_data()
		for i in one.size():
			data[i * 4 + channel] = one[i]
	return ImageTexture.create_from_image(Image.create_from_data(side, side, false, Image.FORMAT_RGBA8, data))


static func additive() -> CanvasItemMaterial:
	var material := CanvasItemMaterial.new()
	material.blend_mode = CanvasItemMaterial.BLEND_MODE_ADD
	return material


static func shaded(shader: Shader) -> ShaderMaterial:
	var material := ShaderMaterial.new()
	material.shader = shader
	material.set_shader_parameter("noise", noise)
	material.set_shader_parameter("cells", cells)
	material.set_shader_parameter("web", web)
	return material
