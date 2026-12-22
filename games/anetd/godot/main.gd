extends Node2D
## Puts the rules, the pictures, the sound and the player together.

const RouteView := preload("res://view/route_view.gd")
const Harbour := preload("res://view/harbour.gd")
const TowersView := preload("res://view/towers_view.gd")
const BalloonsView := preload("res://view/balloons_view.gd")
const Effects := preload("res://view/effects.gd")
const Hud := preload("res://ui/hud.gd")
const Demo := preload("res://demo.gd")

const HINTS := {
	"place": "Pick a tower below and put it beside the air current.",
	"ghost": "The dotted line is where the next wind will push the route.",
	"move": "Drag a tower to where the next wind needs it. It sails there when the wind turns.",
	"flow": "Balloons race where the air runs thin, and crawl where it is wide.",
	"upgrade": "Click a tower to upgrade it. Point at one of its two paths to see it on the field first.",
}

## Why a wave was lost, when the towers did reach the route: by the kind that got through most.
const REASONS := {
	"plain": "Too many came at once. Towers do most where the air is wide and slow.",
	"swift": "The swift ones slipped by. Catch them where the air is wide and slow.",
	"plated": "Armour got through. A Long lance or a Grand finale breaks it.",
	"airship": "The airship got through. Put your strongest towers where it crawls.",
}

var battle := Battle.new()
var world := Node2D.new()
var route_view := RouteView.new()
var harbour := Harbour.new()
var towers_view := TowersView.new()
var balloons_view := BalloonsView.new()
var effects := Effects.new()
var hud := Hud.new()
var sound := Sound.new()
var sky := ColorRect.new()

var speed := 1
var paused := false
var hints_seen: Array = []
var ready_to_play := false
## A start through the page address for tests: nothing is saved then.
var trial := false

var _left_over := 0.0
var _shake := 0.0
var _drift := Vector2.ZERO
var _hint_now := ""
var _hint_time := 0.0
## Why the last wave was lost, shown until it starts again.
var _reason := ""
var _pressed_at := Vector2.ZERO
## The tower under the pressed mouse button: a click or the start of a drag.
var _pressed: Tower = null
var _cost := 0
var _frames := 0


func _ready() -> void:
	_build_sky()
	var baked := await Bake.paint(self, Atlas.Painter.new(), Atlas.SIZE)
	var atlas := Atlas.new(baked)
	harbour.texture = await Bake.paint(self, Harbour.Painter.new(), Harbour.SIZE)

	add_child(world)
	for part: Node2D in [harbour, route_view, towers_view, balloons_view, effects]:
		part.set("atlas", atlas)
		part.set("battle", battle)
	for part: Node2D in [route_view, harbour, towers_view, balloons_view, effects]:
		world.add_child(part)
	add_child(sound)
	var layer := CanvasLayer.new()
	add_child(layer)
	hud.atlas = atlas
	hud.battle = battle
	layer.add_child(hud)
	effects.gold_landed.connect(func() -> void:
		hud.gold_landed()
		sound.play("coin", -20.0, randf_range(0.95, 1.1), 0.09))

	hud.card_down.connect(_card_down)
	hud.card_up.connect(_card_up)
	hud.pause_pressed.connect(func() -> void: _set_paused(not paused))
	hud.speed_pressed.connect(func() -> void: _set_speed(speed % 3 + 1))
	hud.sound_pressed.connect(func() -> void:
		sound.on = not sound.on
		_settings_changed())
	hud.start_over.connect(_start_over)
	hud.start_pressed.connect(_start_wave)
	hud.panel.wants_upgrade.connect(func(path: int) -> void:
		if battle.upgrade(hud.panel.tower, path):
			hud.panel.refresh()
			_save())
	hud.panel.wants_sale.connect(func() -> void:
		battle.sell(hud.panel.tower)
		_choose(null)
		_save())

	towers_view.deeds.joined.connect(func(arc: bool) -> void:
		sound.play("arc" if arc else "solved", -9.0 if arc else -18.0, 1.0, 0.15))

	_load()
	ready_to_play = true
	hud.show_settings(paused, speed, sound.on)


