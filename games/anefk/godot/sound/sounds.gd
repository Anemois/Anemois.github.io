class_name Sounds
extends Node
## Every sound, made from sine waves at the start. Nothing plays before the first click.

const RATE := 22050
## how loud a new pool is
const START := 25.0
## the master bus at 100, in dB
const FULL := 3.0

var players: Array[AudioStreamPlayer] = []
var turn := 0
var water_player := AudioStreamPlayer.new()
## the sea that draws back and comes in: 0 silent, 1 loud
var surf := AudioStreamPlayer.new()
var surf_goal := 0.0
var surf_now := 0.0
var bare := false
var plip_sound: AudioStreamWAV
var pop_sound: AudioStreamWAV
var bell_sound: AudioStreamWAV
var swell_sound: AudioStreamWAV
var sink_sound: AudioStreamWAV
var puff_sound: AudioStreamWAV
var dull_sound: AudioStreamWAV
var awake := false
## deeper places sound lower and wider: everything a few semitones down, with echoes after it
var where := 0
## echoes still to play: [seconds, sound, semitones, volume]
var echoes: Array[Array] = []
## 0 to 100. Ten decibels less sound half as loud, so with this curve the number is how loud it feels: 50 is half of 100,
## and 25 half of that. At 100 the loudest moment just fits below the ceiling (test/loudness.gd).
var master := START:
	set(value):
		master = clampf(value, 0.0, 100.0)
		AudioServer.set_bus_volume_db(0, FULL + linear_to_db(maxf(pow(master / 100.0, 5.0 / 3.0), 0.0001)))
		AudioServer.set_bus_mute(0, master < 0.5)
## what silence comes back to
var before := START
## how much has just been started, fades within a second
var crowd := 0.0


func _init() -> void:
	master = START
	plip_sound = tone(0.22, func(t: float) -> float:
		return sin(TAU * (520.0 * t + 1500.0 * t * t)) * exp(-t * 22.0) * 0.5)
	pop_sound = tone(0.42, func(t: float) -> float:
		return (sin(TAU * 440.0 * t) + 0.35 * sin(TAU * 880.0 * t) * exp(-t * 9.0) + 0.12 * sin(TAU * 1760.0 * t) * exp(-t * 20.0)) * exp(-t * 11.0) * 0.36)
	bell_sound = tone(1.9, func(t: float) -> float:
		return (sin(TAU * 659.3 * t) + 0.5 * sin(TAU * 987.8 * t) * exp(-t * 1.6) + 0.26 * sin(TAU * 1318.5 * t + 0.5) * exp(-t * 3.5) + 0.07 * sin(TAU * 2637.0 * t) * exp(-t * 9.0)) * exp(-t * 2.8) * minf(t * 160.0, 1.0) * 0.23)
	swell_sound = tone(2.0, func(t: float) -> float:
		var loud := sin(PI * minf(t / 2.0, 1.0))
		return (sin(TAU * 110.0 * t) + 0.7 * sin(TAU * 164.8 * t) + 0.5 * sin(TAU * 220.5 * t) + 0.35 * sin(TAU * 329.6 * t) * t * 0.5) * loud * loud * 0.24)
	puff_sound = tone(0.9, func(t: float) -> float:
		# a wet mouth that opens: a quick rise, and breath
		return (sin(TAU * (90.0 * t + 420.0 * t * t)) * exp(-t * 5.0) + 0.35 * sin(TAU * 311.0 * t + 6.0 * sin(TAU * 37.0 * t)) * exp(-t * 7.0) * minf(t * 14.0, 1.0)) * 0.5)
	dull_sound = tone(0.34, func(t: float) -> float:
		# a drop that falls into nothing: low, soft, no ring
		return sin(TAU * (150.0 * t - 120.0 * t * t)) * exp(-t * 15.0) * minf(t * 90.0, 1.0) * 0.55)
	sink_sound = tone(2.6, func(t: float) -> float:
		# a long fall, and bubbles that rise past
		var loud := sin(PI * minf(t / 2.6, 1.0))
		var bubble := fposmod(t * 6.0 + 0.6 * sin(t * 9.0), 1.0)
		return (sin(TAU * (190.0 * t - 28.0 * t * t)) * 0.25 + sin(TAU * (95.0 * t - 13.0 * t * t)) * 0.26
			+ sin(TAU * (380.0 + 420.0 * bubble) * bubble / 6.0) * exp(-bubble * 7.0) * 0.16) * loud)
	for i in 16:
		var player := AudioStreamPlayer.new()
		players.append(player)
		add_child(player)
	water_player.stream = night()
	water_player.volume_db = -22.0
	add_child(water_player)
	surf.stream = water_player.stream
	surf.volume_db = -60.0
	add_child(surf)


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
	surf.play()


