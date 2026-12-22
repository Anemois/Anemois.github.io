// The rings that hands and drops make on every surface.

// x, y, age in seconds, strength
uniform vec4 ripples[12];
uniform int ripple_count = 0;


// How steep the water is at p, and which way.
vec2 ripple_slope(vec2 p){

	vec2 waves = vec2(0.0);

	for(int i = 0; i < ripple_count; i++){

		vec4 r = ripples[i];
		vec2 away = p - r.xy;
		float far = length(away) + 0.01;
		float behind = r.z * 200.0 - far;

		// a few waves run behind the front, the later ones weaker
		if(behind > -12.0 && behind < 230.0){

			float height = smoothstep(-12.0, 10.0, behind) * exp(-max(behind, 0.0) * 0.015);
			waves += away / far * sin(behind * 0.15) * height * r.w * exp(-r.z * 0.75);

		}

	}

	return waves;

}
