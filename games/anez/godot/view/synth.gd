class_name Synth
extends RefCounted
## Makes every sound out of noise and sines. What plays when, and how loud, is in sound.gd.

const FULL := 22050
const DULL: Array[String] = ["groan0", "groan1", "groan2", "siren", "dawn", "horde", "hum", "horn", "down", "up", "alarm", "sputter", "howl", "spill", "whoosh", "live", "fire", "water", "hydrant"]  # half the rate is enough
const LOOPS: Array[String] = ["rain", "horde", "hum", "fire", "fuse", "water", "live"]
const SLICE := 0.05
const LONG: Dictionary = {"shot": 1.0, "pump": 0.26, "shell": 0.12, "empty": 0.08, "shove": 0.3, "hit": 0.16, "thud": 0.25, "groan0": 1.1,
	"groan1": 1.3, "groan2": 0.9, "crack": 0.14, "crash": 0.6, "boom": 1.6, "pop": 0.09, "clang": 0.25, "down": 1.3, "up": 0.7, "siren": 3.6,
	"dawn": 2.8, "hurt": 0.22, "bell": 1.4, "build": 0.22, "horn": 1.0, "alarm": 1.6, "sputter": 1.3, "pour": 0.8, "nail": 0.11, "howl": 0.92, "rain": 1.6, "horde": 2.4, "hum": 0.5,
	"spill": 0.4, "whoosh": 1.2, "fire": 2.2, "fuse": 0.9, "hydrant": 1.5, "water": 1.7, "lamp": 1.2, "shock": 0.32, "live": 1.0, "steam": 0.8}  # seconds


