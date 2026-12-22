shader_type canvas_item;
render_mode unshaded, blend_add;

// Specks that ride the current from left to right. COLOR holds four random numbers.

uniform vec2 size = vec2(1280.0, 720.0);
uniform vec4 tint : source_color = vec4(1.0);

varying float shine;


void vertex(){

	float speed = 26.0 + 40.0 * COLOR.b;
	float wide = size.x + 80.0;
	vec2 at = vec2(mod(COLOR.r * wide + TIME * speed, wide) - 40.0, COLOR.g * size.y);
	at.y += at.x * 0.10 - 60.0 + 14.0 * sin(TIME * 0.4 + COLOR.a * 40.0);
	VERTEX = VERTEX * (0.5 + 1.1 * COLOR.b) + at;
	shine = 0.35 + 0.65 * COLOR.a;

}


void fragment(){

	COLOR = vec4(tint.rgb, tint.a * shine * texture(TEXTURE, UV).a);

}
