extends Control
## The dock at the bottom while a tower is chosen, in place of the four cards: its two paths with all three levels each.
## Every level keeps its place, whatever is bought. A closed path makes room for the longer words of the other one.
## main.gd shows the level that is pointed at on the field.

signal wants_upgrade(path: int)
signal wants_sale
signal wants_close
## A click on the next level without the gold for it.
signal too_dear
## The mouse has come to a level.
signal looked(level: int)

const Cell := preload("res://ui/level_cell.gd")

const HIGH := 116.0
const WIDE := 1074.0
## What stays free at its right for Start and Call.
const FOR_START := 196.0
const TITLE := 27.0
const HEAD := 132.0
const GAP := 12.0
## Between the two paths, where it says "or": buying from one closes the other.
const OR := 24.0

var battle: Battle
var tower: Tower = null
## The path and the level under the mouse, -1 for none.
var pointed := -1
var pointed_level := 0
var cells: Array[Cell] = []
var _name := Style.label("", 17)
var _sell := Style.button("Sell", 16)
var _close := Style.button("Back", 16)
var _titles: Array[Label] = []
var _places: Array[Label] = []
var _more := Style.label("", 17)
var _more_title := Style.label("", 16, Look.ACCENT)
var _more_place := Style.label("", 15, Look.NEXT)


func _ready() -> void:
	size = Vector2(WIDE, HIGH)
	mouse_filter = Control.MOUSE_FILTER_STOP
	_name.position = Vector2(GAP + 2, 5)
	add_child(_name)
	for button: Button in [_sell, _close]:
		button.position = Vector2(GAP, 35 if button == _sell else 74)
		for state: String in ["normal", "hover", "pressed"]:
			var box: StyleBoxFlat = button.get_theme_stylebox(state).duplicate()
			box.set_content_margin_all(5)
			if state == "normal":
				box.bg_color = Color(1, 1, 1, 0.06)
			button.add_theme_stylebox_override(state, box)
		button.size = Vector2(HEAD - 12, 35)
		add_child(button)
	_sell.pressed.connect(func() -> void: wants_sale.emit())
	_close.pressed.connect(func() -> void: wants_close.emit())
	for path in 2:
		var left := _left(path)
		var title := Style.label("", 17)
		title.position = Vector2(left + 2, 2)
		var place := Style.label("", 14, Look.NEXT)
		place.position.y = 5
		_titles.append(title)
		_places.append(place)
		add_child(title)
		add_child(place)
		for level: int in [1, 2, 3]:
			var cell := Cell.new()
			cell.path = path
			cell.level = level
			cell.position = Vector2(left + (level - 1) * (Cell.SIZE.x + GAP), TITLE)
			cell.pressed.connect(_press.bind(cell))
			cell.mouse_entered.connect(func() -> void:
				_point(path, level)
				looked.emit(level))
			cell.mouse_exited.connect(func() -> void:
				if pointed == path and pointed_level == level:
					_point(-1, 0))
			cells.append(cell)
			add_child(cell)
	for label: Label in [_more_title, _more, _more_place]:
		add_child(label)
	_more.size = Vector2(_half() - 28, 48)
	_more.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	_more.add_theme_constant_override("line_spacing", -3)
	hide()


func _half() -> float:
	return Cell.SIZE.x * 3 + GAP * 2


func _left(path: int) -> float:
	return GAP + HEAD + path * (_half() + OR)


## At the bottom of the window. Its right end is where the last card ends, and Sell and Back lie left of the first one,
## so that a double click on them can't pick a card.
func settle(screen: Vector2) -> void:
	position = Vector2(minf(screen.x / 2.0 + 444.0, screen.x - FOR_START) - WIDE, screen.y - HIGH).round()


func under(mouse: Vector2) -> bool:
	return visible and Rect2(position, size).has_point(mouse)


func open(chosen: Tower) -> void:
	if chosen != tower:
		forget()
	tower = chosen
	visible = tower != null
	refresh()


## Nothing is pointed at while a tower hangs at the mouse.
func forget() -> void:
	if pointed >= 0:
		_point(-1, 0)


