shader_type canvas_item;
render_mode unshaded, blend_disabled;

// How moonlight gathers on the floor: a web of soft moving lines. Painted at half size (it is soft anyway),
// then ground.gdshader lays it over the still picture of the floor.

uniform sampler2D noise : repeat_enable, filter_linear;
uniform sampler2D web : repeat_enable, filter_linear;
uniform vec2 size = vec2(1280.0, 720.0);


void fragment(){

	vec2 p = UV * size;

	float bend = texture(noise, p / 900.0 + TIME * vec2(0.011, -0.007)).r;
	float one = 1.0 - texture(web, p / 760.0 + bend * 0.22 + TIME * vec2(0.008, 0.004)).r;
	float two = 1.0 - texture(web, p / 560.0 - bend * 0.18 - TIME * vec2(0.006, 0.009) + 0.4).r;
	one *= one;
	two *= two;
	float lines = one * one * one * 0.75 + two * two * two * 0.45;

	COLOR = vec4(lines * 0.8, bend, 0.0, 1.0);

}
