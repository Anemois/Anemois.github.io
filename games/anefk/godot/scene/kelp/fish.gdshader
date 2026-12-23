shader_type canvas_item;
render_mode unshaded;

// One small silver fish from above, swimming along +x. COLOR.r: its own beat, .g: 1 for a golden one, .a: visibility.

varying vec4 info;


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * 6.2832;
	p.y += 0.16 * sin(p.x * 3.4 + beat) * smoothstep(0.5, -1.0, p.x);

	float along = clamp((p.x + 0.62) / 1.5, 0.0, 1.0);
	float body = abs(p.y) - 0.30 * sin(3.1416 * pow(along, 0.62)) ;
	float tail = max(abs(p.y) - (-p.x - 0.50) * 0.75, abs(p.x + 0.72) - 0.22);
	float d = min(max(body, abs(p.x - 0.13) - 0.75), tail);
	float soft = fwidth(d) + 0.05;
	float skin = smoothstep(soft, -soft, d);

	vec3 pale = mix(vec3(0.80, 0.92, 0.95), vec3(1.0, 0.86, 0.50), info.g);
	vec3 col = mix(pale * 0.42, pale, smoothstep(0.20, 0.0, abs(p.y - 0.05)));
	// a glint when it tilts
	col += pale * 0.7 * smoothstep(0.85, 1.0, sin(beat * 0.5 + p.x)) ;

	COLOR = vec4(col, skin * info.a);

}
