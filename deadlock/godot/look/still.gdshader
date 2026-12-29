shader_type spatial;
// Everything in the room that doesn't move. Its light was worked out once (dev/deadlock/office3d/) and lies in one
// picture; nothing here asks the lamps again. On top come the skins, and what shines only from where you stand.
render_mode unshaded, shadows_disabled;

uniform sampler2D light : filter_linear_mipmap, repeat_disable;
uniform sampler2DArray skins : filter_linear_mipmap_anisotropic, repeat_enable;
// the same as BRIGHTEST in bake.py
const float BRIGHTEST = 6.0;
// skins from here on are single pictures, not patterns
const float CARDS = 7.5;

// what is mirrored in varnish and brass: middle and half size of the door's pane, the light over the board, the window
const vec3 PANE = vec3(3.06, 1.48, -3.03);
const vec2 PANE_HALF = vec2(0.32, 0.50);
const vec3 TUBE = vec3(0.0, 2.757, -2.70);
const vec3 BULB = vec3(-0.35, 1.13, 1.24);
const vec3 STREET = vec3(-8.2, 2.85, 0.2);

varying vec3 at;
varying vec3 facing;
varying flat float skin;


void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	facing = MODEL_NORMAL_MATRIX * NORMAL;
	skin = floor(COLOR.b * 255.0 + 0.25);
}


float lobe(vec3 way, vec3 to, float sharp) {
	return pow(max(dot(way, normalize(to - at)), 0.0), sharp);
}


void fragment() {
	float tone = COLOR.r * COLOR.r, gloss = COLOR.g, glow = COLOR.a * COLOR.a * 10.0;
	float stored = texture(light, UV2).r;
	float lit = stored * stored * stored * BRIGHTEST;

	float pattern = texture(skins, vec3(UV, skin)).r;
	float close = skin < CARDS ? texture(skins, vec3(UV * 5.7 + 0.37, skin)).r - 0.5 : 0.0;
	float paint = tone * max(0.0, 1.0 + (pattern - 0.5) * (skin < CARDS ? 3.0 : 2.0) + close * 0.8);

	vec3 n = normalize(facing), from = normalize(at - CAMERA_POSITION_WORLD);
	n = FRONT_FACING ? n : -n;
	float grazing = 1.0 - max(dot(-from, n), 0.0);
	float mirror = gloss * gloss * (0.05 + 0.95 * pow(grazing, 5.0));
	vec3 way = reflect(from, n);
	// worn varnish shines in patches
	float rough = 1.0 - 0.75 * gloss + 0.8 * (0.5 - pattern) + close * 0.4;

	// the pane is seen in floor and desk as a long smear: sharp across, blurred along
	float far = (PANE.z - at.z) / min(way.z, -1e-3);
	vec3 hit = at + way * far;
	float spread = far * (0.03 + 0.16 * max(rough, 0.0));
	float pane = way.z < 0.0 ? (1.0 - smoothstep(PANE_HALF.x - spread * 0.6, PANE_HALF.x + spread, abs(hit.x - PANE.x)))
		* (1.0 - smoothstep(PANE_HALF.y - spread * 2.0, PANE_HALF.y + spread * 5.0, abs(hit.y - PANE.y))) : 0.0;
	pane *= PANE_HALF.x / (PANE_HALF.x + spread) * (0.3 + 1.4 * pattern);

	float sharp = mix(12.0, 260.0, gloss * gloss);
	vec3 tube = vec3(clamp(at.x + way.x * (TUBE.z - at.z) / (abs(way.z) < 1e-3 ? 1e-3 : way.z), -0.59, 0.59), TUBE.yz);
	// a lamp shines only where its light falls: the baked light says so
	float seen = smoothstep(0.02, 0.5, lit);
	float shine = mirror * (pane * 0.8 + lobe(way, tube, sharp) * 0.8)
		+ gloss * seen * (lobe(way, BULB, sharp) * 1.6 + lobe(way, STREET, sharp) * 0.8) * (0.35 + 0.65 * pattern * 1.6);

	// this renderer takes colours as a screen has them
	ALBEDO = vec3(max(1.055 * pow(paint * lit + shine + glow * pattern, 1.0 / 2.4) - 0.055, 0.0));
}
