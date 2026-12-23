shader_type canvas_item;
render_mode unshaded;

// The Kelp's golden light: a small fish of gold from above, swimming along +x, with veils for fins.
// COLOR.r: its own beat, .a: visibility.

varying vec4 info;


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = (UV * 2.0 - 1.0) * 1.25;
	float beat = info.r * TAU;
	float r = length(p);
	vec2 q = p;

	// the body bends, the tail most of all
	q.y += 0.15 * sin(q.x * 3.2 + beat) * smoothstep(0.55, -1.0, q.x);

	float along = clamp((q.x + 0.50) / 1.15, 0.0, 1.0);
	float wide = 0.20 * pow(max(sin(PI * pow(along, 0.62)), 0.0), 0.72);
	float body = abs(q.y) - wide;

	body = max(body, abs(q.x - 0.075) - 0.575);

	// the tail: a veil that opens backwards
	float back = clamp((-q.x - 0.38) / 0.62, 0.0, 1.0);
	float tail = abs(q.y) - (0.04 + 0.36 * back) * (1.0 - 0.25 * sin(beat));
	float cut = -q.x - 1.02 + 0.30 * (1.0 - smoothstep(0.0, 0.28, abs(q.y)));

	tail = max(max(tail, cut), q.x + 0.38);

	// two fins that beat
	float side = abs(q.y);
	vec2 f = vec2(q.x - 0.10, side - 0.14);
	float swing = 0.30 + 0.25 * sin(beat * 2.0);

	f = mat2(vec2(cos(swing), sin(swing)), vec2(-sin(swing), cos(swing))) * f;

	float fin = length(f * vec2(1.0, 2.6) - vec2(-0.16, 0.28)) - 0.20;
	float soft = fwidth(r) * 1.2 + 0.01;
	float veil = max(smoothstep(soft, -soft, tail), smoothstep(soft, -soft, fin));
	float skin = smoothstep(soft, -soft, body);

	vec3 amber = vec3(0.92, 0.44, 0.06);
	vec3 gold = vec3(1.0, 0.76, 0.24);
	vec3 white = vec3(1.0, 0.97, 0.80);
	float line = 0.5 + 0.5 * sin(atan(q.y, -q.x - 0.1) * 26.0);
	vec3 thin = mix(amber, gold, 0.35 + 0.65 * line);
	// scales, brighter along the back
	float scale = 0.5 + 0.5 * sin(q.x * 38.0 + cos(q.y * 44.0) * 1.6);
	vec3 col = mix(gold, amber, smoothstep(0.35, 1.0, abs(q.y) / max(wide, 0.01)));

	col = mix(col, white, 0.30 * scale + 0.55 * smoothstep(0.09, 0.0, abs(q.y)));
	col = mix(col, vec3(0.16, 0.07, 0.02), smoothstep(0.045, 0.030, length(vec2(q.x - 0.45, side - 0.095))));

	float halo = smoothstep(1.2, 0.2, r);

	halo = halo * halo * 0.55;

	float a = max(max(skin, veil * 0.85), halo);

	COLOR = vec4(mix(mix(vec3(1.0, 0.72, 0.25), thin, veil), col, skin), a * info.a);

}
