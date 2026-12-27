extends Node2D
## Draws the towers, and what the chosen, moved or new one reaches: warm in this wind, pale blue in the next.

const Deeds := preload("res://view/deeds.gd")

var battle: Battle
var atlas: Atlas
var chosen: Tower = null
var hovered: Tower = null
## The kind being placed ("" for none) and where.
var placing := ""
var spot := Vector2.ZERO
## The tower being dragged to `spot`.
var dragged: Tower = null
## The wave that this drag is for, held from its beginning: the words may not change their subject under the hand.
var dragged_for := 0
## The path and the level the player points at in the dock, -1 for none: shown on the field before it is paid.
var pointed := -1
var pointed_level := 0
var deeds := Deeds.new()
## The towers that miss the wind of a ship the player looks at, shown instead of the usual ones.
var asked: Variant = null
## The towers that the ship would serve, and how hard the chain of a tower shakes that was dragged in a storm.
var served := []
var _rattled: Tower = null
var _shaking := 0.0
var _time := 0.0
## A few words that stay for a moment where a tower was dropped: why it was refused, or when it sails.
var _said := ""
var _said_at := Vector2.ZERO
var _said_ink := Color.WHITE
var _said_left := 0.0
## Where the label of a tower was put last, on which side, and for what.
var _beside_of := []
## Where labels may lie.
var room := Rect2(14, 80, 1036, 516)
var _beside_at := Vector2.ZERO
var _side := Vector2.UP
## How places meet the waves, by the question that was asked: worked out once, until something changes.
var _states := {}
var _states_at := -1
## Circles and lines, under the towers. Smooth edges need normal blending.
var _plain := Node2D.new()
## Words and marks, over the towers.
var _top := Node2D.new()


func _ready() -> void:
	material = Bake.premult()
	_plain.show_behind_parent = true
	_plain.draw.connect(_draw_reaches)
	add_child(_plain)
	deeds.show_behind_parent = true
	add_child(deeds)
	_top.draw.connect(_draw_top)
	# a crowd may not fly over the words
	_top.z_index = 1
	add_child(_top)


const QUIET := 0.35


## Says something for a moment at a place on the field.
func say(text: String, at: Vector2, ink: Color) -> void:
	_said = text
	_said_at = at
	_said_ink = ink
	_said_left = 2.6


func hush() -> void:
	_said_left = 0.0


## In a storm no tower sails: its chain shakes instead.
func rattle(tower: Tower) -> void:
	_rattled = tower
	_shaking = 1.0


## How a tower with these stats meets the leaders of this wave (0) or the next (1) at a spot, see Outlook.meets.
## mover: the tower it is about, or null for a new one.
func states(which: int, kind: String, stats: Dictionary, spot_there: Vector2, mover: Tower) -> Array:
	if _states_at != battle.changes or _states.size() > 200:
		_states_at = battle.changes
		_states.clear()
	var asked_for := [which, kind, stats, spot_there, mover]
	if not _states.has(asked_for):
		var crew := battle.outlook._crew(which, battle.towers, mover)
		_states[asked_for] = Waves.leads(battle.wave + which).map(func(leader: String) -> Dictionary:
			return battle.outlook.meets(which, leader, kind, stats, spot_there, crew))
	return _states[asked_for]


## Takes a tower in the hand, or (null) lets go of it.
func grab(tower: Tower) -> void:
	dragged = tower
	dragged_for = battle.wave + battle.moves_for()


## Which wave a move is for: 0 this one, 1 the next.
func turn() -> int:
	return clampi(dragged_for - battle.wave, 0, 1) if dragged else battle.moves_for()


## Whether a tower stands in the right place there: every leader of the wave that a move is for is weak in its reach.
func is_right(tower: Tower, there: Vector2) -> bool:
	return tower.stats.get("aura", 0.0) <= 0.0 \
		and states(turn(), tower.kind, tower.stats, there, tower).all(func(state: Dictionary) -> bool: return state.good > 0)