func _build_sky() -> void:
	var noise := FastNoiseLite.new()
	noise.noise_type = FastNoiseLite.TYPE_SIMPLEX_SMOOTH
	noise.frequency = 0.012
	noise.fractal_octaves = 4
	noise.seed = 11
	var image := noise.get_seamless_image(256, 256)
	image.generate_mipmaps()
	var layer := CanvasLayer.new()
	layer.layer = -10
	add_child(layer)
	sky.set_anchors_preset(Control.PRESET_FULL_RECT)
	sky.mouse_filter = Control.MOUSE_FILTER_IGNORE
	sky.material = ShaderMaterial.new()
	sky.material.shader = preload("res://view/sky.gdshader")
	sky.material.set_shader_parameter("noise", ImageTexture.create_from_image(image))
	layer.add_child(sky)


# ---------------------------------------------------------------- saving

func _load() -> void:
	var asked := Demo.asked()
	if not asked.is_empty():
		trial = true
		Demo.begin(battle, asked)
		speed = clampi(int(asked.get("speed", 1)), 1, 3)
		return
	var settings := Save.unpack(Save.read(), battle)
	var number: Variant = settings.get("speed")
	speed = clampi(int(number), 1, 3) if number is float else 1
	sound.on = settings.get("sound", true) != false
	if settings.get("hints") is Array:
		hints_seen = settings.hints


func _save() -> void:
	if not trial:
		Save.write(Save.pack(battle, {"speed": speed, "sound": sound.on, "hints": hints_seen}))


func _start_over() -> void:
	battle = Battle.new()
	battle.enter_wave(1)
	hints_seen = []
	_hint_now = ""
	_reason = ""
	for part: Node2D in [route_view, harbour, towers_view, balloons_view, effects]:
		part.set("battle", battle)
	hud.rebind(battle)
	_choose(null)
	_stop_drag()
	towers_view.hovered = null
	_set_paused(false)
	_save()


# ---------------------------------------------------------------- every frame

func _process(delta: float) -> void:
	if not ready_to_play:
		return
	var began := Time.get_ticks_usec()
	delta = minf(delta, 0.1)
	if not paused:
		_left_over += delta * _pace()
		var steps := 0
		while _left_over >= Tuning.STEP and steps < 9:
			battle.step()
			_left_over -= Tuning.STEP
			steps += 1
		_left_over = minf(_left_over, Tuning.STEP)
	_show_events()

	_shake = move_toward(_shake, 0.0, delta * 14.0)
	var room := get_viewport_rect().size
	world.position = ((room - Tuning.FIELD) / 2.0).round() + Vector2.from_angle(randf() * TAU) * _shake
	var moving := 0.0 if paused else delta
	_drift -= (battle.wind * 0.030 + Vector2(0.0022, 0)) * moving
	# the y part is kept small: clouds should not fall out of the sky
	sky.material.set_shader_parameter("drift", Vector2(_drift.x, _drift.y * 0.12))
	sky.material.set_shader_parameter("size", room)
	sky.material.set_shader_parameter("dim", (1.0 - harbour.light) * 0.75)

	if towers_view.placing != "" or towers_view.dragged:
		towers_view.spot = world.get_local_mouse_position().round()
		towers_view.hovered = null
	elif not _touching():
		towers_view.hovered = _tower_at(world.get_local_mouse_position())
	towers_view.pointed = hud.panel.pointed if hud.panel.visible else -1
	for tower in battle.towers:
		if tower.sail > 0.0 and tower.sail < 0.9 and randf() < moving * 14.0:
			effects.wake(tower)
	effects.gold_at = hud.gold_spot() - world.position
	route_view.update(moving)
	harbour.update(delta)
	towers_view.update(moving)
	balloons_view.update(moving)
	effects.update(moving)
	hud.update(delta)
	if hud.panel.visible:
		# the menu of a paused game keeps its place at the right
		hud.panel.settle(hud.panel.tower.pos + world.position, room - Vector2(218 if paused else 0, 0))
	sound.update(delta, 0.0 if paused else battle.wind.length())
	_guide(delta)
	if trial:
		_measure(Time.get_ticks_usec() - began)


