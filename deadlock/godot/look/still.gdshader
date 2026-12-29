shader_type spatial;
// Everything in the room that doesn't move. Its light was worked out once (dev/deadlock/office3d/) and lies in one
// picture; nothing here asks the lamps again. On top come the skins, and what shines only from where you stand.
render_mode unshaded, shadows_disabled;

uniform sampler2D light : filter_linear_mipmap, repeat_disable;
uniform sampler2DArray skins : filter_linear_mipmap_anisotropic, repeat_enable;
// the same as BRIGHTEST in bake.py
const float BRIGHTEST = 6.0;
// skins from here on are single pictures, not patterns; from LEADS on their red lies three further
const float CARDS = 7.5;
const float LEADS = 11.5;
const vec3 RED = vec3(1.0, 0.035, 0.03);

// the light under the pointer (room/board.gd): middle on the back wall, how far it reaches, how far it is on (0 to 1); and
// the lifted lead that stands in it: middle, half size. The rest of the room steps back meanwhile
uniform vec4 glint = vec4(0.0);
uniform vec4 lifted = vec4(0.0);
const float GLINT = 1.3;
const float HUSHED = 0.42;
// the depth of the cork of the board that hangs there
uniform float glint_floor = -2.955;

// a lamp turned on for whoever stands there (stations/cabinet/): where it shines, and how far it is on
uniform vec4 beam = vec4(0.0);

// at the line-up the light closes in on whoever steps forward (stations/lineup/): z, y, how far it reaches, how far it is on
uniform vec4 stage = vec4(0.0);

// what is mirrored in varnish and brass: middle and half size of the door's pane, the light over the board, the window
const vec3 PANE = vec3(3.06, 1.48, -3.03);
const vec2 PANE_HALF = vec2(0.32, 0.50);
const vec3 TUBE = vec3(0.0, 2.927, -2.70);
const vec3 BULB = vec3(-0.35, 1.13, 1.24);
const vec3 STREET = vec3(-8.2, 2.85, 0.2);

varying vec3 at;
varying vec3 facing;
varying flat float skin;
varying flat float red;


void vertex() {
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	facing = MODEL_NORMAL_MATRIX * NORMAL;
	skin = floor(COLOR.b * 255.0 + 0.25);
	red = step(31.5, skin);
	skin -= red * 32.0;
}


float lobe(vec3 way, vec3 to, float sharp) {
	return pow(max(dot(way, normalize(to - at)), 0.0), sharp);
}


void fragment() {
	float tone = COLOR.r * COLOR.r, gloss = COLOR.g, glow = COLOR.a * COLOR.a * 10.0;
	float stored = texture(light, UV2).r;
	float lit = stored * stored * stored * BRIGHTEST;
	if (glint.w > 0.0) {
		float pool = at.z < -2.7 ? max(1.0 - length(at.xy - glint.xy) / glint.z, 0.0) : 0.0;
		pool *= pool * (3.0 - 2.0 * pool);
		// the lead throws its shadow on what is behind it
		vec2 out_of = abs(at.xy - lifted.xy - vec2(0.022, -0.04)) - lifted.zw;
		float shade = at.z < glint_floor ? 1.0 - 0.8 * smoothstep(0.035, -0.03, max(out_of.x, out_of.y)) : 1.0;
		lit = mix(lit, (lit * mix(HUSHED, 1.0, min(pool * 3.0, 1.0)) + GLINT * pool) * shade, glint.w);
	}

	if (beam.w > 0.0) {
		vec3 off = at - beam.xyz;
		lit *= 1.0 + 1.35 * beam.w * exp(-dot(off, off) * 7.0);
	}

	if (stage.w > 0.0 && at.x > 2.9 && at.z > 0.9) {
		float pool = 1.0 - smoothstep(0.35, 1.0, length((at.zy - stage.xy) * vec2(1.0, 0.8)) / stage.z);
		lit *= mix(1.0, 0.10 + 1.0 * pool, stage.w);
	}

	float pattern = texture(skins, vec3(UV, skin)).r;
	// print on the leads: black stays black in the brightest light
	pattern = skin > LEADS ? pattern * pattern * 1.15 : pattern;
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
	vec3 ink = mix(vec3(1.0), RED, red);
	vec3 whole = paint * lit * ink + shine + glow * pattern;
	if (skin > LEADS) {
		float marked = smoothstep(0.05, 0.6, texture(skins, vec3(UV, skin + 3.0)).r);
		whole = mix(whole, 0.40 * lit * RED, marked);
	}
	ALBEDO = max(1.055 * pow(whole, vec3(1.0 / 2.4)) - 0.055, vec3(0.0));
}
