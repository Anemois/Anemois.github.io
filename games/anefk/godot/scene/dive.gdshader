shader_type canvas_item;
render_mode unshaded;

// The dark that closes around you while you sink, and opens again on another place.

uniform vec2 size = vec2(1280.0, 720.0);
uniform vec2 middle = vec2(640.0, 330.0);
uniform float open = 1.0;
uniform float haze = 0.0;
uniform vec4 tint : source_color = vec4(0.0, 0.0, 0.0, 1.0);


void fragment(){

	vec2 c = (UV * size - middle) / size.x;
	float r = length(c * vec2(1.0, 1.25));
	float a = atan(c.y, c.x);
	r += (0.012 * sin(a * 5.0 + TIME * 3.0) + 0.008 * sin(a * 9.0 - TIME * 4.0)) * haze;
	float shut = smoothstep(open - 0.30, open + 0.02, r);

	vec3 col = tint.rgb * (0.35 + 0.65 * smoothstep(0.7, 0.0, r));

	COLOR = vec4(col, max(shut, haze * 0.30));

}
