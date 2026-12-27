class_name Sound
extends Node
## Every sound, made in code when the game starts (one per frame, so the start stays quick),
## and a small set of voices so that a hundred pops at once are not a hundred times as loud.

const RATE := 22050
const VOICES := 10
## For whoever has never chosen a volume.
const FIRST_VOLUME := 25
## The whole mix, in dB: a busy wave peaks at about -4 with the slider at 100.
const MIX := 3.0
## On top of what play() is asked for, so that nothing jumps out. The gust is the loudest, then a burst.
const TRIM := {
	"gust": -9.5, "burst": -7.5, "leak": -6.5, "fling": -4.5, "lob": -3.0, "pop": -3.0, "wind": -3.0, "rise": -2.5,
	"lance": -2.5, "blast": -2.5, "place": -2.0, "sail": -2.0, "lost": -1.5, "chain": -1.0,
}

## 0 to 100, for every sound: it sits on the master bus.
var volume := FIRST_VOLUME:
	set(value):
		volume = clampi(value, 0, 100)
		_to_bus()
## What the speaker brings back after a mute.
var before := FIRST_VOLUME
## Browsers only allow sound after a click; main sets this on the first one.
var awake := false

var _streams := {}
var _todo: Array[String] = ["pop", "shot", "lance", "puff", "zap", "chip", "break", "place", "upgrade", "coin", "clear", "leak", "lost", "whirl", "click", "burst", "lob", "blast", "sail", "solved", "arc", "fence", "frost", "echo", "fling", "lit", "horn", "rise", "wind", "gust", "hush", "chain", "live", "ride", "thunder", "found"]
var _voices: Array[AudioStreamPlayer] = []
var _bed := AudioStreamPlayer.new()
var _last := {}
var _streak := 0.0
## How much has just been played: the more, the softer the next one.
var _crowd := 0.0
var _noise := RandomNumberGenerator.new()


func _ready() -> void:
	process_mode = Node.PROCESS_MODE_ALWAYS
	_noise.seed = 5
	for i in VOICES:
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		_voices.append(voice)
	_bed.volume_db = -60.0
	add_child(_bed)
	_to_bus()


## Half the number sounds half as loud, which is 10 dB less.
func _to_bus() -> void:
	AudioServer.set_bus_volume_db(0, 10.0 * log(maxi(volume, 1) / 100.0) / log(2.0))
	AudioServer.set_bus_mute(0, volume == 0)


## The slider moved, or was let go (done). Now and then a pop tells how loud it is.
func choose(value: int, done: bool) -> void:
	awake = true
	volume = value
	if done and volume > 0:
		before = volume
	play("pop", -7.0, 1.0, 0.2)


func toggle() -> void:
	awake = true
	volume = 0 if volume > 0 else maxi(before, 1)


## Saves from before the slider only know whether the sound was on.
static func saved_volume(settings: Dictionary) -> int:
	var saved: Variant = settings.get("volume")
	if saved is float or saved is int:
		return roundi(clampf(saved, 0.0, 100.0))
	return 0 if settings.get("sound") is bool and not settings.sound else FIRST_VOLUME


## force: how strong the wind is, 0 to 1.
func update(delta: float, force: float) -> void:
	_streak = maxf(0.0, _streak - delta * 5.0)
	_crowd *= exp(-delta * 6.0)
	if not _todo.is_empty():
		var sound: String = _todo.pop_front()
		_streams[sound] = _make(sound)
	if awake and volume > 0 and _streams.has("wind"):
		if not _bed.playing:
			_bed.stream = _streams.wind
			_bed.play()
		_bed.volume_db = lerpf(_bed.volume_db, linear_to_db(0.05 + 0.2 * force) + MIX + float(TRIM.wind), minf(1.0, delta * 1.5))
	elif _bed.playing:
		_bed.stop()


## Each quick pop after another sounds a little higher.
func pop() -> void:
	_streak = minf(_streak + 1.0, 18.0)
	play("pop", -7.0, 0.85 + _streak * 0.055, 0.035)


## gap: the same sound is not started again within this many seconds.
func play(sound: String, db := -8.0, pitch := 1.0, gap := 0.06) -> void:
	if volume == 0 or not awake or not _streams.has(sound):
		return
	var now := Time.get_ticks_msec() / 1000.0
	if now - float(_last.get(sound, -1.0)) < gap:
		return
	_last[sound] = now
	for voice in _voices:
		if not voice.playing:
			voice.stream = _streams[sound]
			var loud := db_to_linear(db + MIX + float(TRIM.get(sound, 0.0)))
			loud /= 1.0 + 1.5 * _crowd
			_crowd += loud
			voice.volume_db = linear_to_db(loud)
			voice.pitch_scale = pitch
			voice.play()
			return


