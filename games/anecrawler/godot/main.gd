extends Node2D
# Runs the game: turns keys and mouse into a pad, steps the world, and hands what happened to the view and the sounds.

const MOST_STEPS := 6
# a shared world can't wait for a slow screen
const MOST_STEPS_SHARED := 15

var world: World
var stage: Stage
var hud: Hud
var menu := Menu.new()
var sounds := Sounds.new()
var save := Save.read()
var params := Debug.params()
var bots: Array[Bot] = []
var veil := ColorRect.new()
var party := Party.new()
var awake := Awake.new()
var _hidden := false
var _clock := 0
var _owed := 0.0
var _dark := 1.0
var _over := false
# what the M key goes back to, and when the slider was last heard
var _loud := Volume.FIRST
var _heard := 0
var _latch := Latch.new()


func _ready() -> void:
	RenderingServer.set_default_clear_color(Color.BLACK)
	Type.prepare()
	stage = Stage.new()
	add_child(stage)
	add_child(sounds)
	var layer := CanvasLayer.new()
	add_child(layer)
	var vignette := TextureRect.new()
	vignette.texture = Art._disc([0.0, 0.62, 1.0], [Color(0, 0, 0, 0), Color(0, 0, 0, 0.0), Color(0, 0, 0, 0.72)], 128)
	vignette.stretch_mode = TextureRect.STRETCH_SCALE
	vignette.set_anchors_preset(Control.PRESET_FULL_RECT)
	vignette.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(vignette)
	hud = Hud.new(stage)
	hud.tips.known = save.known
	layer.add_child(hud)
	veil.color = Color(0.012, 0.01, 0.014)
	veil.set_anchors_preset(Control.PRESET_FULL_RECT)
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	layer.add_child(veil)
	layer.add_child(menu)
	menu.chosen.connect(_choose)
	menu.best = save
	menu.party = party
	hud.party = party
	menu.turned.connect(_turn_to)
	_set_volume(int(save.volume))
	_connect_friends()
	_begin()
	if params.has("play"):
		menu.open(Menu.NONE)
	else:
		_open_title()
	var invited := Address.invited()
	if invited != "":
		_join(invited)
	elif params.has("host"):
		party.open()


func _open_title() -> void:
	stage.frame = Vector2(84, -70)
	stage.show_world(world)
	hud.visible = false
	menu.trouble = ""
	menu.open(Menu.TITLE)


func _connect_friends() -> void:
	party.url = Address.relay(params)
	party.lag = float(params.get("lag", "0")) * 0.001
	party.opened.connect(_opened)
	party.arrived.connect(_arrived)
	party.failed.connect(_failed)
	party.alone.connect(_alone)
	awake.hidden.connect(_look_away)
	awake.tick.connect(func() -> void: _advance(_real_dt()))


func _begin() -> void:
	var run_seed := int(params.seed) if params.has("seed") else randi()
	var own := int(params.get("players", "1"))
	world = World.new(run_seed, own + party.others(), int(params.get("floor", "1")), _first_place(), _first_boss())
	Debug.apply(world, params)
	if party.host != null:
		party.host.share(world, own)
	_show_world()


# From the address: ?boss=, or ?at= with a boss's name.
func _first_boss() -> String:
	var at := str(params.get("at", ""))
	return str(params.get("boss", at if at in ["pair", "bell", "drinker"] else ""))


# The very first floor a player sees has no law, so that they can learn the flame.
func _first_place() -> String:
	if params.has("place"):
		return params.place
	return Place.HALLS if int(save.get("depth", 0)) == 0 and not params.has("seed") else ""


# Puts the world on the screen, seen from my hero.
func _show_world() -> void:
	bots.clear()
	for hero in world.heroes:
		if not hero.remote and (params.has("bot") or hero.id != world.mine):
			bots.append(Bot.new(hero))
			bots[-1].helps = true
			bots[-1].passes = true
	_over = false
	_dark = 1.0
	stage.my_id = world.mine
	stage.show_world(world)
	hud.visible = true
	hud.tips.lesson = str(save.get("lesson", ""))


