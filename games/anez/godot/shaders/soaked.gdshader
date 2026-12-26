shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;
#include "light.gdshaderinc"

// What lies on the street, out of one small picture with a pixel per metre: r petrol, g fire, b water, a current.
uniform sampler2D soaked : filter_linear, repeat_disable;
varying vec3 at;

void vertex(){
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

// round instead of square: a cubic curve through the pixels, from four looks at the picture
vec4 smooth_at(vec2 p){
	vec2 i = floor(p - 0.5);
	vec2 f = p - 0.5 - i;
	vec2 f2 = f * f;
	vec2 f3 = f2 * f;
	vec2 w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0;
	vec2 w3 = f3 / 6.0;
	vec2 g1 = (1.0 + 3.0 * f + 3.0 * f2 - 3.0 * f3) / 6.0 + w3;
	vec2 g0 = 1.0 - g1;
	vec2 a = (i - 0.5 + w1 / g0) / SIZE;
	vec2 b = (i + 1.5 + w3 / g1) / SIZE;
	return (texture(soaked, a) * g0.x + texture(soaked, vec2(b.x, a.y)) * g1.x) * g0.y
		+ (texture(soaked, vec2(a.x, b.y)) * g0.x + texture(soaked, b) * g1.x) * g1.y;
}

// one jumping thread of light where the noise crosses its middle
float thread(vec2 p, float jump, float thin){
	return smoothstep(thin, 0.0, abs(noise(p + vec2(hash(vec2(jump, 1.0)), hash(vec2(jump, 2.0))) * 40.0) - 0.5));
}

void fragment(){
	vec2 p = at.xz;
	vec2 rough = vec2(noise(p * 1.6), noise(p * 1.6 + 31.0)) - 0.5;
	vec4 s = smooth_at(p + rough * 0.75);
	float grain = noise(p * 3.7 + 5.0) - 0.5;
	float oil = smoothstep(0.19, 0.27, s.r + grain * 0.13);
	float wet = smoothstep(0.30, 0.35, s.b + grain * 0.12);
	float burns = smoothstep(0.10, 0.5, s.g + grain * 0.2);
	if(max(max(oil, wet), burns) < 0.01)
		discard;
	vec3 light = light_at(at, vec3(0.0, 1.0, 0.0));
	light = mix(light, vec3(dot(light, vec3(0.28, 0.55, 0.17))), 0.7);  // or the neon sign would paint it all red
	vec2 wave = vec2(noise(p * 2.1 + vec2(clock * 1.1, clock * 0.4)), noise(p * 2.1 + vec2(17.0 - clock * 0.5, clock * 1.3))) - 0.5;
	vec2 small = vec2(noise(p * 6.0 - clock * 1.7), noise(p * 6.0 + 9.0 + clock * 1.5)) - 0.5;
	vec3 look = normalize(at - CAMERA_POSITION_WORLD);
	vec2 back = look.xz / max(-look.y, 0.2);
	// where the mirrored ray is at the height of the lamps, there the map is brightest right under one
	vec2 there = p + back * 3.7 + (wave * 2.6 + small * 1.1) * (0.3 + 0.7 * wet);
	vec3 lamp = texture(lamp_map, there / SIZE).rgb * lamp_power * smoothstep(lamp_sweep - 1.5, lamp_sweep + 1.5, there.y);
	float strong = dot(lamp, vec3(0.3, 0.6, 0.1));  // the neon sign counts for little, or all of it would be red
	vec3 mirror = lamp * vec3(0.10, 0.16, 0.16) + lamp / max(max(lamp.r, lamp.g), 0.05) * pow(min(strong * 1.25, 1.0), 4.0) * 1.8;
	vec2 near = blaze_at(p + back * 0.9 + wave * 1.6 + small);
	mirror += vec3(2.6, 0.85, 0.12) * near.r + vec3(0.06, 0.20, 0.60) * near.g;
	vec3 sky = ambient.rgb * mix(0.26, 0.13, night) + sun.rgb * 0.10;

	vec3 colour = vec3(0.0);
	float cover = 0.0;
	if(oil > 0.0){
		// black, and where it is thin all the colours of a peacock
		float film = s.r * 2.3 + noise(p * 1.2 + wave * 0.5) * 2.4 + clock * 0.03;
		vec3 sheen = 0.5 + 0.5 * cos(6.2832 * (film + vec3(0.0, 0.36, 0.70)));
		sheen = mix(sheen, vec3(1.0, 0.45, 0.85) * sheen.r + vec3(0.1, 0.5, 0.9) * sheen.b, 0.4);
		float thin = 0.22 + 0.78 * smoothstep(0.52, 0.26, s.r);
		colour = vec3(0.010, 0.009, 0.013) * light + sheen * thin * (light * mix(0.030, 0.15, night) + sky * mix(0.16, 0.35, night) + 0.012 * night) + mirror * (0.07 + 0.22 * sheen);
		colour += light * vec3(0.16, 0.12, 0.13) * (1.0 - smoothstep(0.24, 0.40, s.r + grain * 0.13)) * night;
		colour += (light * mix(0.05, 0.10, night) + 0.05 * night + 0.03 + mirror * 1.2) * smoothstep(0.22, 0.38, small.x + wave.y * 0.6);
		// by night its edge shimmers by itself, and a glint runs through it: petrol must be found in the dark, too
		float rim = smoothstep(0.17, 0.26, s.r + grain * 0.10) * (1.0 - smoothstep(0.30, 0.52, s.r + grain * 0.10));
		float glint = smoothstep(0.86, 1.0, sin((p.x + p.y) * 0.9 - clock * 2.6) * 0.5 + 0.5);
		colour += (vec3(1.0, 0.42, 0.62) * (0.16 + 0.10 * sheen.b) * rim + vec3(1.0, 0.62, 0.55) * 0.10 * glint) * night;
		cover = oil * 0.90;
	}
	if(wet > 0.0){
		vec3 deep = vec3(0.012, 0.035, 0.055) * light + vec3(0.35, 0.72, 1.10) * sky * (1.0 + wave.x * 0.8) + mirror * 1.15;
		float shore = 1.0 - smoothstep(0.34, 0.47, s.b + grain * 0.12);
		deep += (light * vec3(0.10, 0.13, 0.15) + 0.02) * shore;
		deep += (light * mix(0.05, 0.10, night) + mirror * 0.5) * smoothstep(0.26, 0.40, small.y + wave.x * 0.7);
		colour = mix(colour, deep, wet);
		cover = max(cover, wet * 0.86);
	}
	if(burns > 0.0){
		float lick = noise(p * 2.6 + vec2(0.0, -clock * 2.4)) * 0.6 + noise(p * 6.0 + vec2(clock, -clock * 3.0)) * 0.4;
		colour = mix(colour, mix(vec3(1.3, 0.13, 0.01), vec3(3.6, 1.7, 0.28), smoothstep(0.35, 0.7, lick)), burns * (0.35 + 0.65 * lick));
		cover = max(cover, burns * 0.85);
	}
	float current = smoothstep(0.25, 0.45, s.a) * wet;
	if(current > 0.0){
		float jump = floor(clock * 15.0);
		float arcs = thread(p * 0.75 + small * 0.35, jump, 0.028) + thread(p * 1.5 + small * 0.4, jump + 50.0, 0.030) * 0.8
			+ thread(p * 0.5 + small * 0.25, floor(clock * 6.0) + 90.0, 0.014) * step(0.4, hash(vec2(jump, 8.0)));
		colour += (vec3(1.3, 3.0, 6.5) * arcs + vec3(0.01, 0.06, 0.24) * (0.6 + 0.8 * hash(vec2(jump, 5.0)))) * current;
	}
	ALBEDO = with_fog(colour, at);
	ALPHA = cover;
}
