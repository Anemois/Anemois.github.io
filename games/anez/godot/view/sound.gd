class_name Sound
extends Node
## What is heard when, and how loud. The sounds are made in code (synth.gd) at the start: one per frame behind the
## title, so the page doesn't stall.
##
## The web plays samples, and there a limiter does nothing. So the mix is kept in hand here: every sound has its level
## in MIX, only so many of a kind play at once, a bang pushes the rest down, and nobody gets more than the ROOM left.

## How far each is taken down, in dB, so that a shot and a blast stand out and the rest lies below them.
const MIX := {"shot": -6.5, "nail": -9.0, "pump": -9.0, "shell": -8.0, "empty": -7.0, "shove": -11.0, "hit": -10.0, "thud": -11.0, "pop": -13.0,
	"groan0": -13.0, "groan1": -13.0, "groan2": -13.5, "crack": -8.0, "crash": -7.0, "boom": -6.0, "clang": -8.0, "down": -6.0, "up": -5.0,
	"siren": -7.0, "dawn": -6.0, "hurt": -7.0, "bell": -10.0, "build": -6.0, "horn": -5.0, "alarm": -6.0, "sputter": -8.0, "pour": -9.0, "howl": -15.0,
	"rain": -9.0, "horde": -10.0, "hum": -8.0,
	"spill": -12.0, "whoosh": -7.0, "fire": -11.0, "fuse": -10.0, "hydrant": -10.5, "water": -20.0, "lamp": -7.0, "shock": -13.0, "live": -17.0, "steam": -11.0}
const FRONT: Array[String] = ["shot", "boom"]  # these push the others down for a moment
const DUCKS := 0.5  # so much
const DUCK_TIME := 0.3  # and for about so many seconds
const MOST := {"groan": 3, "thud": 3, "pop": 3, "shot": 3, "clang": 2, "crack": 2, "hit": 2, "boom": 2, "crash": 2, "shock": 2, "spill": 2, "pump": 2}  # of a kind at once, otherwise 1
const ROOM := 0.9  # the highest all of them together may reach at 100

var muted := false
var _asked := false  # somebody has clicked, so the loops may begin
var ready_ := false
var _made: Dictionary = {}
var _shape: Dictionary = {}  # how loud each is in every Synth.SLICE of it
var _players: Array[AudioStreamPlayer] = []
var _what: Array[String] = []  # which sound each of them plays,
var _from: Array[float] = []  # since when,
var _gain: Array[float] = []  # how loud,
var _first: Array[float] = []  # how loud before a bang came,
var _until: Array[float] = []  # and until when
var _loops: Dictionary = {}
var _beds := {}  # loop -> how loud it is
var _todo: Array = Synth.LONG.keys()
var _last: Dictionary = {}
var _bang := -9.0  # when the last of the FRONT began
var _was := PackedFloat32Array()  # the fire in the street a moment ago
var _look := 0.0
var _street := {"fire": 0.0, "fuse": 0.0, "water": 0.0, "live": 0.0}  # how loud each should be,
var _is := {}  # and how loud it is
var _run := 0.0  # seconds the fire has been running along


func _init() -> void:
	for i in 20:
		var p := AudioStreamPlayer.new()
		_players.append(p)
		_what.append("")
		_from.append(0.0)
		_gain.append(0.0)
		_first.append(0.0)
		_until.append(0.0)
		add_child(p)


## Makes the next sound. True when all are there.
func prepare() -> bool:
	if _todo.is_empty():
		return true
	var what: String = _todo.pop_front()
	var made := Synth.make(what)
	_made[what] = made[0]
	_shape[what] = made[1]
	if _todo.is_empty():
		ready_ = true
		for l in Synth.LOOPS:
			var p := AudioStreamPlayer.new()
			p.stream = _made[l]
			p.volume_db = -80.0
			add_child(p)
			_loops[l] = p
		if _asked:
			start_loops()
	return ready_


func start_loops() -> void:
	_asked = true
	for l: String in _loops:
		if not _loops[l].playing:
			_loops[l].play()


static func _now() -> float:
	return Time.get_ticks_msec() * 0.001


static func _kind(what: String) -> String:
	return "groan" if what.begins_with("groan") else what


## 1 right after a bang, then quickly back to 0.
func _ducked() -> float:
	return exp(-(_now() - _bang) / DUCK_TIME)


func loop(what: String, loud: float, pitch := 1.0) -> void:
	if not _loops.has(what):
		return
	var gain := loud * db_to_linear(MIX[what] as float)
	_beds[what] = gain * 0.7  # most of the time it is well below its peak
	gain *= 1.0 - DUCKS * _ducked()
	_loops[what].volume_db = linear_to_db(maxf(gain, 0.0001))
	_loops[what].pitch_scale = pitch


