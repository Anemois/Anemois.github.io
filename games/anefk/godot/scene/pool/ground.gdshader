shader_type canvas_item;
render_mode unshaded, blend_disabled;

// The still picture of the floor with the moving light on it.

uniform sampler2D light : filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);
uniform vec2 hole = vec2(512.0, 350.0);
// green light from the kelp below, once the way down is open
uniform float glow = 0.0;


void fragment(){

	vec3 col = texture(TEXTURE, UV).rgb;
	vec2 web = texture(light, UV).rg;
	float lines = web.r * 1.25;

	// only where the floor is bright enough to show it
	col *= 0.84 + lines * 1.35 * (0.35 + web.g);
	col += vec3(0.045, 0.095, 0.090) * lines * smoothstep(0.03, 0.16, col.g);

	vec2 h = (UV * size - hole) / size.y * vec2(0.72, 1.0);
	col += mix(vec3(0.10, 0.26, 0.10), vec3(0.46, 0.50, 0.14), exp(-dot(h, h) * 60.0)) * exp(-dot(h, h) * 17.0) * glow * (0.55 + 0.9 * web.g);

	COLOR = vec4(col, 1.0);

}
