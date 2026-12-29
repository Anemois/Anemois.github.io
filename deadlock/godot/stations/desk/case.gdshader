shader_type spatial;
// The folder that is carried to the desk. In the drawer it looks as the folders there do (stations/cabinet/folder.gdshader);
// on the way and on the desk the lamps are worked out here. No light of the scene is asked.
render_mode unshaded, shadows_disabled, cull_disabled;

uniform sampler2DArray skins : filter_linear_mipmap_anisotropic, repeat_enable;
// from the drawer (0) to the desk's light (1)
uniform float desk = 1.0;
// in hand nothing of the room comes before it: drawn this much nearer to the eye, in the same place on the screen
uniform float nearer = 1.0;
// toward the lamp over the cabinet, as strong as there
const vec3 LAMP = vec3(-0.158, 0.841, 0.517);
// the desk's own lamp and the light over it (lights.py)
const vec3 BULB = vec3(-0.35, 1.13, 1.24);
const vec3 OVER = vec3(-0.43, 2.3, 0.99);

varying vec3 at;
varying vec3 facing;
varying flat float skin;


void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	facing = MODEL_NORMAL_MATRIX * NORMAL;
	skin = floor(COLOR.b * 255.0 + 0.25);
	POSITION = PROJECTION_MATRIX * vec4((MODELVIEW_MATRIX * vec4(VERTEX, 1.0)).xyz * nearer, 1.0);
}


void fragment() {
	float pattern = texture(skins, vec3(UV, skin)).r;
	float paint = COLOR.r * COLOR.r * max(0.0, 1.0 + (pattern - 0.5) * mix(1.6, 0.8, desk));
	vec3 n = normalize(facing);
	n = FRONT_FACING ? n : -n;
	float drawer = (max(dot(n, LAMP), 0.0) * 1.2 + 0.05) * 1.2;
	vec3 to = BULB - at, up = OVER - at;
	float near = dot(to, to);
	float lit = 0.20 + 0.42 * max(dot(n, normalize(up)), 0.0) + 0.075 * max(dot(n, normalize(to)), 0.0) / (near + 0.09);
	lit = mix(drawer, lit, desk);
	ALBEDO = max(1.055 * pow(vec3(paint * lit), vec3(1.0 / 2.4)) - 0.055, vec3(0.0));
}