## real: the time that also passes in a pause, for a tower that is bought in one.
func update(delta: float, real: float) -> void:
	_time += delta
	var late: Array = battle.late(battle.moves_for() if battle.phase != Battle.Phase.WAIT else 1) if asked == null else asked
	_said_left -= delta
	_shaking = move_toward(_shaking, 0.0, delta * 1.6)
	for tower in battle.towers:
		# who misses the river has a quiet ring, and a loud one while the player looks at the winds of a ship
		var mark := 0.0 if tower not in late else QUIET if asked == null else 1.0
		tower.mark = move_toward(tower.mark, mark, delta * 3.0)
		tower.kick = move_toward(tower.kick, 0.0, delta * 3.2)
		tower.born = move_toward(tower.born, 1.0, real * 3.5)
		tower.dull = move_toward(tower.dull, 1.0 if tower.useless else 0.0, delta * 3.0)
		tower.shown_aim = lerp_angle(tower.shown_aim, tower.aim, 1.0 - exp(-delta * 16.0))
		tower.turned += delta * (1.0 + 9.0 * tower.heat)
	deeds.battle = battle
	deeds.update(delta, _subject())
	queue_redraw()
	_plain.queue_redraw()
	_top.queue_redraw()


## The stats of the chosen tower, or those it would have with the level the player points at.
func _chosen_stats() -> Dictionary:
	return chosen.stats if pointed < 0 else Tuning.stats(chosen.kind, pointed, pointed_level)


## The wind (0 now, 1 next) in which the level pointed at is shown: the next one if only that brings the river to it.
func _shown_wind() -> int:
	if pointed < 0 or chosen.sail < 1.0:
		return 0
	var stats := _chosen_stats()
	return 1 if battle.outlook.misses(0, stats, chosen.pos) and not battle.outlook.misses(1, stats, chosen.plan) else 0


## What the view of its deeds should show.
func _subject() -> Dictionary:
	if placing != "" and battle.can_place(spot):
		return {"kind": placing, "stats": Tuning.TOWERS[placing].base, "spot": spot, "which": 0, "mover": null, "strength": 1.0, "moving": true}
	if dragged and battle.can_place(spot, dragged):
		return {"kind": dragged.kind, "stats": dragged.stats, "spot": spot, "which": turn(),
			"mover": dragged, "strength": 1.0, "moving": true}
	var shown := chosen if chosen else hovered
	if placing != "" or dragged or shown == null or not chosen and shown.sail < 1.0:
		return {}
	var which := _shown_wind() if chosen else 0
	return {"kind": shown.kind, "stats": _chosen_stats() if chosen else shown.stats, "spot": shown.pos if shown.sail >= 1.0 and which == 0 else shown.plan,
		"which": which, "mover": shown, "strength": 1.0 if chosen else 0.6, "moving": false}


func _draw_reaches() -> void:
	for tower in battle.towers:
		if tower.leaving() and tower != dragged:
			_way(tower.pos, tower.plan, 0.5)
	if battle.flies("old"):
		# Old anchors: a ring that closes with every wave in the same place
		for tower in battle.towers:
			if tower.still > 0 and tower.sail >= 1.0:
				_plain.draw_arc(tower.pos + Vector2(0, 12), 34.0, -PI / 2.0, -PI / 2.0 + TAU * minf(1.0, tower.still / float(Pennants.OLD_MOST)), 40, Color(Look.BRASS, 0.9), 2.6, true)
	var changing := battle.outlook.winds[0].distance_to(battle.outlook.winds[1]) > 0.02
	if placing != "":
		var ok := battle.can_place(spot)
		var base: Dictionary = Tuning.TOWERS[placing].base
		if changing and ok:
			_reach(1, spot, base, Look.NEXT, 0.6)
		_reach(0, spot, base, Look.ACCENT if ok else Look.BAD, 1.0)
	elif dragged:
		var ok := battle.can_place(spot, dragged)
		_way(dragged.pos, spot, 0.9)
		if turn() == 0 and changing and ok:
			_reach(1, spot, dragged.stats, Look.NEXT, 0.45)
		# it lights up where they are weak
		_reach(turn(), spot, dragged.stats, Look.BAD if not ok else Look.NEXT if turn() else Look.ACCENT, 1.8 if not ok or is_right(dragged, spot) else 0.6)
	elif chosen:
		var stats := _chosen_stats()
		if changing and pointed < 0:
			_reach(1, chosen.plan, stats, Look.NEXT, 0.6)
		if _shown_wind() == 1:
			_reach(1, chosen.plan, stats, Look.NEXT, 1.0)
		else:
			_reach(0, chosen.pos if chosen.sail >= 1.0 else chosen.plan, stats, Look.ACCENT, 1.0)
	elif hovered and hovered.sail >= 1.0:
		_reach(0, hovered.pos, hovered.stats, Look.ACCENT, 0.6)