## On the title nothing goes on in the street.
func hush() -> void:
	for l: String in _loops:
		loop(l, 0.0)


## How high the sounds that play now reach together. They hardly ever peak at the same moment.
func _full(now: float) -> float:
	var sum := 0.0
	for l: String in _beds:
		sum += _beds[l] * (1.0 - DUCKS * _ducked())
	for i in _players.size():
		if _until[i] > now:
			var shape: PackedFloat32Array = _shape[_what[i]]
			sum += _gain[i] * shape[mini(int((now - _from[i]) / Synth.SLICE), shape.size() - 1)]
	return sum * 0.7


## A player for one more of that kind, or -1 when there are enough of them. A bang takes the place of the oldest.
func _free(what: String, now: float) -> int:
	var kind := _kind(what)
	var same := 0
	var oldest := -1
	var free := -1
	for i in _players.size():
		if _until[i] <= now:
			free = i
		elif _kind(_what[i]) == kind:
			same += 1
			if oldest < 0 or _from[i] < _from[oldest]:
				oldest = i
	if same < MOST.get(kind, 1):
		return free
	return oldest if what in FRONT or now - _from[oldest] > 0.25 and not kind == "groan" else -1


## gap: the least time between two of the same kind, so forty hits don't become noise.
func play(what: String, loud := 1.0, pitch := 1.0, gap := 0.04) -> void:
	if muted or not _made.has(what) or loud < 0.02:
		return
	var now := _now()
	if now - float(_last.get(what, -9.0)) < gap:
		return
	var i := _free(what, now)
	if i < 0:
		return
	_last[what] = now
	var gain := loud * db_to_linear(MIX[what] as float)
	if what in FRONT and gain > 0.2:
		_bang = now
		for k in _players.size():
			if _until[k] > now and k != i and not _what[k] in FRONT:
				_gain[k] = _first[k] * DUCKS
				_players[k].volume_db = linear_to_db(_gain[k])
	else:
		gain *= 1.0 - DUCKS * _ducked()
	var room := ROOM - _full(now)
	if room < gain * 0.2 and not what in FRONT:
		return  # nobody would hear it
	gain = clampf(room, gain * 0.5, gain) if what in FRONT else minf(room, gain)
	var p := _players[i]
	p.stream = _made[what]
	p.volume_db = linear_to_db(gain)
	p.pitch_scale = pitch * randf_range(0.93, 1.07)
	if p.is_inside_tree():  # not in the tests
		p.play()
	_what[i] = what
	_from[i] = now
	_gain[i] = gain
	_first[i] = gain
	_until[i] = now + (Synth.LONG[what] as float) / p.pitch_scale


## The slider, see Volume. Every sound plays on this one bus, so nothing gets past it.
func level(value: int) -> void:
	muted = value <= 0
	AudioServer.set_bus_mute(0, muted)
	AudioServer.set_bus_volume_db(0, Volume.db(value))


## What lies in the street, as somebody there hears it: how much burns, whether the fire is running along a trail, cars
## about to go up, water, and the current in it.
func street(dt: float, ground: Ground, ear: Vector2, quiet: float) -> void:
	_look -= dt
	if _look < 0.0:
		_look = 0.1
		_listen(ground, ear)
	var hiss := 0.0  # a car that burns gets higher and louder until it goes up
	for car: int in ground.hot:
		hiss = maxf(hiss, (1.0 - 0.8 * ground.hot[car] / Ground.CAR_FUSE) * near(ear, Noises.car_middle(car)))
	_run = _run + dt if _street.fuse > 0.05 else 0.0
	for l: String in _street:
		var goal: float = maxf(_street.fuse, hiss) if l == "fuse" else _street[l]
		var is_: float = _is.get(l, 0.0)
		is_ = lerpf(is_, goal, 1.0 - exp(-dt * (14.0 if goal > is_ and l != "fire" else 4.0)))
		_is[l] = is_
		loop(l, is_ * quiet, 0.75 + 0.3 * minf(1.0, _run) + 0.45 * hiss if l == "fuse" else 1.0)


