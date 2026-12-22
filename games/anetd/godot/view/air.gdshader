shader_type canvas_item;
render_mode unshaded;

// The route: a soft ribbon of pale air with streaks running along it.
uniform float length = 1500.0;

float streak(float along, float across, float seed, float speed) {
	float place = (along - TIME * speed) / 190.0 + seed;
	float cell = fract(place);
	float id = floor(place);
	float lane = 0.18 + 0.64 * fract(sin(id * 91.7 + seed * 37.0) * 4375.5);
	return smoothstep(0.0, 0.5, cell) * smoothstep(0.62, 0.5, cell) * smoothstep(0.035, 0.0, abs(across - lane));
}

void fragment() {
	float along = UV.x * length;
	float side = abs(UV.y - 0.5) * 2.0;
	float body = smoothstep(1.0, 0.25, side);
	float rim = smoothstep(0.98, 0.84, side) * smoothstep(0.66, 0.84, side);
	float lines = streak(along, UV.y, 0.1, 85.0) + streak(along, UV.y, 0.47, 110.0) + streak(along, UV.y, 0.8, 70.0);
	// it thins out over the pier
	float end = smoothstep(length - 10.0, length - 120.0, along);
	COLOR = vec4(1.0, 0.92, 0.88, (body * 0.20 + rim * 0.10 + lines * 0.38) * end);
}