func go_to(place: int) -> void:
	where = place
	water_player.pitch_scale = [1.0, 0.74, 0.5][place]
	water_player.volume_db = [-22.0, -20.0, -17.0][place]


func dive(down: bool, first: bool) -> void:
	if first:
		start(sink_sound, 0.0, -2.0)
	else:
		start(sink_sound, 13.0 if down else 18.0, -11.0)
	plip(-4.0)


## Higher and louder the more the water moves.
func rush(delta: float) -> void:
	surf_now = lerpf(surf_now, surf_goal, 1.0 - exp(-4.0 * delta))
	surf.volume_db = linear_to_db(maxf(surf_now, 0.001) * 0.36)
	surf.pitch_scale = 1.3 + 1.9 * surf_now
	# while the sand is bare even the night is quieter
	water_player.volume_db = [-22.0, -20.0, -17.0][where] - (14.0 if bare else 0.0)


## One pearl after another, each a step higher than the last.
func pearl(n: int) -> void:
	var steps: Array[int] = [0, 4, 7, 12, 16, 19, 24]
	start(bell_sound, -5.0 + steps[n % 7] + 12.0 * float(n >= 7) * 0.5, -5.0)
	start(pop_sound, 7.0 + steps[n % 7], -12.0)


## The Guest: the long fall of the dive, very low and slow.
func call_guest() -> void:
	start(sink_sound, -9.0, -3.0)
	start(swell_sound, -12.0, -4.0)


func _process(delta: float) -> void:
	rush(delta)
	crowd *= exp(-2.5 * delta)
	for i in range(echoes.size() - 1, -1, -1):
		echoes[i][0] -= delta
		if echoes[i][0] <= 0.0:
			start(echoes[i][1], echoes[i][2], echoes[i][3])
			echoes.remove_at(i)


func play(sound: AudioStreamWAV, semitones := 0.0, volume := 0.0) -> void:
	var low: float = semitones - [0.0, 3.0, 7.0][where]
	start(sound, low, volume)
	for i in where:
		if echoes.size() < 24:
			echoes.append([0.19 * (i + 1), sound, low, volume - 11.0 - 6.0 * i])


func start(sound: AudioStreamWAV, semitones: float, volume: float) -> void:
	if not awake or master < 0.5:
		return
	# high notes tire the ear, and many sounds at once must not add up (the web build has no limiter to catch them)
	volume -= 0.3 * maxf(0.0, semitones - 5.0) + linear_to_db(1.0 + crowd)
	crowd += 0.8 * db_to_linear(volume)
	sound_out(sound, pow(2.0, semitones / 12.0), volume)


func sound_out(sound: AudioStreamWAV, pitch: float, level: float) -> void:
	var player := players[turn]
	turn = (turn + 1) % players.size()
	player.stream = sound
	player.pitch_scale = pitch
	player.volume_db = level
	player.play()


## A drop as loud as a small catch, to hear what the volume does.
func taste() -> void:
	start(plip_sound, -4.0 + master * 0.08, -7.0)
	start(pop_sound, 3.0 + master * 0.08, -13.0)


func plip(semitones := 0.0) -> void:
	play(plip_sound, semitones + randf_range(-1.5, 1.5), -9.0)


func pop(semitones: float, volume := -8.0) -> void:
	play(pop_sound, semitones, volume)


## A precious mote: heavier, with a bell in it.
func ring(semitones: float, volume := -7.0) -> void:
	play(bell_sound, semitones, volume)
	start(pop_sound, semitones, volume - 3.0)


