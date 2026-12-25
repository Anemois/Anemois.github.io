class_name Waves
extends RefCounted
## What each wave sends, made from its number alone: a list of [time, kind, layers], sorted by time.


## The kinds that lead each wave, by its last digit modulo 5. Every other wave is a crowd of plain ones.
const LEADS: Array[Array] = [["plain"], ["plated"], ["swift"], ["plated"], ["swift"]]
## From this wave on every fifth wave has two leaders.
const MIXED_FROM := 13
## No wind blows up to this wave.
const CALM := 2
## How many come, by kind: a crowd is a rest between two harder waves, and the others are few enough
## for one good tower in the right place, but not for many in the wrong ones.
const MANY := {"plain": 0.7, "swift": 0.68, "plated": 0.6}


## Who leads this wave: one kind, sometimes two.
static func leads(wave: int) -> Array:
	if wave < 4 or wave == 5:
		return ["plain"]
	if wave >= MIXED_FROM and wave % 5 == 3:
		return ["plated", "swift"]
	return LEADS[wave % 5]


## Whether a kind leads here for the first time in a wave with wind: only then is its weak place pointed out beforehand.
static func is_lesson(wave: int, kind: String) -> bool:
	return wave > CALM and kind in leads(wave) and not range(CALM + 1, wave).any(func(before: int) -> bool: return kind in leads(before))


## How many of each kind come: {kind: count}.
static func count(wave: int) -> Dictionary:
	var counts := {}
	for spawn: Array in make(wave):
		counts[spawn[1]] = int(counts.get(spawn[1], 0)) + 1
	return counts


## What part of the wave each kind is, by what it takes to pop it: {kind: 0 to 1}.
static func mix(wave: int) -> Dictionary:
	var parts := {}
	var sum := 0.0
	for spawn: Array in make(wave):
		if spawn[1] != "airship":
			parts[spawn[1]] = float(parts.get(spawn[1], 0.0)) + spawn[2]
			sum += spawn[2]
	for kind: String in parts:
		parts[kind] /= sum
	return parts


static func make(wave: int) -> Array:
	var random := RandomNumberGenerator.new()
	random.seed = wave * 7919 + 17
	var out: Array = []
	if wave == 1:
		for i in 8:
			out.append([i * 1.3, "plain", 1])
		return out

	# a budget of layers, spent on groups that each come as a train
	var budget := 10.0 + 6.5 * wave + 0.72 * wave * wave
	# gentler while the first towers are bought
	budget *= minf(1.0, 0.6 + 0.05 * wave)
	var span := 17.0 + minf(wave, 24.0)
	var groups := 2 + mini(wave / 3, 5)
	var top := clampi(1 + wave / 3, 1, 5)

	if wave % 10 == 0:
		out.append([span * 0.45, "airship", 1])
		budget *= 0.7

	var leaders := leads(wave)
	budget *= MANY[leaders[0]] if wave > 5 else 1.0
	for g in groups:
		var share := budget / groups
		# every fourth train is plain, whoever leads
		var kind: String = leaders[g % leaders.size()] if g % 4 != 3 else "plain"
		var layers := clampi(top - random.randi_range(0, 2), 1, 5)
		if kind == "swift":
			layers = clampi(top - 2, 1, 3)
		var worth := layers + (2.0 if kind == "plated" else 1.0 if kind == "swift" else 0.0)
		var count := maxi(2, roundi(share / worth))
		var start := span * g / groups
		# some trains are tight clumps, others a long line
		var length := span / groups * random.randf_range(0.45, 1.25)
		for i in count:
			out.append([start + length * i / count, kind, layers])

	out.sort_custom(func(a: Array, b: Array) -> bool: return a[0] < b[0])
	return out
