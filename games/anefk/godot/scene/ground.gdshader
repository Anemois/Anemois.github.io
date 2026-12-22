shader_type canvas_item;
render_mode unshaded, blend_disabled;

// The still picture of the floor with the moving light on it.

uniform sampler2D light : filter_linear;


void fragment(){

	vec3 col = texture(TEXTURE, UV).rgb;
	vec2 web = texture(light, UV).rg;
	float lines = web.r * 1.25;

	// only where the floor is bright enough to show it
	col *= 0.84 + lines * 1.35 * (0.35 + web.g);
	col += vec3(0.045, 0.095, 0.090) * lines * smoothstep(0.03, 0.16, col.g);

	COLOR = vec4(col, 1.0);

}
