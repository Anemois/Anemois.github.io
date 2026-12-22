class_name Synth
extends RefCounted
# Makes short sounds from a few simple layers.

const SINE := 0
const BUZZ := 1
const HISS := 2


# Each layer: [wave, from Hz, to Hz, loudness, fade power, attack seconds]. For HISS the Hz are where it dulls.
static func make(seconds: float, layers: Array, rate := 22050, loops := false) -> AudioStreamWAV:
	var n := int(seconds * rate)
	var mix := PackedFloat32Array()
	mix.resize(n)
	for layer: Array in layers:
		_add(mix, layer, rate, loops)
	var bytes := PackedByteArray()
	bytes.resize(n * 2)
	for i in n:
		bytes.encode_s16(i * 2, int(clampf(mix[i], -1.0, 1.0) * 32000.0))
	var sound := AudioStreamWAV.new()
	sound.format = AudioStreamWAV.FORMAT_16_BITS
	sound.mix_rate = rate
	sound.data = bytes
	if loops:
		sound.loop_mode = AudioStreamWAV.LOOP_FORWARD
		sound.loop_end = n
	return sound


static func _add(mix: PackedFloat32Array, layer: Array, rate: int, loops: bool) -> void:
	var n := mix.size()
	var wave: int = layer[0]
	var low: float = layer[1]
	var high: float = layer[2]
	var loud: float = layer[3]
	var power: float = layer[4]
	var attack := maxf(1.0, float(layer[5]) * rate)
	var phase := 0.0
	var dull := 0.0
	for i in n:
		var u := float(i) / n
		var hz := low + (high - low) * u
		var v := 0.0
		if wave == HISS:
			dull += (randf() * 2.0 - 1.0 - dull) * minf(1.0, hz * 6.28 / rate)
			v = dull
		else:
			phase += hz / rate
			v = sin(phase * TAU) if wave == SINE else (fmod(phase, 1.0) * 2.0 - 1.0) * 0.6
		var fade := 1.0 if loops else pow(1.0 - u, power) * minf(1.0, i / attack)
		mix[i] += v * loud * fade


# A quiet fire: dull rumble with random snaps.
static func crackle() -> AudioStreamWAV:
	var rate := 11025
	var n := rate * 2
	var bytes := PackedByteArray()
	bytes.resize(n * 2)
	var dull := 0.0
	var snap := 0.0
	for i in n:
		dull += (randf() * 2.0 - 1.0 - dull) * 0.12
		if randf() < 0.0011:
			snap = randf_range(0.2, 0.8)
		snap *= 0.985
		var edge := minf(1.0, minf(i, n - i) / 300.0)
		bytes.encode_s16(i * 2, int(clampf(dull * 0.5 + snap * (randf() - 0.5) * 1.4, -1.0, 1.0) * 30000.0 * edge))
	var sound := AudioStreamWAV.new()
	sound.format = AudioStreamWAV.FORMAT_16_BITS
	sound.mix_rate = rate
	sound.data = bytes
	sound.loop_mode = AudioStreamWAV.LOOP_FORWARD
	sound.loop_end = n
	return sound
