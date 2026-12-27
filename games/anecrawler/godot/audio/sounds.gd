class_name Sounds
extends Node
# Plays a sound for each event. They are made one per frame, so the start never stalls.

const S := Synth.SINE
const B := Synth.BUZZ
const N := Synth.HISS

# seconds, layers
const RECIPES := {
	"swing": [0.16, [[N, 1500, 5200, 0.55, 1.4, 0.04]]],
	"heavy": [0.27, [[N, 500, 3000, 0.95, 1.5, 0.09], [S, 110, 70, 0.25, 1.0, 0.05]]],
	"hit": [0.16, [[N, 5200, 900, 0.9, 3.0, 0.0], [S, 210, 80, 0.6, 2.0, 0.0]]],
	"heavyhit": [0.32, [[N, 4200, 300, 1.0, 3.0, 0.0], [S, 150, 38, 0.95, 1.6, 0.0]]],
	"kill": [0.5, [[N, 3000, 200, 0.8, 2.4, 0.0], [S, 120, 30, 0.8, 1.5, 0.0], [B, 330, 60, 0.16, 2.0, 0.0]]],
	"hurt": [0.38, [[B, 220, 70, 0.5, 1.6, 0.0], [N, 2600, 300, 0.7, 2.5, 0.0], [S, 90, 40, 0.7, 1.5, 0.0]]],
	"dash": [0.22, [[N, 900, 3600, 0.6, 1.3, 0.05]]],
	"throw": [0.42, [[N, 700, 2600, 0.7, 1.2, 0.08], [S, 260, 520, 0.14, 1.2, 0.05]]],
	"land": [0.75, [[N, 2600, 160, 1.0, 2.0, 0.0], [S, 95, 32, 1.0, 1.4, 0.0]]],
	"take": [0.3, [[S, 420, 840, 0.22, 1.6, 0.01], [N, 1800, 3600, 0.3, 1.8, 0.02]]],
	"lit": [1.3, [[N, 300, 1700, 0.95, 1.6, 0.12], [S, 60, 46, 0.8, 1.2, 0.05], [S, 196, 196, 0.16, 1.2, 0.2], [S, 294, 294, 0.13, 1.2, 0.3]]],
	"door": [0.8, [[N, 420, 160, 1.0, 0.9, 0.05], [B, 52, 38, 0.4, 0.8, 0.05]]],
	"relic": [0.95, [[S, 392, 392, 0.2, 1.5, 0.01], [S, 588, 588, 0.17, 1.3, 0.12], [S, 784, 786, 0.13, 1.2, 0.24]]],
	"warn": [0.32, [[B, 150, 250, 0.3, 0.8, 0.06], [N, 900, 2400, 0.35, 1.0, 0.1]]],
	"hiss": [0.45, [[N, 5200, 8600, 0.55, 0.9, 0.2], [S, 820, 1180, 0.08, 1.0, 0.1]]],
	"grind": [0.7, [[N, 260, 420, 1.0, 0.7, 0.1], [B, 44, 60, 0.45, 0.8, 0.1]]],
	"slam": [0.6, [[N, 1500, 90, 1.0, 2.2, 0.0], [S, 78, 26, 1.0, 1.2, 0.0]]],
	"clang": [0.3, [[S, 1240, 1190, 0.24, 2.4, 0.0], [S, 1873, 1840, 0.16, 3.0, 0.0], [N, 6000, 3000, 0.3, 5.0, 0.0]]],
	"roar": [1.1, [[B, 95, 48, 0.55, 0.9, 0.12], [N, 700, 260, 1.0, 1.0, 0.15], [S, 62, 40, 0.5, 0.8, 0.1]]],
	"out": [0.9, [[N, 3800, 500, 0.6, 1.3, 0.02], [S, 240, 70, 0.2, 1.0, 0.02]]],
	"bell": [2.2, [[S, 147, 146, 0.42, 1.6, 0.0], [S, 311, 309, 0.24, 2.0, 0.0], [S, 466, 464, 0.12, 2.6, 0.0], [N, 2400, 300, 0.4, 7.0, 0.0]]],
	"hush": [1.0, [[N, 7600, 2600, 0.9, 1.1, 0.01], [N, 700, 200, 0.6, 2.0, 0.0]]],
	"breath": [1.7, [[N, 260, 2100, 0.8, 0.2, 1.4], [S, 70, 190, 0.18, 0.3, 1.2]]],
	"gust": [1.6, [[N, 2400, 420, 1.0, 0.7, 0.1], [S, 88, 56, 0.35, 0.8, 0.1]]],
	"whoosh": [1.5, [[N, 500, 3400, 0.9, 1.0, 0.25], [S, 70, 120, 0.4, 1.0, 0.1], [N, 6500, 5200, 0.25, 0.8, 0.2]]],
	"chime": [0.9, [[S, 523, 523, 0.24, 1.9, 0.0], [S, 1047, 1046, 0.10, 2.6, 0.0], [N, 3000, 900, 0.3, 5.0, 0.0]]],
	"catch": [0.7, [[N, 2200, 260, 0.9, 1.9, 0.0], [S, 130, 48, 0.8, 1.6, 0.0], [S, 660, 990, 0.20, 1.5, 0.01], [S, 990, 1485, 0.10, 1.8, 0.03]]],
	"beckon": [0.42, [[S, 494, 740, 0.30, 1.3, 0.02], [S, 988, 1480, 0.08, 1.6, 0.02], [B, 247, 370, 0.06, 1.2, 0.03]]],
	"frost": [1.1, [[N, 9000, 1500, 0.9, 4.5, 0.0], [S, 1760, 1720, 0.22, 3.2, 0.0], [S, 2637, 2590, 0.14, 3.8, 0.0], [S, 98, 49, 0.6, 1.2, 0.05]]],
	"saved": [2.3, [[N, 400, 3600, 0.9, 1.7, 0.10], [S, 65, 65, 0.8, 1.3, 0.02], [S, 262, 262, 0.22, 1.1, 0.02], [S, 392, 392, 0.20, 1.1, 0.12], [S, 523, 523, 0.18, 1.0, 0.24], [S, 784, 784, 0.13, 0.9, 0.38]]],
	"caw": [0.5, [[B, 760, 430, 0.42, 1.1, 0.03], [B, 1130, 690, 0.20, 1.4, 0.02], [N, 2600, 1300, 0.5, 1.6, 0.02]]],
	"wings": [0.6, [[N, 500, 1500, 0.9, 1.0, 0.12], [N, 2600, 700, 0.35, 2.0, 0.02], [S, 92, 60, 0.3, 1.4, 0.05]]],
	"steal": [0.85, [[N, 4200, 380, 0.9, 1.9, 0.0], [S, 1318, 1980, 0.16, 2.2, 0.0], [B, 880, 330, 0.30, 1.2, 0.04], [S, 100, 42, 0.7, 1.4, 0.0]]],
	"set": [0.4, [[S, 175, 120, 0.5, 2.0, 0.0], [N, 1100, 300, 0.4, 2.6, 0.0], [S, 392, 392, 0.12, 1.4, 0.06]]],
	# the light comes back: air that is drawn in and thrown out, and a warm fifth over it
	"opens": [0.95, [[N, 220, 3400, 1.0, 1.7, 0.08], [S, 58, 104, 0.95, 1.5, 0.03], [S, 294, 440, 0.18, 1.5, 0.05], [S, 587, 880, 0.10, 1.7, 0.08]]],
	# hot iron goes grey: a hiss that ends in a tick
	"tick": [0.42, [[N, 8200, 3600, 0.45, 1.5, 0.02], [S, 2350, 1900, 0.20, 6.0, 0.0], [S, 1480, 1400, 0.12, 5.0, 0.16]]],
	# a warm chord that climbs
	"spark": [1.5, [[S, 262, 262, 0.22, 1.5, 0.02], [S, 330, 330, 0.19, 1.4, 0.14], [S, 392, 392, 0.17, 1.3, 0.28], [S, 523, 527, 0.18, 1.2, 0.42], [S, 1047, 1050, 0.05, 1.4, 0.44], [N, 500, 2600, 0.35, 1.6, 0.3]]],
	"long": [1.3, [[S, 659, 659, 0.15, 1.4, 0.02], [S, 988, 988, 0.11, 1.3, 0.16], [S, 1319, 1319, 0.05, 1.4, 0.3]]],
	# stone turning over in stone, with a note that asks for haste
	"turning": [1.5, [[N, 240, 520, 1.0, 0.5, 0.15], [B, 46, 70, 0.42, 0.6, 0.15], [S, 392, 392, 0.17, 2.6, 0.02], [S, 494, 494, 0.16, 1.7, 0.5], [S, 587, 587, 0.17, 1.0, 1.0]]],
	"turned": [1.0, [[N, 1700, 120, 1.0, 2.4, 0.0], [S, 82, 34, 0.9, 1.4, 0.0], [S, 784, 784, 0.2, 1.5, 0.01], [S, 1175, 1175, 0.09, 1.8, 0.02]]],
	# a long way down
	"plunge": [1.4, [[N, 2600, 180, 0.7, 1.6, 0.0], [B, 520, 70, 0.22, 1.1, 0.04], [S, 640, 60, 0.26, 1.2, 0.05], [S, 58, 30, 0.8, 0.7, 1.0]]],
	# one plate gives the low half of a chord, the other the high one, and both together all of it
	"warmed": [1.2, [[S, 196, 196, 0.30, 1.3, 0.02], [S, 294, 294, 0.20, 1.4, 0.06], [N, 400, 1500, 0.4, 1.6, 0.08]]],
	"watched": [1.2, [[S, 392, 392, 0.22, 1.3, 0.02], [S, 587, 587, 0.16, 1.5, 0.08], [S, 1175, 1175, 0.04, 1.6, 0.1]]],
	"amiss": [0.4, [[S, 156, 98, 0.6, 2.0, 0.0], [B, 104, 70, 0.16, 2.2, 0.0], [N, 700, 200, 0.4, 2.6, 0.0]]],
	"rift": [2.4, [[S, 392, 392, 0.17, 1.0, 0.2], [S, 587, 587, 0.14, 1.0, 0.45], [S, 784, 784, 0.10, 1.0, 0.7], [S, 55, 82, 0.8, 0.9, 0.3], [N, 180, 900, 0.8, 0.9, 0.5], [S, 196, 196, 0.13, 1.0, 0.4], [S, 294, 294, 0.11, 1.0, 0.7]]],
	# two eyes open: a breath drawn in, and a thin note over it
	"eyes": [0.95, [[N, 700, 2300, 0.45, 0.8, 0.35], [S, 466, 494, 0.10, 1.3, 0.12], [S, 699, 698, 0.06, 1.6, 0.2], [S, 58, 52, 0.55, 1.2, 0.05]]],
	# an iron gate that falls into stone
	"gate": [1.1, [[N, 1900, 90, 1.0, 2.0, 0.0], [S, 74, 27, 1.0, 1.1, 0.0], [B, 311, 302, 0.16, 2.6, 0.0], [B, 467, 455, 0.10, 3.2, 0.0]]],
	# a crack that runs through ice as it closes
	"ice": [0.8, [[N, 8800, 3000, 0.6, 5.0, 0.0], [S, 1568, 1540, 0.16, 2.6, 0.0], [S, 2349, 2310, 0.10, 3.0, 0.04], [N, 5200, 7400, 0.3, 2.4, 0.1]]],
	"shatter": [0.75, [[N, 7600, 1800, 0.9, 4.0, 0.0], [S, 2093, 1500, 0.16, 3.4, 0.0], [S, 3136, 2500, 0.10, 3.8, 0.05], [S, 2637, 1900, 0.08, 3.2, 0.11], [S, 140, 40, 0.8, 1.7, 0.0]]],
	"leap": [0.4, [[N, 9000, 1200, 0.8, 4.0, 0.0], [B, 1400, 90, 0.26, 2.4, 0.0], [S, 180, 50, 0.6, 2.0, 0.0]]],
	# a deep breath in, a stillness, and a chord that opens
	"feeding": [2.4, [[N, 240, 2600, 0.7, 2.6, 0.45], [S, 55, 55, 0.7, 1.1, 0.05], [S, 220, 220, 0.18, 1.1, 0.5], [S, 330, 330, 0.16, 1.0, 0.58], [S, 494, 494, 0.13, 1.0, 0.66], [S, 740, 740, 0.09, 0.9, 0.78]]],
	"gone": [1.8, [[S, 110, 55, 0.6, 0.9, 0.05], [S, 131, 62, 0.4, 0.9, 0.05], [N, 300, 90, 0.8, 1.0, 0.1]]],
}

