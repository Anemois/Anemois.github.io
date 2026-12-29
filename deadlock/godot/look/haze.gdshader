shader_type spatial;
// Smoke in the light: the sheets of light between the blinds' slats, and the glow round a bare lamp.
render_mode unshaded, shadows_disabled, blend_add, depth_draw_never, cull_disabled;

varying vec3 at;


void vertex() {
	// COLOR.g > 0: a glow, a card that always faces the eye and stands a little before its lamp; UV2 is its corner
	if (COLOR.g > 0.0) {
		vec3 middle = (VIEW_MATRIX * vec4(VERTEX, 1.0)).xyz;
		middle += normalize(-middle) * 0.12;
		POSITION = PROJECTION_MATRIX * vec4(middle + vec3(UV2, 0.0), 1.0);
	}
	at = VERTEX;
}


void fragment() {
	float light;
	if (COLOR.g > 0.0) {
		float r = min(length(UV), 1.0);
		light = COLOR.r * pow(1.0 - r, 2.6);
	} else {
		// UV.x along the ray, UV.y across the window; the middle bar of the window cuts the light in two
		float bar = smoothstep(0.02, 0.07, abs(UV.y - 0.5)) * smoothstep(0.0, 0.05, UV.y) * smoothstep(0.0, 0.05, 1.0 - UV.y);
		light = COLOR.r * bar * smoothstep(0.0, 0.06, UV.x) * pow(1.0 - UV.x, 1.3);
		// not a wall when one walks through it
		light *= smoothstep(0.3, 1.6, distance(at, CAMERA_POSITION_WORLD));
	}
	ALBEDO = vec3(1.0);
	ALPHA = light;
}