# ---- Friends ----

func _join(code: String) -> void:
	menu.code = code
	menu.open(Menu.WAIT)
	party.join(code)


func _opened() -> void:
	party.host.share(world)
	Debug.tell("code", party.code)
	if menu.page == Menu.WAIT:
		_choose("start")


func _arrived() -> void:
	world = party.guest.world
	Debug.arrive(world, world.heroes[world.mine], str(params.get("at", "")))
	stage.frame = Vector2.ZERO
	_show_world()
	menu.open(Menu.NONE)
	hud.arrive()


func _failed(why: String) -> void:
	menu.trouble = why
	if menu.page == Menu.WAIT:
		menu.open(Menu.JOIN if menu.code != "" else Menu.TITLE)
	elif menu.page == Menu.NONE:
		hud.say(why)


func _alone(why: String) -> void:
	hud.say(why)


func _look_away(away: bool) -> void:
	_hidden = away
	if party.host != null:
		party.host.look_away(away)
	if not away:
		# doors and floors may have changed while nothing was drawn
		stage.show_world(world)
	_real_dt()


func _real_dt() -> float:
	var now := Time.get_ticks_usec()
	var dt := (now - _clock) * 0.000001
	_clock = now
	return dt


func _choose(what: String) -> void:
	sounds.play("take", -6.0)
	match what:
		"start":
			world.time = 0.0
			stage.frame = Vector2.ZERO
			hud.visible = true
			menu.open(Menu.NONE)
			hud.arrive()
			sounds.play("lit", -6.0)
		"resume":
			menu.open(Menu.NONE)
		"restart":
			if party.guest != null:
				party.leave()
			_begin()
			menu.open(Menu.NONE)
		"host":
			menu.code = ""
			menu.open(Menu.WAIT)
			party.open()
		"join":
			menu.trouble = ""
			menu.open(Menu.JOIN)
		"enter":
			_join(menu.code)
		"open":
			menu.trouble = ""
			party.open()
		"link":
			DisplayServer.clipboard_set(Address.link(party.code))
			menu.copied = menu.time
		"back":
			party.leave()
			menu.trouble = ""
			menu.open(Menu.TITLE)
		"part":
			party.part()
			menu.open(Menu.NONE)
			hud.say("You go on alone")
		"title":
			party.leave()
			_begin()
			_open_title()


func _set_volume(to: int) -> void:
	menu.volume = to
	save.volume = to
	if to > 0:
		_loud = to
	Volume.apply(to)
	menu.queue_redraw()


# The slider moves: heard at once, kept when it is let go.
func _turn_to(to: int, let_go: bool) -> void:
	_set_volume(to)
	if let_go or Time.get_ticks_msec() - _heard > 170:
		_heard = Time.get_ticks_msec()
		sounds.play("take", -4.0)
	if let_go:
		Save.write(save)


# A press counts even when it is over before the next frame.
func _input(event: InputEvent) -> void:
	if menu.page != Menu.NONE or not event.is_pressed() or event.is_echo():
		return
	if event is InputEventMouseButton:
		_latch.press({MOUSE_BUTTON_LEFT: Pad.STRIKE, MOUSE_BUTTON_RIGHT: Pad.THROW}.get(event.button_index, 0))
	elif event is InputEventKey:
		_latch.press({KEY_SPACE: Pad.DASH, KEY_E: Pad.USE}.get(event.physical_keycode, 0))


func _unhandled_key_input(event: InputEvent) -> void:
	if not event.is_pressed() or event.is_echo() and not menu.slides(event) or menu.typed(event):
		return
	match (event as InputEventKey).physical_keycode:
		KEY_M:
			_turn_to(0 if menu.volume > 0 else _loud, true)
			if menu.page == Menu.NONE:
				hud.say("Sound: %d" % menu.volume if menu.volume > 0 else "Sound: off")
		KEY_ESCAPE:
			if menu.page == Menu.NONE:
				menu.open(Menu.PAUSE)
			elif menu.page == Menu.PAUSE:
				menu.open(Menu.NONE)
			elif menu.page == Menu.JOIN or menu.page == Menu.WAIT:
				_choose("back")


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT and menu.page == Menu.NONE and world != null and not params.has("play") and not party.shared():
		menu.open(Menu.PAUSE)