## The game's speed. The towers' glide is never rushed, nor is thinking after a lost wave.
func _pace() -> int:
	if battle.phase != Battle.Phase.BREAK:
		return speed
	return 1 if battle.tries > 0 else mini(speed, 2)


## In a trial start: tells the browser's console what the scripts cost.
func _measure(cost: int) -> void:
	_cost += cost
	_frames += 1
	if _frames == 60:
		print("wave %d: %d balloons, %d darts, %.2f ms of script a frame, %d draw calls" % [battle.wave, battle.balloons.size(),
			battle.darts.size(), _cost / 60000.0, Performance.get_monitor(Performance.RENDER_TOTAL_DRAW_CALLS_IN_FRAME)])
		_cost = 0
		_frames = 0


func _show_events() -> void:
	for event in battle.events:
		match event[0]:
			"pop":
				effects.pop(event[1], Tuning.LAYER_COLOR[mini(event[2], 5)])
				sound.pop()
			"fire":
				effects.muzzle(event[1])
				if event[1].stats.breaks:
					sound.play("lance", -9.0, randf_range(0.92, 1.05))
				else:
					sound.play("shot", -15.0, randf_range(0.9, 1.15))
			"puff":
				effects.puff(event[1])
				sound.play("puff", -9.0, randf_range(0.9, 1.1), 0.12)
			"whirl":
				effects.puff(event[1])
				sound.play("whirl", -12.0, 1.0, 0.3)
			"lob":
				effects.muzzle(event[1])
				sound.play("lob", -9.0, randf_range(0.92, 1.08))
			"blast":
				effects.blast(event[1], event[2])
				# each further burst of the same firework a little higher
				sound.play("blast", -10.0 if event[3] == 0 else -13.0, randf_range(0.9, 1.1) + 0.06 * event[3], 0.07)
			"bolt":
				effects.bolt(event[1], 1.0 + 0.15 * event[2].level)
				sound.play("zap", -13.0, randf_range(0.9, 1.15), 0.08)
			"spark":
				effects.bolt(event[1], 0.6)
			"chip":
				effects.chip(event[1])
				sound.play("chip", -16.0, randf_range(0.95, 1.1))
			"break":
				effects.plates(event[1])
				sound.play("break", -12.0, randf_range(0.95, 1.1))
			"crack":
				effects.crack(event[1], event[2])
				if not event[3].is_empty():
					effects.frost(event[1], event[3])
					sound.play("frost", -13.0, 0.8 + 0.12 * event[4], 0.05)
			"fence":
				effects.strike(event[1], event[2], event[3])
				sound.play("fence", -12.0, randf_range(0.9, 1.15), 0.05)
			"fork":
				effects.bolt(event[1], 0.8)
				sound.play("zap", -17.0, randf_range(1.2, 1.4), 0.1)
			"echo":
				effects.echo(event[1], event[2])
				sound.play("echo", -11.0, randf_range(0.95, 1.05), 0.12)
			"fling":
				effects.fling(event[1], event[2])
				sound.play("fling", -8.0, randf_range(0.95, 1.05), 0.2)
			"drag":
				effects.drag(event[1], event[2])
			"lit":
				effects.lit(event[1])
				sound.play("lit", -19.0, 1.0, 1.0)
			"burst":
				effects.burst(event[1])
				sound.play("burst", -4.0)
				_shake = 7.0
			"leak":
				effects.leak(event[1])
				effects.word(event[1] + Vector2(randf_range(-34, 8), randf_range(-60, -24)), "-%d" % event[2], Look.BAD)
				sound.play("leak", -4.0, 1.0, 0.12)
				harbour.flicker = 1.0
				_shake = maxf(_shake, 4.5)
			"clear":
				harbour.sweep = 1.0
				effects.word(Harbour.LAMP + Vector2(0, -46), "+%d" % event[2], Look.ACCENT)
				sound.play("clear", -9.0)
			"lost":
				sound.play("lost", -7.0)
				harbour.dark = 2.0
				effects.fly_off(event[3])
				hud.banner("The harbour goes dark", "Wave %d comes again, in the same wind. The harbour lends you %d gold." % [event[1], event[2]], 4.0)
				_reason = _why_lost(event[4], event[5])
				hud.hint(_reason)
			"wave":
				_save()
			"start":
				if _reason != "":
					_reason = ""
					hud.hint(HINTS.get(_hint_now, ""))
				hud.banner("Wave %d" % event[1], Wind.title(battle.wind) + (", an airship is coming" if event[1] % 10 == 0 else ""))
			"placed":
				effects.placed(event[1].pos)
				sound.play("place", -7.0)
			"upgraded":
				effects.upgraded(event[1].pos)
				sound.play("upgrade", -11.0)
			"planned":
				sound.play("click", -12.0, 1.2)
			"sail":
				sound.play("sail", -10.0)
			"arrived":
				effects.placed(event[1].pos)
				sound.play("place", -17.0, 1.2, 0.05)
			"sold":
				effects.placed(event[1].pos)
				sound.play("place", -9.0, 0.75)
	battle.events.clear()


