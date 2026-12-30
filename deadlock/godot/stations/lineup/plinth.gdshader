shader_type spatial;
// The plinths the heroes stand on, all in one draw. Their front is a picture of one, lit from above (lineup.py); here comes what
// depends on where each stands: the lamps over the wall, the line at 50%, the light that closes in on the picked one.
render_mode unshaded, shadows_disabled;

uniform sampler2D sheet : filter_linear_mipmap_anisotropic, repeat_disable;
// the same as in set.gdshader
uniform vec4 rates = vec4(1.32, 0.04, 1.5, 1.1);
uniform vec4 stage = vec4(0.0);
// lineup.gd: the middle of each one's top; x: pointed at, y: seen in a mirror (0 or 1), so that no two beside each other are alike
uniform vec4 where[20];
uniform vec4 what[20];
const vec3 RED = vec3(0.86, 0.17, 0.13);
// where the picture lies on the sheet, top and bottom together
const float MIRROR = (1214.0 + 1624.0) / 1624.0;
const float APART = 1.02;

varying vec3 at;
varying vec3 own;
varying vec3 facing;
varying flat vec2 self;


void vertex() {
	self = what[INSTANCE_ID].xy;
	facing = NORMAL;
	own = VERTEX;
	at = VERTEX * where[INSTANCE_ID].w + where[INSTANCE_ID].xyz;
	VERTEX = at;
	UV.y = mix(UV.y, MIRROR - UV.y, self.y);
}


void fragment() {
	float seen = texture(sheet, UV).r * 0.8;
	bool front = facing.z > 0.5;
	seen *= front ? 1.0 : facing.y > 0.5 ? 1.7 : 0.45;
	float lamps = 0.5 + 0.5 * cos(6.2832 * at.x / APART);
	seen *= 0.86 + 0.34 * lamps * (1.0 - smoothstep(0.0, 0.7, -own.y));
	seen *= 1.0 - 0.55 * smoothstep(0.25, 0.95, -own.y);
	seen *= 1.0 + 0.45 * self.x;
	vec3 all = vec3(seen);
	// the line at 50% goes on over whoever stands well above it; under a name it would only be in the way
	float off = abs(at.y - rates.x) / rates.y, fine = fwidth(at.y) / rates.y;
	float even = (1.0 - smoothstep(0.11, 0.11 + fine, off)) * smoothstep(0.262, 0.275, -own.y);
	all = mix(all, RED * (0.42 + 1.2 * seen), front ? even : 0.0);
	if (stage.w > 0.0)
		all *= mix(1.0, 0.16 + 1.1 * (1.0 - smoothstep(0.2, 1.0, abs(at.x - stage.x) * 2.2 / stage.z)), stage.w);
	ALBEDO = all;
}
