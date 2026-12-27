extends Control
## The three ships to choose from, in the place of the tower cards and the vane: the field stays free, as the choice
## is made there.
## Each card says what its course gives and what it takes. Its five winds are coloured by how many of the player's own
## towers miss them. Pointing at a ship or at one of its winds (or tapping it) shows that river on the field, with the
## towers that miss it and those that the ship would serve; its button takes it.

signal taken(which: int)
signal later

const CARD := Vector2(404, 150)
const GAP := 12.0

var battle: Battle
var atlas: Atlas
## The ship whose wind is shown on the field, -1 for none.
var shown := -1
## Which of its five winds.
var day := 0
var _pointed := -1
var _cards: Array[Button] = []
var _takes: Array[Button] = []
var _head := PanelContainer.new()
var _title := Style.label("", 18)
var _line := Style.label("Point at a wind to see who misses it.", 16, Look.SOFT)
var _later := Style.button("Later", 17)
## The towers that would miss each wind of each ship, those that a ship would serve, and when that was counted.
var _missing: Array[Array] = [[], [], []]
var _served: Array[Array] = [[], [], []]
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
		card.pressed.connect(func() -> void: _pointed = i)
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
	day = 0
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
		if shown != _pointed:
			day = 0
		shown = _pointed
		_pointed = -1
	var at := _cards[shown].get_local_mouse_position()
	if Rect2(Vector2.ZERO, CARD).has_point(at):
		day = _day_at(at)
	if _counted != battle.changes:
		_counted = battle.changes
		for i in Courses.OFFERS:
			_missing[i] = range(Courses.WAVES).map(func(k: int) -> Array: return Courses.missing(battle, battle.ships[i], k))
			_served[i] = Courses.served(battle, battle.ships[i])
	if _away > 0:
		# the gold counts up, quickly at first
		_counting = minf(1.0, _counting + delta / 1.6)
		_title.text = "Away for %s: the harbour earned %d gold." % [
			Away.span(_away), roundi(_gold * (1.0 - pow(1.0 - _counting, 3.0)))]
	_line.text = ("Three ships came in. " if _away > 0 else "") + "Point at a wind to see who misses it."
	_head.reset_size()
	_head.position = Vector2(roundf(clampf((screen.x - _head.size.x) / 2.0, 342.0, screen.x - 286.0 - _head.size.x)), 11)
	var left := (screen.x - CARD.x * 3 - GAP * 2) / 2.0
	for i in _cards.size():
		_cards[i].position = Vector2(left + i * (CARD.x + GAP), screen.y - CARD.y - 10)
		_cards[i].queue_redraw()


## The wind that the field should show, the towers that would miss it, and those that the ship serves.
func wind() -> Vector2:
	return battle.ships[shown].winds[day]


func missing() -> Array:
	return _missing[shown][day] if _missing[shown] else []


func served() -> Array:
	return _served[shown]


static func _spot(k: int) -> Vector2:
	return Vector2(CARD.x - 28 - (Courses.WAVES - 1 - k) * 34, 21)


## The wind under the mouse, or the first one anywhere else on the card.
static func _day_at(at: Vector2) -> int:
	var k := roundi((at.x - _spot(0).x) / 34.0)
	return k if at.y < 58.0 and k >= 0 and k < Courses.WAVES else 0


## Pale blue: all reach it. Gold: some miss it. Red: a third or more do.
func _ink(late: int) -> Color:
	return Look.NEXT if late == 0 else Look.BAD if late * 3 >= battle.towers.size() else Look.ACCENT


