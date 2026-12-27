extends Control
## Before the harbour rises: what stays below, what comes along, and one of three pennants to choose.

signal risen(pennant: String)
signal later

const CARD := Vector2(300, 258)
const WIDE := 1000.0

var battle: Battle
var _picked := ""
var _names: Array = []
var _cards: Array[Button] = []
var _box := PanelContainer.new()
var _below := Style.label("", 18)
var _along := Style.label("", 18)
var _then := Style.label("", 17, Look.SOFT)
var _rise := Style.button("", 20)
var _time := 0.0


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	# nothing behind it can be clicked
	mouse_filter = Control.MOUSE_FILTER_STOP
	_box.add_theme_stylebox_override("panel", Style.box(Color(Look.PANEL, 0.97), 24, Color(1, 1, 1, 0.16), 28))
	var rows := VBoxContainer.new()
	rows.add_theme_constant_override("separation", 14)
	var title := Style.label("Let the harbour rise to a higher sky", 28)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	rows.add_child(title)
	var both := HBoxContainer.new()
	both.add_theme_constant_override("separation", 24)
	for entry: Array in [["Stays below", _below, Look.ROSE], ["Comes along", _along, Look.ACCENT]]:
		var part := VBoxContainer.new()
		part.size_flags_horizontal = Control.SIZE_EXPAND_FILL
		part.add_child(Style.label(entry[0], 16, entry[2]))
		entry[1].autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		entry[1].custom_minimum_size.x = 440
		part.add_child(entry[1])
		both.add_child(part)
	rows.add_child(both)
	var choose := Style.label("Choose a pennant. It gives and takes for ever, so build another way than before.", 18, Look.SOFT)
	choose.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	rows.add_child(choose)
	var line := HBoxContainer.new()
	line.alignment = BoxContainer.ALIGNMENT_CENTER
	line.add_theme_constant_override("separation", 14)
	for i in Ascent.OFFERS:
		line.add_child(_card(i))
	rows.add_child(line)
	_then.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	rows.add_child(_then)
	var ends := HBoxContainer.new()
	ends.alignment = BoxContainer.ALIGNMENT_CENTER
	ends.add_theme_constant_override("separation", 14)
	var no := Style.button("Not yet", 18)
	no.custom_minimum_size = Vector2(130, 50)
	no.pressed.connect(func() -> void: later.emit())
	ends.add_child(no)
	_rise.custom_minimum_size = Vector2(330, 50)
	_rise.pressed.connect(func() -> void: risen.emit(_picked))
	ends.add_child(_rise)
	rows.add_child(ends)
	_box.add_child(rows)
	add_child(_box)
	hide()


func _card(i: int) -> Button:
	var card := Style.button("")
	Style.dress(card, 16)
	card.custom_minimum_size = CARD
	card.pressed.connect(func() -> void:
		_picked = _names[i]
		_show_picked())
	var title := Style.label("", 21)
	title.position = Vector2(62, 14)
	var text := Style.label("", 17, Look.CREAM)
	text.position = Vector2(36, 54)
	var takes := Style.label("", 17, Look.ROSE.lightened(0.25))
	takes.position = Vector2(36, 128)
	var wants := Style.label("", 16, Look.NEXT)
	wants.position = Vector2(18, 204)
	for label: Label in [text, takes, wants]:
		label.size = Vector2(CARD.x - 18 - label.position.x, 60)
		label.autowrap_mode = TextServer.AUTOWRAP_WORD_SMART
		label.add_theme_constant_override("line_spacing", -1)
	for label: Label in [title, text, wants, takes]:
		card.add_child(label)
	card.draw.connect(func() -> void:
		if i >= _names.size():
			return
		# what it gives, and what it takes
		card.draw_line(Vector2(17, 67), Vector2(29, 67), Look.NEXT, 2.6, true)
		card.draw_line(Vector2(23, 61), Vector2(23, 73), Look.NEXT, 2.6, true)
		card.draw_line(Vector2(17, 141), Vector2(29, 141), Look.ROSE.lightened(0.15), 2.6, true)
		flag(card, Vector2(22, 14), Pennants.LIST[_names[i]].color, _time + i, 1.5)
		if _picked == _names[i]:
			card.draw_style_box(Style.box(Color(0, 0, 0, 0), 16, Look.ACCENT), Rect2(Vector2.ZERO, CARD))
			card.draw_style_box(Style.box(Color(0, 0, 0, 0), 15, Look.ACCENT), Rect2(Vector2.ONE, CARD - Vector2(2, 2))))
	_cards.append(card)
	return card


func open() -> void:
	_names = Ascent.offers(battle)
	_picked = ""
	for i in _cards.size():
		_cards[i].visible = i < _names.size()
		if i < _names.size():
			var info: Dictionary = Pennants.LIST[_names[i]]
			_cards[i].get_child(0).text = info.name
			_cards[i].get_child(1).text = info.text
			_cards[i].get_child(2).text = info.wants
			_cards[i].get_child(3).text = info.takes
	var count := battle.towers.size()
	_below.text = "%s and %d gold" % ["Your tower" if count == 1 else "All %d towers" % count, battle.gold]
	_along.text = "%sa lamp that makes every hit %d%% harder" % [
		"Your pennants, and " if battle.pennants.size() > 1 else "Your pennant, and " if battle.pennants else "The new pennant, and ",
		roundi((Ascent.lamp(battle.wave) - 1.0) * 100)]
	_then.text = "You begin in wave %d with %d gold, and nothing comes before you press Start. Waves you know come quicker." % [
		Ascent.start_wave(battle), Ascent.purse(battle)]
	_show_picked()
	show()


func _show_picked() -> void:
	_rise.disabled = _picked == ""
	_rise.text = "Choose a pennant first" if _picked == "" else "Rise with %s" % Pennants.LIST[_picked].name


func _process(delta: float) -> void:
	if not visible:
		return
	_time += delta
	_box.position = ((size - _box.size) / 2.0).round()
	queue_redraw()
	for card in _cards:
		card.queue_redraw()


func _draw() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(Look.INK, 0.45))


## A small pennant on its mast.
static func flag(on: Control, at: Vector2, color: Color, time: float, big := 1.0) -> void:
	on.draw_line(at, at + Vector2(0, 21) * big, Look.INK, 3.4 * big, true)
	on.draw_line(at, at + Vector2(0, 21) * big, Look.BRASS, 1.6 * big, true)
	var wave := sin(time * 3.0) * 1.4
	var shape: PackedVector2Array = [at + Vector2(1, 0) * big, at + Vector2(10, 3.0 + wave) * big, at + Vector2(20, 6.0 - wave * 0.6) * big,
		at + Vector2(10, 9.0 + wave) * big, at + Vector2(1, 12) * big]
	on.draw_colored_polygon(shape, color)
	shape.append(shape[0])
	on.draw_polyline(shape, Look.INK, 1.2, true)
