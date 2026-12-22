shader_type canvas_item;
// Stone, carved like a linocut: light is made of strokes that get thinner towards the dark.

// r: what the tile is (/8), g: seen, b: lit for good
uniform sampler2D grid : filter_nearest;
uniform sampler2D soft : filter_linear;
uniform sampler2D noise : filter_linear, repeat_enable;
uniform vec2 size = vec2(88.0, 48.0);

varying vec2 at;
varying vec3 stone;
varying float stroke;

float hash(vec2 p) {
	return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void vertex() {
	at = VERTEX;
}

float kind_at(vec2 cell) {
	return floor(texture(grid, (cell + 0.5) / size).r * 8.0 + 0.5);
}

void fragment() {
	vec2 t = at / 48.0;
	vec2 cell = floor(t);
	vec2 inside = fract(t);
	vec4 here = texture(grid, (cell + 0.5) / size);
	vec4 near = texture(soft, t / size);
	float kind = floor(here.r * 8.0 + 0.5);
	float n = texture(noise, at / 610.0).r;
	float fine = texture(noise, at / 133.0).r;
	vec2 bump = vec2(0.0);
	float tone = 0.0;
	float outline = 0.0;
	float turn = 1.0;
	if (kind == 1.0 || kind == 4.0) {
		// flagstones: each block of two by two tiles is cut in one of four ways
		vec2 block = floor(t / 2.0 + vec2(0.0, 0.5 * mod(floor(t.x / 2.0), 2.0)));
		vec2 f = fract(t / 2.0 + vec2(0.0, 0.5 * mod(floor(t.x / 2.0), 2.0)));
		float way = hash(block);
		float split = 0.38 + 0.24 * hash(block + 9.0);
		vec2 low = vec2(0.0);
		vec2 high = vec2(1.0);
		if (way > 0.2) {
			if (f.x < split) high.x = split; else low.x = split;
		}
		if (way < 0.2 || way > 0.5) {
			float cut = way > 0.75 && f.x > split ? 1.0 - split : split;
			if (f.y < cut) high.y = cut; else low.y = cut;
		}
		vec2 px = min(f - low, high - f) * 96.0;
		float edge = min(px.x, px.y) + (fine - 0.5) * 6.0;
		float whole = smoothstep(0.4, 2.4, edge);
		float h = hash(block + low * 7.0 + 3.0);
		if (h > 0.8) {
			whole *= smoothstep(0.004, 0.016, abs(n - 0.5 + (fine - 0.5) * 0.12));
		}
		tone = (0.40 + 0.24 * h + (n - 0.5) * 0.45) * mix(0.08, 1.0, whole);
		bump = smoothstep(vec2(8.0), vec2(1.0), px) * sign(f - (low + high) * 0.5) * 0.6;
		turn = h > 0.5 ? 1.0 : -1.0;
		outline = (1.0 - smoothstep(1.0, 3.0, edge)) * 0.3;
	} else if (kind == 3.0) {
		// the front of a wall
		vec2 b = vec2(t.x * 1.6 + step(0.5, fract(t.y * 1.5)) * 0.5, t.y * 3.0);
		vec2 f = fract(b);
		vec2 px = min(f, 1.0 - f) * vec2(30.0, 16.0);
		float edge = min(px.x, px.y) + (fine - 0.5) * 5.0;
		tone = (0.85 + 0.45 * hash(floor(b))) * mix(0.06, 1.0, smoothstep(0.4, 2.2, edge));
		tone *= 1.0 - 0.55 * inside.y;
		bump = vec2(0.0, 0.75);
		outline = 0.25 * step(2.0, edge) * step(inside.y, 0.06);
	} else if (kind == 2.0) {
		// a closed door: iron bars
		float bar = abs(fract(t.x * 4.0) - 0.5) * 2.0;
		float cross_bar = abs(fract(t.y * 2.0) - 0.5) * 2.0;
		float iron = max(smoothstep(0.45, 0.55, bar), smoothstep(0.72, 0.8, cross_bar));
		tone = 0.08 + 0.75 * iron;
		bump = vec2(0.0, 0.5);
		outline = iron * 0.7;
	} else {
		// the top of a wall: ink, with a carved edge along the rooms
		float edge = 48.0;
		if (kind_at(cell + vec2(1.0, 0.0)) > 0.0) edge = min(edge, (1.0 - inside.x) * 48.0);
		if (kind_at(cell - vec2(1.0, 0.0)) > 0.0) edge = min(edge, inside.x * 48.0);
		if (kind_at(cell + vec2(0.0, 1.0)) > 0.0) edge = min(edge, (1.0 - inside.y) * 48.0);
		if (kind_at(cell - vec2(0.0, 1.0)) > 0.0) edge = min(edge, inside.y * 48.0);
		edge += (fine - 0.5) * 3.0;
		tone = 0.9 * (1.0 - smoothstep(4.0, 6.0, edge));
		outline = 1.0 - smoothstep(1.5, 3.0, edge);
	}
	stone = vec3(0.80, 0.74, 0.66) * tone;
	stroke = (at.x * turn + at.y) / 9.5 + n * 5.0;
	NORMAL = normalize(vec3(bump, 0.7));
	float line = abs(fract(stroke) - 0.5) * 2.0;
	float home = near.b;
	float carved = mix(0.55, 1.0, smoothstep(line - 0.2, line + 0.2, home * 1.05));
	vec3 warm = stone * vec3(0.62, 0.37, 0.21) * home * carved;
	vec3 cold = vec3(0.20, 0.27, 0.36) * (outline * 0.62 + tone * 0.045) * near.g;
	COLOR = vec4(warm + cold * (1.0 - home * 0.6) + vec3(0.35, 0.22, 0.13) * outline * home * step(kind, 0.5), 1.0);
}

void light() {
	float f = LIGHT_COLOR.r;
	vec2 d = normalize(LIGHT_DIRECTION.xy + vec2(0.0001));
	float facing = max(0.0, 1.0 + 0.8 * dot(NORMAL.xy, d));
	float power = (smoothstep(0.0, 0.85, f) * 0.92 + smoothstep(0.0, 0.05, f) * 0.13) * facing;
	float line = abs(fract(stroke) - 0.5) * 2.0;
	float cut = mix(0.34, 1.0, smoothstep(line - 0.22, line + 0.22, power * 1.75));
	vec3 tint = mix(vec3(0.72, 0.2, 0.08), vec3(1.0, 0.56, 0.25), smoothstep(0.02, 0.42, f));
	tint = mix(tint, vec3(1.0, 0.87, 0.62), smoothstep(0.5, 1.0, f));
	LIGHT = vec4(stone * tint * power * cut * LIGHT_ENERGY, 1.0);
}