func _why_lost(late: int, worst: String) -> String:
	var count := battle.towers.size()
	if late > 0 and late * 4 >= count:
		return "%s hardly touched them in this wind. Drag %s to the slow air." % [
			"Your tower" if count == 1 else "%d of %d towers" % [late, count], "it" if late == 1 else "them"]
	return REASONS[worst]


## One line of help at a time, each shown once.
func _guide(delta: float) -> void:
	# after a lost wave its place belongs to the reason
	_hint_time += delta if _reason == "" else 0.0
	if _reason != "":
		pass
	elif _hint_now == "":
		var next := ""
		if battle.towers.is_empty():
			next = "place"
		elif not "ghost" in hints_seen and battle.phase == Battle.Phase.FIGHT and battle.wave >= 2:
			next = "ghost"
		elif not "move" in hints_seen and battle.phase == Battle.Phase.FIGHT and not battle.late(1).is_empty() \
				and battle.wind_of(battle.wave + 1) != Vector2.ZERO:
			next = "move"
		elif not "flow" in hints_seen and battle.phase == Battle.Phase.FIGHT and battle.wave >= 3:
			next = "flow"
		elif not "upgrade" in hints_seen and battle.wave >= 2 and "ghost" in hints_seen and battle.gold >= 75:
			next = "upgrade"
		if next != "":
			_hint_now = next
			_hint_time = 0.0
			hud.hint(HINTS[next])
	else:
		var done := _hint_time > 11.0
		if _hint_now == "place":
			done = not battle.towers.is_empty()
		elif _hint_now == "upgrade" and hud.panel.visible:
			done = true
		elif _hint_now == "move":
			done = _hint_time > 16.0 or battle.towers.any(func(tower: Tower) -> bool: return tower.plan != tower.pos)
		if done:
			if not _hint_now in hints_seen:
				hints_seen.append(_hint_now)
			_hint_now = ""
			hud.hint("")
	var kind := towers_view.placing if towers_view.placing != "" else hud.pointed_card()
	hud.tip("" if kind == "" else Tuning.TOWERS[kind].about)


# ---------------------------------------------------------------- the player

func _touching() -> bool:
	return DisplayServer.is_touchscreen_available() and not Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)


func _tower_at(at: Vector2) -> Tower:
	for tower in battle.towers:
		if tower.pos.distance_to(at) < 27.0:
			return tower
	return null


func _choose(tower: Tower) -> void:
	towers_view.chosen = tower
	hud.panel.open(tower)


func _pick(kind: String) -> void:
	towers_view.placing = kind
	towers_view.spot = world.get_local_mouse_position().round()
	if kind != "":
		_choose(null)
		_stop_drag()
	for card in hud.cards:
		card.picked = card.kind == kind
		card.refresh()


