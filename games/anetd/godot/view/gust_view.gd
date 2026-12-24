extends Node2D
## The player's gust: before it blows what it would do, then the wall of air that runs up the river,
## and the still air it leaves.

const RUN := 0.75
## The last stretch pulses for what is on so much of it, some seconds before it is too late.
const WARNED := 430.0
const PALE := Color("fff4dc")
## The sign beside the lamp: a curl of wind while the breath is there.
const SIGN := Vector2(1098, 190)

var battle: Battle
var atlas: Atlas
## Where the hand aims, as a distance along the river, or -1.
var aim := -1.0
## The harbour is about to fall and the breath is still there.
var needed := false
var _marks := Node2D.new()
var _shown := 0.0
var _time := 0.0
var _pulse := 0.0
var _ready_part := 1.0
## The wall of air: seconds since it set off (below 0: none), and where it runs to.
var _wall := -1.0
var _to := 0.0
var _open := 0.0
var _open_at := -1


func _ready() -> void:
	_marks.material = Bake.premult()
	_marks.draw.connect(_draw_marks)
	add_child(_marks)


func blow(d: float) -> void:
	_wall = 0.0
	_to = d


func update(delta: float) -> void:
	_time += delta
	if _wall >= 0.0:
		_wall += delta
		if _wall > RUN * 1.5:
			_wall = -1.0
	_shown = move_toward(_shown, 1.0 if aim >= 0.0 else 0.0, delta * 7.0)
	if _open_at != battle.changes:
		_open_at = battle.changes
		# early enough to act on, also when the last tower stands close to the harbour
		_open = minf(Gust.open_from(battle), battle.route.length - WARNED)
	needed = Gust.needed(battle, _open)
	_pulse = move_toward(_pulse, 1.0 if needed and aim < 0.0 else 0.0, delta * 3.0)
	_ready_part = move_toward(_ready_part, 1.0 if battle.breath else 0.0, delta * 2.0)
	queue_redraw()
	_marks.queue_redraw()


func _line(from: float, to: float, side := 0.0) -> PackedVector2Array:
	var line := PackedVector2Array()
	var count := maxi(2, int((to - from) / 14.0))
	for i in count + 1:
		line.append(battle.route.at(lerpf(from, to, i / float(count)), side))
	return line


func _draw() -> void:
	_sign()
	var end := battle.route.length - 16.0
	if _pulse > 0.0:
		var beat := _pulse * (0.55 + 0.45 * sin(_time * 5.0))
		draw_polyline(_line(minf(_open, end - 160.0), end), Color(PALE, 0.20 * beat), 58.0, true)
		_arrows(minf(_open, end - 160.0), end, 0.8 * beat)
	if battle.still_left > 0.0 and battle.phase == Battle.Phase.FIGHT:
		var part := minf(1.0, battle.still_left)
		_place(battle.still, 0.7 * part)
	if aim < 0.0:
		return
	# everything below the place comes back to it
	draw_polyline(_line(aim, end), Color(PALE, 0.13), 60.0, true)
	for side: float in [-31.0, 31.0]:
		draw_polyline(_line(aim, end, side), Color(PALE, 0.5), 1.6, true)
	_arrows(aim + 60.0, end, 0.75)
	_place(Gust.still(battle.route, aim), 1.0)
	var heart := battle.route.at(aim)
	var reach := 0
	for tower in battle.towers:
		if tower.stats.get("aura", 0.0) <= 0.0 and tower.sail >= 1.0 and tower.reach_center(battle.wind).distance_to(heart) < float(tower.stats.range):
			reach += 1
			draw_line(tower.pos.move_toward(heart, 28.0), heart, Color(PALE, 0.28), 1.5, true)
			draw_arc(tower.pos, 28.0, 0, TAU, 36, Color(PALE, 0.85), 2.0, true)
	var count := Gust.caught(battle, aim).size()
	var said := "nothing to carry back" if count == 0 else "%d back to here" % count
	var above := heart.y > 210.0
	_say(said, heart + Vector2(0, -66 if above else 74), 24, PALE if count > 0 else Look.SOFT)
	_say("no tower reaches it" if reach == 0 else "%d tower%s reach%s it" % [reach, "" if reach == 1 else "s", "es" if reach == 1 else ""],
		heart + Vector2(0, -44 if above else 96), 16, Look.BAD if reach == 0 else Look.SOFT)


func _say(text: String, at: Vector2, size: int, ink: Color) -> void:
	var font := ThemeDB.fallback_font
	at.x = clampf(at.x, 130.0, 1150.0) - 150.0
	draw_string_outline(font, at, text, HORIZONTAL_ALIGNMENT_CENTER, 300, size, 8, Color(Look.INK, 0.9 * _shown))
	draw_string(font, at, text, HORIZONTAL_ALIGNMENT_CENTER, 300, size, Color(ink, _shown))


