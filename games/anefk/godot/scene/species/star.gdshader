shader_type canvas_item;
render_mode unshaded;

#include "common.gdshaderinc"

// A starfish. Molts give it another arm each, up to eight, and brighter tips.


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * TAU;
	float molts = floor(info.g * 10.0 + 0.5);
	float r = length(p);
	float a = atan(p.y, p.x);

	// the arms curl at their ends, each in its own time
	a += 0.20 * r * r * sin(beat + a);

	float arms = 5.0 + min(molts, 3.0);
	float slice = TAU / arms;
	float turn = mod(a + slice * 0.5, slice) - slice * 0.5;
	vec2 arm = vec2(cos(turn), abs(sin(turn))) * r;

	// one arm: wide at the middle, round at the tip
	float width = mix(0.27, 0.10, smoothstep(0.0, 0.85, arm.x));
	float d = arm.x < 0.80 ? arm.y - width : length(arm - vec2(0.80, 0.0)) - width;
	d = min(d, r - 0.30);

	float skin = inside(d);
	float ridge = smoothstep(width, 0.0, arm.y);
	float edge = smoothstep(0.07, 0.0, abs(d + 0.03));

	vec3 col = hue * (0.38 + 0.62 * ridge);
	col = mix(col, mix(hue, vec3(1.0), 0.3), edge * 0.35);

	// studs along the arms, and tips that glow
	float stud = smoothstep(0.34, 0.16, length(vec2(fract(arm.x * 7.5) - 0.5, arm.y * 7.5)));
	col = mix(col, vec3(1.0, 0.93, 0.85), stud * step(0.12, r) * smoothstep(0.88, 0.7, arm.x) * 0.85);
	float side = smoothstep(0.32, 0.14, length(vec2(fract(arm.x * 7.5 + 0.5) - 0.5, (arm.y - width * 0.62) * 9.0)));
	col = mix(col, accent, side * step(0.5, molts) * 0.8);
	col = mix(col, accent * 1.1, smoothstep(0.58, 0.90, arm.x) * (molts > 0.5 ? 0.95 : 0.4));
	col = mix(col, vec3(1.0, 0.95, 0.88), smoothstep(0.11, 0.05, r));

	// each arm splits along its ridge, from the middle to the tip
	float skin_alpha = skin;
	taut(col, skin_alpha, arm.y + 0.02 * sin(arm.x * 24.0), arm.x / 0.95);
	skin = skin_alpha;

	COLOR = vec4(seen(col * (1.0 + info.b * (1.0 - husk) * 0.7)), skin * 0.94 * info.a);

}
