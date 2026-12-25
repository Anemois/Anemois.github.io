extends Control
## Everything on top of the field. It only shows things and says what was pressed; main decides.

signal card_down(kind: String)
signal card_up
signal pause_pressed
signal speed_pressed
signal sound_pressed
signal volume_changed(value: int, done: bool)
signal start_over
signal start_pressed
signal pier_pressed
signal rise_pressed

const Vane := preload("res://ui/vane.gd")
const TowerCard := preload("res://ui/tower_card.gd")
const TowerPanel := preload("res://ui/tower_panel.gd")
const ShipsPanel := preload("res://ui/ships_panel.gd")
const RisePanel := preload("res://ui/rise_panel.gd")
const Volume := preload("res://ui/volume.gd")
const Finds := preload("res://ui/finds.gd")

var battle: Battle
var atlas: Atlas
var panel := TowerPanel.new()
var ships := ShipsPanel.new()
var rise := RisePanel.new()
var finds := Finds.new()
## The pennants that fly, small, under the stats.
var _flags := Control.new()
var _time := 0.0
var cards: Array[TowerCard] = []
var bar := HBoxContainer.new()
var _stats := Control.new()
var _vane := Vane.new()
var _pause := Style.button("Pause", 17)
var _speed := Style.button("x1", 17)
var _volume := Volume.new()
var _buttons := HBoxContainer.new()
var _hint := Style.label("", 19)
var _urgent := false
## The rivers that a hint should not lie on, this wave's and the next, and whether it is at the top for that.
var rivers: Array[Route] = []
var _on_top := false
var _tip := Style.label("", 17, Look.SOFT)
var _banner := Style.label("", 46)
var _under := Style.label("", 21, Look.SOFT)
var _banner_left := 0.0
var _banner_time := 3.0
## Ends the longer break after a lost wave.
var _start := Style.button("", 19)
## Under the ship that waits.
var _pier := Style.button("Three ships wait", 17)
var _up := Style.button("The harbour can rise", 17)
var _menu := PanelContainer.new()
var _sure := false
var _over := Style.button("Start over", 18)
var _gold_shown := 0.0
var _gold_kick := 0.0
var _lives_kick := 0.0
var _lives_last := 20
var _gold_last := -1


func _ready() -> void:
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	_stats.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_stats.position = Vector2(14, 12)
	_stats.size = Vector2(318, 58)
	_stats.draw.connect(_draw_stats)
	add_child(_stats)
	var coin := Control.new()
	coin.material = Bake.premult()
	coin.mouse_filter = Control.MOUSE_FILTER_IGNORE
	coin.draw.connect(func() -> void:
		atlas.put(coin, "coin", Vector2(134, 29), Color.WHITE, Vector2.ONE * (0.95 + 0.3 * _gold_kick))
		atlas.put(coin, "lamp", Vector2(243, 29), Color.WHITE, Vector2.ONE * (0.95 + 0.4 * _lives_kick)))
	_stats.add_child(coin)
	_stats.set_meta("coin", coin)
	_vane.battle = battle
	_vane.atlas = atlas
	add_child(_vane)

	_buttons.add_theme_constant_override("separation", 8)
	for button: Button in [_pause, _speed]:
		button.custom_minimum_size = Vector2(58, 44)
		_buttons.add_child(button)
	_pause.custom_minimum_size.x = 80
	_speed.custom_minimum_size.x = 50
	_buttons.add_child(_volume)
	_pause.pressed.connect(func() -> void: pause_pressed.emit())
	_speed.pressed.connect(func() -> void: speed_pressed.emit())
	_volume.muted.connect(func() -> void: sound_pressed.emit())
	_volume.changed.connect(func(value: int, done: bool) -> void: volume_changed.emit(value, done))
	add_child(_buttons)
	_start.custom_minimum_size = Vector2(172, 68)
	_start.pressed.connect(func() -> void: start_pressed.emit())
	_start.hide()
	add_child(_start)
	_pier.custom_minimum_size = Vector2(150, 42)
	_pier.pressed.connect(func() -> void: pier_pressed.emit())
	_pier.hide()
	add_child(_pier)
	_up.custom_minimum_size = Vector2(196, 42)
	_up.add_theme_color_override("font_color", Look.ACCENT)
	_up.pressed.connect(func() -> void: rise_pressed.emit())
	_up.hide()
	add_child(_up)
	_flags.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_flags.position = Vector2(14, 76)
	_flags.draw.connect(_draw_flags)
	add_child(_flags)

	bar.add_theme_constant_override("separation", 12)
	for kind in Tuning.TOWER_ORDER:
		var card := TowerCard.new()
		card.kind = kind
		card.number = cards.size() + 1
		card.atlas = atlas
		card.battle = battle
		card.button_down.connect(func() -> void: card_down.emit(kind))
		card.button_up.connect(func() -> void: card_up.emit())
		cards.append(card)
		bar.add_child(card)
	add_child(bar)

	for label: Label in [_hint, _tip, _banner, _under]:
		label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
		label.add_theme_color_override("font_outline_color", Color(Look.INK, 0.85))
		label.add_theme_constant_override("outline_size", 8)
		add_child(label)
	for label: Label in [_hint, _tip]:
		label.add_theme_stylebox_override("normal", Style.box(Color(Look.PANEL, 0.8), 14, Color(1, 1, 1, 0.08), 16))
		label.add_theme_constant_override("outline_size", 0)
		label.add_theme_color_override("font_color", Look.CREAM)
		label.hide()
	finds.battle = battle
	finds.atlas = atlas
	add_child(finds)
	panel.battle = battle
	add_child(panel)
	ships.battle = battle
	ships.atlas = atlas
	add_child(ships)
	_build_menu()
	rise.battle = battle
	add_child(rise)