## A new leader: its long ones run up the scale, its rich ones ring low and slow.
func lead(rich: bool) -> void:
	play(swell_sound, -5.0 if rich else 2.0, -4.0)
	for i in 3 if rich else 9:
		echoes.append([0.2 + (0.34 if rich else 0.07) * i, bell_sound if rich else pop_sound,
			[-12.0, -5.0, 0.0][i] if rich else Hand.PENTATONIC[i % 5] + 12.0 * float(i >= 5), -7.0 if rich else -11.0])


## Skins about to burst: two soft notes that lean on each other.
func ripen() -> void:
	play(swell_sound, 9.0, -9.0)
	for i in 3:
		echoes.append([0.12 + 0.17 * i, bell_sound, [2.0, 7.0, 14.0][i], -14.0])


## A molt begins: something large breathes in, for as long as it takes, and rises.
func molt(long: float) -> void:
	start(sink_sound, -7.0, -6.0)
	for i in ceili(long / 0.7) + 1:
		echoes.append([0.7 * i, swell_sound, -7.0 + 2.5 * i, -8.0])


## The nth of so many is out of its skin: each a step higher than the last.
func shed(n: int, of: int) -> void:
	var step := roundi(14.0 * n / maxf(of, 1.0))
	@warning_ignore("integer_division")
	var up: float = Hand.PENTATONIC[step % 5] + 12 * (step / 5)
	start(puff_sound, up * 0.35 - 2.0, -13.0)
	play(pop_sound, up - 7.0, -8.0)
	start(bell_sound, up - 12.0, -13.0)


## The nth piece of golden light (from 1): up a scale of five, with a small bell in it.
func gold(n: int, volume := -7.0) -> void:
	var step := n - 1
	@warning_ignore("integer_division")
	var up: float = Hand.PENTATONIC[step % 5] + 12 * mini(step / 5, 3)
	play(pop_sound, up + 5.0, volume)
	start(bell_sound, up - 2.0, volume - 5.0)


## A chord that opens upwards.
func triumph() -> void:
	var steps: Array[int] = [-12, 0, 4, 7, 12, 16]
	for i in steps.size():
		echoes.append([0.06 * i, bell_sound, steps[i] - 2.0, -6.0 - 0.6 * i])
	start(swell_sound, 0.0, -5.0)


## A clutch hatches: a warm swell, then one small voice after another, each with its own way up.
func brood() -> void:
	play(swell_sound, 7.0, -4.0)
	start(sink_sound, 14.0, -14.0)


func chirp(n: int, t: float) -> void:
	var up: float = Hand.PENTATONIC[(n * 3) % 5] + 12.0 * float(n % 2)
	play(plip_sound, up - 3.0 + 7.0 * t, -10.0)
	start(pop_sound, up + 12.0, -17.0)


## Something wakes in the Pool: a voice for each. Coming back it is only half as loud.
func stir(which: int, first: bool) -> void:
	var soft := 0.0 if first else -7.0
	match which:
		Stirs.ANEMONES:
			start(swell_sound, 4.0, soft - 4.0)
			for i in 3:
				echoes.append([0.25 + 0.22 * i, puff_sound, 3.0 * i - 4.0, soft - 9.0])
		Stirs.RAIN:
			start(swell_sound, -3.0, soft - 6.0)
			for i in 9:
				echoes.append([0.1 + 0.12 * i, plip_sound, [7.0, 12.0, 4.0, 9.0, 2.0][i % 5], soft - 14.0])
		Stirs.STAR:
			# down the sky
			for i in 10:
				echoes.append([0.115 * i, bell_sound, 24.0 - 2.4 * i, soft - 13.0 + 0.5 * i])
		Stirs.MOON:
			start(swell_sound, 7.0, soft - 4.0)
			for i in 4:
				echoes.append([0.3 * i, bell_sound, [-5.0, 2.0, 7.0, 14.0][i], soft - 8.0])
		Stirs.JELLY:
			# from very far down
			start(sink_sound, -12.0, soft - 3.0)
			echoes.append([0.7, swell_sound, -9.0, soft - 5.0])
			echoes.append([1.9, bell_sound, -17.0, soft - 8.0])


func puff() -> void:
	start(puff_sound, 0.0, -4.0)
	for i in 6:
		echoes.append([0.10 + 0.05 * i, pop_sound, Hand.PENTATONIC[i % 5] + 5.0, -14.0])