# event -> [sound, loudness in dB]. All recipes are made equally loud first (_level), so these can be compared: small things
# that happen often lie under -10, a thing to react to round -5, the burst highest.
const FOR := {
	"dash": ["dash", -12], "throw": ["throw", -7], "thud": ["hit", -14],
	"lit": ["lit", -3], "relight": ["lit", -6], "door": ["door", -6], "relic": ["relic", -5], "edge": ["lit", -10], "orbit": ["take", -12], "recall": ["throw", -10],
	"clang": ["clang", -10], "smoke": ["dash", -16], "slam": ["slam", 0], "crash": ["slam", 0], "claw": ["swing", -9], "lunge": ["heavy", -7],
	"sweep": ["heavy", -4], "charge": ["roar", -5], "ring": ["out", -3], "call": ["roar", -5], "break": ["kill", -3], "drink": ["roar", -5],
	"petrify": ["grind", -8], "unstone": ["grind", -7], "crumble": ["slam", -6], "hurt": ["hurt", -2], "down": ["gone", -3], "stand": ["lit", -4],
	"out": ["out", -3], "dead": ["gone", -2], "won": ["relic", -3], "stairs": ["door", -4], "kill": ["kill", -5], "spit": ["take", -14], "far": ["clang", -18],
	"hiss": ["hush", -4], "breath": ["breath", -6], "gust": ["gust", -4], "ignite": ["whoosh", -5], "snatch": ["roar", -3], "rise": ["hiss", -12],
	"vigil": ["lit", -6], "snuffed": ["out", -10], "chill": ["gust", -8], "mend": ["door", -4], "swap": ["throw", -7], "putt": ["heavyhit", -4], "oath": ["lit", -3],
	"heart": ["relic", -4], "oil": ["lit", -5], "prowl": ["dash", -10], "bank": ["take", -15],
	"shroud": ["heavyhit", -8], "gift": ["take", -14], "beckon": ["beckon", -6], "frost": ["frost", -1], "saved": ["saved", -2], "lifted": ["relic", -6], "turn": ["warn", -12], "kindle": ["throw", -12],
	"ice": ["ice", -4], "frozen": ["ice", -13], "thaw": ["shatter", -17], "shatter": ["shatter", 0], "arc": ["leap", -11], "jolt": ["leap", -10], "rope": ["leap", -5],
	"fed": ["feeding", 0], "dish": ["set", -9], "dust": ["out", -13], "pool": ["whoosh", -6], "fence": ["whoosh", -6],
	"plunge": ["plunge", -3], "hop": ["hush", -9], "rift": ["rift", -2], "warmed": ["warmed", -6], "watched": ["watched", -6], "amiss": ["amiss", -5], "woken": ["roar", -5], "hushed": ["dash", -14], "turning": ["turning", -3], "turned": ["turned", -3],
	"shut": ["gate", 1],
	"cry": ["caw", -5], "dive": ["wings", -6], "steal": ["steal", -2], "fall": ["clang", -8], "lay": ["set", -8], "flee": ["wings", -9],
	"comes": ["warn", -13], "held": ["hit", -6], "spark": ["spark", -4], "opens": ["opens", 1], "cooled": ["tick", -8], "stir": ["grind", -3], "jump": ["dash", -10], "called": ["throw", -7], "yearn": ["long", -6], "glad": ["relic", -6],
}

