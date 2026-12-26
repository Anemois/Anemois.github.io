extends SceneTree
## How loud the game is: plays the real calls of sounds.gd, mixes what they start by hand (pitch, volume and sixteen
## voices as the players have them) and prints each moment's peak and loudness on the master bus.
##     godot --headless --path . -s res://test/loudness.gd -- [volume, 25 if left out]

const RATE := 22050.0
const STEP := 1.0 / 60.0
## the loudest any moment may get at 25
const CEILING := -18.0


## Writes down what would be played.
class Ear extends Sounds:
	var clock := 0.0
	## [when, sound, pitch, level]
	var heard: Array[Array] = []

	func sound_out(sound: AudioStreamWAV, pitch: float, level: float) -> void:
		heard.append([clock, sound, pitch, db_to_linear(level)])


var ear: Ear
var master := 1.0
var waves := {}
var loud := true


func _init() -> void:
	ear = Ear.new()
	ear.awake = true
	var args := OS.get_cmdline_user_args()
	ear.master = float(args[0]) if args else 25.0
	master = db_to_linear(AudioServer.get_bus_volume_db(0))
	print("at %d the master bus stands at %.1f dB" % [ear.master, linear_to_db(master)])
	print("%-34s %8s %8s   (dB; loudness: the loudest 0.4 s, low notes count less)" % ["", "peak", "loudness"])
	hear("press", {0.0: func() -> void: ear.plip()})
	hear("catch of 3", run(3, 0.055, plain))
	hear("catch of 8", run(8, 0.055, plain))
	hear("catch of 16", run(16, 0.055, plain))
	hear("catch of 30", run(30, 0.034, plain))
	hear("catch of 16, in the Kelp", run(16, 0.055, plain), 1)
	hear("catch of 16, in the Dark", run(16, 0.055, plain), 2)
	hear("8 precious motes", run(8, 0.13, func(i: int) -> void: ear.ring(note(i) - 5.0, -6.0)))
	hear("8 giants, in the Dark", run(8, 0.13, func(i: int) -> void: ear.ring(note(i) - 12.0, -6.0)), 2)
	hear("stars ring again, 8", run(8, 0.07, func(i: int) -> void: ear.ring(note(i) + 7.0, -9.0)))
	var golden := run(14, 0.0825, func(i: int) -> void: ear.gold(i + 1))
	golden[0.0] = func() -> void:
		ear.bell()
		ear.gold(1)
	golden[14 * 0.0825] = func() -> void: ear.triumph()
	hear("golden catch of 14, triumph", golden)
	hear("the same in the Dark", golden, 2)
	hear("triumph", {0.0: func() -> void: ear.triumph()})
	hear("first dive", {0.0: func() -> void: ear.dive(true, true)})
	hear("dive", {0.0: func() -> void: ear.dive(true, false)})
	hear("molt, 6 shed, triumph", molt())
	hear("ripe", {0.0: func() -> void: ear.ripen()})
	hear("a rich lead", {0.0: func() -> void: ear.lead(true)})
	hear("a long lead", {0.0: func() -> void: ear.lead(false)})
	hear("clutch hatches, 18 chirps", clutch(false))
	hear("clutch caught, 18 notes, triumph", clutch(true))
	for which in 5:
		hear("something wakes (%d)" % which, {0.0: func() -> void: ear.stir(which, true)})
	hear("puff", {0.0: func() -> void: ear.puff()})
	hear("7 pearls", run(7, 0.3, func(i: int) -> void: ear.pearl(i)))
	hear("the Guest, swell, bell", {0.0: func() -> void:
		ear.bell()
		ear.swell()
		ear.call_guest()})
	# who lives with whom
	hear("a bell is full", {0.0: func() -> void: ear.brim(2)})
	hear("a bell opens by itself", {0.0: func() -> void: ear.pour(2)})
	hear("six open after an absence", run(6, Bells.GAP, func(i: int) -> void: ear.pour(i % 5)))
	hear("8 motes and 3 bells ring", rings(8, 3))
	hear("16 motes and 6 bells, in the Kelp", rings(16, 6), 1)
	hear("a fat Frill gives back", {0.0: func() -> void: ear.gulp(1)})
	hear("Frills bite, 8", run(8, 0.2, func(_i: int) -> void: ear.bite()))
	hear("an egg is laid and hatches", {0.0: func() -> void: ear.egg(), 3.4: func() -> void: ear.crack(4)})
	hear("a hunt is near", {0.0: func() -> void: ear.hunt()})
	hear("a hunt runs through", {0.0: func() -> void: ear.flight(), 0.3: func() -> void: ear.crackle(1), 0.5: func() -> void: ear.crackle(2), 0.7: func() -> void: ear.crackle(3)})
	hear("two have found each other", {0.0: func() -> void: ear.bond(0)})
	# more than ever comes together: all sixteen voices busy
	var crowd := run(14, 0.0825, func(i: int) -> void:
		ear.gold(i + 1)
		ear.pop(note(i))
		ear.chirp(i, i / 14.0))
	crowd[0.01] = func() -> void:
		ear.stir(Stirs.JELLY, true)
		ear.lead(true)
	crowd[1.2] = func() -> void:
		ear.triumph()
		ear.bell()
	hear("all of it at once, 16 voices", crowd)
	hear("empty catch", {0.0: func() -> void: ear.dull()})
	sea("water, the Pool", 0, 0.0)
	sea("water, the Dark", 2, 0.0)
	sea("surf", 0, 1.0)
	ear.free()
	quit(0 if loud else 1)