func _listen(ground: Ground, ear: Vector2) -> void:
	for l: String in _street:
		_street[l] = 0.0
	var fire := ground.fire
	if fire.count(0.0) < fire.size():
		var all := 0.0
		var new := 0.0
		for cell in fire.size():
			if fire[cell] > 0.0:
				var here := near(ear, Block.centre(cell))
				all += here * here
				if _was.size() == fire.size() and _was[cell] <= 0.0:
					new += here
		_street.fire = 1.0 - exp(-all * 0.10)
		_street.fuse = minf(1.0, new * 0.7)
		_was = fire.duplicate()
	else:
		_was.resize(fire.size())
		_was.fill(0.0)
	for id in ground.open:
		_street.water = maxf(_street.water, near(ear, Block.HYDRANTS[id]))
	if ground.live.count(1) > 0:
		var best := INF
		for cell in ground.live.size():
			if ground.live[cell]:
				best = minf(best, ear.distance_squared_to(Block.centre(cell)))
		_street.live = clampf(1.15 - sqrt(best) / 24.0, 0.12, 1.0) * (0.55 + 0.45 * minf(1.0, ground.shocked / 25.0))


## How much of a sound over there arrives.
static func near(ear: Vector2, at: Vector2) -> float:
	return clampf(1.15 - ear.distance_to(at) / 24.0, 0.12, 1.0)


func take(events: Array[Dictionary], ear: Vector2, me: int) -> void:
	for e in events:
		var at: Vector2 = e.get("at", ear)
		var close := near(ear, at)
		var mine: bool = e.get("who", me) == me
		if not mine:
			close *= 0.7
			if e.what in ["empty", "shell", "no", "hurt", "crate"]:
				continue
		match e.what:
			"shot":
				play("shot", 1.0 if mine else close)
				if e.kills >= 5:  # the weight of a whole rank going down
					play("boom", (0.2 + 0.03 * mini(e.kills as int, 14)) * close, 1.5)
					play("thud", 0.8 * close, 0.6, 0.0)
				get_tree().create_timer(0.27).timeout.connect(play.bind("pump", 0.6))
				if e.kills > 0:
					play("hit", 0.8, 0.8)
			"nail": play("nail", 0.75 if mine else 0.4 * close, 1.0, 0.02)
			"swap": play("pump", 0.4, 1.25)
			"alarm": play("crack", 0.8 * close, 1.5)
			"wired": play("bell", 0.5 * close, 1.7)
			"ring":
				if e.kind == Noises.ALARM:
					play("howl", 1.0 * close)
			"heard":  # a groan goes through the crowd
				if e.count > 5:
					for k in 3:
						play("groan%d" % k, clampf(0.2 + e.count * 0.008, 0.0, 0.75), 1.1)
			"silent": play("down", 0.3 * close, 1.5)
			"empty": play("empty", 0.7)
			"shell": play("pump" if e.full else "shell", 0.45, 1.1)
			"shove": play("shove", 0.8 if mine else 0.6 * close)
			"hit": play("hit", 0.35 * close, 1.2)
			"kill": play("thud", 0.55 * close, 1.0, 0.07)
			"boom":
				play("boom", 1.2 * close, 0.8 if e.get("big", false) else 1.0)
				if e.get("big", false):  # a car: the tank, and then the sheet metal comes down
					play("crash", 1.0 * close, 0.6)
					get_tree().create_timer(0.45).timeout.connect(play.bind("clang", 0.8 * close, 0.4))
			"spill": play("spill", 0.8 if mine else 0.6 * close, 1.0, 0.15)
			"fire": play("whoosh", 1.0 * close)
			"hot": play("whoosh", 0.8 * close, 1.35)
			"hydrant": play("hydrant", 1.0 * close)
			"lamp": play("lamp", 1.0 * close)
			"shock": play("shock", clampf(0.35 + e.count * 0.03, 0.0, 1.0) * close, 1.0, 0.18)
			"doused": play("steam", 0.8 * close, 1.0, 0.5)
			"throw": play("shove", 0.4, 1.6)
			"crack": play("crack", 0.45 * close, 1.0, 0.13)
			"broken": play("crash", 1.0 * close)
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
			"clang": play("clang", 0.35 * close, 1.0, 0.2)
			"power": play("up" if e.on else "down", 1.0)
			"can": play("clang", 0.8 if mine else 0.5 * close, 0.45)
			"poured":
				play("pour", 0.9)
				play("up", 0.5, 1.2)
			"hammer": play("build", 0.7 * close, 0.8)
			"dusk": play("alarm", 0.7)
			"low", "omen": play("sputter", 1.0)
			"strike":
				play("boom", 1.2, 0.55, 0.0)
				play("crash", 0.8, 0.5)
				if e.on:
					play("down", 1.0)
			"dropped": play("clang", 0.9 if mine else 0.4 * close, 0.35)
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
