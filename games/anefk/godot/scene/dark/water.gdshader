shader_type canvas_item;
render_mode unshaded, blend_disabled;

// The water of the dark: only the hand's ripples, edged with cold light, and black all around.

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);

#include "res://scene/ripples.gdshaderinc"


void fragment(){

	vec2 waves = ripple_slope(UV * size);
	vec3 col = texture(screen, SCREEN_UV + waves * 22.0 * SCREEN_PIXEL_SIZE * vec2(1.0, -1.0)).rgb;

	float high = length(waves);
	col += vec3(0.10, 0.26, 0.44) * high * (0.35 + 0.65 * max(dot(waves, vec2(0.5, -0.8)), 0.0) / (high + 0.01)) * 0.75;

	vec2 middle = UV - vec2(0.5, 0.45);
	col *= 1.0 - 0.80 * smoothstep(0.10, 0.44, dot(middle, middle) * 1.2);

	COLOR = vec4(col, 1.0);

}
