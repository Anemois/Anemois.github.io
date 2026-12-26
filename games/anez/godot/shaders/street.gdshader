shader_type spatial;
render_mode unshaded, cull_disabled;
#include "light.gdshaderinc"

// Everything solid. UV.x says what a face is made of (Shapes.KIND), UV.y is a number that differs per object.
// The cars' numbers begin at 100 and the lamps' at 200: what happens to one of them happens here.
uniform int wrecks = 0;  // one bit per car
uniform int hot = 0;
uniform vec4 fell[16];  // per lamp: its foot, the way it falls (an angle) and how far it has tipped over
varying vec3 at;
varying vec3 up;
varying flat float kind;
varying flat float seed;

void vertex(){
	if(UV.y > 199.5){
		vec4 f = fell[int(UV.y - 199.5)];
		vec2 way = vec2(cos(f.z), sin(f.z));
		float along = dot(VERTEX.xz - f.xy, way);
		if(f.w > 0.0)
			VERTEX = vec3(VERTEX.x, VERTEX.y * cos(f.w) - along * sin(f.w) + 0.16 * sin(f.w), VERTEX.z) + vec3(way.x, 0.0, way.y) * (along * cos(f.w) + VERTEX.y * sin(f.w) - along);
	}
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	up = normalize((MODEL_MATRIX * vec4(NORMAL, 0.0)).xyz);
	kind = floor(UV.x + 0.5);
	seed = UV.y;
}

void fragment(){
	// a house never hides the street behind it: its roof ends where its walls stand on the ground
	if(at.y > 0.3 && (kind == 2.0 || kind == 6.0)){
		vec3 down = normalize(at - CAMERA_POSITION_WORLD);
		vec2 ground = at.xz + down.xz * (at.y / max(-down.y, 0.05));
		if(texture(lamp_map, ground / SIZE).a > 0.55)
			discard;
	}
	// a hole in whatever stands between the camera and the player
	if(at.y > 0.9 && (kind == 2.0 || kind == 6.0 || kind == 4.0)){
		vec3 way = hero.xyz + vec3(0.0, 0.8, 0.0) - CAMERA_POSITION_WORLD;
		float far = length(way);
		way /= far;
		float t = dot(at - CAMERA_POSITION_WORLD, way);
		float d = length(at - CAMERA_POSITION_WORLD - way * t);
		vec2 q = floor(FRAGCOORD.xy * 0.5);
		float dither = fract(q.x * 0.5 + q.y * 0.25 + hash(mod(q, 8.0)) * 0.4);
		if(t < far + 0.5 && smoothstep(3.2, 5.6, d) < dither)
			discard;
	}
	vec3 base = pow(COLOR.rgb, vec3(2.2));
	vec3 glow = vec3(0.0);
	vec3 n = normalize(up);
	if(kind == 1.0 || kind == 5.0){
		float grain = noise(at.xz * 7.0) * 0.5 + noise(at.xz * 1.3) * 0.5;
		base *= 0.72 + 0.5 * grain;
		if(kind == 5.0){  // paving slabs
			vec2 g = fract(at.xz * 0.8);
			base *= 1.0 - 0.35 * step(min(g.x, g.y), 0.05);
		}
		else{  // cracks and tar patches
			float crack = abs(noise(at.xz * 0.9 + 7.0) - 0.5);
			base *= 0.75 + 0.25 * smoothstep(0.0, 0.02, crack);
		}
	}
	if(kind == 6.0)  // roofs: gravel and damp patches
		base *= 0.7 + 0.35 * noise(at.xz * 9.0) + 0.45 * smoothstep(0.35, 0.6, noise(at.xz * 0.7));
	if(kind == 2.0){  // walls: rows of windows above a shop front
		float u = abs(n.x) > 0.5 ? at.z : at.x;
		vec2 g = vec2(u / 1.5, (at.y - 0.55) / 1.75);
		vec2 f = fract(g);
		float r = hash(floor(g) + seed);
		float pane = step(0.22, f.x) * step(f.x, 0.78) * step(0.25, f.y) * step(f.y, 0.8) * step(0.0, g.y);
		float bar = step(0.47, f.x) * step(f.x, 0.53);
		base *= 0.85 + 0.3 * noise(vec2(u, at.y) * 2.0);
		base *= mix(0.6, 1.0, smoothstep(0.0, 1.6, at.y));
		base = mix(base, vec3(0.03, 0.045, 0.07), pane * (1.0 - bar));
		vec3 warm = mix(vec3(1.0, 0.55, 0.2), vec3(0.5, 0.75, 0.9), step(0.93, r));
		glow += warm * pane * (1.0 - bar) * step(0.80, r) * (0.55 + 0.45 * f.y) * night * (0.25 + 0.75 * lamp_power);
	}
	if(kind == 3.0)
		glow += base * 2.2 * night * lamp_power;
	if(kind == 4.0)
		glow += base * (1.6 + 0.4 * sin(clock * 31.0)) * step(0.06, fract(clock * 0.37)) * (0.25 + 0.75 * night) * lamp_power;
	if(kind == 7.0)
		glow += base * 1.5;
	if(seed > 99.5 && seed < 199.5){  // a car
		int bit = 1 << int(seed - 99.5);
		float rough = noise(at.xz * 3.0 + at.y * 4.0);
		if((wrecks & bit) != 0){
			base = mix(vec3(0.006), vec3(0.05, 0.022, 0.012), smoothstep(0.5, 0.8, rough));
			glow += vec3(1.6, 0.30, 0.04) * smoothstep(0.66, 0.9, noise(at.xz * 4.0 + vec2(0.0, clock * 0.4))) * 0.5;
		}
		else if((hot & bit) != 0){
			base *= 0.25 + 0.4 * rough;
			glow += vec3(3.2, 0.9, 0.12) * smoothstep(0.45, 0.8, noise(vec2(at.x + at.z, at.y * 1.6 - clock * 3.0) * 2.2)) * (0.6 + 0.4 * sin(clock * 24.0));
		}
	}
	vec3 light = light_at(at, n);
	if(kind == 6.0)  // moonlight on the roofs
		light += vec3(0.10, 0.13, 0.30) * night;
	vec3 colour = base * light + glow;
	if(kind == 1.0 || kind == 5.0){  // wet: puddles mirror the lamps
		float pool = smoothstep(0.52, 0.66, noise(at.xz * 0.42 + 3.0)) * (kind == 1.0 ? 1.0 : 0.4) * (0.2 + 0.8 * night);
		float ripple = noise(at.xz * 5.0 + vec2(clock * 1.7, -clock * 1.3)) - 0.5;
		vec3 mirror = texture(lamp_map, (at.xz + vec2(ripple * 1.2, -2.2 + ripple * 2.0)) / SIZE).rgb * lamp_power;
		colour = mix(colour, colour * 0.55 + mirror * mirror * 0.9 + ambient.rgb * 0.16 + sun.rgb * 0.12, pool * 0.8);
		colour += mirror * smoothstep(0.35, 0.5, ripple) * 0.12;
	}
	ALBEDO = with_fog(colour, at);
}
