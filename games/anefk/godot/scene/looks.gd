class_name Looks
## How each species looks: its colours, size and how many are drawn at most.
## More than that make the drawn ones bigger instead.

const SHADERS: Array[Shader] = [
	preload("res://scene/species/glim.gdshader"), preload("res://scene/species/frill.gdshader"),
	preload("res://scene/species/jelly.gdshader"), preload("res://scene/species/star.gdshader"),
	preload("res://scene/species/ribbon.gdshader"), preload("res://scene/species/ray.gdshader"),
]
const HUES: Array[Color] = [
	Color("ffc56e"), Color("ff8d78"), Color("a996ff"), Color("ef7fae"), Color("3df0c0"), Color("8f8bff"),
]
const ACCENTS: Array[Color] = [
	Color("ff9d6b"), Color("ffe08a"), Color("ff9fd0"), Color("ffc27a"), Color("e8ff9a"), Color("ff8ade"),
]
const MOST: Array[int] = [16, 10, 9, 7, 7, 4]
## how many times as many are drawn of a kind that comes in litters
const SWARM := 2.5
## half the side of the square a body is drawn in; for the eel, half its strip's width
const RADIUS: Array[float] = [21.0, 34.0, 50.0, 46.0, 17.0, 94.0]
## how much room each one keeps around itself
const ROOM: Array[float] = [20.0, 32.0, 44.0, 46.0, 44.0, 112.0]


## swarm: it comes in litters (Budding), so its water looks crowded.
static func shown(kind: int, count: int, swarm := false) -> int:
	return mini(count, most(kind, swarm))


static func most(kind: int, swarm: bool) -> int:
	return roundi(MOST[kind] * (SWARM if swarm else 1.0))


static func scale(kind: int, count: int, molts: int, swarm := false) -> float:
	var more := log(maxf(1.0, float(count) / most(kind, swarm))) / log(2.0)
	return minf(1.0 + 0.06 * molts + 0.05 * more, 1.5)


static func material(kind: int) -> ShaderMaterial:
	var made := ShaderMaterial.new()
	made.shader = SHADERS[kind]
	made.set_shader_parameter("hue", HUES[kind])
	made.set_shader_parameter("accent", ACCENTS[kind])
	return made


## The skin a species leaves behind: the same body, pale, torn along its seams.
static func husk(kind: int) -> ShaderMaterial:
	var made := material(kind)
	made.set_shader_parameter("husk", 1.0)
	return made


## The four numbers a body's shader reads, packed in a colour (see common.gdshaderinc). tight: how near its molt.
static func info(beat: float, molts: int, flash: float, alpha: float, tight := 0.0) -> Color:
	return Color(beat, (minf(molts, 9.0) + 0.45 * clampf(tight, 0.0, 1.0)) / 10.0, flash, alpha)
