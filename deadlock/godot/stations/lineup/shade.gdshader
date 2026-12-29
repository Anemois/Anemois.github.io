shader_type spatial;
// The shadow each plinth throws on the wall behind it: soft at its edges, one flat card a plinth.
render_mode unshaded, shadows_disabled, depth_draw_never;

// lineup.gd: the middle of each one's top
uniform vec4 where[20];
uniform vec4 what[20];

varying vec2 on;


void vertex() {
	on = VERTEX.xy;
	VERTEX = VERTEX * where[INSTANCE_ID].w + where[INSTANCE_ID].xyz;
}


void fragment() {
	vec2 inside = vec2(0.30 - abs(on.x), 0.06 - on.y);
	ALBEDO = vec3(0.0);
	ALPHA = 0.8 * smoothstep(0.0, 0.14, inside.x) * smoothstep(0.0, 0.16, inside.y);
}