func _build_menu() -> void:
	_menu.add_theme_stylebox_override("panel", Style.box(Color(Look.PANEL, 0.96), 20, Color(1, 1, 1, 0.16), 16))
	var rows := VBoxContainer.new()
	rows.add_theme_constant_override("separation", 12)
	var title := Style.label("Paused", 24)
	title.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	rows.add_child(title)
	var plan := Style.label("You can still build,\nmove and upgrade.", 16, Look.SOFT)
	plan.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	rows.add_child(plan)
	var resume := Style.button("Go on  (Space)", 17)
	resume.custom_minimum_size = Vector2(180, 46)
	resume.pressed.connect(func() -> void: pause_pressed.emit())
	rows.add_child(resume)
	_over.custom_minimum_size = Vector2(180, 46)
	_over.pressed.connect(func() -> void:
		if _sure:
			start_over.emit()
		_sure = not _sure
		_over.text = "Lose everything?" if _sure else "Start over")
	rows.add_child(_over)
	_menu.add_child(rows)
	_menu.hide()
	add_child(_menu)


## Called when the towers, the gold or the battle itself changed.
func rebind(now: Battle) -> void:
	battle = now
	_vane.battle = now
	panel.battle = now
	ships.battle = now
	finds.battle = now
	ships.close()
	rise.battle = now
	rise.hide()
	panel.open(null)
	for card in cards:
		card.battle = now
	_gold_last = -1