func _draw() -> void:
	for tower in battle.towers:
		if tower.stats.get("aura", 0.0) > 0.0:
			var size: float = tower.stats.aura / 46.0
			atlas.put(self, "glow", tower.pos, Bake.glow(Color("ffb85e"), 0.26 + 0.03 * sin(_time * 2.0)), Vector2.ONE * size)

	var chained := battle.chained()
	var kit := battle.outlook.standings[0].kit
	for tower in battle.towers:
		if tower in served:
			atlas.put(self, "glow", tower.pos, Bake.glow(Look.ACCENT, 0.5 + 0.12 * sin(_time * 4.0)), Vector2.ONE * 1.1)
		# Fresh sails: it hits harder in this wave
		if tower.fresh == battle.wave and tower.sail >= 1.0 and battle.flies("fresh"):
			atlas.put(self, "glow", tower.pos, Bake.glow(Color("ffe9b0"), 0.6 + 0.15 * sin(_time * 5.0)), Vector2.ONE * 1.15)
		if chained:
			_chain(tower)
		_tower(tower)
		if tower.kind == kit:
			_keg(tower)

	for tower in battle.towers:
		if tower.leaving() and tower != dragged:
			_ghost(tower.kind, Atlas.tower_part(tower.kind, tower.path, tower.level), tower.plan, Bake.fade(Look.NEXT, 0.5))
	if placing != "":
		_ghost(placing, placing + "0", spot, Bake.fade(Color.WHITE if battle.can_place(spot) else Color("ff8f86"), 0.85))
	elif dragged:
		_ghost(dragged.kind, Atlas.tower_part(dragged.kind, dragged.path, dragged.level), spot,
			Bake.fade(Color.WHITE if battle.can_place(spot, dragged) else Color("ff8f86"), 0.85))
	draw_set_transform(Vector2.ZERO)


## The anchor chain that holds a tower in a storm.
func _chain(tower: Tower) -> void:
	var shakes := _shaking if tower == _rattled else 0.0
	for i in 6:
		var at := tower.pos + Vector2(sin(_time * 1.6 + tower.pos.x + i * 0.5) * i * 0.7 + sin(_time * 55.0 + i * 1.7) * 6.0 * shakes, 36 + i * 7)
		draw_set_transform(at, 0.0, Vector2(0.55 if i % 2 else 1.0, 1.0))
		draw_arc(Vector2.ZERO, 4.0, 0, TAU, 14, Look.INK, 4.0, true)
		draw_arc(Vector2.ZERO, 4.0, 0, TAU, 14, Look.BAD if shakes > 0.05 else Look.BRASS, 2.0, true)
	draw_set_transform(Vector2.ZERO)


## The little keg on the mooring of a tower that got its kit from a ship.
func _keg(tower: Tower) -> void:
	var at := tower.pos + Vector2(20, 13 + sin(_time * 1.3 + tower.pos.x * 0.05) * 1.6)
	draw_set_transform(Vector2.ZERO)
	draw_rect(Rect2(at - Vector2(6, 7), Vector2(12, 14)), Look.INK)
	draw_rect(Rect2(at - Vector2(4.5, 5.5), Vector2(9, 11)), Look.WOOD_LIGHT)
	draw_line(at + Vector2(-5, -2), at + Vector2(5, -2), Look.ACCENT, 1.6)
	draw_line(at + Vector2(-5, 3), at + Vector2(5, 3), Look.ACCENT, 1.6)


## A tower that is not there yet.
func _ghost(kind: String, part: String, at: Vector2, tint: Color) -> void:
	atlas.put(self, "mooring", at + Vector2(0, 13), tint)
	atlas.put(self, part, at + Vector2(0, 14 if kind == "lantern" else 0), tint, Vector2.ONE, 0.0 if kind == "lantern" else -0.4)


