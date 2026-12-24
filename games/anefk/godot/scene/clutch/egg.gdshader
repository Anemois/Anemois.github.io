shader_type canvas_item;
render_mode unshaded;

// All eggs of a clutch, drawn in one go. INSTANCE_CUSTOM: r its own beat, g its turn when the clutch is taken,
// b the mix of the two colours, a 1 when it is ripe and somebody moves in it.

uniform vec3 hue : source_color = vec3(1.0);
uniform vec3 accent : source_color = vec3(1.0);
// 0 a round egg, 1 a star, 2 a purse
uniform int shape = 0;
uniform float shown = 1.0;
// how far the run through the clutch has come
uniform float taken = 0.0;
uniform float bright = 0.0;

varying vec4 info;


void vertex(){

	info = INSTANCE_CUSTOM;

	// the ripe ones wriggle in short fits
	float fit = pow(max(sin(TIME * 0.9 + info.r * 40.0), 0.0), 3.0) * info.a;
	float turn = 0.42 * fit * sin(TIME * 13.0 + info.r * 9.0);
	VERTEX = mat2(vec2(cos(turn), sin(turn)), vec2(-sin(turn), cos(turn))) * VERTEX;
	VERTEX *= (0.4 + 0.6 * shown) * (1.0 + 0.16 * fit + 0.03 * sin(TIME * 1.3 + info.r * 20.0));

}


float edge(float d, float soft){ return smoothstep(soft, -soft, d); }


void fragment(){

	vec2 p = (UV * 2.0 - 1.0) * 1.5;
	float soft = fwidth(p.x) * 1.2;
	float r = length(p);
	float beat = TIME * mix(0.5, 2.6, info.a) + info.r * 30.0;
	vec3 tone = mix(hue, accent, info.b * 0.75);
	float d;

	if(shape == 1){

		float a = atan(p.y, p.x);
		d = r - (0.60 + 0.30 * cos(a * 5.0));

	}else if(shape == 2){

		// a cushion with four horns
		vec2 q = abs(p) - vec2(0.62, 0.40);
		d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.16;
		vec2 h = abs(p) - vec2(0.78, 0.50);
		float along = clamp(dot(h, vec2(0.74, 0.67)) / 0.42, 0.0, 1.0);
		d = min(d, length(h - vec2(0.31, 0.28) * along) - 0.10 * (1.0 - along * 0.8));

	}else{

		d = r - 0.90;

	}

	float skin = edge(d, soft + 0.02);
	float rim = smoothstep(0.24, 0.0, abs(d + 0.07));
	float halo = pow(max(1.0 - r / 1.5, 0.0), 2.0);

	// somebody curls up in it
	vec2 c = vec2(cos(beat), sin(beat)) * (shape == 2 ? 0.17 : 0.24);
	float body = smoothstep(0.42, 0.05, length(p - c)) + 0.7 * smoothstep(0.26, 0.0, length(p + c.yx * vec2(-1.0, 1.0)));
	float life = mix(0.42, 1.05, info.a);

	vec3 col = tone * (0.62 + 0.50 * rim) + mix(tone, vec3(1.0, 0.98, 0.92), 0.65) * body * life;
	float dim = shape == 2 ? 0.72 : 0.85;
	float alpha = skin * clamp(0.46 + 0.36 * rim + 0.75 * body * life, 0.0, 1.0) * dim + (1.0 - skin) * halo * (0.22 + 0.30 * info.a);
	alpha *= 1.0 + 0.35 * bright;

	// a glint, so that they look wet
	col += vec3(0.9) * smoothstep(0.20, 0.0, length(p - vec2(-0.32, -0.36))) * skin * (shape == 1 ? 0.0 : 0.6);

	float gone = smoothstep(info.g - 0.004, info.g + 0.035, taken);
	COLOR = vec4(col * (1.0 + 0.25 * bright + gone), min(alpha, 1.0) * shown * (1.0 - gone));

}
