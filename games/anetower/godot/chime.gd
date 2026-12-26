extends AudioStreamPlayer
## Short synthesized tones, built once. No network or audio asset dependency.
var tones: Dictionary = {}


func _ready() -> void:
	for hz in [147, 330, 494, 659, 880]:
		var wave := AudioStreamWAV.new()
		wave.format = AudioStreamWAV.FORMAT_16_BITS
		wave.mix_rate = 22050
		var bytes := PackedByteArray()
		bytes.resize(13230)
		for i in 6615:
			var t := i / float(wave.mix_rate)
			var a: float = TAU * hz * t
			var bell := (sin(a) + .38 * sin(a * 2.01)) * exp(-18 * t) * minf(1, t * 120)
			bytes.encode_s16(2 * i, int(bell * 8700))
		wave.data = bytes
		tones[hz] = wave


func ring(hz: int) -> void:
	stream = tones[hz]
	play()
