shader_type canvas_item;
render_mode unshaded;

// One strand of kelp on a strip: UV.x from the root (0) to the end (1), UV.y across.
// COLOR.r: seed, .g: how much light falls on it, .b: how far out of focus, .a: blades / 60.

varying vec4 info;


void vertex(){

	info = COLOR;

	// the current runs along it as a slow wave, wider towards the free end
	float wave = sin(UV.x * 5.0 - TIME * 0.55 + COLOR.r * 40.0) + 0.45 * sin(UV.x * 9.0 - TIME * 0.9 + COLOR.r * 17.0);
	VERTEX.y += wave * UV.x * (12.0 + 26.0 * COLOR.b);

}


void fragment(){

	float seed = info.r * 40.0;
	float soft = 0.02 + info.b * 0.34;
	float y = UV.y * 2.0 - 1.0;
	float u = abs(y);
	float side = step(0.0, y);

	// blades leave the stem on both sides in turn and lean with the current
	float lean = 2.3 * u - 0.5 * u * u + 0.22 * sin(TIME * 0.7 + UV.x * 14.0 + side * 2.0 + seed) * u;
	float along = UV.x * info.a * 60.0 - lean + side * 0.5;
	float turn = fract(along) - 0.5;
	float luck = fract(sin(floor(along) * 12.99 + side * 7.1 + seed) * 437.5);

	float reach = (0.62 + 0.36 * luck) * smoothstep(0.0, 0.10, UV.x) * (1.0 - 0.66 * UV.x);
	// the strand ends in a point, not at the strip's edge
	reach *= smoothstep(1.0, 0.80, UV.x);
	float t = u / max(reach, 0.02);
	float width = 0.40 * pow(max(sin(3.1416 * clamp(t * 0.86 + 0.12, 0.0, 1.0)), 0.0), 0.8);
	width += 0.03 * sin(t * 26.0 + luck * 20.0) * (1.0 - info.b);
	float edge = soft + fwidth(along);
	float blade = smoothstep(edge, -edge, abs(turn) - width) * smoothstep(1.0 + soft, 1.0 - soft - 0.06, t);
	float stem = smoothstep(0.055 + soft * 0.4, 0.03, u) * smoothstep(1.0, 0.96, UV.x);

	vec3 shade = vec3(0.012, 0.045, 0.026);
	vec3 leaf = mix(vec3(0.075, 0.185, 0.060), vec3(0.40, 0.42, 0.095), clamp(t * 0.75 + luck * 0.35 - 0.1, 0.0, 1.0));
	leaf *= 0.72 + 0.5 * smoothstep(0.30, 0.0, abs(turn - 0.12));
	leaf += vec3(0.30, 0.28, 0.08) * smoothstep(0.045, 0.0, abs(turn)) * (1.0 - t);

	vec3 col = mix(shade, leaf, info.g);
	col = mix(col, mix(shade, vec3(0.50, 0.44, 0.15), info.g), stem);

	// a golden float where each blade begins
	vec2 pod = vec2(turn * 0.62, (u - 0.12) * 1.5);
	float bulb = smoothstep(0.125 + soft, 0.085, length(pod)) * step(0.05, reach) * smoothstep(0.08, 0.14, UV.x) * smoothstep(0.93, 0.85, UV.x);
	vec3 gold = vec3(0.80, 0.66, 0.24) * (0.55 + 0.75 * smoothstep(0.11, 0.0, length(pod - vec2(0.03, -0.03))));
	col = mix(col, mix(shade, gold, info.g), bulb * (1.0 - info.b));

	COLOR = vec4(col, max(max(blade * 0.94, stem), bulb * (1.0 - info.b)) * smoothstep(1.0, 0.985, UV.x));

}
