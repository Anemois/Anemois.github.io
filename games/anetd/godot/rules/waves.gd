class_name Waves
extends RefCounted
## What each wave sends, made from its number alone: a list of [time, kind, layers], sorted by time.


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
	var span := 14.0 + minf(wave, 24.0) * 0.8
	var groups := 2 + mini(wave / 3, 5)
	var top := clampi(1 + wave / 3, 1, 5)

	if wave % 10 == 0:
		out.append([span * 0.45, "airship", 1])
		budget *= 0.7

	for g in groups:
		var share := budget / groups
		var kind := "plain"
		if wave >= 4 and (wave % 5 == 4 and g % 2 == 0 or random.randf() < 0.16):
			kind = "swift"
		elif wave >= 6 and (wave % 5 == 2 and g % 2 == 1 or random.randf() < 0.18):
			kind = "plated"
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
