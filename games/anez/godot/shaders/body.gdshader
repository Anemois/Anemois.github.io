shader_type spatial;
render_mode unshaded, cull_disabled;
#include "light.gdshaderinc"

// Zombies, corpses and players: one mesh of boxes whose limbs swing here.
// UV.x = part (0 body, 1 head, 2 3 arms, 4 5 legs), UV.y = height of its joint, COLOR.a = how much the tint counts.
// INSTANCE_CUSTOM = seed (a player: the gun in hand, parts 6 and 7), pace (-1: limp), flash (over 1: heard something, 3 to 4: burns and
// turns black, 5: charred, 7: current runs through it), tint
uniform float player = 0.0;
const vec3 COATS[4] = {vec3(1.0, 0.82, 0.10), vec3(0.95, 0.16, 0.13), vec3(0.16, 0.48, 1.0), vec3(0.15, 0.80, 0.35)};  // as in team.gd
varying vec3 at;
varying vec3 up;
varying vec3 paint;
varying float hurt;
varying float pale;
varying float burnt;
varying float ablaze;
varying float shocked;

void swing(inout vec3 v, inout vec3 n, float joint, float a){
	float c = cos(a);
	float s = sin(a);
	float y = v.y - joint;
	v = vec3(v.x, joint + y * c + v.z * s, v.z * c - y * s);
	n = vec3(n.x, n.y * c + n.z * s, n.z * c - n.y * s);
}

void vertex(){
	vec3 v = VERTEX;
	vec3 n = NORMAL;
	float seed = INSTANCE_CUSTOM.x;
	float pace = INSTANCE_CUSTOM.y;
	float t = clock * (4.0 + 3.5 * max(pace, 0.0)) + seed * 40.0;
	float side = mod(UV.x, 2.0) * 2.0 - 1.0;
	if(UV.x > 5.5)  // a gun
		v *= step(abs(UV.x - 6.0 - seed), 0.5);
	else if(UV.x > 3.5)
		swing(v, n, UV.y, pace < 0.0 ? (seed - 0.5) * side * 1.6 : sin(t + side * 1.57) * 0.75 * min(pace, 1.0));
	else if(UV.x > 1.5){
		float raised = 1.2 + 0.35 * sin(seed * 50.0 + side) + sin(t * 0.6 + side) * 0.2;
		if(player > 0.5)
			raised = 1.25;
		swing(v, n, UV.y, pace < 0.0 ? (seed * 4.0 - 1.0) * side : raised);
	}
	else if(UV.x > 0.5 && player < 0.5)  // lolling head
		v.x += (v.y - 1.3) * sin(t * 0.5 + seed * 9.0) * 0.45;
	if(UV.x < 3.5 && pace >= 0.0 && player < 0.5){
		v.z += (v.y - 0.7) * (0.14 + 0.16 * min(pace, 1.0));
		v.x += (v.y - 0.7) * sin(t) * 0.10;
	}
	v.y += abs(sin(t)) * 0.05 * max(pace, 0.0);
	float state = INSTANCE_CUSTOM.z;
	shocked = step(6.5, state);
	burnt = state > 4.5 ? 1.0 - shocked : clamp(state - 3.0, 0.0, 1.0);
	ablaze = step(2.9, state) * step(state, 4.5);
	if(shocked > 0.5){  // it twitches on the spot
		float jolt = floor(clock * 22.0) + seed * 31.0;
		v.xz += (vec2(hash(vec2(jolt, 1.0)), hash(vec2(jolt, 2.0))) - 0.5) * 0.34 * v.y;
	}
	VERTEX = v;
	at = (MODEL_MATRIX * vec4(v, 1.0)).xyz;
	up = normalize((MODEL_MATRIX * vec4(n, 0.0)).xyz);
	vec3 cloth = mix(mix(vec3(0.34, 0.36, 0.42), vec3(0.40, 0.31, 0.27), fract(INSTANCE_CUSTOM.w * 3.0)), vec3(0.30, 0.38, 0.32), fract(INSTANCE_CUSTOM.w * 7.0));
	paint = mix(COLOR.rgb, player > 0.5 ? COATS[int(INSTANCE_CUSTOM.w + 0.5)] : cloth * (0.7 + 0.6 * INSTANCE_CUSTOM.w), COLOR.a);
	paint = pow(paint, vec3(2.2));
	hurt = state > 1.0 ? 0.0 : state;
	pale = (state > 2.5 ? 0.0 : max(state - 1.0, 0.0)) * (UV.x > 0.5 && UV.x < 1.5 ? 1.0 : 0.02);
}

void fragment(){
	vec3 light = light_at(at, normalize(up));
	// never quite black, so a crowd in the dark is still seen
	light += vec3(0.05, 0.06, 0.10) * night + player * vec3(0.55, 0.55, 0.45) * night;
	vec3 colour = mix(paint, vec3(0.008, 0.007, 0.007), burnt * 0.94) * light;
	if(ablaze > 0.5)
		colour += vec3(3.4, 1.0, 0.13) * smoothstep(0.42, 0.75, noise(vec2(at.x * 3.0 + at.z * 3.0, at.y * 2.2 - clock * 4.0))) * smoothstep(1.9, 0.2, at.y);
	else if(burnt > 0.5)
		colour += vec3(1.5, 0.25, 0.03) * smoothstep(0.7, 0.9, noise(at.xz * 7.0 + clock * 0.3)) * 0.5;
	if(shocked > 0.5)
		colour += vec3(0.8, 1.9, 4.2) * smoothstep(0.055, 0.0, abs(noise(vec2(at.x + at.z, at.y) * 4.5 + floor(clock * 17.0) * 3.7) - 0.5))
			+ vec3(0.10, 0.28, 0.70) * step(0.55, hash(vec2(floor(clock * 15.0), floor(at.x * 1.3) + floor(at.z * 1.3) * 7.0)));
	colour = mix(colour, vec3(1.0, 0.75, 0.6), hurt * 0.75);
	colour = mix(colour, vec3(1.0, 0.86, 0.55), pale * 0.85);
	ALBEDO = with_fog(colour, at);
}
