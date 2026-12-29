shader_type spatial;
// Whoever stands in the line-up. They walk, so no light is painted on them: it is worked out here from the lamp over the wall
// (lights.py), what the pale board behind them throws back, and the skins. No light of the scene is asked.
render_mode unshaded, shadows_disabled;

uniform sampler2DArray skins : filter_linear_mipmap_anisotropic, repeat_enable;
// the light closes in on one of them (the same as in look/still.gdshader): z, y, how far it reaches, how far it is on
uniform vec4 stage = vec4(0.0);
// lineup.gd: where each stands and how large, and what each is told: x: a picture covers the head, y: how dark the cloth is,
// z: leaning out of the line
uniform vec4 where[20];
uniform vec4 what[20];
// lights.py: the lamp, and where it looks to
const vec3 LAMP = vec3(1.55, 2.95, 3.55);
const vec3 AIM = vec3(0.868, -0.496, 0.0);

varying vec3 at;
varying vec3 facing;
varying vec3 own;
varying flat float skin;
varying flat vec4 self;


void vertex() {
	self = what[INSTANCE_ID];
	// no head under a picture: it draws back into the collar
	if (COLOR.g > 0.9)
		VERTEX = mix(VERTEX, vec3(0.0, -0.32, 0.0), self.x);
	own = VERTEX;
	VERTEX = VERTEX * where[INSTANCE_ID].w + where[INSTANCE_ID].xyz;
	at = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	facing = MODEL_NORMAL_MATRIX * NORMAL;
	skin = floor(COLOR.b * 255.0 + 0.25);
}


void fragment() {
	float pattern = texture(skins, vec3(UV, skin)).r;
	bool card = COLOR.g > 0.25 && COLOR.g < 0.9;
	float paint = COLOR.r * COLOR.r * (card ? 1.0 : self.y) * max(0.0, 1.0 + (pattern - 0.5) * 0.9);
	vec3 n = normalize(facing);
	vec3 to = LAMP - at;
	float far = length(to);
	to /= far;
	float cone = smoothstep(0.66, 0.80, dot(-to, AIM));
	// two who stand side by side shade each other, and the coats darken down to the partition
	float beside = card ? 1.0 : mix(1.0, 0.45, smoothstep(0.11, 0.20, abs(own.x)));
	float down = card ? 1.0 : mix(1.0, 0.30, smoothstep(-0.55, -1.25, own.y));
	float lit = max(dot(n, to), 0.0) * cone * 7.5 / (far * far) * beside * down;
	// the board behind them is bright: an edge of light where they turn away
	vec3 from = normalize(at - CAMERA_POSITION_WORLD);
	float edge = pow(1.0 - max(dot(-from, n), 0.0), 3.0);
	lit += 0.07 + 0.30 * edge * cone * (card ? 0.0 : 1.0);
	lit *= 1.0 + 0.35 * self.z;
	if (stage.w > 0.0) {
		float pool = 1.0 - smoothstep(0.35, 1.0, length((at.zy - stage.xy) * vec2(1.0, 0.45)) / stage.z);
		lit *= mix(1.0, 0.10 + 1.15 * pool, stage.w);
	}
	ALBEDO = max(1.055 * pow(vec3(paint * lit), vec3(1.0 / 2.4)) - 0.055, vec3(0.0));
}
