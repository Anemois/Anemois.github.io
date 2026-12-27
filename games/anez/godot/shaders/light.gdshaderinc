// The game's own light, the same in every shader: a baked map of the lamps seen from above, a few moving
// lights, and an overall sky colour. (The Compatibility renderer allows only 8 real lights per mesh, and
// the whole street is one mesh.)

global uniform sampler2D lamp_map : filter_linear, repeat_disable;
global uniform sampler2D fire_map : filter_linear, repeat_disable;  // view/soaked.gd: r fire, g live water, three times: near, wider, widest
global uniform vec4 ambient;
global uniform vec4 sun;
global uniform vec4 fog;
global uniform float lamp_power;
global uniform float lamp_sweep;  // the lamps north of this are off for good
global uniform float night;
global uniform float clock;
global uniform vec4 flash;  // position and strength
global uniform vec4 boom;
global uniform vec4 torch;
global uniform vec4 torch_way;
global uniform vec4 bus;
global uniform vec4 hero;  // the player's position

const vec2 SIZE = vec2(60.0, 48.0);

float hash(vec2 p){
	p = fract(p * vec2(123.34, 456.21));
	p += dot(p, p + 45.32);
	return fract(p.x * p.y);
}

float noise(vec2 p){
	vec2 i = floor(p);
	vec2 f = fract(p);
	f = f * f * (3.0 - 2.0 * f);
	return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

vec3 point_light(vec4 l, vec3 colour, vec3 p, vec3 n, float width){
	vec3 to = l.xyz - p;
	float d2 = dot(to, to);
	float facing = 0.35 + 0.65 * max(dot(n, to) / sqrt(d2 + 0.01), 0.0);
	return colour * l.w * facing / (1.0 + d2 * width);
}

// how much burns (r) and sparks (g) around a spot
vec2 blaze_at(vec2 p){
	vec2 uv = clamp(p / SIZE, vec2(0.01), vec2(0.99)) * vec2(1.0, 1.0 / 3.0);
	vec2 glow = texture(fire_map, uv).rg * 0.5 + texture(fire_map, uv + vec2(0.0, 1.0 / 3.0)).rg * 1.4 + texture(fire_map, uv + vec2(0.0, 2.0 / 3.0)).rg * 3.4;
	glow = max(glow, vec2(0.0));
	return glow / (1.0 + glow * 0.5);
}

// what burns lights up whatever is turned towards it
vec3 blaze_light(vec3 p, vec3 n){
	vec2 glow = blaze_at(p.xz + n.xz * 1.4) * exp(-max(p.y - 1.0, 0.0) * 0.34);
	float flicker = 0.86 + 0.14 * sin(clock * 11.0 + p.x * 0.6) * sin(clock * 7.3 + p.z * 0.8);
	float jump = 0.45 + 0.9 * hash(vec2(floor(clock * 16.0), 3.0));
	return vec3(9.5, 3.3, 0.6) * glow.r * flicker + vec3(0.55, 1.4, 3.4) * glow.g * jump;
}

vec3 light_at(vec3 p, vec3 n){
	vec4 map = texture(lamp_map, (p.xz + n.xz * 0.7) / SIZE);
	vec3 l = ambient.rgb * (0.62 + 0.38 * n.y) * mix(1.0, map.a, 0.55);
	l += sun.rgb * max(dot(n, vec3(-0.45, 0.8, 0.4)), 0.0) * mix(1.0, map.a, 0.4);
	l += map.rgb * 4.2 * lamp_power * smoothstep(lamp_sweep - 1.5, lamp_sweep + 1.5, p.z) * exp(-max(p.y - 3.0, 0.0) * 0.55) * (0.72 + 0.28 * n.y);
	l += blaze_light(p, n);
	l += point_light(flash, vec3(1.6, 1.0, 0.45), p, n, 0.08);
	l += point_light(boom, vec3(1.0, 0.5, 0.18), p, n, 0.05);
	// the player's torch: a soft cone
	vec3 to = p - torch.xyz;
	float d = length(to);
	float cone = smoothstep(0.86, 0.97, dot(to / max(d, 0.01), torch_way.xyz));
	l += vec3(4.2, 4.1, 3.6) * torch.w * cone * (1.0 - smoothstep(3.0, 17.0, d)) * (0.4 + 0.6 * max(dot(n, -torch_way.xyz), n.y * 0.7));
	l += vec3(1.3, 1.4, 1.7) * torch.w * 0.45 / (1.0 + d * d * 0.7);
	// the bus's headlights shine up the avenue
	float ahead = bus.z - p.z;
	l += vec3(2.6, 2.3, 1.6) * bus.w * step(0.0, ahead) * (1.0 - smoothstep(0.0, 18.0, ahead)) * (1.0 - smoothstep(0.6, 1.6 + max(ahead, 0.0) * 0.22, abs(p.x - bus.x)));
	return l;
}

vec3 with_fog(vec3 colour, vec3 p){
	vec2 side = min(p.xz, SIZE - p.xz);
	float edge = 1.0 - smoothstep(-1.5, 5.0, min(side.x, side.y) + noise(p.xz * 0.4 + clock * 0.15) * 1.5);
	// bright colours bend over softly instead of turning white
	colour = colour * 1.12 / (1.0 + 0.42 * max(colour.r, max(colour.g, colour.b)));
	return mix(colour, fog.rgb, edge);
}