func _tower(tower: Tower) -> void:
	var bob := sin(_time * 1.3 + tower.pos.x * 0.05) * 1.6
	# under way it rides a little higher and leans into the turn
	var under_way := sin(PI * clampf(tower.sail, 0.0, 1.0))
	var lean := 0.16 * under_way * clampf((tower.plan.x - tower.sail_from.x) / 60.0, -1.0, 1.0)
	var at := tower.pos + Vector2(0, bob - 10.0 * under_way)
	# it pops up with a little overshoot when placed
	var grow := 1.0 if tower.born >= 1.0 else 1.0 + 0.35 * sin(tower.born * PI) - pow(1.0 - tower.born, 2.0)
	var size := Vector2.ONE * grow
	# the chosen one already looks like the level pointed at
	var grown := tower == chosen and pointed >= 0
	var path := pointed if grown else tower.path
	var level := pointed_level if grown else tower.level
	var part := Atlas.tower_part(tower.kind, path, level)
	var lit := Look.STORM if tower.kind == "lantern" and path != 1 else Color("ffb070")
	if grown and level > tower.level:
		atlas.put(self, "glow", at, Bake.glow(Look.ACCENT, 0.42 + 0.12 * sin(_time * 5.0)), Vector2.ONE * 1.3)
	atlas.put(self, "glow", at + Vector2(0, 30), Bake.glow(lit, 0.34), Vector2(0.85, 0.42))
	atlas.put(self, "mooring", at + Vector2(0, 13), Color.WHITE, size, lean)
	atlas.put(self, "glow", at + Vector2(0, 12), Bake.fade(Look.INK, 0.6), Vector2(0.42, 0.17))
	var kick := tower.kick
	match tower.kind:
		"needler":
			var back := Vector2.from_angle(tower.shown_aim) * -7.0 * kick * kick
			var turn := tower.shown_aim if not (path == 1 and level == 3) else tower.turned
			if tower.heat > 0.05:
				atlas.put(self, "glow", at, Bake.glow(Color("ff7a3c"), 0.75 * tower.heat), Vector2.ONE * (0.75 + 0.1 * sin(_time * 30.0) * tower.heat))
			atlas.put(self, part, at + back + Vector2(0, -2), Color.WHITE, size, turn)
		"mortar":
			var back := Vector2.from_angle(tower.shown_aim) * -9.0 * kick * kick
			atlas.put(self, part, at + back + Vector2(0, -3), Color.WHITE, size * Vector2(1.0 - 0.14 * kick, 1.0 + 0.1 * kick), tower.shown_aim)
		"bellows":
			# breathes in slowly while it waits, and out in one go
			var ready: float = 1.0 - clampf(tower.wait / float(tower.stats.cooldown), 0.0, 1.0)
			var breath := Vector2(0.86 + 0.16 * ready + 0.1 * kick, 0.82 + 0.34 * ready * ready - 0.12 * kick)
			var turn := tower.shown_aim
			atlas.put(self, part, at + Vector2(0, -2), Color.WHITE, size * breath, turn)
		"lantern":
			atlas.put(self, part, at + Vector2(0, 14), Color.WHITE, size, lean)
			var tall := 3.0 * level if path == 1 else 0.0
			var shine := 0.35 + 0.1 * sin(_time * 3.0 + tower.pos.y) + kick * 0.9
			atlas.put(self, "glow", at + Vector2(0, -14 - tall), Bake.glow(lit if path != 1 else Color("ffd078"), shine), Vector2.ONE * (0.6 + 0.35 * kick))
	# one spark of light per level on the mooring's rim, pale when it is not paid yet
	for i in level:
		var pip := at + Vector2((i - (level - 1) / 2.0) * 10.0, 26)
		atlas.put(self, "dot", pip, Bake.fade(Look.INK, 1.0), Vector2.ONE * 0.52)
		atlas.put(self, "dot", pip, Look.ACCENT if i < tower.level else Look.NEXT, Vector2.ONE * 0.36)


