shader_type canvas_item;
// Stone, carved like a linocut: light is made of strokes that get thinner towards the dark.

// r: what the tile is (/8), g: seen, b: lit for good
uniform sampler2D grid : filter_nearest;
uniform sampler2D soft : filter_linear;
uniform sampler2D noise : filter_linear, repeat_enable;
uniform vec2 size = vec2(110.0, 48.0);
// r: water, g: brush, b: fire, a: ash
uniform sampler2D cover : filter_linear;
uniform vec3 rock = vec3(0.80, 0.74, 0.66);
// what the flame ate, see hues.gd: the colours at the edge and in the middle of its light, whether it ate anything, and how far
// all light takes that colour for a moment
uniform vec3 feed_out = vec3(1.0, 0.56, 0.25);
uniform vec3 feed_in = vec3(1.0, 0.56, 0.25);
uniform float feed_on = 0.0;
uniform float feed_all = 0.0;
uniform vec3 gloom = vec3(0.20, 0.27, 0.36);

varying vec2 at;
varying vec3 stone;
varying float stroke;
varying float wet;
varying float glint;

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
	} else if (kind == 5.0) {
		// a chasm: a ragged lip, the wall below it that is seen from the front, narrow flanks, and then only the dark
		float up = inside.y * 48.0;
		for (float i = 1.0; i < 5.0; i += 1.0) {
			if (kind_at(cell - vec2(0.0, i)) != 5.0) break;
			up += 48.0;
		}
		float east = kind_at(cell + vec2(1.0, 0.0)) != 5.0 ? (1.0 - inside.x) * 48.0 : 48.0;
		float west = kind_at(cell - vec2(1.0, 0.0)) != 5.0 ? inside.x * 48.0 : 48.0;
		float south = kind_at(cell + vec2(0.0, 1.0)) != 5.0 ? (1.0 - inside.y) * 48.0 : 48.0;
		float rag = (fine - 0.5) * 13.0 + (n - 0.5) * 12.0 + (hash(floor(at / 11.0)) - 0.5) * 3.0;
		float flank = min(east, west);
		float brim = min(min(flank, south), up) + rag - 4.0;
		if (brim < 0.0) {
			// what is left of the stones at the edge
			tone = 0.42 + 0.2 * hash(floor(t * 2.0));
			outline = 0.75 * smoothstep(-3.5, -0.5, brim);
		} else {
			float down = (1.0 - smoothstep(6.0, mix(82.0, 170.0, here.b), up + rag)) * 0.8;
			float beside = (1.0 - smoothstep(2.0, mix(24.0, 40.0, here.b), flank + rag)) * 0.62;
			vec2 b = vec2(t.x * 1.4 + step(0.5, fract(up / 38.0)) * 0.5 + n, up / 19.0);
			vec2 f = fract(b);
			vec2 px = min(f, 1.0 - f) * vec2(34.0, 19.0);
			float brick = mix(0.12, 1.0, smoothstep(0.6, 2.6, min(px.x, px.y) + (fine - 0.5) * 6.0)) * (0.7 + 0.5 * hash(floor(b)));
			float hang = abs(fract((at.y + at.x * 0.35) / 8.0) - 0.5) * 2.0;
			tone = max(down * brick, beside * smoothstep(0.25, 0.6, hang));
			bump = down > beside ? vec2(0.0, 0.75) : vec2(east < west ? -0.7 : 0.7, 0.0);
			outline = (1.0 - smoothstep(0.0, 2.2, brim)) * 0.8 + down * brick * 0.10;
		}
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
	stone = rock * tone;
	stroke = (at.x * turn + at.y) / 9.5 + n * 5.0;
	wet = 0.0;
	glint = 0.0;
	vec3 own = vec3(0.0);
	if (kind == 1.0) {
		vec4 on = texture(cover, t / size);
		float rag = (fine - 0.5) * 0.5 + (n - 0.5) * 0.3;
		float shore = on.r + rag * 0.55;
		wet = smoothstep(0.47, 0.5, shore);
		if (wet > 0.0) {
			// lying strokes that drift and break up, like light on water in a print
			float sway = sin(at.x / 37.0 + TIME * 0.7) * 2.2 + sin(at.x / 13.0 - TIME * 1.1 + at.y / 23.0) * 1.1;
			float row = (at.y + sway) / 8.5;
			float part = texture(noise, vec2(at.x / 420.0 + TIME * 0.012 * (mod(floor(row), 2.0) * 2.0 - 1.0), floor(row) * 0.173)).r;
			float wave = abs(fract(row) - 0.5) * 2.0;
			glint = smoothstep(0.46, 0.53, part + 0.10 - wave * 0.42);
			float brim = 1.0 - smoothstep(0.5, 0.60, shore);
			outline = mix(outline, brim * 0.9 + glint * 0.10, wet);
			stone = mix(stone, vec3(0.030, 0.045, 0.05) + rock * (glint * 0.62 + brim * 0.5), wet);
			tone = mix(tone, 0.12 + glint * 0.6, wet);
			bump *= 1.0 - wet;
		}
		float ash = smoothstep(0.35, 0.65, on.a + rag * 0.6);
		stone *= 1.0 - 0.82 * ash;
		tone *= 1.0 - 0.7 * ash;
		// straw: short crossing cuts
		vec2 q = at / vec2(7.0, 21.0);
		q.x += (hash(vec2(floor(q.y), 3.0)) - 0.5) * 3.0 + (fract(q.y) - 0.5) * (hash(floor(q)) - 0.5) * 2.6;
		vec2 q2 = vec2(at.x + at.y * 0.8, at.y - at.x * 0.6) / vec2(8.0, 27.0);
		float blade = max(step(0.42, hash(floor(q))) * smoothstep(0.34, 0.2, abs(fract(q.x) - 0.5)), step(0.5, hash(floor(q2) + 5.0)) * smoothstep(0.3, 0.16, abs(fract(q2.x) - 0.5)));
		float dry = smoothstep(0.42, 0.5, on.g + rag * 0.9);
		vec3 straw = vec3(1.0, 0.80, 0.42) * (0.25 + 0.95 * blade * (0.7 + 0.5 * hash(floor(q) + 2.0)));
		stone = mix(stone, straw, dry * (0.35 + 0.6 * blade));
		tone = mix(tone, blade * 0.9 + 0.1, dry);
		outline = max(outline * (1.0 - dry), dry * blade * 0.42);
		// fire eats it from below: bright tongues in the same strokes
		float lick = texture(noise, vec2(at.x / 150.0, at.y / 210.0 + TIME * 0.55)).r;
		float hot = smoothstep(0.35, 0.62, on.b * 0.9 + (lick - 0.5) * 1.1 * step(0.02, on.b));
		own = hot * mix(vec3(0.85, 0.22, 0.05), vec3(1.0, 0.80, 0.38), smoothstep(0.5, 0.72, lick + on.b * 0.15)) + on.b * vec3(0.30, 0.09, 0.02);
	}
	if (kind == 5.0 && tone < 0.4) {
		// far down something cold drifts by, in the strokes of the print, and motes rise out of it
		float bank = texture(noise, vec2(at.x / 330.0 + TIME * 0.011, at.y / 170.0 - TIME * 0.017)).r;
		float row = abs(fract((at.y + sin(at.x / 31.0 + TIME * 0.5) * 3.0) / 10.0) - 0.5) * 2.0;
		float mist = smoothstep(0.50, 0.64, bank - row * 0.13) * (1.0 - tone * 2.5);
		vec2 q = vec2(at.x + sin(TIME * 0.6 + floor(at.y / 34.0)) * 7.0, at.y + TIME * 9.0) / 34.0;
		vec2 dot_at = vec2(0.3) + 0.4 * vec2(hash(floor(q)), hash(floor(q) + 4.0));
		float mote = step(0.72, hash(floor(q) + 8.0)) * smoothstep(0.075, 0.03, distance(fract(q), dot_at)) * (0.55 + 0.45 * sin(TIME * 1.7 + 40.0 * hash(floor(q))));
		own = gloom * (0.05 + 0.20 * mist) + vec3(0.62, 0.82, 0.95) * mote * 0.55;
	}
	NORMAL = normalize(vec3(bump, 0.7));
	float line = abs(fract(stroke) - 0.5) * 2.0;
	float home = near.b;
	float carved = mix(0.55, 1.0, smoothstep(line - 0.2, line + 0.2, home * 1.05));
	vec3 warm = stone * vec3(0.62, 0.37, 0.21) * home * carved;
	vec3 cold = gloom * (outline * 0.62 + tone * 0.045) * near.g;
	COLOR = vec4(warm + cold * (1.0 - home * 0.6) + vec3(0.35, 0.22, 0.13) * outline * home * step(kind, 0.5) + own * max(near.g, home), 1.0);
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
	// the light of the living flame comes in red only, so that it can be told from the bowls
	float mine = 1.0 - clamp(LIGHT_COLOR.g / max(LIGHT_COLOR.r, 0.0001), 0.0, 1.0);
	vec3 fed = mix(feed_out * 0.55, mix(feed_out, feed_in, smoothstep(0.2, 0.6, f)), smoothstep(0.02, 0.42, f)) * 1.3;
	fed = mix(fed, mix(feed_in, vec3(1.0), 0.55), smoothstep(0.5, 1.0, f));
	tint = mix(tint, fed, max(mine * feed_on, feed_all));
	// water throws the light back in its strokes, further than stone does
	float mirror = wet * glint * smoothstep(0.03, 0.4, f) * 0.62;
	cut = mix(cut, 1.0, wet);
	power = power * (1.0 - 0.45 * wet) + mirror;
	LIGHT = vec4(stone * tint * power * cut * LIGHT_ENERGY, 1.0);
}
