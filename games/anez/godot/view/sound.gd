class_name Sound
extends Node
## Every sound, made in code at the start: one per frame behind the title, so the page doesn't stall.

const FULL := 22050
const DULL: Array[String] = ["groan0", "groan1", "groan2", "siren", "dawn", "horde", "hum", "horn", "down", "up", "alarm", "sputter", "howl"]  # half the rate is enough

var muted := false
var ready_ := false
var _made: Dictionary = {}
var _players: Array[AudioStreamPlayer] = []
var _loops: Dictionary = {}
var _at := 0
var _todo: Array[String] = ["shot", "pump", "shell", "empty", "shove", "hit", "thud", "groan0", "groan1", "groan2", "crack", "crash",
	"boom", "pop", "clang", "down", "up", "siren", "dawn", "hurt", "bell", "build", "horn", "alarm", "sputter", "pour", "nail", "howl", "rain", "horde", "hum"]
var _last: Dictionary = {}


func _init() -> void:
	for i in 20:
		var p := AudioStreamPlayer.new()
		_players.append(p)
		add_child(p)
	AudioServer.set_bus_volume_db(0, -3.0)


## Makes the next sound. True when all are there.
func prepare() -> bool:
	if _todo.is_empty():
		return true
	var what: String = _todo.pop_front()
	_made[what] = _make(what)
	if _todo.is_empty():
		ready_ = true
		for l: String in ["rain", "horde", "hum"]:
			var p := AudioStreamPlayer.new()
			p.stream = _made[l]
			p.volume_db = -60.0
			add_child(p)
			_loops[l] = p
	return ready_


func start_loops() -> void:
	for l: String in _loops:
		if not _loops[l].playing:
			_loops[l].play()


func loop(what: String, loud: float, pitch := 1.0) -> void:
	if _loops.has(what):
		_loops[what].volume_db = linear_to_db(maxf(loud, 0.0005))
		_loops[what].pitch_scale = pitch


## gap: the least time between two of the same kind, so forty hits don't become noise.
func play(what: String, loud := 1.0, pitch := 1.0, gap := 0.04) -> void:
	if muted or not _made.has(what) or loud < 0.02:
		return
	var now := Time.get_ticks_msec() * 0.001
	if now - float(_last.get(what, -9.0)) < gap:
		return
	_last[what] = now
	_at = (_at + 1) % _players.size()
	var p := _players[_at]
	p.stream = _made[what]
	p.volume_db = linear_to_db(loud)
	p.pitch_scale = pitch * randf_range(0.93, 1.07)
	p.play()


func mute(on: bool) -> void:
	muted = on
	AudioServer.set_bus_mute(0, on)


