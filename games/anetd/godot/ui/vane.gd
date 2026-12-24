extends Control
## The wind now and the next one: an arrow each (longer when stronger) with its name, and who flies in it.
## Under them the course of the ship that was taken, for as long as it blows.

const ShipsPanel := preload("res://ui/ships_panel.gd")

const HALF := 316.0
## Where the balloons begin in each half.
const FLOCK := 240.0

var battle: Battle
var atlas: Atlas
## The balloons, in the atlas's own blending.
var _flock := Control.new()
var _turn := Vector2.ZERO
## Shortly after the last tower that missed got a better place.
var _solved := 0.0
var _late := 0
var _late_side := 0
## What _leaders found, by wave.
var _known := {}
var _known_course := {}


func _init() -> void:
	custom_minimum_size = Vector2(HALF * 2.0, 58)
	size = custom_minimum_size
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flock.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flock.material = Bake.premult()
	_flock.draw.connect(func() -> void:
		for which in 2:
			_fly_by(which))
	add_child(_flock)


func _process(delta: float) -> void:
	var late := battle.late(_side()).size()
	# only when the player did it, not when the wave changed
	_solved = 2.5 if late == 0 and _late > 0 and _late_side == _side() else _solved - delta
	_late = late
	_late_side = _side()
	_turn = battle.wind
	queue_redraw()
	_flock.queue_redraw()


## The kinds that lead a wave with how many of them come: [[kind, count]]. Kept, because it is asked every frame.
func _leaders(wave: int) -> Array:
	# a course may bring more of them
	if _known_course != battle.course:
		_known_course = battle.course.duplicate()
		_known.clear()
	if not _known.has(wave):
		var counts := {}
		for spawn: Array in battle.coming(wave):
			counts[spawn[1]] = int(counts.get(spawn[1], 0)) + 1
		var kinds := Waves.leads(wave).filter(func(kind: String) -> bool: return counts.has(kind))
		if counts.has("airship"):
			kinds.push_front("airship")
		_known[wave] = kinds.map(func(kind: String) -> Array: return [kind, counts[kind]])
	return _known[wave]


func _fly_by(which: int) -> void:
	var kinds := _leaders(battle.wave + which)
	var tint := Bake.fade(Color.WHITE, 1.0 if which == 1 or battle.phase == Battle.Phase.BREAK else 0.75)
	for i in kinds.size():
		var kind: String = kinds[i][0]
		var at := Vector2(which * HALF + FLOCK + 16.0 + i * 38.0, 28.0 if kinds.size() == 1 else 20.0)
		var size := Vector2.ONE * (0.72 if kinds.size() == 1 else 0.6)
		match kind:
			"airship":
				atlas.put(_flock, "airship", at, tint, Vector2.ONE * 0.2)
			"swift":
				atlas.put(_flock, "swift", at, tint * Tuning.LAYER_COLOR[2].lightened(0.12), size, 0.2)
			_:
				atlas.put(_flock, "plain2", at, tint, size)
				if kind == "plated":
					atlas.put(_flock, "plate", at, tint, size)
	_flock.draw_set_transform(Vector2.ZERO)


## The kind that leads the wave under the mouse, "" elsewhere.
func pointed() -> String:
	var at := get_local_mouse_position()
	if not is_visible_in_tree() or not Rect2(Vector2.ZERO, size).has_point(at):
		return ""
	var kinds := _leaders(battle.wave + int(at.x > HALF))
	var i := clampi(int((fposmod(at.x, HALF) - FLOCK) / 38.0), 0, kinds.size() - 1)
	return kinds[i][0]


## Before a wave moves are for the wind that is coming now, in a fight for the next one.
func _side() -> int:
	return 0 if battle.phase == Battle.Phase.BREAK else battle.moves_for()


## "3 of 7 miss it"
func _verdict() -> String:
	var count := battle.towers.size()
	if _late > 0:
		return "your tower misses" if count == 1 else "%d of %d miss it" % [_late, count]
	return "every tower reaches it" if _solved > 0.0 and count > 1 else ""


func _draw() -> void:
	draw_style_box(Style.box(Look.PANEL, 16), Rect2(Vector2.ZERO, size))
	var turning := battle.phase == Battle.Phase.BREAK
	_one(0.0, "now", Wind.title(battle.wind_of(battle.wave)), _turn, Look.CREAM, Look.ACCENT)
	_one(HALF, "next", Wind.title(battle.wind_of(battle.wave + 1)), battle.wind_of(battle.wave + 1), Look.SOFT, Look.NEXT)
	draw_line(Vector2(HALF - 3, 12), Vector2(HALF - 3, 46), Color(1, 1, 1, 0.14), 1.0)
	_course()
	if turning:
		draw_arc(Vector2(32, 29), 21, 0, TAU, 40, Color(Look.ACCENT, 0.8), 1.5, true)


## Its name and the winds that are still to come, this wave's first.
func _course() -> void:
	var from := maxi(battle.wave, int(battle.course.get("first", 0)))
	var count := int(battle.course.get("last", 0)) - from + 1
	if count <= 0:
		return
	var font := get_theme_default_font()
	var text: String = Courses.LIST[battle.course.course].name
	var wide := font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x + 24.0
	var box := Rect2((size.x - wide - count * 30.0 - 6.0) / 2.0, 63, wide + count * 30.0 + 6.0, 32)
	draw_style_box(Style.box(Color(Look.PANEL, 0.7), 12), box)
	draw_string(font, box.position + Vector2(14, 21), text, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Look.SOFT)
	for i in count:
		ShipsPanel.arrow(self, box.position + Vector2(wide + 12 + i * 30, 16), battle.wind_of(from + i), from + i == battle.wave)


func _one(x: float, head: String, text: String, wind: Vector2, ink: Color, color: Color) -> void:
	var center := Vector2(x + 32, 29)
	draw_circle(center, 20, Color(0, 0, 0, 0.25), true, -1.0, true)
	draw_arc(center, 20, 0, TAU, 40, Color(1, 1, 1, 0.16), 1.0, true)
	if wind.length() < 0.05:
		draw_circle(center, 4, color, true, -1.0, true)
	else:
		var way := wind.normalized()
		var side := way.orthogonal()
		var long := 8.0 + 8.0 * wind.length()
		var tip := center + way * long
		draw_line(center - way * long, tip - way * 5, color, 3.0, true)
		draw_colored_polygon([tip + way * 2, tip - way * 8 + side * 6, tip - way * 8 - side * 6], color)
	var font := get_theme_default_font()
	draw_string(font, Vector2(x + 60, 24), head, HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color(Look.SOFT, 0.9))
	if (x > 0.0) == (_side() == 1):
		draw_string(font, Vector2(x + 98, 24), _verdict(), HORIZONTAL_ALIGNMENT_LEFT, 150, 15, color)
	# the longest names ("Northwesterly, strong") are set a little smaller, or they would be cut off
	var fits := 17
	while fits > 12 and font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, fits).x > FLOCK - 66:
		fits -= 1
	draw_string(font, Vector2(x + 60, 45), text, HORIZONTAL_ALIGNMENT_LEFT, -1, fits, ink)
	var kinds := _leaders(battle.wave + int(x > 0.0))
	for i in kinds.size():
		var said := str(kinds[i][1])
		if kinds.size() == 1:
			draw_string(font, Vector2(x + FLOCK + 36, 35), "x" + said, HORIZONTAL_ALIGNMENT_LEFT, 44, 18, ink)
		else:
			draw_string(font, Vector2(x + FLOCK - 3 + i * 38, 53), said, HORIZONTAL_ALIGNMENT_CENTER, 38, 14, ink)
