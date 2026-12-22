shader_type canvas_item;
render_mode unshaded;

// Something huge far below, swimming along +x: hardly more than an outline and a few rows of lights.

uniform float seen = 0.0;


float inside(float d, float soft){

	return smoothstep(soft, -soft, d);

}


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = TIME * 0.55;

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
	float shape = inside(d, 0.075);
	float rim = smoothstep(0.075, 0.0, abs(d + 0.03));

	vec3 col = vec3(0.022, 0.050, 0.130) + vec3(0.030, 0.085, 0.170) * rim;

	// lights along the flanks blink one after another
	float row = min(abs(y - 0.21 * pow(along, 0.7)), abs(y - 0.09 * along));
	float cell = fract(p.x * 13.0) - 0.5;
	float lamp = smoothstep(0.26, 0.0, length(vec2(cell, row * 13.0))) * step(-0.66, p.x) * step(p.x, 0.76);
	lamp *= 0.35 + 0.65 * smoothstep(0.2, 1.0, sin(p.x * 5.0 - TIME * 0.9));
	col += vec3(0.16, 0.52, 0.72) * lamp;

	COLOR = vec4(col, shape * seen * 0.85);

}