func take(events: Array[Dictionary], ear: Vector2, me: int) -> void:
	for e in events:
		var at: Vector2 = e.get("at", ear)
		var near := clampf(1.15 - ear.distance_to(at) / 24.0, 0.12, 1.0)
		var mine: bool = e.get("who", me) == me
		if not mine:
			near *= 0.7
			if e.what in ["empty", "shell", "no", "hurt", "crate"]:
				continue
		match e.what:
			"shot":
				play("shot", 1.0 if mine else near)
				if e.kills >= 5:  # the weight of a whole rank going down
					play("boom", (0.2 + 0.03 * mini(e.kills as int, 14)) * near, 1.5)
					play("thud", 0.8 * near, 0.6, 0.0)
				get_tree().create_timer(0.27).timeout.connect(play.bind("pump", 0.6))
				if e.kills > 0:
					play("hit", 0.8, 0.8)
			"nail": play("nail", 0.75 if mine else 0.4 * near, 1.0, 0.02)
			"swap": play("pump", 0.4, 1.25)
			"alarm": play("crack", 0.8 * near, 1.5)
			"wired": play("bell", 0.5 * near, 1.7)
			"ring":
				if e.kind == Noises.ALARM:
					play("howl", 1.0 * near)
			"heard":  # a groan goes through the crowd
				if e.count > 5:
					for k in 3:
						play("groan%d" % k, clampf(0.2 + e.count * 0.008, 0.0, 0.75), 1.1)
			"silent": play("down", 0.3 * near, 1.5)
			"empty": play("empty", 0.7)
			"shell": play("pump" if e.full else "shell", 0.45, 1.1)
			"shove": play("shove", 0.8 if mine else 0.6 * near)
			"hit": play("hit", 0.35 * near, 1.2)
			"kill": play("thud", 0.55 * near, 1.0, 0.07)
			"boom": play("boom", 1.2 * near)
			"throw": play("shove", 0.4, 1.6)
			"crack": play("crack", 0.45 * near, 1.0, 0.13)
			"broken": play("crash", 1.0 * near)
			"built":
				play("build", 1.0, 0.75)
				play("thud", 0.8, 0.8, 0.0)
			"braced":  # the last gap is shut: a heavy bar falls into place, and it rings
				play("boom", 0.7, 1.9)
				play("crash", 0.6, 0.6)
				play("clang", 1.2, 0.35, 0.0)
				play("bell", 0.5, 0.55, 0.0)
			"taken": play("build", 0.6, 1.3)
			"no": play("empty", 0.5, 0.7)
			"crate": play("up", 0.35, 2.0)
			"clang": play("clang", 0.35 * near, 1.0, 0.2)
			"power": play("up" if e.on else "down", 1.0)
			"can": play("clang", 0.8 if mine else 0.5 * near, 0.45)
			"poured":
				play("pour", 0.9)
				play("up", 0.5, 1.2)
			"hammer": play("build", 0.7 * near, 0.8)
			"dusk": play("alarm", 0.7)
			"low", "omen": play("sputter", 1.0)
			"strike":
				play("boom", 1.3, 0.55, 0.0)
				play("crash", 0.8, 0.5)
				if e.on:
					play("down", 1.0)
			"dropped": play("clang", 0.9 if mine else 0.4 * near, 0.35)
			"dry":
				play("sputter", 1.0, 0.7)
				play("down", 1.0)
			"night":
				play("bell", 0.6)
				play("siren", 0.75)
			"surge":
				for k in 3:
					play("groan%d" % k, 0.6, 0.75)
			"dawn", "won": play("dawn", 0.8)
			"bus": play("horn", 0.8)
			"plough":
				if e.kills:
					play("crash", 0.8, 0.8, 0.12)
				else:
					play("horn", 1.0, 0.9)
			"hurt": play("hurt", 0.6)
			"fall", "lost", "down": play("down", 0.9, 0.7)
			"died": play("down", 0.7, 0.5)
			"up": play("up", 0.8, 1.3)
			"joined": play("up", 0.8, 1.6)
			"ready": play("bell", 0.35, 1.4)


# --- synthesis ---