func _pads() -> Array[Pad]:
	var pads: Array[Pad] = []
	for hero in world.heroes:
		pads.append(_mine() if hero.id == world.mine and not params.has("bot") else null)
	for bot in bots:
		pads[bot.hero.id] = bot.think(world)
	return pads


func _mine() -> Pad:
	var pad := Pad.new()
	pad.aim = stage.get_global_mouse_position()
	if menu.page != Menu.NONE:
		_latch.clear()
		pad.aim = stage.me().pos + Vector2(60, 24)
		return pad
	pad.move = Vector2(
		float(_key(KEY_D) or _key(KEY_RIGHT)) - float(_key(KEY_A) or _key(KEY_LEFT)),
		float(_key(KEY_S) or _key(KEY_DOWN)) - float(_key(KEY_W) or _key(KEY_UP)))
	if Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		pad.buttons |= Pad.STRIKE
	if Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT):
		pad.buttons |= Pad.THROW
	if _key(KEY_SPACE):
		pad.buttons |= Pad.DASH
	if _key(KEY_E):
		pad.buttons |= Pad.USE
	pad.buttons = _latch.carry(pad.buttons)
	return pad


func _key(code: Key) -> bool:
	return Input.is_physical_key_pressed(code)


# Runs the line and the world for this much time. Also called while the page is hidden and nothing is drawn.
func _advance(dt: float) -> void:
	party.poll(dt)
	if _stopped():
		return
	_owed = minf(_owed + dt, (MOST_STEPS_SHARED if party.shared() else MOST_STEPS) * World.DT)
	var left := int(_owed / World.DT)
	while left > 0:
		party.before_step(left)
		left -= 1
		_owed -= World.DT
		stage.remember()
		world.step(_pads())
		if _waits():
			world.flame.fuel = Flame.FULL
	party.tell(dt)
	Debug.report(self)
	if _hidden:
		world.events.clear()


func _stopped() -> bool:
	return menu.page == Menu.PAUSE and not party.shared()


# The title shows the first room, waiting: nothing burns down there yet.
func _waits() -> bool:
	return menu.page in [Menu.TITLE, Menu.JOIN, Menu.WAIT]


func _process(dt: float) -> void:
	_advance(_real_dt())
	dt = minf(dt, 0.25)
	hud.covered = menu.page != Menu.NONE
	if _stopped():
		hud.queue_redraw()
		Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
		return
	var waits := _waits()
	_show_events()
	stage.aims = menu.page == Menu.NONE and not params.has("bot")
	Input.mouse_mode = Input.MOUSE_MODE_HIDDEN if stage.aims else Input.MOUSE_MODE_VISIBLE
	var part := _owed / World.DT
	var hero := stage.me()
	stage.advance(dt, part, stage.get_global_mouse_position() if not waits and not params.has("bot") else hero.pos)
	hud.advance(dt)
	if not waits:
		sounds.tend(world, hero.pos)
	_dark = move_toward(_dark, 1.0 if world.leave_t > 0.1 else 0.0, dt * (2.2 if world.leave_t > 0.1 else 1.3))
	veil.color.a = _dark
	veil.visible = _dark > 0.0
	if world.over != "" and not _over and world.end_t > (1.3 if world.over == "dead" else 0.2):
		_finish()


func _show_events() -> void:
	var here := stage.me().pos
	for e in world.events:
		if e.name == "floor":
			if menu.page == Menu.NONE:
				hud.arrive()
			_dark = 1.0
		stage.show_event(e)
		sounds.hear(e, here)
		hud.hear(e)
	world.events.clear()


func _finish() -> void:
	_over = true
	menu.world = world
	menu.hero = stage.me()
	menu.record = Save.record(save, world)
	save.known = hud.tips.known
	save.lesson = Lesson.choose(menu.hero) if world.over == "dead" else ""
	Save.write(save)
	hud.visible = false
	menu.open(Menu.END)
