shader_type spatial;
// The folders in the drawer. They come and go, so no light is painted on them: it is worked out here from the lamp over
// the cabinet, the darkness between folders and the skins. No light of the scene is asked.
render_mode unshaded, shadows_disabled;

uniform sampler2DArray skins : filter_linear_mipmap_anisotropic, repeat_enable;
// how far the folder that is pointed at is up (0 to 1)
uniform float held = 0.0;
// another folder stands right before it (1), or nothing (0)
uniform float crowd = 1.0;
// toward the lamp over the cabinet (lights.py), as strong as it is there; what comes from the walls
const vec3 LAMP = vec3(-0.158, 0.841, 0.517);
const float STRONG = 1.2;
const float WALLS = 0.05;
// a folder's height without its tab (things.py)
const float HIGH = 0.22;

varying vec3 facing;
varying float up;
varying flat float skin;


void vertex() {
	facing = MODEL_NORMAL_MATRIX * NORMAL;
	up = VERTEX.y / HIGH;
	skin = floor(COLOR.b * 255.0 + 0.25);
}


void fragment() {
	float pattern = texture(skins, vec3(UV, skin)).r;
	float paint = COLOR.r * COLOR.r * max(0.0, 1.0 + (pattern - 0.5) * 1.6);
	vec3 n = normalize(facing);
	// the lower, the less light comes in between this folder and the next
	float open = mix(0.10, 1.0, smoothstep(mix(-0.3, 0.62, crowd), mix(1.2, 1.12, crowd), up + held * 0.1));
	float lit = (max(dot(n, LAMP), 0.0) * STRONG + WALLS) * open * (1.0 + 0.3 * held);
	ALBEDO = max(1.055 * pow(vec3(paint * lit), vec3(1.0 / 2.4)) - 0.055, vec3(0.0));
}