## The true reach in this wind (which 0) or the next (1): the circle the wind moves downwind,
## and the stretch of the route that lies in it.
func _reach(which: int, from: Vector2, stats: Dictionary, color: Color, strength: float) -> void:
	if stats.get("far", false):
		# no circle: its line is drawn with its deeds
		return
	var center := from + battle.outlook.winds[which] * float(stats.drift)
	_plain.draw_circle(center, stats.range, Color(color, 0.05 * strength), true, -1.0, true)
	_circle(center, stats.range, Color(color, 0.6 * strength), 1.6)
	var line := PackedVector2Array()
	for point in battle.outlook.routes[which].points:
		if point.distance_to(center) < stats.range:
			line.append(point)
		elif not line.is_empty():
			_light(line, color, strength)
			line.clear()
	_light(line, color, strength)
	if stats.get("aura", 0.0) > 0.0:
		_circle(from, stats.aura, Color(Look.ACCENT, 0.8 * strength), 2.0)


## A stretch of the route, lit softly.
func _light(line: PackedVector2Array, color: Color, strength: float) -> void:
	if line.size() < 2:
		return
	for width: float in [36.0, 24.0, 10.0]:
		_plain.draw_polyline(line, Color(color, 0.2 * strength), width, true)


## The way a tower will sail.
func _way(from: Vector2, to: Vector2, strength: float) -> void:
	if from.distance_to(to) > 20.0:
		_plain.draw_dashed_line(from, to, Color(Look.NEXT, 0.7 * strength), 2.0, 9.0, true, true)


func _draw_top() -> void:
	var ink := Look.ACCENT if battle.moves_for() == 0 else Look.NEXT
	var late := battle.late(battle.moves_for())
	for tower in battle.towers:
		if tower.mark > 0.0:
			# by the place it is about: a plan can miss too
			var at := tower.plan if tower.waiting() and ink == Look.NEXT else tower.pos
			var loud := clampf((tower.mark - QUIET) / (1.0 - QUIET), 0.0, 1.0)
			var wide := 33.0 + loud * (2.0 + 2.0 * sin(_time * 4.0))
			for i in 8:
				_top.draw_arc(at + Vector2(0, 4), wide, TAU * (i + 0.12) / 8.0, TAU * (i + 0.7) / 8.0, 8, Color(ink, tower.mark), 1.6 + 2.0 * loud, true)
			if loud > 0.0:
				_mark(at + Vector2(25, -25), Color(ink, loud))
		if tower.dull > 0.0:
			# in this wave most of its hits glance off
			var at := tower.pos + Vector2(25, -19)
			_top.draw_circle(at, 13.0, Color(Look.INK, 0.82 * tower.dull), true, -1.0, true)
			Marks.crossed_dart(_top, at, 9.0, Color(Color("d8b9c4"), tower.dull))
	if _said_left > 0.0 and dragged == null:
		_say([_said], [Color(_said_ink, minf(1.0, _said_left * 2.0))], _said_at)
	if placing != "" and battle.can_place(spot):
		_tell(placing, Tuning.TOWERS[placing].base, spot, spot, null)
	elif placing != "" and Rect2(Vector2.ZERO, Tuning.FIELD).has_point(spot) and spot.y < 620.0:
		_say([battle.refusal(spot)], [Look.BAD], spot)
	elif dragged and not battle.can_place(spot, dragged):
		if spot.distance_to(dragged.pos) >= 14.0:
			_say([battle.refusal(spot, dragged)], [Look.BAD], spot)
	elif dragged and dragged.stats.get("aura", 0.0) > 0.0:
		# a Beacon works through others: what counts is who stands in its light
		var row := [["wave %d" % (battle.wave + turn()), "%d in its light" % Bonds.lit(battle, dragged.stats, spot, true, dragged).size()],
			[Look.NEXT if turn() else Look.ACCENT, Look.CREAM]]
		_rows([_together(row, turn(), dragged.kind, dragged.stats, spot, dragged)], spot, _around(dragged.stats, spot, [turn()]))
	elif dragged:
		var row := _row("wave %d" % (battle.wave + turn()), turn(), dragged.kind, dragged.stats, spot, dragged)
		_rows([_together(row, turn(), dragged.kind, dragged.stats, spot, dragged)], spot, _around(dragged.stats, spot, [turn()]))
	elif chosen and pointed >= 0:
		var which := _shown_wind()
		var stats := _chosen_stats()
		if stats.get("fence", 0.0) <= 0.0 and battle.outlook.misses(which, stats, chosen.plan if which else chosen.pos):
			_say(["hardly reaches the river here"], [Look.BAD], chosen.pos)
		elif which == 1:
			_rows([_row("next", 1, chosen.kind, stats, chosen.plan, chosen)], chosen.plan)
		elif _promise(stats) != "":
			_say([_promise(stats)], [Look.ACCENT], chosen.pos)
		else:
			_tell(chosen.kind, stats, chosen.pos, chosen.plan, chosen)
	else:
		var shown := shown()
		if shown and shown.stats.get("aura", 0.0) > 0.0:
			if not shown.told.is_empty():
				_rows([_last(shown)], shown.pos)
		elif shown:
			_tell(shown.kind, shown.stats, shown.pos, shown.plan, shown)


