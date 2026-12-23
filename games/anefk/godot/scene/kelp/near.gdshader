shader_type canvas_item;
render_mode unshaded;

// The picture of the big dark strands close to the eye, swaying as a whole.


void fragment(){

	vec2 sway = vec2(sin(UV.y * 4.0 + TIME * 0.45) * 0.005, sin(UV.x * 5.0 - TIME * 0.55) * 0.014);
	COLOR = texture(TEXTURE, UV + sway);

}
