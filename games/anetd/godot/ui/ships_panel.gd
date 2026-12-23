extends Control
## The three ships to choose from, in the place of the tower cards and the vane: the field stays free, as the choice
## is made there.
## Pointing at a ship (or tapping it) shows its first wind on the field; its button takes it.

signal taken(which: int)
signal later

const CARD := Vector2(404, 128)
const GAP := 12.0

var battle: Battle
var atlas: Atlas
## The ship whose wind is shown on the field, -1 for none.
var shown := -1
var _pointed := -1
var _cards: Array[Button] = []
var _takes: Array[Button] = []
var _head := PanelContainer.new()
var _title := Style.label("", 18)
var _line := Style.label("Point at one to see its first wind on the field.", 16, Look.SOFT)
var _later := Style.button("Later", 17)
## The towers that would miss each ship's first wind, and when that was counted.
var _missing: Array[Array] = [[], [], []]
var _counted := -1
var _away := 0
var _gold := 0
var _counting := 0.0


func _ready() -> void:
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	for i in Courses.OFFERS:
		var card := Style.button("")
		Style.dress(card, 16)
		card.custom_minimum_size = CARD
		card.size = CARD
		card.mouse_entered.connect(func() -> void: _pointed = i)
		card.pressed.connect(func() -> void: shown = i)
		card.draw.connect(_draw_card.bind(card, i))
		var take := Style.button("Take it", 17)
		take.size = Vector2(92, 40)
		take.position = CARD - Vector2(102, 48)
		take.mouse_entered.connect(func() -> void: _pointed = i)
		take.pressed.connect(func() -> void: taken.emit(i))
		card.add_child(take)
		add_child(card)
		_cards.append(card)
		_takes.append(take)
	_head.add_theme_stylebox_override("panel", Style.box(Color(Look.PANEL, 0.94), 16, Color(1, 1, 1, 0.14), 14))
	var row := HBoxContainer.new()
	row.add_theme_constant_override("separation", 18)
	var rows := VBoxContainer.new()
	rows.add_theme_constant_override("separation", -2)
	rows.add_child(_title)
	rows.add_child(_line)
	row.add_child(rows)
	_later.custom_minimum_size = Vector2(76, 38)
	_later.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	_later.pressed.connect(func() -> void: later.emit())
	row.add_child(_later)
	_head.add_child(row)
	add_child(_head)
	hide()


## away: how long the player was gone and what that earned, 0 when they just clicked the pier.
func open(away := 0, gold := 0) -> void:
	_away = away
	_gold = gold
	_counting = 0.0
	_pointed = -1
	shown = 0
	_counted = -1
	_title.text = "Three ships have come in, each on another wind."
	show()


func close() -> void:
	hide()
	shown = -1


func update(delta: float, screen: Vector2) -> void:
	if not visible or battle.ships.is_empty():
		return
	if _pointed >= 0:
		shown = _pointed
		_pointed = -1
	if _counted != battle.changes:
		_counted = battle.changes
		for i in Courses.OFFERS:
			_missing[i] = Courses.missing(battle, battle.ships[i])
	if _away > 0:
		# the gold counts up, quickly at first
		_counting = minf(1.0, _counting + delta / 1.6)
		_title.text = "Away for %s: the harbour earned %d gold." % [
			Away.span(_away), roundi(_gold * (1.0 - pow(1.0 - _counting, 3.0)))]
	_line.text = ("Three ships came in. " if _away > 0 else "") + "Point at one to see its first wind on the field."
	_head.reset_size()
	_head.position = Vector2(roundf(clampf((screen.x - _head.size.x) / 2.0, 342.0, screen.x - 286.0 - _head.size.x)), 11)
	var left := (screen.x - CARD.x * 3 - GAP * 2) / 2.0
	for i in _cards.size():
		_cards[i].position = Vector2(left + i * (CARD.x + GAP), screen.y - CARD.y - 10)
		_cards[i].queue_redraw()


## The wind that the field should show, and the towers that would miss it.
func wind() -> Vector2:
	return battle.ships[shown].winds[0]


func missing() -> Array:
	return _missing[shown]


func _draw_card(card: Button, i: int) -> void:
	if battle.ships.is_empty():
		return
	var offer := battle.ships[i]
	var info: Dictionary = Courses.LIST[offer.course]
	var font := get_theme_default_font()
	var left := HORIZONTAL_ALIGNMENT_LEFT
	card.draw_string(font, Vector2(16, 30), info.name, left, 180, 21, Look.CREAM)
	for k in Courses.WAVES:
		arrow(card, Vector2(CARD.x - 30 - (Courses.WAVES - 1 - k) * 33, 24), offer.winds[k], k == 0)
	card.draw_string(font, Vector2(16, 57), info.text, left, CARD.x - 28, 16, Look.SOFT)
	card.draw_circle(Vector2(22, 78), 5.0, Look.ACCENT, true, -1.0, true)
	card.draw_string(font, Vector2(34, 84), "Cargo: " + Courses.cargo_text(battle, offer), left, CARD.x - 140, 16, Look.ACCENT)
	var late := _missing[i].size()
	var count := battle.towers.size()
	var text := "Every tower reaches its first wind"
	if count == 0:
		text = "No towers stand here yet"
	elif late > 0:
		text = "%d of %d towers miss its first wind" % [late, count]
	card.draw_circle(Vector2(22, 105), 5.0, Look.BAD if late > 0 else Look.NEXT, true, -1.0, true)
	card.draw_string(font, Vector2(34, 111), text, left, CARD.x - 140, 16, Look.NEXT)
	if shown == i:
		card.draw_style_box(Style.box(Color(0, 0, 0, 0), 16, Look.NEXT), Rect2(Vector2.ZERO, CARD))


## One of the five winds, small.
static func arrow(card: CanvasItem, center: Vector2, wind: Vector2, first: bool) -> void:
	var color := Look.NEXT if first else Color(Look.NEXT, 0.6)
	card.draw_circle(center, 14, Color(0, 0, 0, 0.28), true, -1.0, true)
	if first:
		card.draw_arc(center, 14, 0, TAU, 32, Color(Look.NEXT, 0.7), 1.2, true)
	if wind.length() < 0.05:
		card.draw_circle(center, 3, color, true, -1.0, true)
		return
	var way := wind.normalized()
	var side := way.orthogonal()
	var tip := center + way * (6.0 + 6.0 * wind.length())
	card.draw_line(center - way * (4.0 + 6.0 * wind.length()), tip - way * 4, color, 2.2, true)
	card.draw_colored_polygon([tip, tip - way * 7 + side * 4.5, tip - way * 7 - side * 4.5], color)
