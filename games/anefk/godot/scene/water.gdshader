shader_type canvas_item;
render_mode unshaded, blend_disabled;

// The surface, over everything that is under water. The slope of the ripples bends what lies below, and
// decides where the moon shows: a slope sees another bit of sky, so waves break the moon into shards by themselves.

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear;
uniform sampler2D noise : repeat_enable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);
uniform vec2 moon = vec2(860.0, 250.0);
uniform float moon_radius = 62.0;
// x, y, age in seconds, strength
uniform vec4 ripples[12];
uniform int ripple_count = 0;

const vec3 IVORY = vec3(0.953, 0.902, 0.769);


float hash(vec2 at){

	vec3 q = fract(at.xyx * 0.1031);
	q += dot(q, q.yzx + 33.33);

	return fract((q.x + q.y) * q.z);

}


float patch(vec2 q, vec2 at, float wide){

	return smoothstep(wide, wide * 0.1, length(q - at));

}


void fragment(){

	vec2 p = UV * size;

	vec2 drift = TIME * vec2(0.013, 0.009);
	vec4 slow = texture(noise, p / 460.0 + drift) - 0.5;
	vec2 swell = slow.rg + slow.ba * 0.3;

	vec2 waves = vec2(0.0);

	for(int i = 0; i < ripple_count; i++){

		vec4 r = ripples[i];
		vec2 away = p - r.xy;
		float far = length(away) + 0.01;
		float behind = r.z * 200.0 - far;

		// a few waves run behind the front, the later ones weaker
		if(behind > -12.0 && behind < 230.0){

			float height = smoothstep(-12.0, 10.0, behind) * exp(-max(behind, 0.0) * 0.015);
			waves += away / far * sin(behind * 0.15) * height * r.w * exp(-r.z * 0.75);

		}

	}

	vec2 slope = swell * 0.42 + waves;
	vec3 col = texture(screen, SCREEN_UV + slope * 23.0 * SCREEN_PIXEL_SIZE * vec2(1.0, -1.0)).rgb;

	// the moon, seen where the slope points at it. It lies on its own nearly still water: only ripples tear it.
	vec2 to_moon = p + swell * vec2(11.0, 7.0) + waves * 185.0 - moon;
	float m = length(to_moon);
	float still = length(p - moon);
	float disc = smoothstep(moon_radius + 1.5, moon_radius - 1.5, m);
	vec3 face = IVORY;

	if(disc > 0.0){

		// its dark seas: a few soft round patches
		vec2 q = to_moon / moon_radius;
		float seas = patch(q, vec2(-0.34, -0.36), 0.44) + patch(q, vec2(0.10, -0.48), 0.28) + patch(q, vec2(0.36, -0.14), 0.30)
			+ patch(q, vec2(-0.54, 0.10), 0.34) + patch(q, vec2(-0.12, 0.32), 0.24) + patch(q, vec2(0.55, 0.24), 0.16);
		face *= mix(vec3(1.10, 1.08, 1.04), vec3(0.74, 0.76, 0.80), min(seas, 1.0) * 0.5);
		face *= 1.0 - 0.10 * smoothstep(0.7, 1.0, m / moon_radius);

	}

	col = mix(col, face, disc * 0.93);
	col += IVORY * (exp(-max(still - moon_radius, 0.0) / 42.0) * 0.26 + exp(-still / 300.0) * 0.11) * (1.0 - disc);

	// the glitter around it: short bright dashes that come and go
	float glow = exp(-still * still / 17000.0);

	if(glow > 0.03){

		float bits = texture(noise, p * vec2(0.42, 1.9) / 74.0 + drift * 4.0 + waves * 0.5).g;
		bits = mix(bits, texture(noise, p * vec2(0.31, 1.13) / 74.0 - drift * 3.0).a, 0.45);
		col += IVORY * smoothstep(0.74 - 0.13 * glow, 0.82 - 0.13 * glow, bits) * glow * 0.8 * (1.0 - disc);

	}

	// ripples catch the light on the side that faces the moon
	float facing = dot(waves, (moon - p) / (still + 30.0));
	col += IVORY * max(facing, 0.0) * (0.42 + 0.55 * exp(-still / 420.0));
	col *= 1.0 - 0.7 * clamp(-facing, 0.0, 1.0);

	// a few stars
	vec2 sky = (p + slope * 70.0) / 96.0;
	vec2 cell = floor(sky);
	float luck = hash(cell);

	if(luck > 0.62){

		vec2 place = vec2(hash(cell + 3.7), hash(cell + 9.1)) * 0.7 + 0.15;
		float star = smoothstep(0.022, 0.004, length(sky - cell - place));
		col += vec3(0.8, 0.9, 1.0) * star * (0.35 + 0.3 * sin(TIME * (1.0 + luck) + luck * 40.0));

	}

	vec2 middle = UV - 0.5;
	col *= 1.0 - 0.62 * smoothstep(0.12, 0.52, dot(middle, middle) * 1.25);

	COLOR = vec4(col, 1.0);

}
