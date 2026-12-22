shader_type canvas_item;
render_mode unshaded, blend_add;

// Marine snow that sinks away from the eye: every flake starts close and large at the edge, and ends small
// near the middle. COLOR holds four random numbers.

uniform vec2 size = vec2(1280.0, 720.0);
uniform vec4 tint : source_color = vec4(1.0);

varying float shine;


void vertex(){

	float t = fract(COLOR.g + TIME * (0.016 + 0.018 * COLOR.b));
	float far = 0.42 + t * 5.2;
	float turn = COLOR.r * 6.2832 + TIME * 0.012;
	vec2 at = size * vec2(0.5, 0.45) + vec2(cos(turn), sin(turn)) * size.y * (0.30 + 0.75 * COLOR.a) / far;
	VERTEX = VERTEX * max(1.7 / far, 0.34) + at;
	// close ones are out of focus: big and faint
	shine = smoothstep(0.0, 0.10, t) * smoothstep(1.0, 0.7, t) * (far < 0.9 ? 0.40 : 0.95);

}


void fragment(){

	COLOR = vec4(tint.rgb, tint.a * shine * texture(TEXTURE, UV).a);

}
