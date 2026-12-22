class_name Sounds
extends Node
## Every sound, made from sine waves at the start. Nothing plays before the first click.

const RATE := 22050

var players: Array[AudioStreamPlayer] = []
var turn := 0
var water_player := AudioStreamPlayer.new()
var plip_sound: AudioStreamWAV
var pop_sound: AudioStreamWAV
var bell_sound: AudioStreamWAV
var swell_sound: AudioStreamWAV
var awake := false
var muted := false:
	set(value):
		muted = value
		AudioServer.set_bus_mute(0, value)


func _init() -> void:
	plip_sound = tone(0.22, func(t: float) -> float:
		return sin(TAU * (520.0 * t + 1500.0 * t * t)) * exp(-t * 22.0) * 0.5)
	pop_sound = tone(0.42, func(t: float) -> float:
		return (sin(TAU * 440.0 * t) + 0.35 * sin(TAU * 880.0 * t) * exp(-t * 9.0) + 0.12 * sin(TAU * 1760.0 * t) * exp(-t * 20.0)) * exp(-t * 11.0) * 0.36)
	bell_sound = tone(1.9, func(t: float) -> float:
		return (sin(TAU * 659.3 * t) + 0.6 * sin(TAU * 987.8 * t) * exp(-t * 1.2) + 0.4 * sin(TAU * 1318.5 * t + 0.5) * exp(-t * 2.5) + 0.2 * sin(TAU * 2637.0 * t) * exp(-t * 6.0)) * exp(-t * 2.6) * 0.27)
	swell_sound = tone(2.0, func(t: float) -> float:
		var loud := sin(PI * minf(t / 2.0, 1.0))
		return (sin(TAU * 110.0 * t) + 0.7 * sin(TAU * 164.8 * t) + 0.5 * sin(TAU * 220.5 * t) + 0.35 * sin(TAU * 329.6 * t) * t * 0.5) * loud * loud * 0.24)
	for i in 10:
		var player := AudioStreamPlayer.new()
		players.append(player)
		add_child(player)
	water_player.stream = night()
	water_player.volume_db = -25.0
	add_child(water_player)


func tone(seconds: float, wave: Callable, rate := RATE) -> AudioStreamWAV:
	var amount := int(seconds * rate)
	var data := PackedByteArray()
	data.resize(amount * 2)
	for i in amount:
		# the last few milliseconds fade, so no sound ends with a click
		var value: float = wave.call(float(i) / rate) * minf(1.0, (amount - i) / 200.0)
		data.encode_s16(i * 2, int(clampf(value, -1.0, 1.0) * 32000.0))
	var made := AudioStreamWAV.new()
	made.format = AudioStreamWAV.FORMAT_16_BITS
	made.mix_rate = rate
	made.data = data
	return made


## Four seconds of soft water that loop without a seam: filtered noise, its end blended into its start.
func night() -> AudioStreamWAV:
	var rate := 8000
	var amount := rate * 4
	var over := 4000
	var rng := RandomNumberGenerator.new()
	rng.seed = 3
	var raw := PackedFloat32Array()
	raw.resize(amount + over)
	var low := 0.0
	var lower := 0.0
	for i in raw.size():
		low += (rng.randf_range(-1.0, 1.0) - low) * 0.12
		lower += (low - lower) * 0.12
		raw[i] = lower * (1.6 + 0.7 * sin(TAU * i / amount) + 0.5 * sin(TAU * 3.0 * i / amount))
	var data := PackedByteArray()
	data.resize(amount * 2)
	for i in amount:
		var value := raw[i]
		if i < over:
			var t := float(i) / over
			value = raw[i] * t + raw[amount + i] * (1.0 - t)
		data.encode_s16(i * 2, int(clampf(value * 2.2, -1.0, 1.0) * 32000.0))
	var made := AudioStreamWAV.new()
	made.format = AudioStreamWAV.FORMAT_16_BITS
	made.mix_rate = rate
	made.data = data
	made.loop_mode = AudioStreamWAV.LOOP_FORWARD
	made.loop_end = amount
	return made


## The first click: browsers allow sound from here on.
func wake() -> void:
	if awake:
		return
	awake = true
	water_player.play()


func play(sound: AudioStreamWAV, semitones := 0.0, volume := 0.0) -> void:
	if not awake or muted:
		return
	var player := players[turn]
	turn = (turn + 1) % players.size()
	player.stream = sound
	player.pitch_scale = pow(2.0, semitones / 12.0)
	player.volume_db = volume
	player.play()


func plip(semitones := 0.0) -> void:
	play(plip_sound, semitones + randf_range(-1.5, 1.5), -9.0)


func pop(semitones: float) -> void:
	play(pop_sound, semitones, -8.0)


func bell() -> void:
	play(bell_sound, 0.0, -3.0)


func swell() -> void:
	play(swell_sound, 0.0, -3.0)


## A dull knock: not enough light.
func tick() -> void:
	play(pop_sound, -21.0, -17.0)