# how loud a recipe is at 0 dB, and the highest it may reach
const LOUD := -21.0
const PEAK := -8.0

var _made := {}
# what each one needs to be as loud as the others
var _level := {}
# when each one last began, and how many began just now
var _began := {}
var _crowd := 0.0
var _crowd_at := 0
var _todo: Array = RECIPES.keys()
var _voices: Array[AudioStreamPlayer] = []
var _turn := 0
var _fire := AudioStreamPlayer.new()
var _drone := AudioStreamPlayer.new()


func _ready() -> void:
	for i in 14:
		var voice := AudioStreamPlayer.new()
		add_child(voice)
		_voices.append(voice)
	add_child(_fire)
	add_child(_drone)
	_fire.volume_db = -60.0
	_drone.volume_db = -17.0


func _process(_dt: float) -> void:
	if not _todo.is_empty():
		var name: String = _todo.pop_front()
		ready_one(name)
	elif _fire.stream == null:
		_fire.stream = Synth.crackle()
	elif _drone.stream == null:
		# whole waves in 4 seconds, so that the loop has no seam
		_drone.stream = Synth.make(4.0, [[S, 41.25, 41.25, 0.4, 0, 0], [S, 41.75, 41.75, 0.35, 0, 0], [S, 62.0, 62.0, 0.2, 0, 0], [S, 82.75, 82.75, 0.1, 0, 0]], 8000, true)