func _card_down(kind: String) -> void:
	sound.awake = true
	_pressed_at = get_viewport().get_mouse_position()
	if towers_view.placing == kind:
		_pick("")
	elif battle.gold >= battle.cost_of(kind):
		_pick(kind)
		sound.play("click", -14.0)
	else:
		sound.play("chip", -22.0, 0.6)


## Let go of a card: over the field it places the tower (a drag), on the card it stays picked.
func _card_up() -> void:
	var at := get_viewport().get_mouse_position()
	if towers_view.placing != "" and at.distance_to(_pressed_at) > 30.0:
		if hud.over_bar(at):
			_pick("")
		else:
			_place(false)


func _place(keep: bool) -> void:
	var kind := towers_view.placing
	var tower := battle.place(kind, world.get_local_mouse_position().round())
	if tower == null:
		sound.play("chip", -20.0, 0.6)
		return
	_save()
	if not keep or battle.gold < battle.cost_of(kind):
		_pick("")
		towers_view.hovered = null


## Starts to drag the pressed tower once the mouse has really moved, and drops it when the button is let go.
## Not in _unhandled_input: the button may be let go over the bar or a panel.
func _input(event: InputEvent) -> void:
	if _pressed == null:
		return
	if event is InputEventMouseMotion and towers_view.dragged == null:
		if get_viewport().get_mouse_position().distance_to(_pressed_at) > 9.0:
			_choose(null)
			towers_view.dragged = _pressed
	elif event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed:
		var tower := _pressed
		if towers_view.dragged:
			_drop(tower, world.get_local_mouse_position().round())
			get_viewport().set_input_as_handled()
		elif tower in battle.towers:
			_choose(tower)
			sound.play("click", -14.0)
		_stop_drag()


## Dropped on itself, a tower stays, and a plan it had is taken back.
func _drop(tower: Tower, spot: Vector2) -> void:
	if not tower in battle.towers:
		return
	if tower.sail >= 1.0 and spot.distance_to(tower.pos) < 14.0:
		if not tower.waiting():
			return
		spot = tower.pos
	var which := 1 if battle.phase == Battle.Phase.FIGHT else 0
	var missed := tower in battle.late(which)
	if not battle.move(tower, spot):
		sound.play("chip", -20.0, 0.6)
		return
	if missed and not tower in battle.late(which):
		effects.solved(spot)
		sound.play("solved", -13.0)
	_save()


func _stop_drag() -> void:
	_pressed = null
	towers_view.dragged = null


## The player is done thinking about a lost wave.
func _start_wave() -> void:
	if battle.tries > 0:
		battle.hurry_up()
		hud.banner("", "", 0.0)


func _unhandled_input(event: InputEvent) -> void:
	if not ready_to_play:
		return
	if event is InputEventMouseButton and event.pressed:
		sound.awake = true
		if event.button_index == MOUSE_BUTTON_RIGHT:
			_pick("")
			_choose(null)
			_stop_drag()
		elif event.button_index == MOUSE_BUTTON_LEFT:
			if towers_view.placing != "":
				_place(event.shift_pressed)
			else:
				_pressed = _tower_at(world.get_local_mouse_position())
				_pressed_at = get_viewport().get_mouse_position()
				if _pressed == null:
					_choose(null)
	elif event is InputEventKey and event.pressed and not event.echo:
		sound.awake = true
		match event.keycode:
			KEY_SPACE:
				_set_paused(not paused)
			KEY_ESCAPE:
				_pick("")
				_choose(null)
				_stop_drag()
			KEY_ENTER, KEY_KP_ENTER:
				_start_wave()
			KEY_1, KEY_2, KEY_3, KEY_4, KEY_5:
				var number: int = event.keycode - KEY_1
				if number < Tuning.TOWER_ORDER.size():
					_card_down(Tuning.TOWER_ORDER[number])


func _set_paused(now: bool) -> void:
	paused = now
	hud.show_settings(paused, speed, sound.on)


func _set_speed(now: int) -> void:
	speed = now
	_settings_changed()


func _settings_changed() -> void:
	hud.show_settings(paused, speed, sound.on)
	sound.play("click", -14.0)
	_save()
