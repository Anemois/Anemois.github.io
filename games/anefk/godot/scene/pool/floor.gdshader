shader_type canvas_item;
render_mode unshaded, blend_disabled;

// The bottom of the pool: sand, pebbles, and the dark that opens in the middle. Drawn once per step
// (see still.gd); light.gdshader adds the moving light.

uniform sampler2D noise : repeat_enable, filter_linear;
uniform sampler2D cells : repeat_enable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);
uniform vec2 hole = vec2(512.0, 350.0);
// 0: a closed puddle, 1: the way down is open
uniform float open = 0.0;


void fragment(){

	vec2 p = UV * size;
	vec2 c = (p - size * vec2(0.5, 0.45)) / size.y;

	float broad = texture(noise, p / 1100.0).r;
	float fine = texture(noise, p / 260.0 + 0.37).r;

	vec3 sand = mix(vec3(0.050, 0.115, 0.135), vec3(0.235, 0.265, 0.225), broad * 0.55 + fine * 0.45);
	sand *= 0.93 + 0.1 * sin(p.y * 0.13 + broad * 26.0 + p.x * 0.035);

	// two sizes of pebbles, lit from the upper right
	vec2 a = p / 620.0;
	float big = texture(cells, a).r;
	float big_lit = big - texture(cells, a + vec2(0.0075, -0.0085)).r;
	float is_big = smoothstep(0.34, 0.26, big + broad * 0.22) ;
	vec2 b = p / 270.0 + 0.41;
	float small = texture(cells, b).r;
	float small_lit = small - texture(cells, b + vec2(0.0085, -0.0095)).r;
	float is_small = smoothstep(0.30, 0.22, small + (1.0 - broad) * 0.2);

	vec3 pebble = mix(vec3(0.05, 0.095, 0.120), vec3(0.19, 0.215, 0.205), fine);
	sand = mix(sand, pebble * (1.0 - small_lit * 3.4), is_small * 0.8);
	sand = mix(sand, pebble * (0.85 - big_lit * 5.0), is_big);

	// the way down: how far the dark has opened
	vec2 h = (p - hole) / size.y;
	float wide = smoothstep(0.42, 1.0, open);
	float ring = length(h * vec2(0.72, 1.0)) + (broad - 0.5) * 0.24 + (fine - 0.5) * 0.06;
	float edge = mix(-0.10, 0.255, wide);
	float dark = smoothstep(edge + 0.04, edge - mix(0.25, 0.09, wide), ring);
	float ledge = smoothstep(0.045, 0.0, abs(ring - edge - 0.03)) * smoothstep(0.7, 0.95, open);

	float moonlight = exp(-dot(c - vec2(0.2, -0.1), c - vec2(0.2, -0.1)) * 1.25);
	vec3 col = sand * mix(vec3(0.20, 0.32, 0.38), vec3(1.0, 0.98, 0.90), moonlight);
	col += vec3(0.10, 0.17, 0.15) * ledge * (0.4 + moonlight);
	col = mix(col, vec3(0.004, 0.022, 0.036) + vec3(0.0, 0.016, 0.012) * fine, dark * 0.96);

	// deeper water swallows the warm end of the light
	col *= mix(vec3(1.0), vec3(0.62, 0.86, 1.0), open * 0.75);

	COLOR = vec4(col, 1.0);

}
