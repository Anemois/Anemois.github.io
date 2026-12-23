extends PanelContainer
## The panel beside a clicked tower: its two paths and Sell. Each path says what the next level does and where
## the tower then wants to be. main.gd shows the one that is pointed at on the field.

signal wants_upgrade(path: int)
signal wants_sale

const WIDTH := 330.0

var battle: Battle
var tower: Tower = null
## The path under the mouse, -1 for none.
var pointed := -1
var _reach := 0.0
var _name := Style.label("", 21)
var _paths: Array[Button] = []
var _titles: Array[Label] = []
var _texts: Array[Label] = []
var _places: Array[Label] = []
var _prices: Array[Label] = []
var _sell := Style.button("Sell", 17)


func _ready() -> void:
	add_theme_stylebox_override("panel", Style.box(Color(Look.PANEL, 0.95), 18, Color(1, 1, 1, 0.16), 16))
	custom_minimum_size.x = WIDTH
	mouse_filter = Control.MOUSE_FILTER_STOP
	var rows := VBoxContainer.new()
	rows.add_theme_constant_override("separation", 9)
	add_child(rows)
	var head := HBoxContainer.new()
	_name.size_flags_horizontal = Control.SIZE_EXPAND_FILL
	head.add_child(_name)
	_sell.pressed.connect(func() -> void: wants_sale.emit())
	head.add_child(_sell)
	rows.add_child(head)
	for i in 2:
		rows.add_child(_path_button(i))
	hide()


func _path_button(path: int) -> Button:
	var made := Style.button("")
	made.custom_minimum_size = Vector2(WIDTH - 34, 108)
	made.pressed.connect(func() -> void: wants_upgrade.emit(path))
	made.mouse_entered.connect(func() -> void: pointed = path)
	made.mouse_exited.connect(func() -> void:
		if pointed == path:
			pointed = -1)
	var title := Style.label("", 18)
	title.position = Vector2(14, 8)
	var price := Style.label("", 18, Look.ACCENT)
	price.position = Vector2(WIDTH - 34 - 134, 8)
	price.size.x = 120
	price.horizontal_alignment = HORIZONTAL_ALIGNMENT_RIGHT
	var text := Style.label("", 16, Look.SOFT)
	text.position = Vector2(14, 36)
	text.size = Vector2(WIDTH - 62, 66)
	text.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	text.add_theme_constant_override("line_spacing", -2)
	var place := Style.label("", 15, Look.NEXT)
	place.position.x = 32
	place.size.x = WIDTH - 80
	place.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
	place.add_theme_constant_override("line_spacing", -2)
	for label: Label in [title, price, text, place]:
		made.add_child(label)
	made.draw.connect(func() -> void:
		# three marks: how far this path is
		if tower == null:
			return
		var done := tower.level if tower.path == path else 0
		for i in 3:
			var at := Vector2(24 + title.get_minimum_size().x + i * 13, 21)
			made.draw_circle(at, 4.0, Look.ACCENT if i < done else Color(1, 1, 1, 0.2), true, -1.0, true)
		if place.text != "":
			# a small pin on the map, for the line that says where
			var pin := Vector2(21, place.position.y + 9)
			made.draw_colored_polygon([pin + Vector2(-4.4, 0), pin + Vector2(4.4, 0), pin + Vector2(0, 8.5)], Look.NEXT)
			made.draw_circle(pin + Vector2(0, -1.5), 5.0, Look.NEXT, true, -1.0, true)
			made.draw_circle(pin + Vector2(0, -1.5), 1.9, Look.PANEL.darkened(0.3), true, -1.0, true))
	_paths.append(made)
	_titles.append(title)
	_texts.append(text)
	_places.append(place)
	_prices.append(price)
	return made


func open(chosen: Tower) -> void:
	tower = chosen
	pointed = -1
	visible = tower != null
	if tower:
		# the widest reach it can buy next; not changed by buying, so that the buttons stay under the mouse
		_reach = tower.stats.range
		for i in 2:
			if tower.price(i) >= 0:
				_reach = maxf(_reach, Tuning.stats(tower.kind, i, tower.level + 1).range)
		_reach += 14.0
	refresh()


func refresh() -> void:
	if tower == null:
		return
	var info: Dictionary = Tuning.TOWERS[tower.kind]
	_name.text = info.name
	_sell.text = "Sell  %d" % tower.sell_value()
	for i in 2:
		var path: Dictionary = info.paths[i]
		var cost := battle.level_cost(tower, i)
		var closed := tower.path >= 0 and tower.path != i
		_paths[i].visible = not closed
		_titles[i].text = path.name
		_prices[i].text = "full" if cost < 0 else "free" if cost == 0 else str(cost)
		var enough := cost >= 0 and battle.gold >= cost
		_paths[i].disabled = not enough
		_prices[i].add_theme_color_override("font_color", Look.ACCENT if enough else Color(Look.SOFT, 0.6))
		_titles[i].add_theme_color_override("font_color", Look.CREAM if enough or cost < 0 else Color(Look.CREAM, 0.6))
		var level := mini(tower.level if tower.path == i else 0, 2)
		_texts[i].text = path.levels[level].text
		_places[i].text = path.levels[level].place
		_places[i].position.y = 40 + _texts[i].get_line_count() * 21
		_paths[i].custom_minimum_size.y = _places[i].position.y + 14 + _places[i].get_line_count() * 19
		_paths[i].queue_redraw()
	reset_size()


## Beside the tower's reach (at: the tower on the screen), so that the panel doesn't hide what a path would do.
## Always fully in the window.
func settle(at: Vector2, screen: Vector2) -> void:
	var most := screen.x - size.x - 12.0
	var middle := at.x + battle.wind.x * float(tower.stats.drift)
	var x := maxf(at.x + 76.0, middle + _reach)
	if x > most:
		x = minf(at.x - 76.0, middle - _reach) - size.x
	if x < 12.0:
		x = at.x + 76.0 if at.x + 76.0 <= most else at.x - 76.0 - size.x
	position = Vector2(clampf(x, 12.0, most), clampf(at.y - size.y * 0.5, 84.0, screen.y - size.y - 104.0)).round()
