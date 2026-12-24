shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, depth_test_disabled, cull_disabled;

// The chevrons on the asphalt, drawn as paint that glows. They show through roofs: the front houses hide
// part of the street, and an open gap there must not be a surprise.
// INSTANCE_CUSTOM = place along the way, warning, strength, 1 when they race
global uniform float clock;
varying vec4 custom;

void vertex(){
	custom = INSTANCE_CUSTOM;
}

void fragment(){
	vec2 p = UV * 2.0 - 1.0;
	float v = p.y + abs(p.x) * 0.75;
	float shape = (1.0 - smoothstep(0.45, 0.52, abs(v - 0.3))) * step(abs(p.x), 0.86);
	float wave = pow(0.5 + 0.5 * sin(custom.x * 0.55 - clock * (5.0 + 9.0 * custom.w)), 3.0);
	vec3 colour = mix(vec3(1.0, 0.36, 0.02), vec3(1.0, 0.04, 0.03), custom.y);
	ALBEDO = colour * (0.75 + 1.3 * wave);
	ALPHA = shape * (0.42 + 0.58 * wave) * custom.z;
}
