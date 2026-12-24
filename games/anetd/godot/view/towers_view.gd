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
var advice := Advice.new()
var _time := 0.0
## A few words that stay for a moment where a tower was dropped: why it was refused, or when it sails.
var _said := ""
var _said_at := Vector2.ZERO
var _said_ink := Color.WHITE
var _said_left := 0.0
## What the place under the mouse is worth, and for which question that was worked out.
var _worth := 1.0
var _worth_of := []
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
	add_child(_top)


const QUIET := 0.35


func matters(tower: Tower) -> bool:
	return advice.towers.has(tower) and battle.phase != Battle.Phase.WAIT


## Says something for a moment at a place on the field.
func say(text: String, at: Vector2, ink: Color) -> void:
	_said = text
	_said_at = at
	_said_ink = ink
	_said_left = 2.6


## In a storm no tower sails: its chain shakes instead.
func rattle(tower: Tower) -> void:
	_rattled = tower
	_shaking = 1.0


## How much better all towers together do against the coming balloons with the dragged one at the mouse: 1 as before.
func worth() -> float:
	var now := [dragged, spot, battle.changes, battle.moves_for()]
	if now != _worth_of:
		_worth_of = now
		_worth = battle.outlook.gain(battle.moves_for(), battle.towers, dragged, spot)
	return _worth


func update(delta: float) -> void:
	_time += delta
	var late: Array = battle.late(battle.moves_for() if battle.phase != Battle.Phase.WAIT else 1) if asked == null else asked
	advice.update(battle)
	_said_left -= delta
	_shaking = move_toward(_shaking, 0.0, delta * 1.6)
	for tower in battle.towers:
		# the ones that matter most stand out, others that miss the river stay quiet
		var mark := 1.0 if (matters(tower) if asked == null else tower in late) else QUIET if tower in late else 0.0
		tower.mark = move_toward(tower.mark, mark, delta * 3.0)
		tower.kick = move_toward(tower.kick, 0.0, delta * 3.2)
		tower.born = move_toward(tower.born, 1.0, delta * 3.5)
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
		return {"kind": dragged.kind, "stats": dragged.stats, "spot": spot, "which": battle.moves_for(),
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
		var which := battle.moves_for()
		_way(dragged.pos, spot, 0.9)
		if which == 0 and changing and ok:
			_reach(1, spot, dragged.stats, Look.NEXT, 0.45)
		# it lights up where the tower does more than at the place it has
		var better := ok and worth() > 1.03
		_reach(which, spot, dragged.stats, Look.BAD if not ok else Look.NEXT if which else Look.ACCENT, 1.8 if better or not ok else 0.6)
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
				_mark(at + Vector2(25, -25), Color(ink, loud), tower in late or asked != null)
	if _said_left > 0.0 and dragged == null:
		_say([_said], [Color(_said_ink, minf(1.0, _said_left * 2.0))], _said_at)
	if placing != "" and battle.can_place(spot):
		var base: Dictionary = Tuning.TOWERS[placing].base
		var words := ["now " + _seconds(0, base, spot), "next " + _seconds(1, base, spot)]
		if battle.outlook.winds[0].distance_to(battle.outlook.winds[1]) < 0.02:
			words.resize(1)
		_say(words, [Look.ACCENT, Look.NEXT], spot)
	elif placing != "" and Rect2(Vector2.ZERO, Tuning.FIELD).has_point(spot) and spot.y < 620.0:
		_say([battle.refusal(spot)], [Look.BAD], spot)
	elif dragged and not battle.can_place(spot, dragged):
		if spot.distance_to(dragged.pos) >= 14.0:
			_say([battle.refusal(spot, dragged)], [Look.BAD], spot)
	elif dragged and dragged.stats.get("aura", 0.0) > 0.0:
		# a Beacon works through others: what counts is who stands in its light
		_say(["wave %d" % (battle.wave + battle.moves_for()), "%d in its light" % Bonds.lit(battle, dragged.stats, spot, true, dragged).size()],
			[Look.NEXT if battle.moves_for() else Look.ACCENT, Look.CREAM], spot)
	elif dragged:
		var which := battle.moves_for()
		var change := roundi((worth() - 1.0) * 100.0)
		_say(["wave %d" % (battle.wave + which), "no better against %s" % _them(which) if change in [-1, 0, 1, 2] else "%+d%% against %s" % [change, _them(which)]],
			[Look.NEXT if which else Look.ACCENT, Look.CREAM if change > 2 else Look.BAD if change < -2 else Look.SOFT], spot)
	elif chosen and pointed >= 0:
		var which := _shown_wind()
		var stats := _chosen_stats()
		if stats.get("fence", 0.0) <= 0.0 and battle.outlook.misses(which, stats, chosen.plan if which else chosen.pos):
			_say(["hardly reaches the river here"], [Look.BAD], chosen.pos)
		elif which == 1:
			_say(["next wave", _seconds(1, stats, chosen.plan) + " in reach"], [Look.NEXT, Look.CREAM], chosen.plan)
		else:
			_say([_promise(stats)], [Look.ACCENT], chosen.pos)


## Who leads this wave (0) or the next (1), in words.
func _them(which: int) -> String:
	return " and ".join(Waves.leads(battle.wave + which).map(func(kind: String) -> String: return Tuning.KINDS[kind].them))


## How long a plain balloon will be in reach.
func _seconds(which: int, stats: Dictionary, at: Vector2) -> String:
	return "%.1f s" % battle.outlook.seconds(which, stats, at, battle.wave)


## In a few words, what the path pointed at has to work with here.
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
	return _seconds(0, stats, chosen.pos) + " in reach"


## A few words above the spot, each with its own colour.
func _say(words: Array, colors: Array, over: Vector2) -> void:
	var font := ThemeDB.fallback_font
	var gap := 14.0
	var wide := -gap
	for word: String in words:
		wide += font.get_string_size(word, HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x + gap
	var at := over + Vector2(-wide / 2.0, -50.0 if over.y > 175.0 else 66.0)
	at.x = clampf(at.x, 20.0, Tuning.FIELD.x - wide - 20.0)
	# above the dock
	at.y = minf(at.y, 586.0)
	_top.draw_style_box(Style.box(Look.PANEL, 10), Rect2(at + Vector2(-12, -21), Vector2(wide + 24, 30)))
	for i in words.size():
		_top.draw_string(font, at, words[i], HORIZONTAL_ALIGNMENT_LEFT, -1, 19, colors[i])
		at.x += font.get_string_size(words[i], HORIZONTAL_ALIGNMENT_LEFT, -1, 19).x + gap


## Moving it is worth most: a crossed ring when it misses the river, else an arrow.
func _mark(at: Vector2, color: Color, crossed: bool) -> void:
	_top.draw_circle(at, 13.0, Color(Look.INK, 0.9 * color.a), true, -1.0, true)
	if crossed:
		_top.draw_arc(at, 8.5, 0, TAU, 28, color, 2.4, true)
		_top.draw_line(at + Vector2(-5.8, 5.8), at + Vector2(5.8, -5.8), color, 2.4, true)
	else:
		_top.draw_line(at + Vector2(0, 7), at + Vector2(0, -5), color, 2.6, true)
		_top.draw_polyline([at + Vector2(-5.5, -1), at + Vector2(0, -7), at + Vector2(5.5, -1)], color, 2.6, true)


func _circle(center: Vector2, radius: float, color: Color, width: float) -> void:
	_plain.draw_arc(center, radius, 0, TAU, 96, color, width, true)
