shader_type spatial;
// The projector and the table under it: their light is painted on (dev/deadlock/office3d/projector.py).
render_mode unshaded, shadows_disabled;

uniform sampler2D sheet : filter_linear_mipmap_anisotropic, repeat_disable;


void fragment() {
	ALBEDO = vec3(texture(sheet, UV).r * 1.0);
}
