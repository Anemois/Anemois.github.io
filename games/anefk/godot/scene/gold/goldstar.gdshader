shader_type canvas_item;
render_mode unshaded, blend_add;

// The Dark's golden light: a star with long thin rays. COLOR.r: its own beat, .g: how bright, .a: visibility.

varying vec4 info;


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * TAU;
	float r = length(p);
	vec2 q = abs(p);
	vec2 d = abs(vec2(p.x + p.y, p.x - p.y)) * 0.7071;
	float fade = smoothstep(1.0, 0.0, r);
	float twinkle = 0.86 + 0.14 * sin(beat * 3.0);
	float rays = (exp(-q.y * 46.0) * exp(-q.x * 3.4) + exp(-q.x * 46.0) * exp(-q.y * 3.4)) * twinkle;

	rays += (exp(-d.y * 60.0) * exp(-d.x * 8.0) + exp(-d.x * 60.0) * exp(-d.y * 8.0)) * 0.55;

	float core = smoothstep(0.13, 0.05, r);
	float glow = exp(-r * 6.5) * 0.9;
	vec3 col = vec3(1.0, 0.72, 0.28) * glow + vec3(1.0, 0.86, 0.50) * rays + vec3(1.0, 0.97, 0.84) * core;

	COLOR = vec4(col * fade * mix(0.35, 1.25, info.g), info.a);

}
