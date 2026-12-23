shader_type canvas_item;
render_mode unshaded;

// One wet boulder on a square. COLOR.r is its seed, COLOR.g how much moonlight reaches it.

uniform sampler2D noise : repeat_enable, filter_linear;

varying vec4 info;


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.4 - 1.2;
	float seed = info.r * 37.0;
	float a = atan(p.y, p.x);
	float r = length(p);

	// a lumpy outline
	float edge = 0.86 + 0.09 * sin(a * 2.0 + seed) + 0.055 * sin(a * 3.0 - seed * 1.7) + 0.035 * sin(a * 5.0 + seed * 2.3);
	float t = r / edge;

	vec2 at = p * 0.21 + vec2(seed * 0.37, seed * 0.71);
	float bump = texture(noise, at).r;
	vec2 tilt = vec2(texture(noise, at + vec2(0.012, 0.0)).r, texture(noise, at + vec2(0.0, 0.012)).r) - bump;
	vec2 grain_at = p * 0.9 + seed;
	float grain = texture(noise, grain_at).r;
	tilt += (vec2(texture(noise, grain_at + vec2(0.01, 0.0)).r, texture(noise, grain_at + vec2(0.0, 0.01)).r) - grain) * 0.45;

	float dome = sqrt(max(1.0 - min(t * t, 1.0), 0.0));
	vec3 normal = normalize(vec3(p / edge * 1.05 - tilt * 7.0, dome + 0.18));
	vec3 light = normalize(vec3(0.42, -0.62, 0.55));
	float lit = max(dot(normal, light), 0.0);
	float shine = pow(max(dot(normal, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 26.0);

	vec3 col = mix(vec3(0.018, 0.034, 0.042), vec3(0.060, 0.078, 0.080), bump);
	col += vec3(0.15, 0.165, 0.150) * lit * (0.35 + 0.9 * bump) * info.g;
	col += vec3(0.95, 0.90, 0.77) * shine * 0.34 * info.g;

	// the waterline: a thin wet edge where the moon catches it
	float wet = smoothstep(0.955, 0.985, t) * smoothstep(1.03, 0.995, t);
	col += vec3(0.95, 0.90, 0.77) * wet * (0.10 + 0.5 * max(dot(normalize(p), vec2(0.56, -0.83)), 0.0)) * info.g;

	float soft = fwidth(t) + 0.004;
	float rock = smoothstep(1.02 + soft, 1.02 - soft, t);
	// a soft shadow on the water around it
	float shade = smoothstep(1.24, 1.0, t) * 0.62;

	COLOR = vec4(col * rock, max(rock, shade));

}
