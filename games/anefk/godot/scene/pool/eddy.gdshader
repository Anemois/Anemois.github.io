shader_type canvas_item;
render_mode unshaded, blend_add;

// The whirl in the pool: thin arms of moonlight that wind inwards.

uniform sampler2D noise : repeat_enable, filter_linear;
uniform float strength = 0.0;
uniform float arms = 3.0;


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	float a = atan(p.y, p.x);

	float turn = a * arms + 7.5 * log(r + 0.10) + TIME * 0.9;
	float grain = texture(noise, vec2(turn / 18.85, r * 0.5 + TIME * 0.02)).r;
	float arm = pow(0.5 + 0.5 * sin(turn + grain * 3.0), 9.0);
	float fine = pow(0.5 + 0.5 * sin(turn * 3.0 - grain * 8.0), 9.0) * 0.5;
	float fade = smoothstep(1.0, 0.55, r) * smoothstep(0.03, 0.22, r);
	float eye = smoothstep(0.13, 0.10, r) * smoothstep(0.05, 0.09, r);

	COLOR = vec4(mix(vec3(0.38, 0.72, 0.70), vec3(0.95, 0.90, 0.70), arm), ((arm + fine) * fade * 0.36 + eye * 0.22) * strength);

}
