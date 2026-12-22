shader_type canvas_item;
render_mode unshaded;

// Anemones and weed from above, one on each square. COLOR.r: seed, .g: hue, .b: 1 for weed, .a: how far it has grown.

varying vec4 info;


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float seed = info.r * 40.0;
	float r = length(p) / max(info.a, 0.01);
	float a = atan(p.y, p.x);
	float time = TIME * 0.7 + seed;

	vec3 warm = mix(vec3(0.86, 0.42, 0.44), vec3(0.62, 0.45, 0.88), info.g);
	vec3 col;
	float alpha;

	if(info.b < 0.5){

		// tentacles in two rings, each with a pale tip
		float sway = 0.22 * sin(time + a * 2.0) * r + 0.10 * sin(time * 1.7 - a * 3.0) * r;
		float outer = 0.5 + 0.5 * cos((a + sway) * 19.0 + seed);
		float inner = 0.5 + 0.5 * cos((a - sway * 0.8) * 13.0 - seed);
		float reach = 0.80 + 0.10 * sin(a * 19.0 * 3.0 + seed);
		float long_ones = smoothstep(0.45, 0.75, outer) * smoothstep(reach, reach - 0.05, r);
		float short_ones = smoothstep(0.4, 0.75, inner) * smoothstep(0.58, 0.54, r);
		col = warm * (0.16 + 0.50 * r) ;
		col = mix(col, warm * (0.30 + 0.75 * r), short_ones);
		col += vec3(0.95, 0.85, 0.65) * (long_ones * smoothstep(reach - 0.17, reach - 0.05, r) + short_ones * smoothstep(0.42, 0.55, r)) * 0.42;
		alpha = max(max(long_ones, short_ones), smoothstep(0.42, 0.36, r)) * 0.92;
		col = mix(col, vec3(0.06, 0.02, 0.05), smoothstep(0.12, 0.06, r));

	}
	else{

		// long blades that all lean with the same slow current
		vec2 q = p / max(info.a, 0.01);
		float lean = 0.35 * sin(time * 0.6) * r;
		float blades = 0.5 + 0.5 * cos((a + lean + 0.25 * sin(r * 5.0 - time)) * 8.0 + seed);
		float width = mix(0.35, 0.93, smoothstep(0.0, 1.0, r));
		float blade = smoothstep(width, width + 0.12, blades) * smoothstep(1.0, 0.86, r + 0.12 * sin(a * 8.0 * 2.0 + seed));
		float vein = smoothstep(0.97, 1.0, blades);
		col = mix(vec3(0.05, 0.13, 0.09), vec3(0.17, 0.32, 0.17), r) + vec3(0.12, 0.17, 0.08) * vein * r;
		alpha = blade * 0.92;

	}

	COLOR = vec4(col, alpha);

}