func _draw_card(card: Button, i: int) -> void:
	if battle.ships.is_empty() or _missing[i].is_empty():
		return
	var offer := battle.ships[i]
	var info: Dictionary = Courses.LIST[offer.course]
	var font := get_theme_default_font()
	card.draw_string(font, Vector2(16, 28), info.name, HORIZONTAL_ALIGNMENT_LEFT, 200, 21, Look.CREAM)
	_line_of(card, info.text, Vector2(16, 50), 206, Look.SOFT)
	var on := day if shown == i else 0
	for k in Courses.WAVES:
		var late: int = _missing[i][k].size()
		arrow(card, _spot(k), offer.winds[k], k == on and shown == i, _ink(late))
		var said := str(late) if late > 0 else "all" if battle.towers.size() > 0 else ""
		card.draw_string(font, _spot(k) + Vector2(-17, 30), said, HORIZONTAL_ALIGNMENT_CENTER, 34, 14, _ink(late))
	_sign(card, 68, true)
	_line_of(card, Courses.gift_text(battle, offer), Vector2(34, 73), CARD.x - 48, Look.CREAM)
	_sign(card, 90, false)
	_line_of(card, info.price, Vector2(34, 95), CARD.x - 48, Look.ROSE.lightened(0.25))
	_crate(card, Vector2(22, 112))
	_line_of(card, Courses.cargo_text(battle, offer), Vector2(34, 117), CARD.x - 140, Look.ACCENT)
	var late: int = _missing[i][on].size()
	var count := battle.towers.size()
	var wave := Courses.first_wave(battle) + on
	var text := "Wave %d: every tower reaches it" % wave
	if count == 0:
		text = "No towers stand here yet"
	elif late > 0:
		text = "Wave %d: %d of %d towers miss it" % [wave, late, count]
	card.draw_circle(Vector2(22, 134), 5.0, _ink(late), true, -1.0, true)
	_line_of(card, text, Vector2(34, 139), CARD.x - 142, Look.NEXT)
	if shown == i:
		card.draw_style_box(Style.box(Color(0, 0, 0, 0), 16, Look.NEXT), Rect2(Vector2.ZERO, CARD))


## A line that is set a little smaller when it would not fit.
static func _line_of(card: Control, text: String, at: Vector2, wide: float, ink: Color) -> void:
	var font := card.get_theme_default_font()
	card.draw_string(font, at, text, HORIZONTAL_ALIGNMENT_LEFT, -1, fits(font, text, wide), ink)


static func fits(font: Font, text: String, wide: float, most := 16) -> int:
	while most > 11 and font.get_string_size(text, HORIZONTAL_ALIGNMENT_LEFT, -1, most).x > wide:
		most -= 1
	return most


## A plus before what a course gives, a minus before what it takes.
static func _sign(card: Control, y: float, gives: bool) -> void:
	var ink := Look.NEXT if gives else Look.ROSE.lightened(0.15)
	card.draw_line(Vector2(17, y), Vector2(27, y), ink, 2.4, true)
	if gives:
		card.draw_line(Vector2(22, y - 5), Vector2(22, y + 5), ink, 2.4, true)


static func _crate(card: Control, at: Vector2) -> void:
	card.draw_rect(Rect2(at - Vector2(6, 5), Vector2(12, 10)), Look.ACCENT, false, 1.8, true)
	card.draw_line(at + Vector2(-6, 0), at + Vector2(6, 0), Look.ACCENT, 1.4, true)


## One of the five winds, small.
static func arrow(card: CanvasItem, center: Vector2, wind: Vector2, first: bool, ink := Color(0, 0, 0, 0)) -> void:
	var color := ink if ink.a > 0.0 else Look.NEXT if first else Color(Look.NEXT, 0.6)
	card.draw_circle(center, 14, Color(0, 0, 0, 0.28), true, -1.0, true)
	if first:
		card.draw_arc(center, 14, 0, TAU, 32, Color(color, 0.9), 1.6, true)
	if wind.length() < 0.05:
		card.draw_circle(center, 3, color, true, -1.0, true)
		return
	var way := wind.normalized()
	var side := way.orthogonal()
	var tip := center + way * (6.0 + 6.0 * wind.length())
	card.draw_line(center - way * (4.0 + 6.0 * wind.length()), tip - way * 4, color, 2.2, true)
	card.draw_colored_polygon([tip, tip - way * 7 + side * 4.5, tip - way * 7 - side * 4.5], color)
