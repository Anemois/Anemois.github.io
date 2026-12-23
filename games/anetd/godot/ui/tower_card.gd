extends Button
## One tower in the bar at the bottom: icon, name, price and its key.

var kind := ""
var number := 1
var atlas: Atlas
var battle: Battle
var picked := false
var _icon := Control.new()
var _ready_glow := 0.0


func _init() -> void:
	custom_minimum_size = Vector2(212, 70)
	focus_mode = Control.FOCUS_NONE
	Style.dress(self, 16)
	action_mode = BaseButton.ACTION_MODE_BUTTON_PRESS


func _ready() -> void:
	_icon.material = Bake.premult()
	_icon.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_icon.draw.connect(_draw_icon)
	add_child(_icon)


func _draw_icon() -> void:
	var tint := Color.WHITE if _enough() else Bake.fade(Color(0.75, 0.7, 0.85), 0.45)
	atlas.put(_icon, "mooring", Vector2(39, 44), tint, Vector2.ONE * 0.82)
	if kind == "lantern":
		atlas.put(_icon, "lantern0", Vector2(39, 45), tint, Vector2.ONE * 0.82)
	else:
		atlas.put(_icon, kind + "0", Vector2(39, 32), tint, Vector2.ONE * 0.82, -0.35)


func _enough() -> bool:
	return battle.gold >= battle.cost_of(kind)


func refresh() -> void:
	queue_redraw()
	_icon.queue_redraw()


func _draw() -> void:
	var font := get_theme_default_font()
	var enough := _enough()
	draw_string(font, Vector2(76, 31), Tuning.TOWERS[kind].name, HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Look.CREAM if enough else Color(Look.SOFT, 0.6))
	draw_circle(Vector2(83, 48), 5.5, Look.ACCENT if enough else Color(Look.SOFT, 0.4), true, -1.0, true)
	draw_string(font, Vector2(94, 54), "free" if battle.free_towers > 0 else str(battle.cost_of(kind)), HORIZONTAL_ALIGNMENT_LEFT, -1, 18, Look.ACCENT if enough else Color(Look.SOFT, 0.6))
	draw_string(font, Vector2(size.x - 24, 54), str(number), HORIZONTAL_ALIGNMENT_LEFT, -1, 15, Color(Look.SOFT, 0.6))
	if picked:
		draw_style_box(Style.box(Color(0, 0, 0, 0), 16, Look.ACCENT), Rect2(Vector2.ZERO, size))
