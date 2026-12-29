shader_type spatial;
// Smoke in the projector's light: the four sides of the beam, from the lens to the picture's edges, and brightest at the lens.
render_mode unshaded, shadows_disabled, blend_add, depth_draw_never, cull_disabled;

// projector.gd: the picture's middle and half size on the wall; the lens; how far it is on
uniform vec4 picture = vec4(0.0, 1.5, 1.0, 0.7);
uniform vec3 lens = vec3(0.6, 1.0, 1.0);
uniform float shown = 0.0;

varying float along;


void vertex() {
	along = VERTEX.z;
	VERTEX = mix(lens, vec3(picture.xy + picture.zw * VERTEX.xy, 0.004), VERTEX.z);
}


void fragment() {
	// (over the picture itself hardly any: there is text in it)
	ALBEDO = vec3(1.0, 0.98, 0.93);
	ALPHA = shown * (0.025 * (1.0 - along) + 0.30 * pow(1.0 - along, 7.0));
}
