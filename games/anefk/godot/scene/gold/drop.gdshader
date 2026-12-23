shader_type canvas_item;
render_mode unshaded;

// The Pool's golden light: molten light poured on the water. Flat, never quite one shape, with bright streams
// that wander through it and small beads around it. COLOR.r: its own beat, .a: visibility.

uniform sampler2D noise : repeat_enable, filter_linear;

varying vec4 info;


void vertex(){ info = COLOR; }


float blob(vec2 p, vec2 at, float size){

	vec2 d = p - at;

	return size * size / (dot(d, d) + 0.0008);

}


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * TAU;

	// a few drops that flow together and apart
	float sum = blob(p, vec2(0.0), 0.25);
	for(int i = 0; i < 5; i++){

		float a = float(i) * 1.2566 + beat;
		float far = 0.34 + 0.13 * sin(beat * 2.0 + float(i) * 2.1);

		sum += blob(p, vec2(cos(a), sin(a) * 0.80) * far, 0.115 + 0.045 * sin(beat * 3.0 + float(i) * 1.7));

	}

	float d = 1.0 - sum;
	float soft = fwidth(sum) + 0.03;
	float skin = smoothstep(-soft, soft, sum - 1.0);
	float deep = clamp((sum - 1.0) * 0.55, 0.0, 1.0);

	// slow streams of brighter light, folded over each other
	vec2 flow = vec2(cos(beat), sin(beat)) * 0.05;
	float a = texture(noise, p * 0.085 + flow).r;
	float b = texture(noise, p * 0.11 - flow.yx + a * 0.22).g;
	float stream = pow(0.5 + 0.5 * sin((a * 1.3 + b) * 15.0 + beat * 2.0), 5.0);

	vec3 amber = vec3(0.90, 0.40, 0.04);
	vec3 gold = vec3(1.0, 0.70, 0.16);
	vec3 white = vec3(1.0, 0.97, 0.80);
	vec3 col = mix(amber, gold, smoothstep(0.0, 0.45, deep));

	col = mix(col, white, clamp(stream * 0.70 * smoothstep(0.0, 0.3, deep) + smoothstep(0.55, 1.6, sum - 1.0) * 0.75, 0.0, 1.0));
	// it lies on the water: lit from the upper left, wet all along its edge
	vec2 lean = vec2(dFdx(sum), dFdy(sum)) / (length(vec2(dFdx(sum), dFdy(sum))) + 0.0001);
	float rim = smoothstep(0.55, 0.05, abs(sum - 1.22));

	col += vec3(0.75, 0.62, 0.34) * rim * smoothstep(0.1, 1.0, dot(lean, vec2(0.6, 0.8)));
	col -= vec3(0.25, 0.22, 0.05) * rim * smoothstep(0.2, 1.0, dot(lean, vec2(-0.6, -0.8)));

	float r = length(p);
	float ray = 0.5 + 0.5 * sin(atan(p.y, p.x) * 6.0 + beat) * sin(atan(p.y, p.x) * 11.0 - beat * 2.0);
	float halo = smoothstep(1.0, 0.25, r) * (0.42 + 0.22 * ray);

	COLOR = vec4(mix(vec3(1.0, 0.74, 0.26), col, skin), max(skin, halo * halo * 1.5) * info.a);

}