func _point(path: int, level: int) -> void:
	pointed = path
	pointed_level = level
	for cell in cells:
		cell.meant = cell.path == path and cell.level == level
		cell.queue_redraw()
	_tell()


## Only the next level can be bought, and only by a click on itself.
func _press(cell: Cell) -> void:
	if cell.ready_to_buy():
		wants_upgrade.emit(cell.path)
		# from here on it is about the next one, until the mouse moves on
		forget()
	elif cell.state == Cell.State.NEXT:
		too_dear.emit()


func refresh() -> void:
	if tower == null:
		return
	_name.text = Tuning.TOWERS[tower.kind].name
	_sell.text = "Sell  %d" % tower.sell_value()
	for cell in cells:
		cell.visible = tower.path in [-1, cell.path]
		cell.show_level(tower, battle.level_cost(tower, cell.path), battle.gold, Plain.pace(battle))
	_tell()


## The words around the cells: where the level pointed at, or else the next one, wants to be.
func _tell() -> void:
	if tower == null:
		return
	var info: Dictionary = Tuning.TOWERS[tower.kind]
	var open_both := tower.path < 0
	for path in 2:
		_titles[path].visible = tower.path in [-1, path]
		_titles[path].text = info.paths[path].name
		_places[path].visible = open_both
		_places[path].text = info.paths[path].levels[pointed_level - 1 if pointed == path else 0].place
		_places[path].position.x = _titles[path].position.x + _titles[path].get_minimum_size().x + 32.0
	for label: Label in [_more_title, _more, _more_place]:
		label.visible = not open_both
	if not open_both:
		var level := pointed_level if pointed >= 0 else mini(tower.level + 1, 3)
		var at: Dictionary = info.paths[tower.path].levels[level - 1]
		var left := _left(1 - tower.path) + 14.0
		_more_title.text = "Level %d%s" % [level, "" if level > tower.level else ", yours"]
		_more_title.position = Vector2(left, 7)
		_more.text = at.text
		_more.position = Vector2(left, 30)
		_more_place.text = at.place
		_more_place.position = Vector2(left + 18, 85)
	queue_redraw()


func _draw() -> void:
	if tower == null:
		return
	var back := Style.box(Color(Look.PANEL, 0.95), 18, Color(1, 1, 1, 0.16))
	back.corner_radius_bottom_left = 0
	back.corner_radius_bottom_right = 0
	draw_style_box(back, Rect2(0, 0, WIDE, HIGH + 2))
	for cell in cells:
		if cell.visible and cell.level > 1:
			# the step from the level before it
			var at := cell.position + Vector2(-GAP / 2.0, Cell.SIZE.y / 2.0)
			var ink := Look.ACCENT if cell.state != Cell.State.LATER else Color(Look.SOFT, 0.45)
			draw_polyline([at + Vector2(-2.5, -5), at + Vector2(2.5, 0), at + Vector2(-2.5, 5)], ink, 2.0, true)
	if tower.path < 0:
		for path in 2:
			_pin(_places[path].position + Vector2(-10, 10))
		draw_string(get_theme_default_font(), Vector2(_left(1) - OR, TITLE + Cell.SIZE.y / 2.0 + 5.0), "or", HORIZONTAL_ALIGNMENT_CENTER, OR, 14, Look.SOFT)
	else:
		draw_style_box(Style.box(Color(0, 0, 0, 0.16), 12, Color(1, 1, 1, 0.05)), Rect2(_left(1 - tower.path), 7, _half(), HIGH - 14))
		_pin(_more_place.position + Vector2(-10, 10))


## A small pin on the map, for the line that says where.
func _pin(at: Vector2) -> void:
	draw_colored_polygon([at + Vector2(-4.4, 0), at + Vector2(4.4, 0), at + Vector2(0, 8.5)], Look.NEXT)
	draw_circle(at + Vector2(0, -1.5), 5.0, Look.NEXT, true, -1.0, true)
	draw_circle(at + Vector2(0, -1.5), 1.9, Look.PANEL.darkened(0.3), true, -1.0, true)