## The bright pool where the air stands still.
func _place(part: Vector2, strength: float) -> void:
	for width: float in [74.0, 54.0]:
		draw_polyline(_line(maxf(0.0, part.x), part.y), Color(Color("ffe3a8"), 0.15 * strength), width, true)
	for side: float in [-37.0, 37.0]:
		draw_polyline(_line(maxf(0.0, part.x), part.y, side), Color(PALE, 0.75 * strength), 2.0, true)


## Chevrons that run up the river.
func _arrows(from: float, to: float, strength: float) -> void:
	var gap := 74.0
	var d := to - fposmod(_time * 210.0, gap)
	while d > from:
		var way := (battle.route.at(d - 5.0) - battle.route.at(d + 5.0)).normalized()
		var side := way.orthogonal() * 11.0
		var at := battle.route.at(d)
		var seen := strength * smoothstep(from, from + 60.0, d) * smoothstep(to, to - 60.0, d)
		draw_polyline([at - way * 8.0 + side, at + way * 4.0, at - way * 8.0 - side], Color(PALE, seen), 2.6, true)
		d -= gap


## A curl of wind beside the lamp. It unrolls and pales when the breath is spent.
func _sign() -> void:
	var line := PackedVector2Array()
	for i in 34:
		var part := i / 33.0
		var turn := part * TAU * 1.45 - PI * 0.5
		line.append(SIGN + Vector2.from_angle(turn + 0.12 * sin(_time * 1.6)) * (3.0 + 12.0 * part))
	line.append(line[-1] + Vector2(-16, 1))
	line.append(line[-1] + Vector2(-9, -2))
	var beat := 0.12 * sin(_time * 2.4) * _ready_part + 0.4 * _pulse * sin(_time * 5.0)
	draw_polyline(line, Color(Look.INK, 0.35 + 0.4 * _ready_part), 6.5, true)
	draw_polyline(line, Color(PALE.lerp(Look.SOFT, 1.0 - _ready_part), 0.3 + 0.62 * _ready_part + beat), 2.8, true)


func _draw_marks() -> void:
	if _ready_part > 0.0:
		atlas.put(_marks, "glow", SIGN, Bake.glow(Look.ACCENT, _ready_part * (0.3 + 0.35 * _pulse)), Vector2.ONE * 0.8)
	if aim >= 0.0:
		for b in Gust.caught(battle, aim):
			atlas.put(_marks, "ring", b.pos, Bake.fade(PALE, 0.95), Vector2.ONE * (0.98 + 0.05 * sin(_time * 9.0 + b.phase)))
	if battle.still_left > 0.0 and battle.phase == Battle.Phase.FIGHT:
		# slow eddies in the still air
		var part := minf(1.0, battle.still_left)
		for i in 4:
			var at := battle.route.at(lerpf(battle.still.x, battle.still.y, (i + 0.5) / 4.0), -14.0 if i % 2 else 14.0)
			atlas.put(_marks, "whirl", at, Bake.fade(PALE, 0.34 * part), Vector2.ONE * (0.62 + 0.06 * sin(_time * 2.0 + i)), -_time * 2.2 + i * 1.7)
	if _wall >= 0.0:
		_draw_wall()
	_marks.draw_set_transform(Vector2.ZERO)


## A front of white curls across the river, with torn air behind it.
func _draw_wall() -> void:
	var end := battle.route.length
	var run := _wall / RUN
	var front := lerpf(end, _to, 1.0 - pow(1.0 - minf(run, 1.0), 2.0))
	var seen := clampf((1.5 - run) * 2.0, 0.0, 1.0)
	for row in 7:
		var d := front + row * 34.0
		if d > end:
			break
		var way := battle.route.at(d - 8.0) - battle.route.at(d + 8.0)
		for lane in 5:
			var side := (lane - 2) * 17.0
			# the middle runs ahead
			var at := battle.route.at(clampf(d + absf(side) * 0.6, 0.0, end), side + 5.0 * sin(_time * 13.0 + row * 2.0 + lane))
			if row == 0:
				atlas.put(_marks, "whirl", at, Bake.fade(PALE, 0.95 * seen), Vector2.ONE * 0.42, -_time * 15.0 + lane)
			atlas.put(_marks, "air", at, Bake.fade(PALE, (0.85 - 0.11 * row) * seen), Vector2(1.7 - 0.1 * row, 1.1), way.angle())
	atlas.put(_marks, "glow", battle.route.at(front), Bake.glow(PALE, 0.55 * seen), Vector2(1.5, 1.5))
