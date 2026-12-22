shader_type canvas_item;
render_mode unshaded, blend_disabled;

// The still picture of the floor and the far kelp, seen through moving water.

uniform sampler2D noise : repeat_enable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);
uniform vec2 hole = vec2(700.0, 330.0);
// the dark below, once the way down is open
uniform float open = 0.0;
uniform float glow = 0.0;


void fragment(){

	vec2 p = UV * size;

	// the same slow wave as the near fronds, so that the painted ones sway too
	vec2 sway = vec2(sin(p.y * 0.012 + TIME * 0.5), sin(p.x * 0.009 - TIME * 0.6) * 1.8) * 4.0;
	vec3 col = texture(TEXTURE, clamp(UV + sway / size, 0.001, 0.999)).rgb;

	// patches of light that wander through the gaps in the forest
	float gap = texture(noise, p / 1250.0 - TIME * vec2(0.010, 0.002)).a;
	col *= 0.66 + 0.95 * smoothstep(0.36, 0.72, gap);
	// the murk between here and the floor
	col = mix(col, vec3(0.085, 0.175, 0.105), 0.24);

	vec2 h = (p - hole) / size.y * vec2(0.62, 1.0);
	float ring = length(h) + (gap - 0.5) * 0.10;
	float edge = mix(-0.10, 0.215, open);
	col = mix(col, vec3(0.010, 0.016, 0.085), smoothstep(edge + 0.05, edge - 0.10, ring) * 0.94);
	col += vec3(0.16, 0.20, 0.62) * exp(-dot(h, h) * 30.0) * glow;

	COLOR = vec4(col, 1.0);

}
