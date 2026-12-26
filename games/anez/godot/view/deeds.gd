class_name Deeds
extends Control
## The street as a weapon, in words: what the can in my arms is worth as light or as fire, what a shot at the thing under the
## mouse would set off, and at dawn and at the end what the night's kills were made of, the best plan the biggest.

const NAMES := {"gun": "GUNS", "fire": "FIRE", "current": "CURRENT", "blast": "BLASTS"}
const CAN := Vector2(268, 62)
const BLUE := Color(0.55, 0.82, 1.0)
const GAP := 1.6  # seconds without a kill, then a run is over
const STAYS := 1.4  # and so long one can still read it
const MANY := 5  # from here on it is worth counting
const BELOW := 5.0  # metres nearer to the camera than what is counted, or it would hide it
const HEAT := Color(1.0, 0.45, 0.12)

var world: World
var hud: Hud
var camera: Camera3D
var me := 0
var mouse := Vector2.ZERO  # in the street
var reach: Reach

var _age := 0.0
var _since := 0.0  # since the tally came up
var _runs := {}  # cause -> [how many in one go, seconds since the last one, where, its beat]. Shown is the whole night's number
var _full := 0.0  # what was in the can when I began to pour it out


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


func _process(dt: float) -> void:
	_age += dt
	_since = _since + dt if _telling() else 0.0
	for how: String in _runs.keys():
		var run: Array = _runs[how]
		run[1] += dt
		run[3] = maxf(run[3] - dt * 5.0, 0.0)
		if run[1] > GAP + STAYS:
			_runs.erase(how)
	queue_redraw()


## Fire and current take many, one after the other: as long as that goes on, what they have taken tonight stands there.
func take(events: Array[Dictionary]) -> void:
	for e in events:
		if e.what == "night" or e.what == "day":
			_runs.clear()
		if e.what != "kill" or not e.get("how", 0) in [2, 3]:
			continue
		var how: String = World.DEEDS[e.how - 1]
		if not _runs.has(how) or _runs[how][1] > GAP:
			_runs[how] = [0, 0.0, e.at, 0.0]
		var run: Array = _runs[how]
		run[0] += 1
		run[1] = 0.0
		run[2] = (run[2] as Vector2).lerp(e.at as Vector2, 0.06)
		run[3] = 1.0


## The runs worth a word, and where each stands on the screen.
func _counts() -> Array[Array]:
	var out: Array[Array] = []
	for how: String in _runs:
		var n := maxi(_runs[how][0], world.deeds[how])
		if _runs[how][0] < MANY or world.phase != World.NIGHT or hud.screen != "":
			continue
		var letters := roundi(lerpf(34.0, 66.0, clampf(n / 80.0, 0.0, 1.0)))
		var at: Vector2 = _runs[how][2]
		var over := camera.unproject_position(Vector3(at.x, 0.0, at.y + BELOW))
		var wide := hud.width("%d" % n, letters) + letters * 0.9 + 22.0
		var box := Rect2(over - Vector2(wide * 0.5, letters), Vector2(wide, letters * 1.12))
		box.position = box.position.clamp(Vector2(40, 170), size - box.size - Vector2(40, 160))
		if out and box.intersects(out[0][3] as Rect2):
			box.position.y = (out[0][3] as Rect2).end.y + 6.0
		out.append([how, n, letters, box])
	return out


## A sign and a number that climbs and jumps with every one of them.
func _count() -> void:
	for one in _counts():
		var run: Array = _runs[one[0]]
		var box: Rect2 = one[3]
		var fade := clampf((GAP + STAYS - run[1]) * 2.5, 0.0, 1.0)
		var ink := (HEAT if one[0] == "fire" else BLUE).lightened(0.25 + 0.5 * run[3])
		var letters: int = one[2]
		draw_rect(box, Color(Hud.INK, 0.72 * fade))
		draw_rect(Rect2(box.position, Vector2(box.size.x, 4)), Color(ink, fade))
		draw_cause(self, one[0] as String, box.position + Vector2(letters * 0.5, box.size.y * 0.52), letters / 40.0, fade)
		hud.write("%d" % one[1], box.position + Vector2(letters * 0.95, letters * 0.92 - 3.0 * run[3]), letters, Color(ink, fade), 0.0, true, self)


func panels() -> Array[Rect2]:
	if not world or hud.screen in ["title", "join", "end", "fork"]:
		return []
	var out: Array[Rect2] = []
	for one in _counts():
		out.append(one[3])
	if _telling():
		out.append(_row_box())
	if _carries():
		out.append(_can_box())
	return out


func _draw() -> void:
	if not world or hud.screen in ["title", "join", "fork"]:
		return
	if hud.screen == "end":
		_column()
		return
	if _telling():
		_row()
	_count()
	if _carries():
		_choice()
	if hud.screen == "":
		_aimed_at()


# --- what did it ---

## Cause and number, the most first, none that did nothing.
static func told(deeds: Dictionary) -> Array[Array]:
	var out: Array[Array] = []
	for what: String in NAMES:
		if deeds.get(what, 0) > 0:
			out.append([what, deeds[what] as int])
	out.sort_custom(func(a: Array, b: Array) -> bool: return a[1] > b[1])
	return out


