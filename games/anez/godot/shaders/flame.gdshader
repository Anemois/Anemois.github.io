shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;
#include "light.gdshaderinc"

// Everything that rises: flames, smoke, sparks and the drops of an open hydrant, all moved here by the clock.
// INSTANCE_CUSTOM = seed, what (0 flame, 1 smoke, 2 spark, 3 drop), strength
varying vec3 at;
varying flat vec4 custom;
varying float age;

void vertex(){
	custom = INSTANCE_CUSTOM;
	vec3 foot = MODEL_MATRIX[3].xyz;
	float size = length(MODEL_MATRIX[0].xyz);
	float seed = custom.x;
	vec3 right = INV_VIEW_MATRIX[0].xyz;
	vec3 high = INV_VIEW_MATRIX[1].xyz;
	vec3 front = INV_VIEW_MATRIX[2].xyz;
	vec2 side = vec2(cos(seed * 77.0), sin(seed * 77.0));
	age = 0.0;
	if(custom.y < 0.5){
		// leans towards the eye, or from this high up a flame would be a short stump
		vec3 up = normalize(high + vec3(0.0, 0.55, 0.0));
		float tall = size * (0.86 + 0.24 * sin(clock * (6.0 + 4.0 * seed) + seed * 40.0));
		at = foot + right * VERTEX.x * size * 0.40 + up * (VERTEX.y * 0.5 + 0.44) * tall + front * 0.35;
	}
	else if(custom.y < 1.5){
		age = fract(clock * (0.28 + 0.12 * seed) + seed * 7.0);
		at = foot + vec3(side.x * 0.4 + age * 0.9, 0.7 + age * 3.4, side.y * 0.3) + (right * VERTEX.x + high * VERTEX.y) * size * (0.35 + 0.9 * age);
	}
	else if(custom.y < 2.5){
		age = fract(clock * (0.55 + 0.5 * seed) + seed * 11.0);
		float turn = seed * 60.0 + clock * 5.0;
		at = foot + vec3(side.x * 0.5 + sin(turn) * 0.25 * age, 0.4 + age * 3.6, side.y * 0.5 + cos(turn) * 0.25 * age) + (right * VERTEX.x + high * VERTEX.y * 1.7) * 0.035 * size * (1.0 - age * 0.6);
	}
	else{
		age = fract(clock * (0.85 + 0.2 * seed) + seed * 13.0);
		float out_ = 0.35 + 1.5 * fract(seed * 5.3);
		at = foot + vec3(side.x * out_ * age, 0.95 + 8.6 * age * (1.0 - age * 1.10), side.y * out_ * age) + (right * VERTEX.x * 0.055 + high * VERTEX.y * 0.15) * size;
	}
	POSITION = PROJECTION_MATRIX * VIEW_MATRIX * vec4(at, 1.0);
}

void fragment(){
	vec2 q = vec2(UV.x * 2.0 - 1.0, 1.0 - UV.y);
	float seed = custom.x;
	if(custom.y < 0.5){
		float t = clock * (1.5 + 0.5 * seed) + seed * 30.0;
		float x = q.x + (noise(vec2(q.y * 2.6 - t * 2.4, seed * 31.0)) - 0.5) * (0.25 + 1.1 * q.y);
		float round_ = smoothstep(0.0, 0.16, q.y);
		float body = (1.0 - abs(x) / mix(0.88, 0.10, pow(q.y, 0.75))) * round_;
		float eaten = noise(vec2(x * 2.6 + seed * 9.0, q.y * 3.2 - t * 2.9)) * 0.7 + noise(vec2(x * 6.0, q.y * 7.0 - t * 5.0)) * 0.3;
		float heat = body * 1.25 - eaten * (0.25 + 1.0 * q.y);
		if(heat < 0.03)
			discard;
		vec3 colour = mix(vec3(1.5, 0.16, 0.015), vec3(3.0, 0.95, 0.09), smoothstep(0.03, 0.32, heat));
		colour = mix(colour, vec3(4.2, 2.9, 0.75), smoothstep(0.38, 0.75, heat));
		ALBEDO = with_fog(colour, at);
		ALPHA = smoothstep(0.03, 0.13, heat) * custom.z * 0.94;
	}
	else if(custom.y < 1.5){
		float d = length(q * vec2(1.0, 2.0) - vec2(0.0, 1.0));
		float puff = smoothstep(1.0, 0.15, d + (noise(q * 2.2 + seed * 40.0 + age * 2.0) - 0.5) * 0.9);
		ALBEDO = with_fog(vec3(0.045, 0.042, 0.045) * light_at(at, vec3(0.0, 0.4, 0.6)) + vec3(0.5, 0.10, 0.01) * pow(1.0 - age, 5.0), at);
		ALPHA = puff * min(age * 5.0, 1.0) * (1.0 - age) * 0.42 * custom.z;
	}
	else if(custom.y < 2.5){
		ALBEDO = mix(vec3(4.0, 2.2, 0.5), vec3(2.0, 0.4, 0.05), age);
		ALPHA = custom.z * (1.0 - age * age);
	}
	else{
		ALBEDO = with_fog(vec3(0.42, 0.60, 0.78) * light_at(at, vec3(0.0, 0.6, 0.6)) * 0.8 + vec3(0.05, 0.12, 0.20), at);
		ALPHA = (1.0 - smoothstep(0.5, 1.0, length(q * vec2(1.0, 2.0) - vec2(0.0, 1.0)))) * 0.85 * custom.z;
	}
}
