shader_type canvas_item;
render_mode unshaded;

#include "common.gdshaderinc"

// The eel's skin on a strip that follows its head. UV.x runs from head (0) to tail (1), UV.y across.


void vertex(){ info = COLOR; }


void fragment(){

	float beat = info.r * TAU;
	float molts = floor(info.g * 10.0 + 0.5);
	float x = UV.x;
	float y = UV.y * 2.0 - 1.0;

	// firm body in the middle of the strip, a clear fin on both sides
	float shape = smoothstep(0.0, 0.035, x) * (1.0 - 0.75 * x);
	float body = inside(abs(y) - 0.50 * sqrt(shape));
	float fin_edge = (0.82 + 0.12 * sin(x * 60.0 - beat * 4.0)) * smoothstep(0.06, 0.2, x) * (1.0 - 0.45 * x) * smoothstep(1.0, 0.9, x);
	float fin = inside(abs(y) - fin_edge);

	vec3 col = mix(hue * 0.7, accent, molts > 0.5 ? 0.55 : 0.0) * (0.6 + 0.6 * abs(y));
	float rays = 0.5 + 0.5 * sin(x * 150.0);
	float alpha = fin * (0.26 + 0.22 * rays);

	vec3 skin = hue * (1.05 - 0.65 * abs(y) * 1.6) + vec3(0.12) * smoothstep(0.2, 0.0, abs(y));
	// bands: one more colour with each molt
	float band = smoothstep(0.35, 0.65, 0.5 + 0.5 * sin(x * (24.0 + 6.0 * molts) - 0.6));
	skin = mix(skin, molts > 1.5 ? accent * 0.95 : hue * 0.42, band * 0.55 * smoothstep(0.05, 0.12, x));
	float light = smoothstep(0.24, 0.10, abs(y)) * smoothstep(0.75, 0.95, 0.5 + 0.5 * sin(x * 52.0 - beat));
	skin = mix(skin, vec3(1.0, 0.98, 0.9), light * 0.75);
	col = mix(col, skin, body);
	alpha = max(alpha, body * 0.95);

	// one long tear down the back, from the head on
	taut(col, alpha, abs(y + 0.16 * sin(x * 42.0)) * 0.42, x);

	// eyes
	float eye = smoothstep(0.016, 0.009, length(vec2(x - 0.040, (abs(y) - 0.24) * 0.075)));
	col = mix(col, vec3(0.02, 0.05, 0.06), eye * (1.0 - husk));

	COLOR = vec4(seen(col * (1.0 + info.b * (1.0 - husk) * 0.6)), alpha * (1.0 - 0.45 * husk * info.b) * info.a);

}