func update(delta: float) -> void:
	var screen := size
	_vane.position = Vector2(maxf((screen.x - _vane.size.x) / 2.0, 342.0), 12)
	# next to the stats when the window is narrow
	_buttons.position = Vector2(screen.x - _buttons.size.x - 14, 18)
	bar.position = Vector2((screen.x - bar.size.x) / 2.0, screen.y - 84)
	_place_hints()
	panel.settle(screen)
	_banner_left -= delta
	var seen := clampf(minf(_banner_left * 1.6, (_banner_time - _banner_left) * 5.0), 0.0, 1.0)
	_banner.modulate.a = seen
	_under.modulate.a = seen
	_banner.size = Vector2(screen.x, 60)
	var lower := 24.0 if panel.visible and (_tip.visible or _hint.visible) else 0.0
	if _on_top and _hint.visible and not panel.visible:
		lower = _hint.position.y + _hint.size.y - 92.0
	_banner.position = Vector2(0, 98 + lower - 10.0 * (1.0 - seen))
	_under.size = Vector2(screen.x, 30)
	_under.position = Vector2(0, 156 + lower)
	ships.update(delta, screen)
	finds.update(delta, screen)
	finds.visible = not ships.visible and not panel.visible
	bar.visible = not ships.visible and not panel.visible
	_hint.visible = _hint.text != "" and _tip.text == "" and not ships.visible and (_urgent or not panel.visible)
	_vane.visible = not ships.visible
	_up.visible = Ascent.ready(battle) and not _menu.visible and not ships.visible
	_up.position = Vector2(screen.x - _up.size.x - 14, 74)
	_time += delta
	_flags.visible = battle.height > 0
	_flags.queue_redraw()
	_pier.visible = not battle.ships.is_empty() and not ships.visible
	_pier.position = Vector2((screen.x - Tuning.FIELD.x) / 2.0 + 1106, screen.y - 160)
	_start.visible = not ships.visible and (battle.can_call() or battle.can_call_next() or battle.phase == Battle.Phase.BREAK and battle.break_time > Tuning.BREAK_TIME)
	if _start.visible and (battle.can_call() or battle.can_call_next()):
		_start.text = "Call wave %d\n+%d gold" % ([battle.wave, battle.call_pay()] if battle.can_call() else [battle.wave + 1, battle.next_pay()])
		_start.position = Vector2(screen.x - _start.size.x - 14, screen.y - 84)
	elif _start.visible:
		_start.text = "Start" if battle.resting else "Start now   %d" % ceili(battle.break_left)
		# beside the cards: over the field it would hide the route's lowest bend
		_start.position = Vector2(screen.x - _start.size.x - 14, screen.y - 84)
	# over the harbour: the field stays free to plan on
	_menu.position = Vector2(screen.x - _menu.size.x - 14, 74)

	_gold_shown = lerpf(_gold_shown, battle.gold, 1.0 - exp(-delta * 9.0))
	if absf(_gold_shown - battle.gold) < 0.6:
		_gold_shown = battle.gold
	_gold_kick = move_toward(_gold_kick, 0.0, delta * 5.0)
	_lives_kick = move_toward(_lives_kick, 0.0, delta * 3.0)
	if battle.lives < _lives_last:
		_lives_kick = 1.0
	_lives_last = battle.lives
	_stats.queue_redraw()
	_stats.get_meta("coin").queue_redraw()
	if battle.gold != _gold_last:
		_gold_last = battle.gold
		for card in cards:
			card.refresh()
		if panel.visible:
			panel.refresh()


func _draw_flags() -> void:
	var font := get_theme_default_font()
	var wide := 118.0 + 27.0 * battle.pennants.size()
	_flags.draw_style_box(Style.box(Color(Look.PANEL, 0.7), 12), Rect2(0, 0, wide, 34))
	_flags.draw_string(font, Vector2(14, 23), Skies.of(battle.height).name, HORIZONTAL_ALIGNMENT_LEFT, 104, 15, Look.SOFT)
	for i in battle.pennants.size():
		RisePanel.flag(_flags, Vector2(120 + 27 * i, 7), Pennants.LIST[battle.pennants[i]].color, _time + i)


## What there is to know about the balloons under the mouse, at the top.
func pointed_kind() -> String:
	var kind := _vane.pointed()
	return "" if kind == "" else Tuning.KINDS[kind].about


## The rule of the pennant under the mouse.
func pointed_pennant() -> String:
	var at := _flags.get_local_mouse_position()
	var i := floori((at.x - 114.0) / 27.0)
	if not _flags.visible or at.y < 0.0 or at.y > 34.0 or i < 0 or i >= battle.pennants.size():
		return ""
	var info: Dictionary = Pennants.LIST[battle.pennants[i]]
	return "%s: %s %s" % [info.name, info.text, info.takes]


func _draw_stats() -> void:
	var font := get_theme_default_font()
	_stats.draw_style_box(Style.box(Look.PANEL, 16), Rect2(Vector2.ZERO, _stats.size))
	_stats.draw_string(font, Vector2(16, 37), "Wave %d" % battle.wave, HORIZONTAL_ALIGNMENT_LEFT, 104, 22, Look.CREAM)
	_stats.draw_string(font, Vector2(150, 37), _short(roundi(_gold_shown)), HORIZONTAL_ALIGNMENT_LEFT, 80, 22, Look.ACCENT)
	_stats.draw_string(font, Vector2(260, 37), str(battle.lives), HORIZONTAL_ALIGNMENT_LEFT, 60, 22,
		Look.CREAM.lerp(Look.BAD, maxf(_lives_kick, 1.0 - battle.lives / 10.0)))