## The tower that tells about itself now: the chosen one or the one pointed at, unless something else is said.
func shown() -> Tower:
	var tower := chosen if chosen else hovered
	return tower if tower and tower.sail >= 1.0 and _said_left <= 0.0 and placing == "" and dragged == null and pointed < 0 else null


## What became of it in the wave before, see Tally.
func _last(tower: Tower) -> Array:
	var good: int = tower.told.good
	return [["last", Tally.line(tower.told)], [Look.SOFT, Look.GOOD if good > 0 else Look.BAD if good < 0 else Look.CREAM]]


## What a tower meets in this wave and in the next, one line each.
func _tell(kind: String, stats: Dictionary, now: Vector2, next: Vector2, mover: Tower) -> void:
	var rows := [_together(_row("now", 0, kind, stats, now, mover), 0, kind, stats, now, mover)]
	if battle.outlook.winds[0].distance_to(battle.outlook.winds[1]) > 0.02:
		rows.append(_together(_row("next", 1, kind, stats, next, mover), 1, kind, stats, next, mover))
	if mover and not mover.told.is_empty():
		rows.push_front(_last(mover))
	_rows(rows, now, _around(stats, now, [0, 1]))


## What a label must keep free: the reach of a tower at this spot, and the rivers of these waves (0 this one, 1 the next).
func _around(stats: Dictionary, there: Vector2, waves: Array) -> Dictionary:
	return {"center": there + battle.outlook.winds[waves[0]] * float(stats.drift), "range": 60.0 if stats.get("far", false) else float(stats.range), "waves": waves}


## One line of it: [words, colours], for each kind that leads.
func _row(name_of: String, which: int, kind: String, stats: Dictionary, there: Vector2, mover: Tower) -> Array:
	var row := [[name_of], [Look.NEXT if which else Look.ACCENT]]
	var leaders := Waves.leads(battle.wave + which)
	var met := states(which, kind, stats, there, mover)
	for i in met.size():
		row[0].append(("%s " % Tuning.KINDS[leaders[i]].them if met.size() > 1 else "") + met[i].words)
		row[1].append(Look.GOOD if met[i].good > 0 else Look.BAD if met[i].good < 0 else Look.CREAM)
	return row


## Adds to such a line what this tower and another would make together there. Not found yet it is only a question mark.
func _together(row: Array, which: int, kind: String, stats: Dictionary, there: Vector2, mover: Tower) -> Array:
	for each in Carry.ahead(battle, which, kind, stats, there, mover):
		var known: bool = each.find in battle.found
		row[0].append(Carry.FINDS[each.find].words if known else "?")
		row[1].append(Look.ACCENT if known else Color(Look.NEXT, 0.7 + 0.3 * sin(_time * 5.0)))
	return row


## In a few words, what the path pointed at has to work with here, when that is not the balloons in its reach.
func _promise(stats: Dictionary) -> String:
	if stats.get("aura", 0.0) > 0.0:
		var count := Bonds.lit(battle, stats, chosen.pos, false, chosen).size()
		return "%s in its light" % ("none" if count == 0 else str(count))
	if stats.get("fence", 0.0) > 0.0:
		var count := Bonds.partners(battle, stats, chosen.pos, false, chosen).size()
		return "no lantern near" if count == 0 else "1 arc" if count == 1 else "%d arcs" % count
	if stats.get("far", false):
		var times: int = battle.outlook.sight(0, stats, chosen.pos)[2]
		return "meets it %s" % ("once" if times == 1 else "twice" if times == 2 else "%d times" % times)
	return ""