func _make(what: String) -> AudioStreamWAV:
	var long: float = {"shot": 1.0, "pump": 0.26, "shell": 0.12, "empty": 0.08, "shove": 0.3, "hit": 0.16, "thud": 0.25, "groan0": 1.1,
		"groan1": 1.3, "groan2": 0.9, "crack": 0.14, "crash": 0.6, "boom": 1.6, "pop": 0.09, "clang": 0.25, "down": 1.3, "up": 0.7, "siren": 3.6,
		"dawn": 2.8, "hurt": 0.22, "bell": 1.4, "build": 0.22, "horn": 1.0, "alarm": 1.6, "sputter": 1.3, "pour": 0.8, "nail": 0.11, "howl": 0.92, "rain": 1.6, "horde": 2.4, "hum": 0.5}[what]
	var RATE := FULL / 2 if what in DULL else FULL
	var n := int(long * RATE)
	var data := PackedByteArray()
	data.resize(n * 2)
	var low := 0.0  # noise with the highs taken off
	var lower := 0.0
	var phase := 0.0
	var second := 0.0
	var base: float = {"groan0": 82.0, "groan1": 66.0, "groan2": 104.0}.get(what, 0.0)
	var notes: Array[float] = [220.0, 277.2, 329.6, 440.0]
	for i in n:
		var t := float(i) / RATE
		var part := t / long
		var white := randf() * 2.0 - 1.0
		var v := 0.0
		match what:
			"shot":
				low += (white - low) * lerpf(0.55, 0.06, minf(1.0, t * 5.0))
				phase += lerpf(150.0, 42.0, minf(1.0, t * 9.0)) / RATE
				v = white * exp(-t * 55.0) * 0.9 + low * exp(-t * 7.0) * 1.5 + sin(phase * TAU) * exp(-t * 11.0) * 1.1
			"boom":
				low += (white - low) * lerpf(0.30, 0.025, minf(1.0, t * 3.0))
				phase += lerpf(95.0, 28.0, minf(1.0, t * 4.0)) / RATE
				v = low * exp(-t * 3.2) * 2.6 + sin(phase * TAU) * exp(-t * 4.0) * 1.1
			"pump":
				low += (white - low) * 0.5
				v = low * (exp(-t * 60.0) + 1.2 * exp(-maxf(0.0, t - 0.13) * 50.0) * float(t > 0.13)) + sin(t * 2600.0) * exp(-fmod(t, 0.13) * 90.0) * 0.25
			"shell", "empty":
				v = sin(t * (5200.0 if what == "shell" else 3400.0)) * exp(-t * 70.0) * 0.5 + white * exp(-t * 130.0) * 0.6
			"nail":  # compressed air, and steel
				low += (white - low) * 0.7
				v = low * exp(-t * 95.0) * 1.5 + sin(t * 1500.0) * exp(-t * 80.0) * 0.8 + white * exp(-maxf(0.0, t - 0.03) * 60.0) * 0.12 * float(t > 0.03)
			"howl":  # a car horn, twice a ring
				var on := float(fmod(t, 0.46) < 0.30)
				second += (on - second) * 0.02
				low += ((signf(sin(t * TAU * 415.0)) + signf(sin(t * TAU * 523.0))) - low) * 0.55
				v = low * second * 0.34
			"shove":
				low += (white - low) * (0.06 + 0.16 * sin(part * PI))
				v = low * sin(part * PI) * 1.7 + sin(t * 420.0 * (1.0 - part * 0.6)) * exp(-t * 16.0) * 0.6
			"hit":
				low += (white - low) * 0.22
				v = low * exp(-t * 26.0) * 2.4 + sin(t * 700.0) * exp(-t * 40.0) * 0.5
			"thud", "hurt":
				low += (white - low) * 0.09
				phase += lerpf(170.0, 60.0, part) / RATE
				v = low * exp(-t * 14.0) * 2.4 + sin(phase * TAU) * exp(-t * 17.0) * 0.8
			"groan0", "groan1", "groan2":
				phase += base * (1.0 + 0.22 * sin(part * 4.0) + 0.03 * sin(t * 31.0)) / RATE
				low += (fmod(phase, 1.0) * 2.0 - 1.0 + white * 0.35 - low) * (0.13 + 0.17 * sin(part * PI))
				v = low * sin(part * PI) * 0.95
			"crack", "build":
				low += (white - low) * 0.35
				v = low * exp(-fmod(t, 0.05) * 90.0) * exp(-t * 9.0) * 1.7 + sin(t * 1100.0) * exp(-t * 60.0) * 0.5
			"crash":
				low += (white - low) * 0.3
				v = low * exp(-fmod(t * (1.0 + part), 0.07) * 38.0) * exp(-t * 4.5) * 1.8
			"pop":
				v = white * exp(-t * 75.0) * 1.1
			"clang":
				v = (sin(t * 2900.0) + sin(t * 4130.0) * 0.7 + sin(t * 6470.0) * 0.4) * exp(-t * 18.0) * 0.35
			"bell":
				v = (sin(t * 3300.0) + sin(t * 5420.0) * 0.5 + sin(t * 8100.0) * 0.25) * exp(-t * 3.4) * 0.4
			"down", "up":
				var rise := part if what == "up" else pow(1.0 - part, 1.6)
				phase += (35.0 + 130.0 * rise) / RATE
				v = (fmod(phase, 1.0) - 0.5) * (1.0 - part) * 0.8 + sin(phase * TAU * 2.0) * (1.0 - part) * 0.3
			"siren":
				var wail := 0.5 - 0.5 * cos(t * TAU / 1.8)
				phase += (250.0 + 270.0 * wail) / RATE
				second += (250.0 + 270.0 * wail) * 1.01 / RATE
				low += (fmod(phase, 1.0) + fmod(second, 1.0) - 1.0 - low) * 0.16
				v = low * minf(1.0, minf(t * 4.0, (long - t) * 1.6)) * 0.7
			"dawn":
				for k in 4:
					var since := t - k * 0.28
					if since > 0.0:
						v += (sin(since * notes[k] * TAU) + 0.35 * sin(since * notes[k] * TAU * 2.0)) * exp(-since * 1.7) * minf(1.0, since * 40.0) * 0.24
			"horn":
				v = (signf(sin(t * TAU * 233.0)) + signf(sin(t * TAU * 294.0))) * 0.16 * float(fmod(t, 0.5) < 0.36)
			"alarm":  # an ugly buzzer: back home
				phase += (392.0 if fmod(t, 0.4) < 0.2 else 311.0) / RATE
				low += ((0.6 if fmod(phase, 1.0) < 0.3 else -0.4) - low) * 0.6
				v = low * minf(1.0, (long - t) * 8.0) * 0.55
			"sputter":  # an engine that coughs
				phase += lerpf(62.0, 30.0, part) / RATE
				var cough := maxf(0.0, sin(t * TAU * lerpf(7.0, 3.0, part))) * (1.0 - part * 0.6)
				low += (white - low) * 0.18
				v = ((fmod(phase, 1.0) - 0.5) * 1.3 + low * 1.2) * cough
			"pour":
				phase += (260.0 + 170.0 * part + 120.0 * sin(t * 53.0) * sin(t * 17.0)) / RATE
				low += (white - low) * 0.12
				v = (sin(phase * TAU) * 0.4 + low * 0.7) * minf(1.0, minf(t * 20.0, (long - t) * 9.0)) * (0.6 + 0.4 * sin(t * 71.0))
			"rain":
				low += (white - low) * 0.42
				lower += (low - lower) * 0.10
				v = (low - lower) * 0.55 + (white * 0.8 if randf() < 0.002 else 0.0)
			"horde":  # many low voices at once; whole cycles, so that it loops
				for k in 5:
					var f := roundf((58.0 + k * 13.7) * long) / long
					v += (fposmod(t * f + 0.12 * sin(t * TAU * (k + 2) / long), 1.0) - 0.5) * (0.55 + 0.45 * sin(t * TAU * (k + 1) / long + k * 2.0))
				low += (v + white * 0.25 - low) * 0.17
				v = low * 0.7
			"hum":
				v = sin(t * TAU * 54.0) * 0.5 + (fposmod(t * 108.0, 1.0) - 0.5) * 0.25 + sin(t * TAU * 162.0) * 0.12
		data.encode_s16(i * 2, int(clampf(v, -1.0, 1.0) * 30000.0))
	var out := AudioStreamWAV.new()
	out.format = AudioStreamWAV.FORMAT_16_BITS
	out.mix_rate = RATE
	out.data = data
	if what in ["rain", "horde", "hum"]:
		out.loop_mode = AudioStreamWAV.LOOP_FORWARD
		out.loop_end = n
	return out