## A heavy drop of rain that wakes something, each on another note.
func drip(n: int) -> void:
	start(plip_sound, [3.0, 10.0, 0.0, 7.0, 12.0][n % 5], -7.0)
	start(pop_sound, [7.0, 14.0, 4.0, 11.0, 16.0][n % 5], -15.0)


func patter() -> void:
	start(plip_sound, randf_range(9.0, 19.0), -25.0)


## The nth mote on the lantern's tail.
func wind(n: int) -> void:
	@warning_ignore("integer_division")
	start(pop_sound, Hand.PENTATONIC[(n - 1) % 5] + 12.0 * ((n - 1) / 5) - 2.0, -10.0)


## An empty catch.
func dull() -> void:
	start(dull_sound, randf_range(-1.0, 1.0), -8.0)


func bell() -> void:
	play(bell_sound, 0.0, -3.0)


func swell() -> void:
	play(swell_sound, 0.0, -3.0)


## A dull knock: not enough light.
func tick() -> void:
	play(pop_sound, -21.0, -17.0)


## The nth Glim slips under a bell: a small warm knock.
func under_roof(n: int) -> void:
	start(pop_sound, Hand.PENTATONIC[n % 5] + 7.0, -21.0)


## A Jelly shoots away from the Ribbons.
func flight() -> void:
	start(puff_sound, 5.0, -13.0)
	for i in 5:
		echoes.append([0.07 * (i + 1), plip_sound, 4.0 + 3.0 * i, -20.0 - i])


## Two species have found each other: a warm fifth for a roof, a sweet run for crumbs, a low call for the hunt.
func bond(which: int) -> void:
	start(swell_sound, [0.0, 4.0, -5.0][which], -12.0)
	for i in 4:
		echoes.append([0.16 * i, bell_sound, [[0.0, 7.0, 12.0, 16.0], [4.0, 7.0, 9.0, 14.0], [-5.0, 2.0, -1.0, 7.0]][which][i], -15.0 - i])


## A bell is full: two soft notes from inside it.
func brim(n: int) -> void:
	start(bell_sound, Hand.PENTATONIC[n % 5] - 5.0, -24.0)
	echoes.append([0.16, bell_sound, Hand.PENTATONIC[n % 5] + 2.0, -25.0])


## It opens by itself, and rains.
func pour(n: int) -> void:
	start(bell_sound, Hand.PENTATONIC[n] - 7.0, -12.0)
	for i in 6:
		echoes.append([0.18 + 0.09 * i, plip_sound, 12.0 - 2.0 * i + 3.0 * float(i % 2), -25.0])


## The nth bell of one catch, each higher than the one before.
func chime(n: int) -> void:
	var steps: Array[float] = [-5.0, 0.0, 4.0, 7.0, 12.0, 16.0, 19.0]
	start(bell_sound, steps[mini(n, 6)], -4.0)
	start(pop_sound, steps[mini(n, 6)] + 12.0, -15.0)


## A Frill bites into a crumb; and one gives back all it ate, the nth of a catch.
func bite() -> void:
	start(plip_sound, randf_range(-9.0, -5.0), -27.0)


func gulp(n: int) -> void:
	start(puff_sound, 3.0 + 2.0 * n, -12.0)
	start(bell_sound, Hand.PENTATONIC[n % 5] - 5.0, -12.0)


## An egg is laid, and later something comes out of it.
func egg() -> void:
	start(puff_sound, 9.0, -20.0)


func crack(kind: int) -> void:
	start(plip_sound, 14.0 - 2.0 * kind, -14.0)
	echoes.append([0.10, bell_sound, 9.0 - 3.0 * kind, -16.0])


## A hunt is near: something large turns far below, and small knocks come closer.
func hunt() -> void:
	start(sink_sound, -8.0, -9.0)
	start(swell_sound, -7.0, -10.0)
	for i in 12:
		echoes.append([3.6 * (1.0 - pow(1.0 - i / 12.0, 1.6)), pop_sound, [-12.0, -5.0][i % 2] + i * 0.5, -22.0 + 0.7 * i])


func crackle(n: int) -> void:
	start(pop_sound, 14.0 + Hand.PENTATONIC[n % 5], -24.0)
