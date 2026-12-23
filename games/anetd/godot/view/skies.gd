class_name Skies
extends RefCounted
## Every height has a sky of its own: only colours, given to sky.gdshader. The top stays dark so that balloons are easy to see.

const LIST := [
	{"name": "Evening sky", "top": Color(0.125, 0.085, 0.26), "mid": Color(0.34, 0.185, 0.41), "rose": Color(0.70, 0.34, 0.45), "amber": Color(0.98, 0.64, 0.40), "tint": Color(1, 1, 1)},
	{"name": "Moonlit sky", "top": Color(0.045, 0.065, 0.19), "mid": Color(0.11, 0.16, 0.36), "rose": Color(0.24, 0.33, 0.56), "amber": Color(0.60, 0.72, 0.86), "tint": Color(0.58, 0.82, 1.22)},
	{"name": "Northern sky", "top": Color(0.035, 0.08, 0.15), "mid": Color(0.06, 0.19, 0.27), "rose": Color(0.14, 0.38, 0.40), "amber": Color(0.62, 0.78, 0.56), "tint": Color(0.52, 1.02, 0.98)},
	{"name": "Morning sky", "top": Color(0.18, 0.07, 0.20), "mid": Color(0.42, 0.15, 0.27), "rose": Color(0.78, 0.36, 0.30), "amber": Color(1.0, 0.80, 0.48), "tint": Color(1.12, 0.92, 0.78)},
]


## The evening is only for the first run; the others take turns.
static func of(height: int) -> Dictionary:
	return LIST[0] if height <= 0 else LIST[1 + (height - 1) % (LIST.size() - 1)]


## height may lie between two skies, on the way up.
static func paint(sky: ShaderMaterial, height: float) -> void:
	var from := of(floori(height))
	var to := of(ceili(height))
	for part: String in ["top", "mid", "rose", "amber", "tint"]:
		var color: Color = from[part].lerp(to[part], height - floorf(height))
		sky.set_shader_parameter(part, Vector3(color.r, color.g, color.b))