func _make(sound: String) -> AudioStreamWAV:
	match sound:
		"pop":
			return _build(0.13, func(t: float) -> float: return sin(TAU * (330.0 * t + 32.0 * (1.0 - exp(-t * 26.0)) * 0.25)) * exp(-t * 34.0) + _hiss() * 0.25 * exp(-t * 190.0))
		"shot":
			return _build(0.12, func(t: float) -> float: return (_tri(190.0 - 700.0 * t, t) * 0.5 + _hiss() * 0.32) * exp(-t * 42.0))
		"lance":
			return _build(0.35, func(t: float) -> float: return sin(TAU * (120.0 * t - 90.0 * t * t)) * 0.8 * exp(-t * 11.0) + _hiss() * 0.4 * exp(-t * 26.0))
		"puff":
			return _build(0.42, _soft(0.12, func(t: float) -> float: return sin(PI * minf(1.0, t / 0.42)) * exp(-t * 4.0) * 2.8))
		"whirl":
			return _build(1.1, _soft(0.2, func(t: float) -> float: return sin(PI * t / 1.1) * (1.3 + 0.8 * sin(TAU * 7.0 * t))))
		"zap":
			return _build(0.22, func(t: float) -> float: return (signf(sin(TAU * (90.0 + 60.0 * sin(t * 400.0)) * t)) * 0.22 + _hiss() * 0.42) * exp(-t * 20.0))
		"chip":
			return _build(0.12, func(t: float) -> float: return (sin(TAU * 1870.0 * t) + sin(TAU * 2790.0 * t) * 0.6) * 0.3 * exp(-t * 48.0))
		"break":
			return _build(0.4, func(t: float) -> float: return (sin(TAU * 820.0 * t) + sin(TAU * 1310.0 * t) * 0.7 + sin(TAU * 2110.0 * t) * 0.4) * 0.3 * exp(-t * 13.0) + _hiss() * 0.3 * exp(-t * 60.0))
		"place":
			return _build(0.25, func(t: float) -> float: return sin(TAU * (150.0 * t + 6.0 * (1.0 - exp(-t * 30.0)))) * 0.8 * exp(-t * 18.0) + _hiss() * 0.2 * exp(-t * 90.0))
		"upgrade":
			return _build(0.6, func(t: float) -> float: return _bell(523.3, t) + _bell(784.0, t - 0.09) + _bell(1046.5, t - 0.18))
		"coin":
			return _build(0.16, func(t: float) -> float: return sin(TAU * 1568.0 * t) * 0.3 * exp(-t * 32.0))
		"clear":
			return _build(1.3, func(t: float) -> float: return _bell(392.0, t) + _bell(523.3, t - 0.15) + _bell(659.3, t - 0.3) * 1.2)
		"leak":
			return _build(0.5, func(t: float) -> float: return sin(TAU * (62.0 * t + 3.0 * (1.0 - exp(-t * 18.0)))) * exp(-t * 7.5) + _hiss() * 0.12 * exp(-t * 40.0))
		"lost":
			return _build(1.8, func(t: float) -> float: return _bell(261.6, t) + _bell(220.0, t - 0.3) + _bell(146.8, t - 0.62) * 1.5)
		"burst":
			return _build(1.0, func(t: float) -> float: return sin(TAU * (52.0 * t + 5.0 * (1.0 - exp(-t * 12.0)))) * exp(-t * 4.0) + _hiss() * 0.4 * exp(-t * 9.0))
		"lob":
			return _build(0.3, func(t: float) -> float: return sin(TAU * (95.0 * t + 8.0 * (1.0 - exp(-t * 24.0)))) * exp(-t * 13.0) + _hiss() * 0.2 * exp(-t * 50.0))
		"blast":
			return _build(0.6, func(t: float) -> float: return sin(TAU * (70.0 * t + 5.0 * (1.0 - exp(-t * 20.0)))) * 0.7 * exp(-t * 9.0) + _hiss() * (0.45 * exp(-t * 16.0) + 0.09 * exp(-t * 5.0)))
		"sail":
			# a long breath of wind in the sails, over a soft fifth
			var air := _soft(0.1, func(t: float) -> float: return pow(sin(PI * t / 2.4), 2.0) * 2.0)
			return _build(2.4, func(t: float) -> float: return float(air.call(t)) + (sin(TAU * 196.0 * t) + sin(TAU * 293.7 * t) * minf(1.0, t)) * 0.10 * pow(sin(PI * t / 2.4), 2.0))
		"solved":
			return _build(0.5, func(t: float) -> float: return _bell(659.3, t) * 0.7 + _bell(987.8, t - 0.07) * 0.7)
		"arc":
			# snaps on: a crackle that climbs into a clear fifth
			return _build(0.55, func(t: float) -> float: return _tri(140.0 + 900.0 * minf(t, 0.12), t) * 0.3 * exp(-t * 16.0) + _hiss() * 0.4 * exp(-t * 45.0) + _bell(587.3, t - 0.06) * 0.7 + _bell(880.0, t - 0.1) * 0.7)
		"fence":
			return _build(0.18, func(t: float) -> float: return (signf(sin(TAU * (210.0 - 500.0 * t) * t)) * 0.2 + _hiss() * 0.3) * exp(-t * 26.0) + sin(TAU * 1760.0 * t) * 0.14 * exp(-t * 30.0))
		"frost":
			return _build(0.3, func(t: float) -> float: return (sin(TAU * 2093.0 * t) + sin(TAU * 3322.0 * t) * 0.6) * 0.17 * exp(-t * 19.0) + _hiss() * 0.16 * exp(-t * 70.0))
		"echo":
			return _build(0.3, func(t: float) -> float: return sin(TAU * (110.0 * t + 3.0 * (1.0 - exp(-t * 30.0)))) * 0.7 * exp(-t * 15.0) + sin(TAU * 165.0 * t) * 0.3 * exp(-t * 10.0))
		"fling":
			var rush := _soft(0.3, func(t: float) -> float: return sin(PI * pow(t / 0.75, 0.6)) * 1.9)
			return _build(0.75, func(t: float) -> float: return float(rush.call(t)) + sin(TAU * (180.0 * t + 260.0 * t * t)) * 0.28 * sin(PI * t / 0.75))
		"lit":
			return _build(0.8, func(t: float) -> float: return _bell(1174.7, t) * 0.5 + _bell(1760.0, t - 0.05) * 0.35)
		"rise":
			# wind that swells, and a chord that opens upwards inside it
			var gust := _soft(0.12, func(t: float) -> float: return pow(sin(PI * t / 4.2), 2.0) * 1.5)
			return _build(4.2, func(t: float) -> float: return float(gust.call(t)) + (sin(TAU * 98.0 * t) + sin(TAU * 146.8 * t) * minf(1.0, t)
				+ sin(TAU * 246.9 * t) * clampf(t - 0.8, 0.0, 1.0) + sin(TAU * 392.0 * t) * clampf(t - 1.6, 0.0, 1.0)) * 0.13 * minf(1.0, (4.2 - t) * 0.8), RATE / 2)
		"gust":
			# a deep thump, and out of it air that rises as it runs away
			var air := _soft(0.34, func(t: float) -> float: return minf(1.0, t * 14.0) * pow(maxf(0.0, 1.0 - t / 1.7), 1.6) * 2.1)
			return _build(1.7, func(t: float) -> float: return (sin(TAU * (44.0 * t + 6.0 * (1.0 - exp(-t * 14.0)))) * 0.95 * exp(-t * 4.2) + float(air.call(t))
				+ sin(TAU * (120.0 * t + 130.0 * t * t)) * 0.16 * sin(PI * minf(1.0, t / 1.5)) * exp(-t * 1.2)))
		"hush":
			# breathing in
			var breath := _soft(0.16, func(t: float) -> float: return pow(t / 0.6, 2.0) * smoothstep(0.6, 0.5, t) * 1.8)
			return _build(0.6, func(t: float) -> float: return float(breath.call(t)))
		"horn":
			# a ship's horn, two notes, far away over the clouds
			return _build(1.7, func(t: float) -> float:
				var pitch := 146.8 if t < 0.62 else 196.0
				var loud := smoothstep(0.0, 0.09, t) * (1.0 - smoothstep(0.5, 0.62, t)) if t < 0.62 else smoothstep(0.62, 0.72, t) * (1.0 - smoothstep(1.1, 1.7, t))
				return (sin(TAU * pitch * t) + 0.5 * sin(TAU * pitch * 2.0 * t) + 0.3 * sin(TAU * pitch * 3.0 * t) + 0.12 * sin(TAU * pitch * 5.0 * t)) * 0.33 * loud, RATE / 2)
		"chain":
			# three links pulled tight, one after another
			return _build(0.6, func(t: float) -> float:
				var sum := 0.0
				for i in 3:
					var since := t - i * 0.085
					if since >= 0.0:
						sum += (sin(TAU * (610.0 + 130.0 * i) * since) + sin(TAU * (1435.0 + 90.0 * i) * since) * 0.5) * 0.3 * exp(-since * 26.0) + _hiss() * 0.22 * exp(-since * 70.0)
				return sum + sin(TAU * 92.0 * t) * 0.4 * exp(-t * 11.0))
		"live":
			# a dry crackle with a bright ping in it
			return _build(0.2, func(t: float) -> float: return _hiss() * 0.34 * exp(-t * 30.0) * (0.4 + 0.6 * absf(sin(t * 210.0))) + sin(TAU * (2300.0 - 2600.0 * t) * t) * 0.16 * exp(-t * 24.0))
		"ride":
			# a whistle that runs away upwards on a breath
			var rush := _soft(0.35, func(t: float) -> float: return sin(PI * pow(t / 0.55, 0.7)) * 1.2)
			return _build(0.55, func(t: float) -> float: return float(rush.call(t)) + sin(TAU * (520.0 * t + 620.0 * t * t)) * 0.17 * sin(PI * t / 0.55))
		"thunder":
			var roll := _soft(0.07, func(t: float) -> float: return minf(1.0, t * 30.0) * exp(-t * 2.6) * (1.6 + sin(t * 23.0) + 0.6 * sin(t * 41.0)) * 1.7)
			return _build(1.5, func(t: float) -> float: return float(roll.call(t)) + _hiss() * 0.3 * exp(-t * 38.0) + sin(TAU * (48.0 * t + 3.0 * (1.0 - exp(-t * 16.0)))) * 0.5 * exp(-t * 4.5))
		"found":
			# four bells that open upwards, like a lid
			return _build(1.9, func(t: float) -> float: return _bell(523.3, t) * 0.7 + _bell(784.0, t - 0.08) * 0.7 + _bell(1174.7, t - 0.16) * 0.7 + _bell(1568.0, t - 0.26) * 0.8)
		"wind":
			return _wind()
	return _build(0.04, func(t: float) -> float: return sin(TAU * 700.0 * t) * 0.4 * exp(-t * 110.0))


