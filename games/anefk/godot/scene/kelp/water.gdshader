shader_type canvas_item;
render_mode unshaded, blend_disabled;

// The water of the kelp forest: ripples bend the picture, shafts of light slant through it. No sky down here.

uniform sampler2D screen : hint_screen_texture, repeat_disable, filter_linear;
uniform sampler2D noise : repeat_enable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);

#include "res://scene/ripples.gdshaderinc"


void fragment(){

	vec2 p = UV * size;
	vec2 waves = ripple_slope(p);
	vec3 col = texture(screen, SCREEN_UV + waves * 22.0 * SCREEN_PIXEL_SIZE * vec2(1.0, -1.0)).rgb;

	// beams fan out from beyond the upper left corner
	vec2 from = p - size * vec2(0.10, -0.75);
	float turn = atan(from.x, from.y);
	float beam = texture(noise, vec2(turn * 0.62 + TIME * 0.0035, 0.31 + TIME * 0.0045)).r;
	beam = smoothstep(0.46, 0.74, beam) * smoothstep(size.y * 1.95, size.y * 0.65, length(from));
	col += vec3(0.50, 0.47, 0.17) * beam * 0.58;

	float facing = dot(waves, normalize(vec2(-0.6, -0.8)));
	col += vec3(0.85, 0.90, 0.48) * max(facing, 0.0) * 0.5;
	col *= 1.0 - 0.45 * clamp(-facing, 0.0, 1.0);

	vec2 middle = UV - vec2(0.47, 0.45);
	col *= 1.0 - 0.60 * smoothstep(0.10, 0.46, dot(middle, middle) * 1.2);

	COLOR = vec4(col, 1.0);

}