func _telling() -> bool:
	return world != null and (world.phase == World.DAWN or hud.screen == "end") and not told(world.deeds).is_empty()


func _letters(place: int) -> int:
	return 54 if place == 0 else 31


func _space(one: Array, letters: float) -> float:
	return hud.width("%s %d" % [NAMES[one[0]], one[1]], int(letters)) + 24.0 + letters * 0.42 + 26.0


## The row, no wider than between the panels, and how much smaller it had to become for that.
func _row_box() -> Rect2:
	var all := told(world.deeds)
	var wide := 0.0
	for k in all.size():
		wide += _space(all[k], _letters(k))
	var fit := minf(1.0, (size.x - 640.0) / (wide + 14.0))
	return Rect2(size.x * 0.5 - (wide * fit + 14.0) * 0.5, 20, wide * fit + 14.0, 78)


## At dawn, in one row where the bar was.
func _row() -> void:
	var box := _row_box()
	draw_rect(box, Hud.INK)
	draw_rect(Rect2(box.position, Vector2(box.size.x, 4)), Hud.AMBER)
	var all := told(world.deeds)
	var wide := 0.0
	for k in all.size():
		wide += _space(all[k], _letters(k))
	var fit := (box.size.x - 14.0) / wide
	var x := box.position.x + 14.0
	for k in all.size():
		_one(all[k], k, Vector2(x, box.position.y + (60 if k == 0 else 53)), _letters(k) * fit)
		x += _space(all[k], _letters(k)) * fit


## At the end, one below the other beside the board.
func _column() -> void:
	var all := told(world.deeds)
	if all.is_empty() or hud.age < 0.5:
		return
	var at := Vector2(size.x * 0.5 - 612, size.y * 0.5 - 66)
	draw_rect(Rect2(at - Vector2(10, 32), Vector2(272, 62 + 40 * all.size())), Color(0.045, 0.045, 0.065, 0.94))
	hud.write("WHAT KILLED THEM", at + Vector2(6, -8), 19, Color(Hud.PAPER, 0.7), 0.0, true, self)
	for k in all.size():
		_one(all[k], k, at + Vector2(6, 44 + k * 40), 44.0 if k == 0 else 30.0)


## A sign, the cause and the number, which counts up.
func _one(one: Array, place: int, at: Vector2, letters: float) -> void:
	var shown := clampf((_since - 0.3 - place * 0.25) * 1.4, 0.0, 1.0)
	var big := letters / 54.0
	draw_cause(self, one[0] as String, at + Vector2(15 * big + 3, -letters * 0.36), 0.45 + big * 0.8, 1.0 if place == 0 else 0.8)
	var ink := Hud.AMBER if place == 0 else Color(Hud.PAPER, 0.88)
	hud.write("%s %d" % [NAMES[one[0]], roundi(one[1] * (1.0 - pow(1.0 - shown, 3.0)))], at + Vector2(24.0 * minf(big + 0.4, 1.0) + letters * 0.42 - 2.0, 0), int(letters), ink, 0.0, true, self)


## A flame, a lightning, a burst, a shell.
static func draw_cause(on: Control, what: String, at: Vector2, big: float, strong: float) -> void:
	match what:
		"fire":
			for k: Array in [[1.0, Color(HEAT, strong)], [0.52, Color(1.0, 0.86, 0.35, strong)]]:
				var s: float = k[0] * big
				var foot := at + Vector2(0, 14.0 * big)
				on.draw_colored_polygon(PackedVector2Array([foot + Vector2(-9, 0) * s, foot + Vector2(-13, -11) * s, foot + Vector2(-7, -19) * s, foot + Vector2(-5, -15) * s, foot + Vector2(1, -32) * s, foot + Vector2(7, -19) * s, foot + Vector2(10, -22) * s, foot + Vector2(13, -9) * s, foot + Vector2(8, 0) * s]), k[1] as Color)
		"current":
			for half: float in [-1.0, 1.0]:
				on.draw_colored_polygon(PackedVector2Array([at + Vector2(5, -17) * half * big, at + Vector2(-9, 3) * half * big, at + Vector2(1, 3) * half * big]), Color(BLUE, strong))
		"blast":
			var star := PackedVector2Array()
			for k in 16:
				star.append(at + Vector2.from_angle(k * TAU / 16.0) * (16.0 if k % 2 == 0 else 7.5) * big)
			on.draw_colored_polygon(star, Color(1.0, 0.72, 0.2, strong))
		"water":
			on.draw_circle(at + Vector2(0, 3) * big, 9.0 * big, Color(BLUE, strong))
			on.draw_colored_polygon(PackedVector2Array([at + Vector2(-8.4, 0) * big, at + Vector2(0, -17) * big, at + Vector2(8.4, 0) * big]), Color(BLUE, strong))
		_:
			on.draw_rect(Rect2(at + Vector2(-6, -15) * big, Vector2(12, 21) * big), Color(0.85, 0.20, 0.14, strong))
			on.draw_rect(Rect2(at + Vector2(-6, 6) * big, Vector2(12, 8) * big), Color(Hud.AMBER, strong))


