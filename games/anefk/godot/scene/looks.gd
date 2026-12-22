class_name Looks
## How each species looks: its colours, size and how many are drawn at most (40 together).
## More than that make the drawn ones bigger instead.

const SHADERS: Array[Shader] = [
	preload("res://scene/species/glim.gdshader"), preload("res://scene/species/frill.gdshader"),
	preload("res://scene/species/jelly.gdshader"), preload("res://scene/species/star.gdshader"),
	preload("res://scene/species/ribbon.gdshader"), preload("res://scene/species/ray.gdshader"),
]
const HUES: Array[Color] = [
	Color("ffc56e"), Color("ff8d78"), Color("a996ff"), Color("ef7fae"), Color("6fdcbb"), Color("f2e2ae"),
]
const ACCENTS: Array[Color] = [
	Color("ff9d6b"), Color("ffe08a"), Color("ff9fd0"), Color("ffc27a"), Color("f7f0a8"), Color("8fd8ff"),
]
const MOST: Array[int] = [12, 8, 6, 5, 5, 4]
## half the side of the square a body is drawn in; for the eel, half its strip's width
const RADIUS: Array[float] = [21.0, 34.0, 46.0, 40.0, 17.0, 98.0]


static func shown(kind: int, count: int) -> int:
	return mini(count, MOST[kind])


static func scale(kind: int, count: int, molts: int) -> float:
	var more := log(maxf(1.0, float(count) / MOST[kind])) / log(2.0)
	return minf(1.0 + 0.06 * molts + 0.05 * more, 1.5)


static func material(kind: int) -> ShaderMaterial:
	var made := ShaderMaterial.new()
	made.shader = SHADERS[kind]
	made.set_shader_parameter("hue", HUES[kind])
	made.set_shader_parameter("accent", ACCENTS[kind])
	return made


## The four numbers a body's shader reads, packed in a colour (see common.gdshaderinc).
static func info(beat: float, molts: int, flash: float, alpha: float) -> Color:
	return Color(beat, minf(molts, 9.0) / 10.0, flash, alpha)
