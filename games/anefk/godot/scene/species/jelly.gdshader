shader_type canvas_item;
render_mode unshaded;

#include "common.gdshaderinc"

// A jellyfish from above: a clear bell that opens and closes, a clover inside, tentacles around it.


// how many have a roof under the bells, 0 to 1: their light fills the bell from inside
uniform float lit = 0.0;


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * TAU;
	float molts = floor(info.g * 10.0 + 0.5);
	float a = atan(p.y, p.x);
	float r = length(p);

	// a quick squeeze, a slow opening
	float open = 0.5 + 0.5 * sin(beat + 0.7 * sin(beat));
	float bell = mix(0.44, 0.58, open) + 0.012 * cos(a * 16.0);

	float d = r - bell;
	float skin = inside(d);
	float rim = smoothstep(0.075, 0.0, abs(d + 0.03));
	float ribs = pow(0.5 + 0.5 * cos(a * 16.0), 6.0) * smoothstep(0.2, 0.9, r / bell);

	float petals = 4.0 + min(molts, 4.0);
	float clover = abs(r / bell - 0.40 - 0.16 * abs(cos(a * petals * 0.5)));
	float inner = smoothstep(0.11, 0.03, clover);

	vec3 col = hue * (0.34 + 0.35 * r / bell) + hue * ribs * 0.22;
	col = mix(col, mix(hue, vec3(1.0), 0.45), rim * 0.8);
	col = mix(col, molts > 0.5 ? accent : mix(hue, vec3(1.0), 0.6), inner * 0.85);
	col += vec3(1.0, 0.95, 1.0) * smoothstep(0.16, 0.0, length(p - vec2(0.16, -0.18))) * 0.35;
	float lamp = lit * smoothstep(bell, bell * 0.35, r);
	col = mix(col, vec3(1.0, 0.54, 0.13) * (0.85 + 0.35 * open), lamp * (0.92 - 0.35 * inner));
	float alpha = skin * clamp(0.42 + 0.5 * rim + 0.5 * inner + 0.2 * ribs + 0.55 * lamp, 0.0, 0.95);

	// the bell tears between its ribs, from the rim inwards
	float slice = TAU / 8.0;
	float ca = a + 0.22 * sin(r * 14.0) * r;
	float tear = abs(mod(ca, slice) - slice * 0.5) * r;
	taut(col, alpha, tear, 1.0 - r / bell);

	// tentacles trail outwards and wave
	float strands = 12.0 + 2.0 * min(molts, 4.0);
	float swing = a + 0.16 * sin(r * 9.0 - beat) + 0.1 * (1.0 - open) * r;
	float strand = pow(0.5 + 0.5 * cos(swing * strands), 10.0);
	float reach = smoothstep(mix(0.98, 0.86, open), bell, r) * step(bell - 0.02, r);
	col = mix(col, mix(hue, accent, 0.35) * 1.05, (1.0 - skin));
	alpha = max(alpha, strand * reach * 0.62);

	COLOR = vec4(seen(col * (1.0 + info.b * (1.0 - husk) * 0.8)), alpha * (1.0 - 0.45 * husk * info.b) * info.a);

}