# --- the can in my arms ---

func _carries() -> bool:
	if not world or world.phase > World.NIGHT:
		return false
	var mine := world.player(me)
	return mine != null and mine.standing() and mine.carrying > 0


func _can_box() -> Rect2:
	return Rect2(Vector2(24, size.y - 142), CAN)


## Light or fire: one can, two numbers. While it runs out, what is left of it.
func _choice() -> void:
	var mine := world.player(me)
	var box := _can_box()
	var spills := mine.task == "spill"
	_full = maxf(_full, mine.carrying) if spills else float(mine.carrying)
	var metres := maxi(1, roundi(mine.carrying / Ground.METRE))
	draw_rect(box, Hud.INK)
	draw_rect(Rect2(box.position, Vector2(5, box.size.y)), HEAT if spills else Hud.AMBER)
	var a := box.position + Vector2(20, 25)
	var b := box.position + Vector2(20, 53)
	if spills:
		hud.write("%d M LEFT" % metres, a + Vector2(0, 4), 30, HEAT.lightened(0.25), 0.0, true, self)
		draw_rect(Rect2(b + Vector2(0, -12), Vector2(232, 10)), Color(1, 1, 1, 0.13))
		draw_rect(Rect2(b + Vector2(0, -12), Vector2(232.0 * mine.carrying / maxf(_full, 1.0), 10)), HEAT)
		return
	var wide := hud.write("%d S OF LIGHT" % mine.carrying, a, 25, Hud.AMBER, 0.0, true, self)
	hud.write("OR", a + Vector2(wide + 10, 0), 17, Color(Hud.PAPER, 0.6), 0.0, true, self)
	wide = hud.write("%d M OF FIRE" % metres, b, 25, HEAT.lightened(0.25), 0.0, true, self)
	hud.write("HOLD E", b + Vector2(wide + 12, 0), 17, Color(Hud.PAPER, 0.75), 0.0, true, self)


# --- under the mouse ---

## What a shot there would do: a word beside the cursor, and a sign.
func _aimed_at() -> void:
	var mine := world.player(me)
	if not mine or not mine.standing() or world.phase == World.DAWN or world.phase > World.BUS:
		return
	var g := world.ground
	var cell := Block.cell_of(mouse)
	var word := ""
	var what := "fire"
	if g.petrol[cell]:
		word = "IT BURNS"
	for c in world.cans if not word else ([] as Array[Vector3]):
		if mouse.distance_to(Vector2(c.x, c.y)) < 0.8:
			word = "IT BURNS" if mine.pos.distance_to(Vector2(c.x, c.y)) > Ground.ARM else "TOO NEAR YOU"
	for at in world.barrels if not word else ([] as Array[Vector2]):
		if mouse.distance_to(at) < 0.9:
			word = "IT BLOWS UP"
			what = "blast"
	if not word and world.phase == World.NIGHT:
		for car in world.noises.cars:
			if Noises.car_away(car, mouse) < 0.3 and not car in world.noises.wired and not car in g.wrecks and not g.hot.has(car):
				word = "IT HOWLS"
				what = ""
	if not word and reach and reach.word:
		_shoved()
		return
	if not word or (world.phase == World.DAY and what != "fire"):
		return
	var at := get_local_mouse_position()
	var beat := 0.75 + 0.25 * sin(_age * 9.0)
	var ink := HEAT if what else Hud.RED
	draw_arc(at, 23.0, 0, TAU, 32, Color(ink, beat), 3.5, true)
	var wide := hud.width(word, 20)
	var box := Rect2(at + Vector2(30, -15), Vector2(wide + (44.0 if what else 18.0), 30))
	if box.end.x > size.x - 8.0:
		box.position.x = at.x - 30.0 - box.size.x
	for other in hud.others:
		if box.intersects(other):
			box.position.y = other.end.y + 6.0
	draw_rect(box, Hud.INK)
	if what:
		draw_cause(self, what, box.position + Vector2(17, 15), 0.72, 1.0)
	hud.write(word, box.position + Vector2(33.0 if what else 9.0, 22), 20, Hud.PAPER, 0.0, true, self)


## What the thing beside me would do when it is shoved: the street shows how far, this only names it.
func _shoved() -> void:
	var over := camera.unproject_position(Vector3(reach.on.x, 0.2, reach.on.y)) + Vector2(0, 26)
	var wide := hud.width(reach.word, 22) + 44.0
	var box := Rect2(Vector2(clampf(over.x - wide * 0.5, 8.0, size.x - wide - 8.0), over.y), Vector2(wide, 32))
	draw_rect(box, Hud.INK)
	draw_rect(Rect2(box.position, Vector2(box.size.x, 3)), BLUE)
	draw_cause(self, "current" if reach.live else "water", box.position + Vector2(17, 17), 0.72, 1.0)
	hud.write(reach.word, box.position + Vector2(34, 24), 22, BLUE.lightened(0.35) if reach.live else Hud.PAPER, 0.0, true, self)
