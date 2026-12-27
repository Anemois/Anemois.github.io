shader_type canvas_item;
render_mode unshaded;

#include "common.gdshaderinc"

// A sea slug that looks along +x: a wavy coat, a firm back, two feelers and a plume of gills.


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * TAU;
	float molts = floor(info.g * 10.0 + 0.5);

	// the whole body bends a little as it goes
	p.y += 0.07 * sin(p.x * 3.0 - beat);

	float along = p.x / 0.80;
	float width = 0.40 * sqrt(max(1.0 - along * along, 0.0)) * (1.0 - 0.18 * along);
	float side = sign(p.y);
	float wave = 0.055 * sin(p.x * 17.0 - beat * 2.0 * side) * smoothstep(1.0, 0.7, abs(along));
	float d = max(abs(p.y) - width - wave, abs(along) - 1.0);

	float coat = inside(d);
	float hem = smoothstep(0.085, 0.02, abs(d + 0.035)) * coat;
	float back = inside(length(p * vec2(0.92, 2.7)) - 0.56);

	vec3 col = hue * 0.55;
	col = mix(col, hue * 1.05 + 0.08, back * (0.75 - 0.9 * abs(p.y)));
	col = mix(col, molts > 1.5 ? accent : vec3(1.0, 0.93, 0.84), hem * 0.85);
	float alpha = coat * (0.70 + 0.3 * max(back, hem));

	// a row of spots for each molt, up to three
	float rows = min(molts, 3.0);
	float x = fract(p.x * 5.0) - 0.5;
	float spot = 0.0;
	if(rows > 0.5)
		spot = smoothstep(0.30, 0.16, length(vec2(x, (abs(p.y) - (rows > 1.5 ? 0.13 : 0.0)) * 5.0)));
	if(rows > 2.5)
		spot = max(spot, smoothstep(0.26, 0.14, length(vec2(x, p.y * 5.0))));
	col = mix(col, accent, spot * back * smoothstep(0.62, 0.45, abs(p.x)));

	// it opens along the back, and from there to both sides
	float back_seam = abs(p.y + 0.035 * sin(p.x * 13.0));
	float rib = abs(fract(p.x * 2.6 + 0.25 * abs(p.y)) - 0.5) / 2.6;
	bool on_rib = rib + 0.012 < back_seam && abs(p.x) < 0.6;
	taut(col, alpha, on_rib ? rib + 0.012 : back_seam, on_rib ? 0.45 + 1.2 * abs(p.y) + 0.3 * abs(p.x) : abs(p.x) * 0.75);

	// feelers
	vec2 f = vec2(p.x - 0.70, abs(p.y));
	float feeler = inside(abs(f.y - 0.11 - f.x * 0.45) - 0.028) * step(-0.08, f.x) * step(f.x, 0.22);
	col = mix(col, vec3(1.0, 0.95, 0.88), feeler);
	alpha = max(alpha, feeler * 0.95);

	// gills
	vec2 g = p - vec2(-0.45, 0.0);
	float ga = atan(g.y, g.x);
	float gill = inside(length(g) - 0.15 - 0.08 * cos(ga * (6.0 + rows)) - 0.02 * sin(beat));
	col = mix(col, mix(accent, vec3(1.0), 0.35) * (0.6 + 2.2 * length(g)), gill * 0.9);

	COLOR = vec4(seen(col * (1.0 + info.b * (1.0 - husk) * 0.7)), alpha * (1.0 - 0.45 * husk * info.b) * info.a);

}
