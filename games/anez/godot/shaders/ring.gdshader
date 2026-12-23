shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;

// A noise running outwards over the ground. INSTANCE_CUSTOM = where the ring is (0 middle, 1 edge), its width,
// strength, how red
varying flat vec4 custom;

void vertex(){
	custom = INSTANCE_CUSTOM;
}

void fragment(){
	float d = length(UV * 2.0 - 1.0);
	float line = smoothstep(custom.x - custom.y * 0.25, custom.x, d);
	float wake = smoothstep(custom.x - custom.y, custom.x, d);
	float inside = 1.0 - smoothstep(custom.x, custom.x + 0.008, d);
	ALBEDO = mix(vec3(1.0, 0.86, 0.55), vec3(1.0, 0.36, 0.06), custom.w);
	ALPHA = (line * 0.65 + wake * wake * 0.35) * inside * custom.z;
}
