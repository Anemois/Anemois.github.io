// What all bodies share. Each creature is one square; its colour carries numbers instead of a colour:
// r: where it is in its own movement (0 to 1, loops), g: molts / 10, b: flash after eating, a: visibility.

uniform vec3 hue : source_color = vec3(1.0);
uniform vec3 accent : source_color = vec3(1.0);

// 1 for a species nobody has seen yet: only its shape
uniform float unknown = 0.0;

varying vec4 info;


// 1 inside, 0 outside, one soft pixel in between. d is negative inside.
float inside(float d){

	float soft = fwidth(d) + 0.012;

	return smoothstep(soft, -soft, d);

}


float dots(vec2 p, vec2 at, float size){

	return smoothstep(size, size * 0.35, length(p - at));

}


vec2 turned(vec2 p, float by){

	return mat2(vec2(cos(by), -sin(by)), vec2(sin(by), cos(by))) * p;

}


vec3 seen(vec3 col){

	return mix(col, vec3(0.115, 0.235, 0.275), unknown);

}
