shader_type canvas_item;
render_mode unshaded;

// The tide, laid over the water: wet sand where the sea has gone, foam where it is just going or coming.
// Everything is measured from the waterline: s is how many pixels under water a point still is.

uniform sampler2D noise : repeat_enable, filter_linear;
uniform sampler2D cells : repeat_enable, filter_linear;
uniform sampler2D web : repeat_enable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);
uniform vec2 moon = vec2(860.0, 250.0);
uniform float moon_radius = 79.0;
// where the waterline is, in screen widths from the left
uniform float line = -0.3;
// 1 while the flood comes in: a crest with thick foam
uniform float surge = 0.0;

const vec3 IVORY = vec3(0.953, 0.902, 0.769);


float patch(vec2 q, vec2 at, float wide){

	return smoothstep(wide, wide * 0.1, length(q - at));

}


float height(vec2 p, vec4 slow){

	// ripples that the current pressed into the sand
	return sin(p.y * 0.30 + p.x * 0.085 + (slow.r - 0.5) * 26.0 + (slow.g - 0.5) * 9.0);

}


void fragment(){

	vec2 p = UV * size;
	float across = p.y - p.x * 0.28;
	float s = p.x + (p.y - size.y * 0.5) * 0.28 - line * size.x;

	// far from the waterline nothing below needs its exact shape
	bool near = s > -520.0 && s < 700.0;

	if(near){

		// big slow lobes, tongues, and a ragged hem
		s += (texture(noise, vec2(across / 1300.0 + 0.2, TIME * 0.012)).r - 0.5) * 330.0;
		s += (texture(noise, vec2(across / 420.0, TIME * 0.05)).g - 0.5) * 90.0;
		s += (texture(noise, p / 150.0 + vec2(TIME * 0.02, 0.0)).b - 0.5) * 34.0;

	}

	if(s > 420.0)
		discard;

	vec4 slow = texture(noise, p / 1500.0);
	vec4 fine = texture(noise, p / 170.0);
	vec2 to_moon = p - moon;
	float far = length(to_moon);

	// --- the sand

	float ridge = height(p, slow);
	float lit = height(p + vec2(2.2, -3.0), slow) - ridge;
	float grain = texture(noise, p / 37.0).a - 0.5;
	float flat_here = smoothstep(0.42, 0.62, slow.b);
	// strong in some places, washed smooth in others
	float relief = mix(1.0, 0.12, flat_here) * (0.35 + 0.65 * smoothstep(0.30, 0.66, texture(noise, p / 880.0 + 0.6).r));

	vec3 sand = mix(vec3(0.060, 0.100, 0.125), vec3(0.150, 0.180, 0.185), clamp(0.5 + ridge * 0.24 * relief + (fine.r - 0.5) * 0.9, 0.0, 1.0));
	sand += vec3(0.150, 0.150, 0.130) * clamp(lit * 0.62 * relief, 0.0, 1.0);
	sand *= 1.0 + grain * 0.35;

	// small shells and pebbles
	vec2 bits = p / 210.0 + 0.37;
	float stone = texture(cells, bits).r;
	float pebble = smoothstep(0.085, 0.045, stone) * step(0.60, texture(noise, p / 610.0 + 0.2).g);
	sand = mix(sand, vec3(0.46, 0.45, 0.42) * (0.7 + 0.8 * texture(cells, bits + vec2(0.006, -0.008)).r * 6.0 * 0.3), pebble * 0.8);

	// the moon on wet sand: a broad sheen that breaks on the ridges
	float sheen = exp(-far * far / 95000.0) * 0.50 + exp(-far / 520.0) * 0.20;
	sand += IVORY * sheen * (0.16 + clamp(lit * 1.5, 0.0, 1.0) * 0.55) * (0.55 + fine.g);

	// --- pools the tide forgot. The one below the moon keeps its picture.

	float low = slow.g * 0.68 + fine.b * 0.07 + ridge * 0.006 + 0.004;
	low = max(low, 0.62 - 0.0021 * max(length(to_moon * vec2(0.66, 1.0)) - 74.0 + (fine.r - 0.5) * 44.0 + (slow.a - 0.5) * 80.0, 0.0));
	float puddle = smoothstep(0.462, 0.474, low);
	float rim = smoothstep(0.446, 0.464, low) * (1.0 - puddle);
	float still = (texture(noise, p / 300.0 + TIME * 0.01).r - 0.5) * 8.0;
	float disc = smoothstep(moon_radius + 1.5, moon_radius - 1.5, length(to_moon + still));
	vec3 sky = mix(vec3(0.018, 0.058, 0.082), vec3(0.055, 0.125, 0.150), smoothstep(0.47, 0.60, low));
	sky += IVORY * (exp(-max(far - moon_radius, 0.0) / 46.0) * 0.30 + exp(-far / 330.0) * 0.10);
	vec2 cell = floor(p / 46.0);
	vec2 luck = fract(sin(vec2(dot(cell, vec2(12.99, 78.23)), dot(cell, vec2(39.35, 11.13)))) * 43758.5);
	sky += vec3(0.75, 0.88, 1.0) * smoothstep(1.7, 0.4, length(p - (cell + 0.15 + luck * 0.7) * 46.0)) * step(0.55, luck.x) * 0.8;

	if(disc > 0.0){

		// the same face as on the water
		vec2 q = (to_moon + still) / moon_radius;
		float seas = patch(q, vec2(-0.34, -0.36), 0.44) + patch(q, vec2(0.10, -0.48), 0.28) + patch(q, vec2(0.36, -0.14), 0.30)
			+ patch(q, vec2(-0.54, 0.10), 0.34) + patch(q, vec2(-0.12, 0.32), 0.24) + patch(q, vec2(0.55, 0.24), 0.16);
		sky = mix(sky, IVORY * mix(vec3(1.02, 1.0, 0.97), vec3(0.72, 0.74, 0.78), min(seas, 1.0) * 0.5), disc);

	}

	sand *= 1.0 - rim * 0.45;
	sand = mix(sand, sky, puddle);
	sand += IVORY * smoothstep(0.012, 0.0, abs(low - 0.468)) * (0.10 + 0.5 * exp(-far / 260.0));

	// --- where the water just was: a mirror that dries

	float wet = exp(min(s, 0.0) / 190.0);
	sand = mix(sand, sand * 0.55 + vec3(0.030, 0.085, 0.100) + IVORY * 0.10 * exp(-far / 380.0), wet * 0.75);

	// --- the edge: shallow water over sand, not a cut

	float under = smoothstep(0.0, 1.0, s / mix(210.0, 120.0, surge));
	vec3 shallow = mix(sand * 0.75 + vec3(0.02, 0.09, 0.095), vec3(0.05, 0.20, 0.21), under);
	vec3 col = s > 0.0 ? shallow : sand;
	float alpha = s > 0.0 ? 1.0 - under : 1.0;

	// --- foam

	if(near){

		float veins = texture(web, (p + (fine.rg - 0.5) * 46.0) / 330.0 + vec2(TIME * 0.006, 0.0)).r;
		float small_veins = texture(web, (p + (fine.ba - 0.5) * 30.0) / 150.0).r;
		float lace = smoothstep(0.17, 0.02, veins) * 0.8 + smoothstep(0.20, 0.03, small_veins) * 0.5;
		float torn = texture(noise, vec2(across / 210.0, TIME * 0.06 + s / 500.0)).b;
		float hem = smoothstep(-9.0, 0.0, s) * smoothstep(20.0 + 26.0 * torn + surge * 34.0, 0.0, s);
		hem *= smoothstep(0.30 - 0.2 * surge, 0.52 - 0.2 * surge, torn + grain * 0.3);
		float left = lace * smoothstep(-230.0 + 130.0 * surge, 0.0, s) * step(s, 0.0) * smoothstep(0.30, 0.62, fine.r + 0.10 + s * 0.0012);
		float rolling = lace * smoothstep(150.0 + 240.0 * surge, 10.0, s) * step(0.0, s) * (0.55 + 0.6 * surge);
		float foam = clamp(hem * 0.95 + left * 0.65 + rolling, 0.0, 1.0);

		// the crest of the flood: a glassy green wall, bright on top, its shadow running ahead
		float crest = surge * smoothstep(0.0, 26.0, s) * smoothstep(150.0, 40.0, s);
		col = mix(col, vec3(0.10, 0.36, 0.36), crest * 0.65);
		alpha = max(alpha, crest * 0.8);
		col *= 1.0 - surge * 0.45 * smoothstep(-90.0, -4.0, s) * step(s, 0.0);

		vec3 white = mix(vec3(0.62, 0.80, 0.82), vec3(0.98, 0.96, 0.88), 0.35 + 0.65 * exp(-far / 520.0));
		col = mix(col, white, foam);
		alpha = max(alpha, foam * smoothstep(420.0, 250.0, s));

	}

	vec2 middle = UV - 0.5;
	col *= 1.0 - 0.60 * smoothstep(0.12, 0.52, dot(middle, middle) * 1.25);

	COLOR = vec4(col, alpha);

}
