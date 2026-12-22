shader_type spatial;
render_mode unshaded, blend_mix, depth_test_disabled, cull_disabled;

// The barricade in your hand (seen through roofs) and the pellets' lines.

uniform vec4 tint = vec4(1.0, 0.8, 0.3, 0.5);

void fragment(){
	ALBEDO = tint.rgb;
	ALPHA = tint.a;
}
