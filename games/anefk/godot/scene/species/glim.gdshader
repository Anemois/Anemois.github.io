shader_type canvas_item;
render_mode unshaded;

#include "common.gdshaderinc"

// A wobbling speck with a bright core and a short tail. Molts give it little moons.


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * TAU;
	float molts = floor(info.g * 10.0 + 0.5);
	float a = atan(p.y, p.x);
	float r = length(p);

	float body = 0.46 + 0.045 * sin(a * 3.0 + beat) + 0.035 * sin(a * 2.0 - beat * 2.0);
	// drawn out towards the tail
	body += 0.30 * pow(max(-cos(a), 0.0), 7.0);

	float skin = inside(r - body);
	float core = smoothstep(0.30, 0.0, length(p - vec2(0.08, 0.0)));
	float rim = smoothstep(0.16, 0.0, abs(r - body + 0.05));

	vec3 col = hue * (0.62 + 0.45 * rim) + mix(hue, vec3(1.0, 0.98, 0.9), 0.8) * core * 1.3;
	float alpha = skin * clamp(0.34 + 0.4 * rim + 1.1 * core, 0.0, 1.0);

	// it cracks like a seed, from the core outwards
	float slice = TAU / 5.0;
	float ca = a + 0.5 * sin(r * 11.0) * r + 0.3;
	float crack = abs(mod(ca + slice * 0.5, slice) - slice * 0.5) * r;
	taut(col, alpha, crack, r / 0.62);

	for(float i = 0.0; i < min(molts, 5.0); i++){

		float at = beat + TAU * i / min(molts, 5.0);
		float moon = dots(p, vec2(cos(at), sin(at)) * 0.76, 0.15) * (1.0 - husk);
		col = mix(col, accent * 1.1, moon);
		alpha = max(alpha, moon);

	}

	COLOR = vec4(seen(col * (1.0 + info.b * (1.0 - husk) * 0.8)), alpha * (1.0 - 0.45 * husk * info.b) * info.a);

}