func ready_one(name: String) -> void:
	_made[name] = Synth.make(RECIPES[name][0], RECIPES[name][1])
	var heard := Synth.loudness(_made[name])
	_level[name] = minf(LOUD - heard.x, PEAK - heard.y)


func now() -> int:
	return Time.get_ticks_msec()


# Many at once must not add up to a bang: the same sound twice in a moment is heard once, and each other one takes a little
# from the next. (A limiter would do this, but bus effects do nothing in the browser.)
func room_for(name: String) -> float:
	var t := now()
	if t - _began.get(name, -1000) < 45:
		return -INF
	_began[name] = t
	_crowd = maxf(0.0, _crowd - (t - _crowd_at) * 0.012)
	_crowd_at = t
	_crowd += 1.0
	return -minf(9.0, 2.0 * (_crowd - 1.0))


func play(name: String, db := 0.0, pitch := 1.0) -> void:
	if not _made.has(name) or db < -34.0:
		return
	var less := room_for(name)
	if less == -INF:
		return
	_turn = (_turn + 1) % _voices.size()
	var voice := _voices[_turn]
	voice.stream = _made[name]
	voice.volume_db = db + _level[name] + less
	voice.pitch_scale = pitch * randf_range(0.93, 1.07)
	voice.play()


func hear(e: Dictionary, from: Vector2) -> void:
	var gap := from.distance_to(Vector2(e.x, e.y))
	var far := -clampf((gap - 250.0) / 45.0, 0.0, 30.0)
	match e.name:
		"swing":
			play("swing" if e.kind == 1 else "heavy", far - (14.0 if e.kind == 1 else 9.0), 0.82 if e.kind == 3 else 1.0)
		"hit":
			play("heavyhit" if e.heavy else "hit", far - (5.0 if e.heavy else 9.0), 0.7 if e.kind == "drinker" else 1.0)
		"telegraph":
			play("hiss" if e.kind in ["shade", "snuffer"] else "warn", far - 7.0, 0.6 if e.kind in ["drinker", "warden"] else 1.0)
		"take":
			play("catch" if e.get("ripe", false) else "take", far - (5.0 if e.get("ripe", false) else 12.0))
		"candle":
			# one step higher for each that burns
			play("chime", far - 5.0, [1.0, 1.125, 1.335, 1.5, 2.0][clampi(int(e.n), 1, 5) - 1])
		"ring":
			play("bell" if e.get("wide", 0.0) > 0.0 else "out", far - 3.0, 1.0)
		"burst":
			# a puff, or a blow
			var power := clampf((e.r - 44.0) / 94.0, 0.0, 1.0)
			play("land", far + 2.0 - 8.0 * (1.0 - power), 1.35 - 0.4 * power)
		"kill" when e.kind == "warden":
			# stone comes down, and something in it rings
			play("slam", far + 2.0, 0.7)
			play("shatter", far - 4.0, 0.6)
			play("grind", far - 4.0, 0.8)
		"leap":
			# each one higher than the last
			play("leap", far - 3.0, 0.85 + 0.12 * minf(float(e.n), 8.0))
		"wake":
			if e.kind == "daw":
				play("caw", far - 12.0, 1.35)
			else:
				play("roar" if e.kind == "drinker" else "eyes", far - (3.0 if e.kind == "drinker" else 8.0))
		_:
			if FOR.has(e.name):
				play(FOR[e.name][0], FOR[e.name][1] + far)


# The fire is as loud as it is big and near.
func tend(world: World, from: Vector2) -> void:
	# only once the game runs: a browser lets nothing sound before the first click
	if _drone.stream != null and not _drone.playing:
		_drone.play()
		_fire.play()
	var loud := -60.0
	if world.flame.burning:
		loud = -22.0 + 8.0 * world.flame.fuel / Flame.FULL - from.distance_to(world.flame.pos) / 50.0
	_fire.volume_db = lerpf(_fire.volume_db, loud, 0.1)
