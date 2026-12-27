shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_back;

// The pale outline of what is not there yet, and the flash of a wall that has just been finished.
// INSTANCE_CUSTOM = place along the wall, strength, flash, 1 for the car's frame
global uniform float clock;
varying vec4 custom;
varying float high;

void vertex(){
	custom = INSTANCE_CUSTOM;
	high = NORMAL.y;
}

void fragment(){
	float wave = 0.5 + 0.5 * sin(clock * 3.2 - custom.x * 0.55);
	vec3 pale = mix(vec3(0.62, 0.86, 1.0), vec3(0.95, 1.0, 1.0), wave);
	vec3 colour = mix(pale, vec3(1.0, 0.10, 0.03), custom.w) * (0.75 + 0.35 * step(0.5, high));
	ALBEDO = mix(colour, vec3(2.2, 1.9, 1.3), min(custom.z, 1.0));
	ALPHA = clamp(custom.y * (0.46 + 0.28 * wave) + custom.z, 0.0, 1.0) * COLOR.a;  // the ground under it is fainter
}
