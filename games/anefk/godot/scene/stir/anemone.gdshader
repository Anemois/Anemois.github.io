shader_type canvas_item;
render_mode unshaded;

// An anemone that swallows light, seen from above. COLOR.r: seed, .g: how full, .b: how far it opens, .a: visibility.

varying vec4 info;


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float seed = info.r * 40.0;
	float fill = info.g;
	float wide = info.b;
	float r = length(p);
	float a = atan(p.y, p.x);
	float time = TIME * 0.8 + seed;
	float full = smoothstep(0.985, 1.0, fill);
	float beat = 0.5 + 0.5 * sin(TIME * 2.6 + seed);

	vec3 warm = mix(vec3(0.93, 0.44, 0.40), vec3(0.72, 0.44, 0.80), info.r);

	// the arms: long and searching while it is hungry, drawn in around the bulb when it is full, thrown wide to open
	float sway = (0.20 * sin(time + a * 2.0) + 0.11 * sin(time * 1.7 - a * 3.0)) * r * (1.0 - 0.6 * fill);
	float outer = 0.5 + 0.5 * cos((a + sway) * 21.0 + seed);
	float inner = 0.5 + 0.5 * cos((a - sway) * 15.0 - seed);
	float reach = mix(0.80, 0.68, fill) + 0.20 * wide + 0.05 * sin(a * 7.0 + seed + time * 0.6);
	float long_ones = smoothstep(0.42, 0.78, outer) * smoothstep(reach, reach - 0.06, r);
	float short_ones = smoothstep(0.4, 0.75, inner) * smoothstep(reach - 0.18, reach - 0.24, r);

	vec3 col = warm * (0.14 + 0.46 * r);
	col = mix(col, warm * (0.28 + 0.70 * r), short_ones);
	col += vec3(1.0, 0.88, 0.62) * (long_ones * smoothstep(reach - 0.17, reach - 0.04, r) + short_ones * 0.35 * smoothstep(0.4, 0.55, r)) * (0.42 + 0.35 * fill);
	float alpha = max(long_ones, short_ones) * 0.94;

	// the bulb swells with every mote
	float bulb = mix(0.25, 0.53, fill) * (1.0 + 0.025 * full * (beat - 0.5) + 0.10 * wide) + 0.012 * cos(a * 9.0 + seed);
	float skin = smoothstep(bulb + 0.02, bulb - 0.02, r);

	if(skin > 0.0){

		float q = r / bulb;
		float dome = sqrt(max(1.0 - q * q, 0.0));
		float ribs = pow(0.5 + 0.5 * cos(a * 18.0 + seed + 0.5 * sin(q * 5.0)), 3.0);
		float lit = clamp(dot(vec3(p / bulb, dome), normalize(vec3(0.45, -0.55, 0.75))), 0.0, 1.0);
		vec3 body = warm * (0.20 + 0.55 * lit) * (1.0 - 0.28 * ribs * q);

		// what it has swallowed glows through the skin, and turns slowly
		float light = 0.0;
		for(int i = 0; i < 7; i++){

			float n = float(i);
			float turn = time * (0.35 + 0.05 * n) + n * 2.4;
			vec2 at = vec2(cos(turn), sin(turn * 1.1)) * bulb * (0.22 + 0.075 * n);
			float there = smoothstep(n / 7.0, n / 7.0 + 0.12, fill);
			light += there * exp(-dot(p - at, p - at) / 0.0042);

		}
		body += vec3(1.0, 0.90, 0.58) * light * 0.75;
		body += vec3(1.0, 0.74, 0.40) * fill * fill * (0.20 + 0.34 * full * (0.6 + 0.4 * beat)) * dome;

		// the mouth: dark, and bright inside when it opens
		float mouth = smoothstep(0.10 + 0.20 * wide, 0.05 + 0.15 * wide, r + 0.012 * cos(a * 8.0));
		body = mix(body, mix(vec3(0.10, 0.03, 0.06), vec3(1.0, 0.93, 0.70), max(wide, 0.55 * full * beat)), mouth * (0.85 - 0.45 * fill * (1.0 - wide)));
		body += vec3(1.0, 0.95, 0.85) * pow(lit, 24.0) * 0.30;
		col = mix(col, body, skin);
		alpha = max(alpha, skin * 0.97);

	}

	COLOR = vec4(col, alpha * info.a);

}
