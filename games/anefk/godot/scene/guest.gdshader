shader_type canvas_item;
render_mode unshaded;

// The Guest: the giant of the Dark seen close, swimming along +x. Its lamps are drawn by guest.gd.

// its swimming, and how many of its lamps are awake (0 to 1)
uniform float beat = 0.0;
uniform float awake = 0.0;


float inside(float d, float soft){

	return smoothstep(soft, -soft, d);

}


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	// the back half swings slowly
	p.y += 0.085 * sin(p.x * 2.2 + beat) * smoothstep(0.45, -0.95, p.x);
	float y = abs(p.y);

	float along = clamp((p.x + 0.78) / 1.66, 0.0, 1.0);
	float body = y - 0.33 * pow(along, 0.75) * sqrt(max(1.0 - pow(along, 7.0), 0.0)) - 0.012;
	body = max(body, max(p.x - 0.88, -0.80 - p.x));

	// two long flippers, swept back, and the flukes
	vec2 f = vec2(p.x - 0.30, y - 0.20);
	float flipper = max(abs(f.x + f.y * 0.75) - 0.115 * (1.0 - f.y * 1.35), max(-f.y, f.y - 0.62));
	vec2 k = vec2(p.x + 0.80, y);
	float fluke = max(abs(k.x + 0.02 + k.y * 0.42) - 0.095 * (1.0 - k.y * 2.3), k.y - 0.40);

	float d = min(body, min(flipper, fluke));
	float shape = inside(d, 0.030);
	float rim = smoothstep(0.050, 0.0, abs(d + 0.022));

	// a dark back that is lighter along the middle, pale spots, folds along the throat
	float back = smoothstep(0.30, 0.0, y);
	vec3 col = mix(vec3(0.010, 0.030, 0.060), vec3(0.050, 0.120, 0.170), back * 0.8);
	vec2 cell = floor(p * vec2(17.0, 13.0));
	vec2 luck = fract(sin(vec2(dot(cell, vec2(12.99, 78.23)), dot(cell, vec2(39.35, 11.13)))) * 43758.5);
	float dot_here = smoothstep(0.24, 0.10, length(fract(p * vec2(17.0, 13.0)) - 0.25 - luck * 0.5) / (0.5 + luck.x));
	col += vec3(0.10, 0.18, 0.20) * dot_here * step(0.45, luck.y) * smoothstep(-0.01, -0.07, d);
	col += vec3(0.16, 0.44, 0.52) * rim * 0.9;
	// woken lamps light up its back
	col += vec3(0.42, 0.33, 0.16) * awake * smoothstep(0.26, 0.0, y) * smoothstep(0.02, -0.10, d);

	COLOR = vec4(col, shape * 0.96);

}
