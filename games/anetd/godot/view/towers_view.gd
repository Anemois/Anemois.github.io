extends Node2D
## Draws the towers, the reach of the chosen one, and the tower about to be placed.

var battle: Battle
var atlas: Atlas
var chosen: Tower = null
var hovered: Tower = null
## The kind being placed ("" for none) and where.
var placing := ""
var spot := Vector2.ZERO
var _time := 0.0
## Circles and lines, under the towers. Smooth edges need normal blending.
var _plain := Node2D.new()


func _ready() -> void:
	material = Bake.premult()
	_plain.show_behind_parent = true
	_plain.draw.connect(_draw_reaches)
	add_child(_plain)


func update(delta: float) -> void:
	_time += delta
	for tower in battle.towers:
		tower.kick = move_toward(tower.kick, 0.0, delta * 3.2)
		tower.born = move_toward(tower.born, 1.0, delta * 3.5)
		tower.shown_aim = lerp_angle(tower.shown_aim, tower.aim, 1.0 - exp(-delta * 16.0))
	queue_redraw()
	_plain.queue_redraw()


func _draw_reaches() -> void:
	if placing != "":
		var ok := battle.can_place(spot)
		var base: Dictionary = Tuning.TOWERS[placing].base
		_reach(spot, base, Look.CREAM if ok else Look.BAD, 1.0)
	elif chosen:
		_reach(chosen.pos, chosen.stats, Look.ACCENT, 1.0)
	elif hovered:
		_reach(hovered.pos, hovered.stats, Look.CREAM, 0.7)


func _draw() -> void:
	for tower in battle.towers:
		if tower.stats.get("aura", 0.0) > 0.0:
			var size: float = tower.stats.aura / 46.0
			atlas.put(self, "glow", tower.pos, Bake.glow(Color("ffb85e"), 0.26 + 0.03 * sin(_time * 2.0)), Vector2.ONE * size)

	for tower in battle.towers:
		_tower(tower)

	if placing != "":
		var tint := Bake.fade(Color.WHITE if battle.can_place(spot) else Color("ff8f86"), 0.85)
		atlas.put(self, "mooring", spot + Vector2(0, 13), tint)
		atlas.put(self, placing + "0", spot + Vector2(0, 14 if placing == "lantern" else 0), tint, Vector2.ONE, 0.0 if placing == "lantern" else -0.4)
	draw_set_transform(Vector2.ZERO)


func _tower(tower: Tower) -> void:
	var bob := sin(_time * 1.3 + tower.pos.x * 0.05) * 1.6
	var at := tower.pos + Vector2(0, bob)
	# it pops up with a little overshoot when placed
	var grow := 1.0 if tower.born >= 1.0 else 1.0 + 0.35 * sin(tower.born * PI) - pow(1.0 - tower.born, 2.0)
	var size := Vector2.ONE * grow
	var part := Atlas.tower_part(tower.kind, tower.path, tower.level)
	var lit := Look.STORM if tower.kind == "lantern" and tower.path != 1 else Color("ffb070")
	atlas.put(self, "glow", at + Vector2(0, 30), Bake.glow(lit, 0.34), Vector2(0.85, 0.42))
	atlas.put(self, "mooring", at + Vector2(0, 13), Color.WHITE, size)
	atlas.put(self, "glow", at + Vector2(0, 12), Bake.fade(Look.INK, 0.6), Vector2(0.42, 0.17))
	var kick := tower.kick
	match tower.kind:
		"needler":
			var back := Vector2.from_angle(tower.shown_aim) * -7.0 * kick * kick
			var turn := tower.shown_aim if not (tower.path == 1 and tower.level == 3) else _time * 2.5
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
			atlas.put(self, part, at + Vector2(0, 14), Color.WHITE, size)
			var tall := 3.0 * tower.level if tower.path == 1 else 0.0
			var shine := 0.35 + 0.1 * sin(_time * 3.0 + tower.pos.y) + kick * 0.9
			atlas.put(self, "glow", at + Vector2(0, -14 - tall), Bake.glow(lit if tower.path != 1 else Color("ffd078"), shine), Vector2.ONE * (0.6 + 0.35 * kick))
	# one spark of light per level on the mooring's rim
	for i in tower.level:
		var pip := at + Vector2((i - (tower.level - 1) / 2.0) * 10.0, 26)
		atlas.put(self, "dot", pip, Bake.fade(Look.INK, 1.0), Vector2.ONE * 0.52)
		atlas.put(self, "dot", pip, Look.ACCENT, Vector2.ONE * 0.36)


## The true reach: the circle the wind moves downwind, with a line from the tower to its middle.
func _reach(from: Vector2, stats: Dictionary, color: Color, strength: float) -> void:
	var center := from + battle.wind * float(stats.drift)
	_plain.draw_circle(center, stats.range, Color(color, 0.09 * strength), true, -1.0, true)
	_circle(center, stats.range, Color(color, 0.75 * strength), 2.0)
	if center.distance_to(from) > 8.0:
		_plain.draw_line(from, center, Color(color, 0.5 * strength), 2.0, true)
		_plain.draw_circle(center, 3.0, Color(color, 0.8 * strength), true, -1.0, true)
	if stats.get("aura", 0.0) > 0.0:
		_circle(from, stats.aura, Color(Look.ACCENT, 0.8 * strength), 2.0)


func _circle(center: Vector2, radius: float, color: Color, width: float) -> void:
	_plain.draw_arc(center, radius, 0, TAU, 96, color, width, true)
