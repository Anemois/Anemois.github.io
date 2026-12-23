shader_type canvas_item;
render_mode unshaded;

// The dusk: a gradient, stars, and three layers of clouds that the wind carries at different speeds.
uniform sampler2D noise : repeat_enable, filter_linear_mipmap;
uniform vec2 size = vec2(1280.0, 720.0);
uniform vec2 drift = vec2(0.0);
uniform float dim = 0.0;
// The colours of this height, see skies.gd.
uniform vec3 top = vec3(0.125, 0.085, 0.26);
uniform vec3 mid = vec3(0.34, 0.185, 0.41);
uniform vec3 rose = vec3(0.70, 0.34, 0.45);
uniform vec3 amber = vec3(0.98, 0.64, 0.40);
uniform vec3 tint = vec3(1.0);
// While the harbour rises: how far the clouds have rushed down, and how thick they are around it (0 to 1).
uniform float rush = 0.0;
uniform float veil = 0.0;

float clouds(vec2 p, float scale) {
	return texture(noise, p * scale).r * 0.62 + texture(noise, p * scale * 2.7 + 0.37).r * 0.38;
}

void fragment() {
	float y = UV.y;
	vec2 p = UV * size / 720.0;
	vec3 sky = mix(top, mid, smoothstep(0.0, 0.5, y));
	sky = mix(sky, rose, smoothstep(0.42, 0.84, y));
	sky = mix(sky, amber, smoothstep(0.78, 1.04, y) * 0.85);
	// the sun has just gone down on the right, behind the harbour
	float sun = length((UV - vec2(0.86, 1.02)) * vec2(1.25, 1.0));
	sky += vec3(0.42, 0.20, 0.06) * tint * smoothstep(0.75, 0.0, sun) * 0.7;

	// stars, only high up
	vec2 cell = floor(p * 26.0);
	float pick = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
	vec2 spot = fract(p * 26.0) - 0.5 - (vec2(fract(pick * 57.0), fract(pick * 91.0)) - 0.5) * 0.6;
	float star = step(0.965, pick) * smoothstep(0.075, 0.02, length(spot));
	sky += star * smoothstep(0.42, 0.05, y) * (0.5 + 0.4 * sin(TIME * (0.6 + pick * 2.0) + pick * 60.0));

	// far, thin clouds; the nearer ones rush by faster
	vec2 up = vec2(0.0, -rush);
	float far = clouds((p + drift * 0.25 + up * 0.3) * vec2(0.55, 1.5), 0.42);
	sky = mix(sky, mix(vec3(0.42, 0.23, 0.46), vec3(0.93, 0.52, 0.47), y) * tint, smoothstep(0.52, 0.78, far) * 0.34);
	// a middle layer, thicker towards the bottom
	float middle = clouds((p + drift * 0.55 + up * 0.7) * vec2(0.6, 1.25) + 0.3, 0.5);
	float low = smoothstep(0.52, 1.0, y);
	sky = mix(sky, mix(vec3(0.50, 0.26, 0.45), vec3(1.0, 0.66, 0.52), y * y) * tint, smoothstep(0.62 - low * 0.26, 0.86 - low * 0.2, middle) * (0.16 + low * 0.5));
	// the sea of clouds at the bottom
	float near = clouds((p + drift) * vec2(0.5, 0.9) + 0.7, 0.55);
	float edge = 0.93 - 0.20 * near + 0.5 * veil;
	float sea = smoothstep(edge, edge + 0.05, y);
	vec3 foam = mix(vec3(1.0, 0.76, 0.60), vec3(0.62, 0.33, 0.50), smoothstep(edge, edge + 0.17, y));
	sky = mix(sky, foam * tint, sea * 0.82);
	if (veil > 0.0) {
		float thick = clouds((p + drift + up * 1.6) * vec2(0.9, 0.42), 0.6);
		sky = mix(sky, mix(vec3(0.62, 0.40, 0.56), vec3(1.0, 0.80, 0.70), thick) * tint, smoothstep(0.75 - 0.5 * veil, 1.0 - 0.45 * veil, thick) * min(1.0, veil * 1.3));
	}

	// when the harbour is in trouble the whole evening gets darker
	COLOR = vec4(mix(sky, sky * vec3(0.55, 0.45, 0.62), dim), 1.0);
}
