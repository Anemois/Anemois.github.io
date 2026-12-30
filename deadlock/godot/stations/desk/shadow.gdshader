shader_type spatial;
// The shadow under the folder: a soft dark patch on the blotter.
render_mode unshaded, shadows_disabled, blend_mix, depth_draw_never;

// half the folder's width and height, and how far the shadow reaches beyond it
uniform vec3 size = vec3(0.2, 0.2, 0.05);
uniform float dark = 0.0;
varying vec2 on;


void vertex() {
	on = VERTEX.xy * 2.0;
}


void fragment() {
	vec2 reach = size.xy + size.z;
	vec2 out_of = max(abs(on * reach) - size.xy + size.z * 0.5, 0.0);
	float k = clamp(1.0 - length(out_of) / (size.z * 1.5), 0.0, 1.0);
	ALBEDO = vec3(0.0);
	ALPHA = dark * k * k;
}
