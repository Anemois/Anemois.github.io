shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;

// Soft light spots that always face the camera. INSTANCE_CUSTOM = colour and strength
varying vec4 colour;

void vertex(){
	float size = length(MODEL_MATRIX[0].xyz);
	VERTEX = (VIEW_MATRIX * vec4(MODEL_MATRIX[3].xyz, 1.0)).xyz + vec3(VERTEX.xy * size, 0.0);
	POSITION = PROJECTION_MATRIX * vec4(VERTEX, 1.0);
	colour = INSTANCE_CUSTOM;
}

void fragment(){
	float d = length(UV * 2.0 - 1.0);
	float soft = max(1.0 - d, 0.0);
	ALBEDO = colour.rgb * colour.a * (soft * soft * 0.7 + pow(soft, 6.0) * 1.6);
}