## The sound, and how loud it is in each SLICE of it, from 0 to 1.
static func make(what: String) -> Array:
	var rate := FULL / 2 if what in DULL else FULL
	var n := int(LONG[what] * rate)
	var seam := int(0.12 * rate) if what in LOOPS else 0  # a loop runs on a little, and its end is faded into its start
	var data := PackedByteArray()
	data.resize(n * 2)
	var tail := PackedFloat32Array()
	tail.resize(seam)
	var shape := PackedFloat32Array()
	shape.resize(int(LONG[what] / SLICE) + 2)
	var long: float = LONG[what]
	var low := 0.0  # noise with the highs taken off
	var lower := 0.0
	var phase := 0.0
	var second := 0.0
	var base: float = {"groan0": 82.0, "groan1": 66.0, "groan2": 104.0}.get(what, 0.0)
	var notes: Array[float] = [220.0, 277.2, 329.6, 440.0]
	for i in range(-seam, n):
		var t := float(i if i >= 0 else i + n) / rate
		var part := t / long
		var white := randf() * 2.0 - 1.0
		var v := 0.0
		match what:
			"shot":
				low += (white - low) * lerpf(0.55, 0.06, minf(1.0, t * 5.0))
				phase += lerpf(150.0, 42.0, minf(1.0, t * 9.0)) / rate
				v = white * exp(-t * 55.0) * 0.9 + low * exp(-t * 7.0) * 1.5 + sin(phase * TAU) * exp(-t * 11.0) * 1.1
			"boom":
				low += (white - low) * lerpf(0.30, 0.025, minf(1.0, t * 3.0))
				phase += lerpf(95.0, 28.0, minf(1.0, t * 4.0)) / rate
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
				phase += lerpf(170.0, 60.0, part) / rate
				v = low * exp(-t * 14.0) * 2.4 + sin(phase * TAU) * exp(-t * 17.0) * 0.8
			"groan0", "groan1", "groan2":
				phase += base * (1.0 + 0.22 * sin(part * 4.0) + 0.03 * sin(t * 31.0)) / rate
				low += (fmod(phase, 1.0) * 2.0 - 1.0 + white * 0.35 - low) * (0.13 + 0.17 * sin(part * PI))
				v = low * sin(part * PI) * 0.95
			"crack", "build":
				low += (white - low) * 0.35
				v = low * exp(-fmod(t, 0.05) * 90.0) * exp(-t * 9.0) * 1.7 + sin(t * 1100.0) * exp(-t * 60.0) * 0.5
			"crash":
				low += (white - low) * 0.3
				v = low * exp(-fmod(t * (1.0 + part), 0.07) * 38.0) * exp(-t * 4.5) * 1.8
			"pop":
				low += (white - low) * 0.5
				v = low * exp(-t * 70.0) * 1.9
			"clang":
				v = (sin(t * 2900.0) + sin(t * 4130.0) * 0.7 + sin(t * 6470.0) * 0.4) * exp(-t * 18.0) * 0.35
			"bell":
				v = (sin(t * 3300.0) + sin(t * 5420.0) * 0.5 + sin(t * 8100.0) * 0.25) * exp(-t * 3.4) * 0.4
			"down", "up":
				var rise := part if what == "up" else pow(1.0 - part, 1.6)
				phase += (35.0 + 130.0 * rise) / rate
				v = (fmod(phase, 1.0) - 0.5) * (1.0 - part) * 0.8 + sin(phase * TAU * 2.0) * (1.0 - part) * 0.3
			"siren":
				var wail := 0.5 - 0.5 * cos(t * TAU / 1.8)
				phase += (250.0 + 270.0 * wail) / rate
				second += (250.0 + 270.0 * wail) * 1.01 / rate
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
				phase += (392.0 if fmod(t, 0.4) < 0.2 else 311.0) / rate
				low += ((0.6 if fmod(phase, 1.0) < 0.3 else -0.4) - low) * 0.6
				v = low * minf(1.0, (long - t) * 8.0) * 0.55
			"sputter":  # an engine that coughs
				phase += lerpf(62.0, 30.0, part) / rate
				var cough := maxf(0.0, sin(t * TAU * lerpf(7.0, 3.0, part))) * (1.0 - part * 0.6)
				low += (white - low) * 0.18
				v = ((fmod(phase, 1.0) - 0.5) * 1.3 + low * 1.2) * cough
			"pour":
				phase += (260.0 + 170.0 * part + 120.0 * sin(t * 53.0) * sin(t * 17.0)) / rate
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
			"spill":  # out of the neck of a can: two glugs, and it splashes
				phase += (190.0 + 330.0 * fmod(t, 0.2) / 0.2) / rate
				low += (white - low) * 0.10
				v = sin(phase * TAU) * pow(sin(PI * fmod(t, 0.2) / 0.2), 2.0) * 0.45 + low * sin(part * PI) * 0.9
			"whoosh":  # a trail catches: air is drawn in, and then it stands in flames
				low += (white - low) * (0.02 + 0.20 * pow(sin(pow(part, 0.55) * PI), 2.0))
				phase += lerpf(48.0, 84.0, part) / rate
				v = (low * 2.1 + sin(phase * TAU) * 0.35) * minf(1.0, t * 7.0) * pow(1.0 - part, 1.3) * 1.5
			"fire":
				low += (white - low) * 0.06
				lower += (white - lower) * 0.55
				second = randf() if randf() < 14.0 / rate else second * 0.991
				v = low * (1.5 + 0.5 * sin(t * TAU * 3.0 / long)) + lower * second * second * 0.75
			"fuse":  # the front of it, running: a hiss that flutters
				low += (white - low) * 0.38
				lower += (low - lower) * 0.06
				second += ((1.0 if randf() < 0.5 else 0.25) - second) * 0.02
				v = (low - lower) * second * 1.1
			"hydrant":  # the cap flies off, then the whole main behind it
				low += (white - low) * (0.20 + 0.36 * minf(1.0, t * 5.0))
				lower += (low - lower) * 0.06
				v = (low - lower) * minf(1.0, t * 9.0) * pow(1.0 - part, 0.8) * 1.25 + (sin(t * 2300.0) + sin(t * 3610.0) * 0.6) * exp(-t * 13.0) * 0.28
			"water":
				low += (white - low) * (0.36 + 0.08 * sin(t * TAU * 4.0 / long))
				lower += (low - lower) * 0.09
				v = (low - lower) * (0.75 + 0.25 * sin(t * TAU * 6.0 / long))
			"lamp":  # iron gives way, then it lies there and the glass is gone
				var fell := t - 0.5
				if fell < 0.0:
					phase += (74.0 - 60.0 * t + 9.0 * sin(t * 40.0)) / rate
					low += ((fmod(phase, 1.0) - 0.5) + white * 0.12 - low) * 0.22
					v = low * minf(1.0, t * 12.0) * (0.5 + t)
				else:
					low += (white - low) * 0.25
					v = low * exp(-fell * 16.0) * 1.7 + (sin(fell * 2570.0) + sin(fell * 4310.0) * 0.6 + sin(fell * 6900.0) * 0.35) * exp(-fell * 7.0) * 0.32
					v += white * exp(-fmod(fell, 0.057) * 210.0) * exp(-fell * 9.0) * 0.35
			"shock":  # it jumps over, a hundred times a second
				low += (white - low) * 0.5
				v = low * pow(absf(sin(t * TAU * 50.0)), 6.0) * (0.4 + 0.9 * float(sin(t * 87.0) + sin(t * 149.0) > 0.1)) * exp(-t * 6.0) * 1.3 + sin(t * TAU * 100.0) * exp(-t * 9.0) * 0.35
			"live":  # the hum of the mains, and it crackles
				low += (white - low) * 0.45
				second = randf() if randf() < 9.0 / rate else second * 0.994
				v = clampf(sin(t * TAU * 50.0) * 1.4 + sin(t * TAU * 150.0) * 0.6, -0.75, 0.75) * 0.5 + sin(t * TAU * 100.0) * 0.28 + sin(t * TAU * 300.0) * 0.10
				v += low * second * second * pow(absf(sin(t * TAU * 50.0)), 3.0) * 1.1
			"steam":
				low += (white - low) * 0.42
				lower += (low - lower) * 0.12
				v = (low - lower) * minf(1.0, t * 30.0) * pow(1.0 - part, 2.2) * 1.3
		v = clampf(v, -1.0, 1.0)
		if i < 0:
			tail[i + seam] = v
			continue
		if i >= n - seam:
			var on := float(i - n + seam) / seam
			v = v * sqrt(1.0 - on) + tail[i - n + seam] * sqrt(on) if not what in ["horde", "hum", "live"] else lerpf(v, tail[i - n + seam], on)
		var k := int(t / SLICE)
		shape[k] = maxf(shape[k], absf(v))
		data.encode_s16(i * 2, int(v * 30000.0))
	var out := AudioStreamWAV.new()
	out.format = AudioStreamWAV.FORMAT_16_BITS
	out.mix_rate = rate
	out.data = data
	if seam:
		out.loop_mode = AudioStreamWAV.LOOP_FORWARD
		out.loop_end = n
	return [out, shape]
