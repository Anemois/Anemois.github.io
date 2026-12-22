shader_type spatial;
render_mode unshaded, blend_add, depth_draw_never, cull_disabled;
#include "light.gdshaderinc"

// Falling streaks that wrap around the camera's target.
varying vec3 at;

void vertex(){
	vec3 home = MODEL_MATRIX[3].xyz;
	home.y = mod(home.y - clock * 17.0, 13.0);
	home.x = hero.x + mod(home.x - hero.x + 17.0, 34.0) - 17.0;
	home.z = hero.z + mod(home.z - hero.z + 13.0, 26.0) - 13.0;
	at = home + vec3(VERTEX.x + VERTEX.y * 0.06, VERTEX.y, 0.0);
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(at, 1.0);
}

void fragment(){
	ALBEDO = light_at(at, vec3(0.0, 1.0, 0.0)) * 0.13 + 0.006;
}
