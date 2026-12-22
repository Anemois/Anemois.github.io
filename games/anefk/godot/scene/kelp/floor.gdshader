shader_type canvas_item;
render_mode unshaded, blend_disabled;

// Pale sand far below the kelp, combed by the current. Painted once (see still.gd).

uniform sampler2D noise : repeat_enable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);


void fragment(){

	vec2 p = UV * size;

	float broad = texture(noise, p / 1500.0 + 0.2).r;
	float fine = texture(noise, p / 420.0 + 0.6).g;

	// ripples in the sand lie across the current
	float comb = sin(p.x * 0.085 + p.y * 0.02 + broad * 17.0 + fine * 3.0);
	vec3 col = mix(vec3(0.115, 0.215, 0.105), vec3(0.345, 0.385, 0.165), smoothstep(0.25, 0.75, broad * 0.7 + fine * 0.3));
	col *= 0.94 + 0.09 * comb;

	// dark meadows between the sand
	float meadow = smoothstep(0.50, 0.64, texture(noise, p * vec2(0.6, 1.3) / 1000.0 + 0.7).b);
	col = mix(col, vec3(0.040, 0.110, 0.062) * (0.8 + 0.5 * fine), meadow * 0.8);

	// light comes in from the upper left
	vec2 c = (p - size * vec2(0.36, 0.30)) / size.y;
	col *= mix(vec3(0.34, 0.50, 0.42), vec3(1.30, 1.22, 0.92), exp(-dot(c, c) * 1.5));

	COLOR = vec4(col, 1.0);

}
