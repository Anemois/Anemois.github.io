shader_type canvas_item;
render_mode unshaded;

// The route: a soft ribbon of pale air with streaks running along it.
// Like a river, it runs thin and fast with the wind, and wide, thick and slow against it.
const int STEPS = 64;
// the ribbon's mesh is this wide on each side, the air in it narrower
const float ROOM = 42.0;

// the trip in calm air at even steps along the ribbon: close together where the air is slow
uniform float clock[65];
uniform float length = 1500.0;
// how far the player's gust has blown the streaks back
uniform float back = 0.0;
// where the rapids are, as parts of the ribbon: longer, brighter streaks rush there
uniform vec2 rapids = vec2(-1.0);

float trip(float u) {
	float p = clamp(u, 0.0, 1.0) * float(STEPS);
	int i = min(int(p), STEPS - 1);
	return mix(clock[i], clock[i + 1], p - float(i));
}

float streak(float air, float across, float seed, float speed) {
	float place = (air + back - TIME * speed) / 190.0 + seed;
	float cell = fract(place);
	float id = floor(place);
	float lane = 0.18 + 0.64 * fract(sin(id * 91.7 + seed * 37.0) * 4375.5);
	return smoothstep(0.0, 0.5, cell) * smoothstep(0.62, 0.5, cell) * smoothstep(0.035, 0.0, abs(across - lane));
}

// the same along the ribbon itself, long and fast
float rushing(float u, float across, float seed, float speed) {
	float place = (u * length + back - TIME * speed) / 130.0 + seed;
	float cell = fract(place);
	float lane = 0.14 + 0.72 * fract(sin(floor(place) * 47.3 + seed * 61.0) * 4375.5);
	return smoothstep(0.0, 0.7, cell) * smoothstep(0.86, 0.72, cell) * smoothstep(0.045, 0.0, abs(across - lane));
}

void fragment() {
	float step_u = 1.0 / float(STEPS);
	float air = trip(UV.x);
	// 1 in calm air, above it where balloons crawl, below it where they race
	float slow = (trip(UV.x + step_u) - trip(UV.x - step_u)) / (2.0 * step_u * length);
	float half_width = clamp(29.0 * pow(max(slow, 0.05), 0.65), 17.0, ROOM);
	float rush = smoothstep(rapids.x - 0.02, rapids.x + 0.015, UV.x) * smoothstep(rapids.y + 0.02, rapids.y - 0.015, UV.x);
	half_width *= mix(1.0, 0.72, rush);
	float across = 0.5 + (UV.y - 0.5) * ROOM / half_width;
	float side = abs(across - 0.5) * 2.0;
	float body = smoothstep(1.0, 0.25, side);
	float rim = smoothstep(0.98, 0.84, side) * smoothstep(0.66, 0.84, side);
	float lines = streak(air, across, 0.1, 85.0) + streak(air, across, 0.47, 110.0) + streak(air, across, 0.8, 70.0);
	lines += rush * (rushing(UV.x, across, 0.23, 420.0) + rushing(UV.x, across, 0.61, 520.0) + rushing(UV.x, across, 0.87, 470.0));
	lines *= step(side, 1.0);
	// it thins out over the pier
	float end = smoothstep(length - 10.0, length - 120.0, UV.x * length);
	float thick = clamp(0.20 * slow, 0.09, 0.40);
	vec3 color = mix(vec3(0.86, 0.93, 1.0), vec3(1.0, 0.86, 0.76), smoothstep(0.6, 1.7, slow));
	COLOR = vec4(color, (body * thick + rim * 0.10 + lines * 0.38) * end);
}
