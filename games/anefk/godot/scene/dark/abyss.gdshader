shader_type canvas_item;
render_mode unshaded, blend_disabled;

// Open water at night with no floor: indigo that gets darker towards the edges, a faint blue far down.

uniform sampler2D noise : repeat_enable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);


void fragment(){

	vec2 p = UV * size;
	vec2 c = (p - size * vec2(0.5, 0.45)) / size.y;
	float r = dot(c, c);

	float fog = texture(noise, p / 1700.0 + TIME * vec2(0.0016, 0.0011)).r;
	float veil = texture(noise, p / 900.0 - TIME * vec2(0.0021, -0.0013) + 0.3).b;

	vec3 col = mix(vec3(0.020, 0.018, 0.070), vec3(0.005, 0.004, 0.020), smoothstep(0.0, 0.75, r));
	col += vec3(0.020, 0.048, 0.125) * exp(-r * 9.0);
	col += vec3(0.055, 0.018, 0.115) * smoothstep(0.45, 0.80, fog) * (0.4 + veil) * exp(-r * 1.1);
	col += vec3(0.004, 0.034, 0.060) * smoothstep(0.50, 0.80, veil) * exp(-r * 1.4);

	COLOR = vec4(col, 1.0);

}
