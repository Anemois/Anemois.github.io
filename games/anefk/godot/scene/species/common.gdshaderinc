// What all bodies share. Each creature is one square; its colour carries numbers instead of a colour:
// r: where it is in its own movement (0 to 1, loops), g: molts / 10, b: flash after eating, a: visibility.
// What g has beyond a whole tenth says how tight the old skin has grown (Looks.info). In a husk b is how far it is gone.

uniform vec3 hue : source_color = vec3(1.0);
uniform vec3 accent : source_color = vec3(1.0);

// 1 for a species nobody has seen yet: only its shape
uniform float unknown = 0.0;

// 1 for an old skin that nobody is in any more
uniform float husk = 0.0;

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


// 0: at ease, 1: about to split
float tightness(){

	float ten = info.g * 10.0;

	return clamp((ten - floor(ten + 0.5)) / 0.45 * 1.03 - 0.03, 0.0, 1.0);

}


// The old skin before a molt: pale and dull, with seams that open and let the light out. seam: how far this point is from
// the nearest one, along: where on it, 0 (opens first) to 1 (last). A husk is the skin alone, and its seams tear it apart.
void taut(inout vec3 col, inout float alpha, float seam, float along){

	if(husk > 0.5){

		float left = 1.0 - info.b;
		float grey = dot(col, vec3(0.35, 0.45, 0.20));
		float soft = fwidth(seam) + 0.02;
		float torn = 0.015 + 0.30 * info.b;
		col = mix(vec3(grey), hue, 0.22) * 0.55 + vec3(0.40, 0.47, 0.50);
		col += accent * smoothstep(0.10, 0.0, abs(seam - torn)) * left * 0.7;
		alpha *= smoothstep(torn - soft, torn + soft, seam) * (0.35 + 0.65 * left) * 0.85;
		return;

	}

	float tight = tightness();

	if(tight <= 0.0)
		return;

	float grey = dot(col, vec3(0.35, 0.45, 0.20));
	col = mix(col, vec3(0.70, 0.77, 0.80) * (0.30 + 0.80 * grey), 0.34 + 0.30 * tight);

	float open = smoothstep(along - 0.12, along + 0.10, tight * 1.12);
	float wide = mix(0.014, 0.050, tight * tight) * open + 0.0001;
	float line = smoothstep(wide + fwidth(seam), wide * 0.35, seam) * open;
	float halo = exp(-seam / (0.03 + 0.13 * tight)) * open * tight;
	float beat = 0.86 + 0.14 * sin(TIME * (2.0 + 5.0 * step(0.995, tight)) + info.r * TAU);

	col += (mix(accent, vec3(1.0, 0.98, 0.92), 0.45 * line) * line * (0.6 + 0.7 * tight) + accent * halo * 0.75) * beat;
	alpha = clamp(alpha + (line * 0.8 + halo * 0.3) * alpha, 0.0, 1.0);

}