static func _short(amount: int) -> String:
	return str(amount) if amount < 100000 else "%.1fk" % (amount / 1000.0)


func gold_landed() -> void:
	_gold_kick = 1.0


## Where the coins fly to, on the screen.
func gold_spot() -> Vector2:
	return _stats.position + Vector2(134, 29)


func banner(text: String, under: String, seconds := 3.0) -> void:
	_banner.text = text
	_under.text = under
	_banner_left = seconds
	_banner_time = seconds


## Where the banner stands, and how clearly it is seen (0 to 1).
func banner_box() -> Rect2:
	var wide := maxf(_banner.get_minimum_size().x, _under.get_minimum_size().x)
	return Rect2((size.x - wide) / 2.0, _banner.position.y, wide, 90)


## Makes room for the words at a tower under it.
func yield_banner() -> void:
	_banner_left = minf(_banner_left, 0.3)


func banner_seen() -> float:
	return _banner.modulate.a if _banner.text != "" else 0.0


func _place_hints() -> void:
	for label: Label in [_hint, _tip]:
		label.reset_size()
		label.position = _hint_spot(label, panel.visible or label == _hint and _on_top)


## Under the bar at the top, or over the cards: clear of the buttons, the flags and the course that may be there.
func _hint_spot(label: Label, top: bool) -> Vector2:
	var x := roundf((size.x - label.size.x) / 2.0)
	if top:
		var free := not _up.visible and not _flags.visible and int(battle.course.get("last", 0)) < battle.wave
		return Vector2(x, 76.0 if free else 114.0)
	if _pier.visible:
		x = maxf(14.0, minf(x, _pier.position.x - 10.0 - label.size.x))
	return Vector2(x, size.y - 92 - label.size.y)


## How much of the rivers would lie under the hint there.
func _covers(top: bool) -> int:
	var box := Rect2(_hint_spot(_hint, top) - (size - Tuning.FIELD) / 2.0, _hint.size).grow(16.0)
	var count := 0
	for river in rivers:
		for i in river.points.size():
			if box.has_point(river.points[i]):
				# the places it speaks of count most
				var d := i * Route.GAP
				count += 8 if Route.inside(river.lull, d) or Route.inside(river.rapids, d) else 1
	return count


## The part of the field that no hint lies on.
func free_field() -> Rect2:
	var free := Rect2(14, 80, 1036, 516)
	if _hint.visible:
		var shift := (size.y - Tuning.FIELD.y) / 2.0
		if _hint.position.y < size.y / 2.0:
			free = free.grow_side(SIDE_TOP, free.position.y - (_hint.position.y - shift + _hint.size.y + 8.0))
		else:
			free.end.y = _hint.position.y - shift - 8.0
	return free


## An urgent one is shown at the top while the dock has its place.
func hint(text: String, urgent := false) -> void:
	_hint.text = text
	# at once: an empty box would flash for a frame
	_hint.visible = _hint.visible and text != ""
	# two lines are a little smaller, or they would cover the lowest towers
	_hint.add_theme_font_size_override("font_size", 17 if "\n" in text else 19)
	_hint.reset_size()
	# chosen once, so that it does not jump about
	if text != "":
		_on_top = _covers(true) < _covers(false)
	_place_hints()
	_urgent = urgent


## What the picked or pointed-at tower card is about. It takes the hint's place.
func tip(text: String) -> void:
	_tip.text = text
	_tip.visible = text != ""


func show_settings(paused: bool, speed: int, volume: int) -> void:
	_pause.text = "Go on" if paused else "Pause"
	_speed.text = "x%d" % speed
	_volume.show_value(volume)
	_menu.visible = paused
	_sure = false
	_over.text = "Start over"


func pointed_card() -> String:
	for card in cards:
		if bar.visible and card.is_hovered():
			return card.kind
	return ""


func over_bar(at: Vector2) -> bool:
	return Rect2(bar.position, bar.size).grow(8).has_point(at)
