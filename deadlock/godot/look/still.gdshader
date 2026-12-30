shader_type spatial;
// Everything in the room that doesn't move. Its light was worked out once (dev/deadlock/office3d/) and lies in one
// picture; nothing here asks the lamps again. On top come the skins, and what shines only from where you stand.
render_mode unshaded, shadows_disabled;

uniform sampler2D light : filter_linear_mipmap, repeat_disable;
uniform sampler2DArray skins : filter_linear_mipmap_anisotropic, repeat_enable;
// the same as BRIGHTEST in bake.py
const float BRIGHTEST = 6.0;
// the order of the skins (office3d/skins.py): repeating surfaces, then scanned models' own pictures, then cards
const float MODELS = 6.5;
const float CARDS = 10.5;
// how much lighter than its middle a model's picture goes (RANGE in scans.py)
const float RANGE = 4.0;

// a lamp turned on for whoever stands there (stations/cabinet/): where it shines, and how far it is on
uniform vec4 beam = vec4(0.0);
// what the match projector throws on the left wall (stations/projector/): its middle and half size there (z, y), and how far it is on. The room's
// lamps go down with it
uniform vec4 picture = vec4(0.0, 0.0, 1.0, 1.0);
uniform float shown = 0.0;
const float SCREEN = -3.99;
// the map on the table (stations/table/): its middle and half size (x, z), and how far the lamp has narrowed to it
uniform vec4 sheet = vec4(0.0, 0.0, 1.0, 1.0);
uniform float narrowed = 0.0;
const float TABLE = 0.80;
// a car that passes in the street (room/room.gd): where its lights are, and how bright. They come in through the blinds, whose gaps wander over
// wall and ceiling. Never onto the linen of the board: the page's leads are read there
uniform vec4 car = vec4(0.0);
const float LINEN = 6.0;
// the window as in office3d/things.py: its wall, its sides (z), the highest gap, how far the gaps are apart and how many there are
const float PANES = -3.92;
const vec2 SIDES = vec2(-2.75, -1.05);
const float TOP = 2.5;
const float DROP = 0.09;
const float GAPS = 16.0;

// what is mirrored in varnish and brass: middle and half size of the door's pane, the lamps over the board (as one row), the desk's, the street's
const vec3 PANE = vec3(3.06, 1.48, -3.03);
const vec2 PANE_HALF = vec2(0.32, 0.50);
const vec3 TUBE = vec3(0.98, 2.82, -2.34);
const vec3 BULB = vec3(-0.45, 1.07, 1.26);
const vec3 STREET = vec3(-8.2, 2.9, 2.36);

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
	if (beam.w > 0.0) {
		vec3 off = at - beam.xyz;
		lit *= 1.0 + 1.35 * beam.w * exp(-dot(off, off) * 7.0);
	}

	lit *= 1.0 - 0.93 * shown;
	// the wood, and the floor round the table, step back from the map: a glow round it, then nearly dark
	if (narrowed > 0.0 && at.y < TABLE) {
		vec2 off = max(abs(at.xz - sheet.xy) - sheet.zw, vec2(0.0));
		lit *= mix(1.0, 0.05 + 0.13 * exp(-length(off) * 9.0), narrowed * (1.0 - smoothstep(1.9, 3.0, length(at.xz - sheet.xy))));
	}

	float pattern = texture(skins, vec3(UV, skin)).r;
	// a surface: seen from near, more of itself in small; and in large, so that nobody sees it repeat
	float close = skin < MODELS ? texture(skins, vec3(UV * 5.7 + 0.37, skin)).r - 0.5 : 0.0;
	float broad = skin < MODELS ? texture(skins, vec3(UV * 0.31 + 0.61, skin), 3.0).r - 0.5 : 0.0;
	float paint = tone * (skin > MODELS && skin < CARDS ? pattern * pattern * RANGE
		: max(0.0, 1.0 + (pattern - 0.5) * (skin < MODELS ? 3.0 : 2.0) + close * 0.8 + broad * 1.5));
	pattern = skin > MODELS && skin < CARDS ? 0.5 : pattern;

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
	vec3 tube = vec3(clamp(at.x + way.x * (TUBE.z - at.z) / (abs(way.z) < 1e-3 ? 1e-3 : way.z), -TUBE.x, TUBE.x), TUBE.yz);
	// a lamp shines only where its light falls: the baked light says so
	float seen = smoothstep(0.02, 0.5, lit);
	float shine = mirror * (pane * 0.8 + lobe(way, tube, sharp) * 0.8)
		+ gloss * seen * (lobe(way, BULB, sharp) * 1.6 + lobe(way, STREET, sharp) * 0.8) * (0.35 + 0.65 * pattern * 1.6);

	if (car.w > 0.0 && at.x > PANES + 0.1 && abs(skin - LINEN) > 0.5) {
		vec3 ray = at - car.xyz;
		// where this ray came through the window, and how blurred the edge of a slat is by now
		vec3 through = car.xyz + ray * (PANES - car.x) / ray.x;
		float soft = 0.06 + 0.035 * (at.x - PANES);
		float gap = (TOP - through.y) / DROP, off = abs(fract(gap) - 0.5);
		float slats = (1.0 - smoothstep(0.27 - soft, 0.27 + soft, off)) * step(0.0, gap) * step(gap, GAPS);
		float middle = abs(through.z - (SIDES.x + SIDES.y) / 2.0), half_ = (SIDES.y - SIDES.x) / 2.0;
		float open = smoothstep(0.02, 0.05 + soft * 0.3, middle) * (1.0 - smoothstep(half_ - 0.03 - soft * 0.4, half_, middle));
		lit += car.w * slats * open * max(dot(n, -normalize(ray)), 0.0);
	}

	// this renderer takes colours as a screen has them
	vec3 whole = vec3(paint * lit + shine + glow * pattern);
	ALBEDO = max(1.055 * pow(whole, vec3(1.0 / 2.4)) - 0.055, vec3(0.0));
	if (shown > 0.0) {
		// the wall in that light is nearly white and hardly rough, as it is read from; round it a glow on wall, floor and what stands near
		vec2 off = abs(at.zy - picture.xy) - picture.zw;
		float edge = min(max(off.x, off.y), 0.0) + length(max(off, vec2(0.0)));
		float near = exp(-max(edge, 0.0) * 3.2 - abs(at.x - SCREEN) * 1.4);
		ALBEDO += shown * 0.10 * near * (0.6 + 0.8 * pattern);
		if (at.x < SCREEN) {
			float fine = max(fwidth(edge), 0.003);
			vec2 on = (at.zy - picture.xy) / picture.zw;
			vec3 thrown = vec3(1.0, 0.975, 0.915) * (0.86 - 0.06 * dot(on, on) + 0.10 * (pattern - 0.5) + 0.05 * close);
			ALBEDO = mix(ALBEDO, thrown, shown * (1.0 - smoothstep(-fine, fine, edge)));
		}
	}
}