## A few words above the spot, each with its own colour.
func _say(words: Array, colors: Array, over: Vector2) -> void:
	_rows([[words, colors]], over)


## Where such a label covers the least: outside the reach, off the rivers and the towers. It stays on its side when another
## is hardly better.
func _beside(big: Vector2, around: Dictionary) -> Vector2:
	var asked_for := [big, around, room]
	if asked_for == _beside_of:
		return _beside_at
	_beside_of = asked_for
	var least := INF
	var best := _side
	for side: Vector2 in [Vector2(0, -1), Vector2(0, 1), Vector2(-1, 0), Vector2(1, 0), Vector2(-1, -1), Vector2(1, -1), Vector2(-1, 1), Vector2(1, 1)]:
		var off: Vector2 = side * (big / 2.0 + Vector2.ONE * (around.range * (1.0 if side.x == 0.0 or side.y == 0.0 else 0.75) + 8.0))
		var box := Rect2(around.center + off - big / 2.0, big)
		box.position = box.position.clamp(room.position, room.end - big)
		var bad := 0.0 if side == _side else 5.0
		# never over its own reach
		bad += maxf(0.0, around.range - around.center.distance_to(around.center.clamp(box.position, box.end)))
		var wide := box.grow(12.0)
		for which: int in around.waves:
			for point in battle.outlook.routes[which].points:
				bad += float(wide.has_point(point))
		for tower in battle.towers:
			bad += 12.0 * float(wide.has_point(tower.pos))
		if bad < least:
			least = bad
			best = side
			_beside_at = box.position
	_side = best
	return _beside_at


## The same with several lines: [words, colours] each. Their first words stand under each other.
## around: what the label must not cover, see _around. Without it, it stands right over the spot.
func _rows(rows: Array, over: Vector2, around := {}) -> void:
	var font := ThemeDB.fallback_font
	var gap := 14.0
	var first := 0.0
	var wide := 0.0
	for row: Array in rows:
		first = maxf(first, _wide(row[0][0]))
	for row: Array in rows:
		var long := first
		for word: String in row[0].slice(1):
			long += gap + _wide(word)
		wide = maxf(wide, long)
	var more := (rows.size() - 1) * 24.0
	var at := over + Vector2(-wide / 2.0, -50.0 - more if over.y - more > 175.0 else 66.0)
	at.x = clampf(at.x, 20.0, Tuning.FIELD.x - wide - 20.0)
	# above the dock
	at.y = minf(at.y, 586.0 - more)
	if not around.is_empty():
		at = _beside(Vector2(wide + 24, 30 + more), around) + Vector2(12, 21)
	_top.draw_style_box(Style.box(Look.PANEL, 10), Rect2(at + Vector2(-12, -21), Vector2(wide + 24, 30 + more)))
	for row: Array in rows:
		var x := at.x
		for i in row[0].size():
			_top.draw_string(font, Vector2(x, at.y), row[0][i], HORIZONTAL_ALIGNMENT_LEFT, -1, 19, row[1][i])
			x += gap + (first if i == 0 else _wide(row[0][i]))
		at.y += 24.0


func _wide(word: String) -> float:
	return ThemeDB.fallback_font.get_string_size(word, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x


## A crossed ring: it would miss the river of that ship.
func _mark(at: Vector2, color: Color) -> void:
	_top.draw_circle(at, 13.0, Color(Look.INK, 0.9 * color.a), true, -1.0, true)
	_top.draw_arc(at, 8.5, 0, TAU, 28, color, 2.4, true)
	_top.draw_line(at + Vector2(-5.8, 5.8), at + Vector2(5.8, -5.8), color, 2.4, true)


func _circle(center: Vector2, radius: float, color: Color, width: float) -> void:
	_plain.draw_arc(center, radius, 0, TAU, 96, color, width, true)
