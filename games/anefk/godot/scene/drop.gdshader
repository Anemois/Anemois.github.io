shader_type canvas_item;
render_mode unshaded;

// A moondrop: a fat pearl of moonlight that lies wobbling on the surface.

varying vec4 info;


void vertex(){ info = COLOR; }


void fragment(){

	vec2 p = UV * 2.0 - 1.0;
	float beat = info.r * TAU;
	float a = atan(p.y, p.x);
	float r = length(p);
	float edge = 0.62 + 0.035 * sin(a * 2.0 + beat * 2.0) + 0.022 * sin(a * 3.0 - beat * 3.0);
	float t = r / edge;
	float skin = smoothstep(1.0 + fwidth(t), 1.0 - fwidth(t), t);

	vec3 deep = vec3(0.80, 0.62, 0.40);
	vec3 pale = vec3(1.0, 0.955, 0.84);
	float dome = sqrt(max(1.0 - t * t, 0.0));
	float light = clamp(dot(normalize(vec3(p / edge, dome + 0.05)), normalize(vec3(0.45, -0.6, 0.75))), 0.0, 1.0);
	vec3 col = mix(deep, pale, smoothstep(0.05, 0.85, light));
	// light gathers on the far side, as in a drop of water
	col += vec3(0.35, 0.28, 0.12) * smoothstep(0.35, 0.95, dot(p / edge, vec2(-0.6, 0.8)));
	col += vec3(1.0) * smoothstep(0.17, 0.10, length(p - vec2(0.20, -0.25)));
	col += vec3(0.7) * smoothstep(0.07, 0.03, length(p - vec2(0.36, -0.06)));

	float halo = exp(-max(r - edge, 0.0) * 7.5) * smoothstep(1.0, 0.85, r) * 0.38;
	float ring = smoothstep(0.03, 0.0, abs(r - edge - 0.14 - 0.05 * sin(beat))) * 0.35;
	col = mix(vec3(1.0, 0.90, 0.66), col, skin);

	COLOR = vec4(col, max(skin, halo + ring) * info.a);

}
