shader_type spatial;
// The shadow each of the line throws on the board behind: head, hat and shoulders. One flat card a person, no texture. The strips
// between the tiers are painted with it too.
render_mode unshaded, shadows_disabled, depth_draw_never;

// lineup.gd: where each is and how large; x: which head (9: a plain strip), y: how dark
uniform vec4 where[20];
uniform vec4 what[20];

varying vec2 on;
varying flat vec4 self;


void vertex() {
	self = what[INSTANCE_ID];
	on = VERTEX.xy;
	VERTEX = VERTEX * where[INSTANCE_ID].w + where[INSTANCE_ID].xyz;
}


float ball(vec2 p, vec2 middle, vec2 half_size) {
	vec2 q = (p - middle) / half_size;
	return (length(q) - 1.0) * min(half_size.x, half_size.y);
}


float box(vec2 p, vec2 middle, vec2 half_size, float round_by) {
	vec2 q = abs(p - middle) - half_size + round_by;
	return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - round_by;
}


void fragment() {
	float d = ball(on, vec2(0.0, -0.125), vec2(0.066, 0.115));
	d = min(d, box(on, vec2(0.0, -0.27), vec2(0.045, 0.08), 0.02));
	// (shoulders that slope)
	d = min(d, box(on, vec2(0.0, -0.95), vec2(0.185 - 0.05 * smoothstep(-0.42, -0.29, on.y), 0.655), 0.07));
	if (self.x < 0.5)
		d = min(d, min(box(on, vec2(0.0, -0.10), vec2(0.128, 0.009), 0.008), box(on, vec2(0.0, -0.05), vec2(0.066, 0.05), 0.02)));
	else if (self.x > 3.5)
		d = min(d, box(on, vec2(0.0, -0.19), vec2(0.088, 0.17), 0.075));
	else if (self.x > 2.5)
		d = min(d, ball(vec2(abs(on.x), on.y), vec2(0.072, 0.0), vec2(0.014, 0.05)));
	// the lower on the wall, the further it was thrown: the softer
	float soft = mix(0.010, 0.040, smoothstep(0.0, -1.0, on.y));
	ALBEDO = vec3(0.0);
	ALPHA = self.y * (self.x > 8.5 ? 1.0 : 1.0 - smoothstep(-soft, soft, d));
}
