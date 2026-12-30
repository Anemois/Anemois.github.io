shader_type spatial;
// The line-up's wall and its lamps: a picture of them, taken once with all its light (dev/deadlock/office3d/lineup.py). On the wall
// come the lines the win rates are read by, the light behind whoever stands first, and the dark when one of them is picked.
render_mode unshaded, shadows_disabled;

uniform sampler2D sheet : filter_linear_mipmap_anisotropic, repeat_disable;
// the wall, not a lamp
uniform bool wall = false;
// lineup.gd, all in the wall's axes: how high 50% is and a point of it; the eye's height, and how much further from it a line is
// painted than what stands before it; the light behind the first: x, y, how far it reaches; on the picked one: x, y, reach, how far on
uniform vec4 rates = vec4(1.32, 0.04, 1.5, 1.1);
uniform vec3 crown = vec3(0.0, 0.0, 1.0);
uniform vec4 stage = vec4(0.0);
// how much of the sheet's height the wall takes (SHEET, PLACES in lineup.py)
const float PART = 1212.0 / 1624.0;
const vec3 RED = vec3(0.86, 0.17, 0.13);

varying vec2 at;


void vertex() {
	vec3 there = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	at = vec2(there.z - 3.55, there.y);
}


void fragment() {
	vec3 seen = vec3(texture(sheet, wall ? UV * vec2(1.0, PART) : UV).r) * (wall ? 0.62 : 0.8);
	if (wall) {
		seen *= 1.0 + 0.55 * (1.0 - smoothstep(0.0, 1.0, length(at - crown.xy) / crown.z));
		float point = (rates.z + (at.y - rates.z) / rates.w - rates.x) / rates.y;
		float fine = fwidth(point);
		float off = abs(point - 2.0 * round(point / 2.0));
		float line = (1.0 - smoothstep(0.045, 0.045 + fine, off)) * step(-7.0, point) * step(point, 9.0);
		// (chalk doesn't take everywhere)
		line *= 0.55 + 0.45 * smoothstep(0.08, 0.20, seen.r);
		seen += 0.13 * line * step(1.0, abs(point));
		float even = 1.0 - smoothstep(0.13, 0.13 + fine, abs(point));
		seen = mix(seen, RED * (0.45 + 1.1 * seen.r), even * 0.9);
	}
	if (stage.w > 0.0) {
		float pool = 1.0 - smoothstep(0.2, 1.0, length((at - stage.xy) * vec2(1.0, 0.8)) / stage.z);
		seen *= mix(1.0, 0.16 + 1.0 * pool, stage.w);
	}
	ALBEDO = seen;
}