func note(i: int) -> float:
	@warning_ignore("integer_division")
	return Hand.PENTATONIC[i % 5] + 12.0 * mini(i / 5, 3)


func plain(i: int) -> void:
	ear.pop(note(i))


## One call after another, as one catch pays them.
func run(many: int, pace: float, call: Callable) -> Dictionary:
	var calls := {}
	for i in many:
		calls[i * pace] = call.bind(i)
	return calls


## A catch, and then bells that burst into motes of it.
func rings(many: int, bells: int) -> Dictionary:
	var calls := run(many, 0.055, plain)
	for k in bells:
		var from := many * 0.055 + k * 0.55
		for n in 7:
			calls[from + 0.055 * n + 0.001] = plain.bind(many + 7 * k + n)
		calls[from] = func() -> void: ear.chime(k)
	return calls


func molt() -> Dictionary:
	var calls := {0.0: func() -> void: ear.molt(2.0)}
	for n in 6:
		calls[2.0 + 0.12 * n] = func() -> void: ear.shed(n + 1, 6)
	calls[2.8] = func() -> void: ear.triumph()
	return calls


func clutch(caught: bool) -> Dictionary:
	var calls := {0.0: func() -> void:
		if caught:
			ear.swell()
		else:
			ear.brood()}
	for n in 18:
		calls[0.4 + 0.07 * n] = func() -> void:
			if caught:
				ear.gold(1 + n)
			else:
				ear.chirp(n, (n + 1.0) / 18.0)
	calls[1.7] = func() -> void:
		if caught:
			ear.triumph()
		else:
			ear.bell()
	return calls


func hear(name: String, calls: Dictionary, where := 0) -> void:
	seed(1)
	ear.go_to(where)
	ear.heard.clear()
	ear.echoes.clear()
	ear.clock = 0.0
	var due := calls.keys()
	due.sort()
	while due or ear.echoes:
		while due and due[0] <= ear.clock:
			calls[due.pop_front()].call()
		ear._process(STEP)
		ear.clock += STEP
	# quiet again before the next one
	for i in 300:
		ear._process(STEP)
	var mix := PackedFloat32Array()
	mix.resize(int((ear.clock + 1.6) * RATE))
	for n in ear.heard.size():
		var one := ear.heard[n]
		# the sixteenth one after it takes its voice
		var until: float = ear.heard[n + 16][0] if n + 16 < ear.heard.size() else INF
		lay(mix, wave(one[1]), one[0], until, one[2], one[3])
	tell(name, mix)


func sea(name: String, where: int, high: float) -> void:
	ear.go_to(where)
	ear.surf_goal = high
	ear.surf_now = high
	ear.rush(STEP)
	var mix := PackedFloat32Array()
	mix.resize(int(3.0 * RATE))
	for player: AudioStreamPlayer in [ear.water_player, ear.surf]:
		lay(mix, wave(player.stream), 0.0, INF, player.pitch_scale * player.stream.mix_rate / RATE, db_to_linear(player.volume_db), true)
	tell(name, mix)


func lay(mix: PackedFloat32Array, from: PackedFloat32Array, start: float, until: float, pitch: float, level: float, loops := false) -> void:
	var first := int(start * RATE)
	var last := mini(mix.size(), int(minf(until, 1000.0) * RATE))
	if not loops:
		last = mini(last, first + int((from.size() - 1) / pitch))
	for i in range(first, last):
		var at := (i - first) * pitch
		mix[i] += from[int(at) % from.size()] * level


func wave(sound: AudioStreamWAV) -> PackedFloat32Array:
	if not waves.has(sound):
		var made := PackedFloat32Array()
		@warning_ignore("integer_division")
		made.resize(sound.data.size() / 2)
		for i in made.size():
			made[i] = sound.data.decode_s16(i * 2) / 32768.0
		waves[sound] = made
	return waves[sound]


func tell(name: String, mix: PackedFloat32Array) -> void:
	var peak := 0.0
	var most := 0.0
	var sum := 0.0
	var count := 0
	# a gentle high-pass at 300 Hz, for an ear that hardly hears the lowest notes
	var low := 0.0
	for value in mix:
		peak = maxf(peak, absf(value))
		low += (value - low) * 0.082
		sum += (value - low) * (value - low)
		count += 1
		if count == int(0.1 * RATE):
			quarters.append(sum)
			sum = 0.0
			count = 0
	for i in quarters.size():
		var four := 0.0
		for k in range(maxi(0, i - 3), i + 1):
			four += quarters[k]
		most = maxf(most, sqrt(four / (0.4 * RATE)))
	quarters.clear()
	var high := linear_to_db(peak * master)
	if ear.master <= 25.0 and high > CEILING:
		loud = false
	print("%-34s %8.1f %8.1f%s" % [name, high, linear_to_db(most * master), "   too loud" if ear.master <= 25.0 and high > CEILING else ""])


var quarters := PackedFloat32Array()
