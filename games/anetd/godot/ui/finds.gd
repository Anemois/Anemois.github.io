extends Control
## The shelf at the bottom left: what towers can make together. Half in shadow until the player has seen it happen.

const WIDE := 52.0
const SIZE := 22.0
const SHADOW := Color("a08fc4")

var battle: Battle
var atlas: Atlas
## How much each medallion still shines because it was just found.
var _shine := {}
var _time := 0.0
## The small parts from the atlas need their own blending.
var _parts := Control.new()
var _signs := Control.new()


func _ready() -> void:
	size = Vector2(WIDE * Carry.FINDS.size(), WIDE)
	mouse_filter = Control.MOUSE_FILTER_STOP
	_parts.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_parts.material = Bake.premult()
	_parts.draw.connect(_draw_parts)
	add_child(_parts)
	_signs.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_signs.draw.connect(_draw_signs)
	add_child(_signs)


func update(delta: float, screen: Vector2) -> void:
	_time += delta
	position = Vector2(16, screen.y - 68)
	for which: String in _shine:
		_shine[which] = move_toward(_shine[which], 0.0, delta * 0.4)
	queue_redraw()
	_parts.queue_redraw()
	_signs.queue_redraw()


func show_new(which: String) -> void:
	_shine[which] = 1.0


## What the medallion under the mouse says, or "".
func pointed() -> String:
	var at := _under()
	if at < 0:
		return ""
	var which: String = Carry.FINDS.keys()[at]
	return Carry.FINDS[which].how if which in battle.found else Carry.FINDS[which].hint


func _under() -> int:
	var mouse := get_local_mouse_position()
	return int(mouse.x / WIDE) if is_visible_in_tree() and Rect2(Vector2.ZERO, size).has_point(mouse) else -1


func _center(i: int) -> Vector2:
	return Vector2(WIDE * (i + 0.5), WIDE / 2.0)


func _draw() -> void:
	var names: Array = Carry.FINDS.keys()
	for i in names.size():
		var at := _center(i)
		var known: bool = names[i] in battle.found
		var shine: float = _shine.get(names[i], 0.0)
		draw_circle(at, SIZE, Color(Look.PANEL, 0.86 if known else 0.55), true, -1.0, true)
		draw_arc(at, SIZE, 0, TAU, 48, Look.BRASS if known else Color(Look.SOFT, 0.55 if i == _under() else 0.28), 2.0 if known else 1.4, true)
		if shine > 0.0:
			draw_arc(at, SIZE + 16.0 * (1.0 - shine), 0, TAU, 48, Color(Look.ACCENT, shine), 3.0, true)


func _draw_parts() -> void:
	var names: Array = Carry.FINDS.keys()
	for i in names.size():
		var at := _center(i)
		if names[i] in battle.found:
			match names[i]:
				"live":
					atlas.put(_parts, "glow", at + Vector2(-3, 0), Bake.glow(Color("7fa4ff"), 0.9), Vector2(0.5, 0.36), -0.5)
					atlas.put(_parts, "dart", at + Vector2(9, -5), Color.WHITE, Vector2.ONE * 0.72, -0.5)
				"ride":
					atlas.put(_parts, "glow", at, Bake.glow(Color("ffdf9c"), 0.45), Vector2.ONE * 0.42)
					atlas.put(_parts, "dart", at + Vector2(-9, -7), Color.WHITE, Vector2.ONE * 0.6, PI + 0.6)
				"thunder":
					for puff in [Vector3(-8, -2, 0.27), Vector3(8, -2, 0.26), Vector3(-2, -8, 0.3), Vector3(5, -7, 0.26), Vector3(0, -2, 0.3)]:
						atlas.put(_parts, "puff", at + Vector2(puff.x, puff.y), Bake.fade(Color("a99bd6"), 1.0), Vector2.ONE * puff.z)
		else:
			# two towers, half in the shadow
			var kinds: Array = Carry.FINDS[names[i]].kinds
			for k in 2:
				atlas.put(_parts, kinds[k] + "0", at + Vector2(-9 + 18 * k, 7 if kinds[k] == "lantern" else 1), Bake.fade(SHADOW, 0.8), Vector2.ONE * 0.42, 0.0 if kinds[k] == "lantern" else -0.5)
	_parts.draw_set_transform(Vector2.ZERO)


## Question marks and lines, over the pictures.
func _draw_signs() -> void:
	var names: Array = Carry.FINDS.keys()
	for i in names.size():
		var at := _center(i)
		if names[i] not in battle.found:
			var seen := 0.75 + 0.15 * sin(_time * 1.6 - i * 0.9)
			_signs.draw_string(ThemeDB.fallback_font, at + Vector2(-5, 6), "?", HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Color(Look.CREAM, seen))
		elif names[i] == "thunder":
			_signs.draw_polyline([at + Vector2(2, 0), at + Vector2(-3, 7), at + Vector2(2, 7), at + Vector2(-2, 15)], Color.WHITE, 2.0)
		elif names[i] == "live":
			_signs.draw_polyline([at + Vector2(-15, 9), at + Vector2(-9, 3), at + Vector2(-8, 8), at + Vector2(-1, 1)], Color("dbe6ff"), 1.6)
		elif names[i] == "ride":
			var line := PackedVector2Array()
			for k in 13:
				line.append(at + Vector2(-9 + 1.9 * k, -7 + 9.0 * sin(k * 0.42) + 0.5 * k))
			_signs.draw_polyline(line, Color("ffdf9c"), 2.0)