func _hiss() -> float:
	return _noise.randf_range(-1.0, 1.0)


func _tri(pitch: float, t: float) -> float:
	return absf(fposmod(pitch * t, 1.0) * 4.0 - 2.0) - 1.0


func _bell(pitch: float, t: float) -> float:
	if t < 0.0:
		return 0.0
	return (sin(TAU * pitch * t) + 0.35 * sin(TAU * pitch * 2.0 * t) * exp(-t * 6.0)) * 0.3 * exp(-t * 4.6) * minf(1.0, t * 200.0)


## Noise with its high end taken off, shaped by `loud`.
func _soft(keep: float, loud: Callable) -> Callable:
	var state := [0.0]
	return func(t: float) -> float:
		state[0] += (_hiss() - state[0]) * keep
		return state[0] * float(loud.call(t))


## A low, long sound needs only half the rate, and takes half as long to make.
func _build(seconds: float, wave: Callable, rate := RATE) -> AudioStreamWAV:
	var count := int(seconds * rate)
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var t := i / float(rate)
		# the last few milliseconds fade, so nothing clicks
		var end := minf(1.0, (count - i) / 180.0)
		data.encode_s16(i * 2, int(clampf(float(wave.call(t)) * end, -1.0, 1.0) * 30000.0))
	return _stream(data, rate)


## Three seconds of soft noise whose end runs into its start.
func _wind() -> AudioStreamWAV:
	const LOW_RATE := 11025
	var count := LOW_RATE * 3
	var over := LOW_RATE / 2
	var raw := PackedFloat32Array()
	raw.resize(count + over)
	var a := 0.0
	var b := 0.0
	for i in raw.size():
		a += (_noise.randf_range(-1.0, 1.0) - a) * 0.09
		b += (a - b) * 0.09
		raw[i] = b * 3.4
	var data := PackedByteArray()
	data.resize(count * 2)
	for i in count:
		var value := raw[i]
		if i < over:
			value = lerpf(raw[count + i], raw[i], i / float(over))
		data.encode_s16(i * 2, int(clampf(value, -1.0, 1.0) * 30000.0))
	var stream := _stream(data, LOW_RATE)
	stream.loop_mode = AudioStreamWAV.LOOP_FORWARD
	stream.loop_end = count
	return stream


func _stream(data: PackedByteArray, rate: int) -> AudioStreamWAV:
	var stream := AudioStreamWAV.new()
	stream.format = AudioStreamWAV.FORMAT_16_BITS
	stream.mix_rate = rate
	stream.data = data
	return stream
