shader_type canvas_item;
render_mode unshaded;

#include "common.gdshaderinc"

// A ray that glides along +x. Its wings beat: the tips come in and a band of light runs outwards.


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * TAU;
	float molts = floor(info.g * 10.0 + 0.5);

	float span = 0.90 + 0.07 * sin(beat);
	float y = abs(p.y) / span;
	// tips lag behind the body
	float x = p.x + 0.10 * y * y * cos(beat) - 0.08;

	float front = 0.40 - 0.20 * y - 0.42 * y * y;
	float back = -0.34 + 0.30 * smoothstep(0.0, 0.42, y) - 0.36 * smoothstep(0.35, 1.0, y);
	float d = max(max(x - front, back - x) * 0.8, y - 1.0);

	// two lobes beside the mouth
	d = min(d, length((vec2(x, abs(p.y)) - vec2(0.44, 0.115)) * vec2(0.6, 1.0)) - 0.058);

	float skin = inside(d);
	float edge = smoothstep(0.055, 0.0, abs(d + 0.025));
	float spine = exp(-y * y * 26.0);

	// dark velvet: what shines is its edge and its lights
	vec3 col = mix(hue * 0.13, hue * 0.42, smoothstep(0.9, 0.0, y));
	col *= 0.86 + 0.26 * sin(y * 7.0 - beat);
	col += hue * spine * 0.22;
	col = mix(col, mix(hue, vec3(1.0), 0.35), edge * 0.8);

	// pale shoulders, and a chain of lights along each wing for every molt
	float shoulder = smoothstep(0.17, 0.05, abs(length(vec2(x + 0.10, abs(p.y) - 0.26)) - 0.17));
	col = mix(col, vec3(1.0, 0.96, 0.86), shoulder * 0.30 * step(x, 0.2));
	for(float i = 0.0; i < min(molts + 1.0, 4.0); i++){

		float line = front - 0.13 - i * 0.105;
		float pearl = smoothstep(0.30, 0.12, length(vec2(fract(y * 10.0) - 0.5, (x - line) * 9.0)));
		pearl *= smoothstep(0.10, 0.2, y) * smoothstep(0.92, 0.8, y) * step(back + 0.03, line);
		col = mix(col, i < 0.5 ? vec3(0.86, 0.95, 1.0) : accent, pearl * (0.65 + 0.35 * sin(beat - y * 9.0)));

	}

	float alpha = skin * 0.93;

	// along the spine first, then out along both wings
	float spine_seam = abs(p.y + 0.02 * sin(p.x * 16.0));
	float wing_seam = abs(x - front + 0.20 + 0.03 * sin(y * 19.0)) * 0.9;
	bool on_wing = wing_seam < spine_seam;
	taut(col, alpha, on_wing ? wing_seam : spine_seam, on_wing ? 0.25 + 0.75 * y : clamp(0.35 - x, 0.0, 1.0) * 0.6);

	float eyes = dots(vec2(x, abs(p.y)), vec2(0.30, 0.150), 0.035);
	col = mix(col, vec3(0.01, 0.03, 0.05), eyes * (1.0 - husk));

	// the tail
	float sway = 0.05 * sin(p.x * 7.0 + beat) * smoothstep(-0.3, -1.0, p.x);
	float tail = inside(abs(p.y - sway) - mix(0.006, 0.024, smoothstep(-1.0, -0.3, p.x))) * step(p.x, -0.2) * smoothstep(-1.0, -0.9, p.x);
	col = mix(col, hue * 0.8, tail * (1.0 - skin));
	alpha = max(alpha, tail * 0.9);

	COLOR = vec4(seen(col * (1.0 + info.b * (1.0 - husk) * 0.5)), alpha * (1.0 - 0.45 * husk * info.b) * info.a);

}
