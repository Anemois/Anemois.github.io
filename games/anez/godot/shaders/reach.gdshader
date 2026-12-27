shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;

// How far something would get, before it is done: a pale field with a running edge. r of the picture: a pixel per metre.
uniform sampler2D cells : filter_linear, repeat_disable;
uniform float strong = 0.0;
uniform float live = 0.0;  // 1: there will be current in it
global uniform float clock;
varying vec3 at;

void vertex(){
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

float field(vec2 p){
	return texture(cells, p / vec2(60.0, 48.0)).r;
}

void fragment(){
	vec2 p = at.xz;
	float s = 0.0;
	for(int k = 0; k < 9; k++)
		s += field(p + vec2(float(k % 3) - 1.0, float(k / 3) - 1.0) * 0.45) / 9.0;
	float inside = smoothstep(0.44, 0.50, s);
	float edge = smoothstep(0.34, 0.42, s) * (1.0 - smoothstep(0.50, 0.58, s));
	float dash = smoothstep(0.35, 0.5, abs(fract((p.x + p.y) * 0.55 - clock * 1.3) - 0.5) * 2.0);
	float jump = 0.65 + 0.35 * sin(clock * 34.0) * sin(clock * 23.0);
	vec3 water = vec3(0.45, 0.85, 1.25);
	vec3 current = vec3(0.9, 1.5, 2.6) * jump;
	ALBEDO = mix(water, current, live);
	float stripes = smoothstep(0.75, 0.85, fract((p.x - p.y) * 0.5 + clock * 0.4));
	ALPHA = clamp(edge * mix(0.55, 1.0, dash) + inside * (0.20 + 0.16 * stripes + 0.10 * live), 0.0, 1.0) * strong;
}
