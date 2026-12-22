shader_type spatial;
render_mode unshaded, blend_mix, depth_draw_never, cull_disabled;
#include "light.gdshaderinc"

// Flat marks on the ground. INSTANCE_CUSTOM = seed, what (0 blood, 1 shadow, 2 scorch), strength
varying vec3 at;
varying flat vec4 custom;

void vertex(){
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	custom = INSTANCE_CUSTOM;
}

void fragment(){
	vec2 p = UV * 2.0 - 1.0;
	float d = length(p);
	if(custom.y > 0.5 && custom.y < 1.5){
		ALBEDO = vec3(0.0);
		ALPHA = (1.0 - smoothstep(0.2, 1.0, d)) * custom.z;
	}
	else{
		float rough = noise(p * 2.6 + custom.x * 90.0) * 0.8 + noise(p * 7.0 + custom.x * 50.0) * 0.35;
		float shape = 1.0 - smoothstep(0.42, 0.55, d * 0.75 + rough * 0.5 - 0.15);
		vec3 base = custom.y > 1.5 ? vec3(0.006) : vec3(0.13, 0.008, 0.012);
		ALBEDO = with_fog(base * light_at(at, vec3(0.0, 1.0, 0.0)) * 1.4, at);
		ALPHA = shape * custom.z;
	}
}
