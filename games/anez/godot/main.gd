extends Node3D
## Runs the game: takes the player's hands, steps the World at a fixed 30 per second, and hands what happened
## to the picture, the sound and the text. No rules in here.

const SAVE := "user://anez.json"
const PITCH := deg_to_rad(-59.0)
const DISTANCE := 30.0
const MOST_STEPS := 3  # per frame: a slow machine slows down instead of freezing

var world: World
var crowd: Crowd
var effects: Effects
var props: Props
var hud: Hud
var sound: Sound
var camera := Camera3D.new()
var rain: MultiMeshInstance3D

var order := Order.new()
var bot: Bot  # plays behind the title, or for ?bot
var dev := {}
var behind := 0.0  # time not yet simulated
var freeze := 0.0
var day := 0.0  # how light the sky is
var lamps := 1.0
var look := Vector3(30, 0, 25)
var clock := 0.0
var step_ms := 0.0
var frame_ms := 0.0  # all scripts of a frame, steps included
var show_numbers := false
var taps := {}  # buttons pressed since the last step, so a quick click is never lost
var turn := 1  # across the main street, where most barricades go
var let_go := false  # the click that started or resumed the game must not also shoot or build
var tips := {}  # hints already understood
var groan := 0.0
var best := {"version": 1, "nights": 0, "kills": 0, "won": false}


func _ready() -> void:
	_read_address()
	_load()
	add_child(Street.new())
	crowd = Crowd.new()
	effects = Effects.new()
	props = Props.new()
	sound = Sound.new()
	hud = Hud.new()
	for node: Node in [crowd, effects, props, sound]:
		add_child(node)
	rain = Shapes.multi(Shapes.upright_quad(Shapes.paint("rain"), 0.012, 0.42), 420)
	for i in 420:
		rain.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(randf() * 60, randf() * 13, randf() * 48)))
	add_child(rain)
	camera.fov = 36.0
	camera.near = 1.0
	camera.far = 120.0
	add_child(camera)
	var layer := CanvasLayer.new()
	add_child(layer)
	layer.add_child(hud)
	hud.best = best
	if dev.has("dev"):
		_start()
	else:
		_title()


## ?dev=night3, day1 or bus jumps there. ?bot lets the computer play. ?calm keeps you alive.
func _read_address() -> void:
	var text := " ".join(OS.get_cmdline_user_args())
	if OS.has_feature("web"):
		text = str(JavaScriptBridge.eval("location.search.slice(1)"))
	for piece in text.replace("&", " ").split(" ", false):
		var two := piece.split("=")
		dev[two[0]] = two[1] if two.size() > 1 else ""


func _title() -> void:
	world = World.new(1)
	world.night = 2
	world._begin_day()
	world._begin_night()
	world.immortal = true
	bot = Bot.new()
	day = 0.0
	hud.world = world
	_screen("title")
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func _start() -> void:
	world = World.new(1)
	bot = Bot.new() if dev.has("bot") else null
	effects.clear()
	day = 1.0
	order = Order.new()
	taps = {}
	var to: String = dev.get("dev", "")
	if to:
		world.night = clampi(int(to.right(1)), 1, 3) if to != "bus" else 3
		world._begin_day()
		if to.begins_with("night"):
			world._begin_night()
			day = 0.0
		elif to == "bus":
			world.phase = World.BUS
			world.time = 0.0
		world.immortal = dev.has("calm")
	hud.world = world
	look = Vector3(world.players[0].pos.x, 0, world.players[0].pos.y)
	_screen("")
	Input.mouse_mode = Input.MOUSE_MODE_HIDDEN


func _screen(what: String) -> void:
	hud.screen = what
	let_go = false
	taps = {}
	hud.age = 0.0
	Input.mouse_mode = Input.MOUSE_MODE_HIDDEN if what == "" else Input.MOUSE_MODE_VISIBLE


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		if hud and hud.screen == "" and not dev.has("bot"):
			_screen("pause")


func _input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		if hud.screen == "title":
			if sound.ready_:
				sound.start_loops()
				_start()
		elif hud.screen == "pause":
			_screen("")
		elif hud.screen == "end":
			if hud.age > 1.0:
				_start()
		elif event.button_index == MOUSE_BUTTON_LEFT:
			taps.fire = true
		elif event.button_index == MOUSE_BUTTON_RIGHT:
			taps.shove = true
		elif event.button_index == MOUSE_BUTTON_WHEEL_UP or event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			turn = 1 - turn
	elif event is InputEventKey and event.pressed and not event.echo:
		match event.physical_keycode:
			KEY_SPACE:
				if world.phase != World.DAY:  # by day a shove takes a barricade back, that needs the mouse
					taps.shove = true
			KEY_Q: taps.throw = true
			KEY_R:
				turn = 1 - turn
			KEY_ENTER: taps.ready = true
			KEY_M: sound.mute(not sound.muted)
			KEY_F3: show_numbers = not show_numbers
			KEY_ESCAPE, KEY_P:
				if hud.screen == "":
					_screen("pause")


## What the player's hands are doing now.
func _hands() -> Order:
	var o := Order.new()
	var key := func(k: Key) -> float: return 1.0 if Input.is_physical_key_pressed(k) else 0.0
	o.move = Vector2(
		maxf(key.call(KEY_D), key.call(KEY_RIGHT)) - maxf(key.call(KEY_A), key.call(KEY_LEFT)),
		maxf(key.call(KEY_S), key.call(KEY_DOWN)) - maxf(key.call(KEY_W), key.call(KEY_UP)))
	o.aim = _mouse(0.0 if world.phase == World.DAY else 0.9)
	var held := Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)
	if not held:
		let_go = true
	o.fire = taps.has("fire") or (held and let_go)
	o.shove = taps.has("shove") or Input.is_mouse_button_pressed(MOUSE_BUTTON_RIGHT)
	o.throw = taps.has("throw")
	o.ready = taps.has("ready")
	o.use = Input.is_physical_key_pressed(KEY_E)
	o.turn = turn
	taps.clear()
	return o


## The point under the mouse, at some height above the ground.
func _mouse(high: float) -> Vector2:
	var at := get_viewport().get_mouse_position()
	var from := camera.project_ray_origin(at)
	var way := camera.project_ray_normal(at)
	var hit := from + way * ((high - from.y) / minf(way.y, -0.05))
	return Vector2(hit.x, hit.z)


func _process(dt: float) -> void:
	var began := Time.get_ticks_usec()
	hud.loading = not sound.prepare()
	clock += dt
	if hud.screen != "pause":
		freeze -= dt
		if freeze <= 0.0:
			behind += minf(dt, 0.12)
		var steps := 0
		while behind >= World.STEP:
			behind -= World.STEP
			steps += 1
			if steps > MOST_STEPS:
				behind = 0.0
				break
			_step()
	_paint_sky(dt)
	_camera(dt)
	var part := clampf(behind / World.STEP, 0.0, 1.0)
	crowd.draw(world, part)
	effects.draw(dt if hud.screen != "pause" and freeze <= 0.0 else 0.0, world, lamps, 1.0 - day)
	props.draw(dt, world)
	var building := world.phase == World.DAY and hud.screen == "" and not bot
	props.ghost(world, _mouse(0.0), turn, building or clock < 0.5)
	_hints()
	_loops(dt)
	if show_numbers or dev.has("numbers"):
		hud.overlay = "%d FPS   STEP %.2f MS   FRAME %.2f MS   %d ALIVE" % [Engine.get_frames_per_second(), step_ms, frame_ms, world.horde.count]
	else:
		hud.overlay = ""
	frame_ms = lerpf(frame_ms, (Time.get_ticks_usec() - began) / 1000.0, 0.05)


func _step() -> void:
	var at := Time.get_ticks_usec()
	var me := world.players[0]
	order = bot.order(world, me) if bot else _hands()
	world.step({me.id: order})
	step_ms = lerpf(step_ms, (Time.get_ticks_usec() - at) / 1000.0, 0.05)
	var events := world.events
	world.events = []
	if events.is_empty():
		return
	effects.take(events, world)
	freeze = maxf(freeze, effects.freeze)
	effects.freeze = 0.0
	props.take(events)
	if hud.screen != "title":
		sound.take(events, me.pos)
		for e in events:
			_news(e)


func _news(e: Dictionary) -> void:
	match e.what:
		"day":
			if world.night == 1:
				hud.news("DAY 1", "THE CHEVRONS SHOW WHERE THEY WILL COME FROM. BUILD IN THEIR WAY.")
			else:
				hud.news("DAY %d" % world.night, "%d WILL COME TONIGHT" % world.total)
		"night": hud.news("NIGHT %d" % world.night, "%d OF THEM. HOLD THE BLOCK." % world.total)
		"dawn": hud.news("DAWN", "%d KILLED TONIGHT" % world.killed)
		"bus": hud.news("THE BUS IS HERE", "GET TO IT: SOUTH, DOWN THE AVENUE")
		"power":
			if not e.on:
				hud.news("LIGHTS OUT", "RESTART THE GENERATOR AT THE CROSSROADS")
			tips.power = tips.has("power") or e.on
		"surge": hud.news("", ["", "MORE OF THEM", "THEY KEEP COMING", "THE LAST WAVE"][e.number])
		"boomed":
			if e.kills >= 6:
				hud.news("%d AT ONCE" % e.kills)
		"hurt": hud.hurt = 1.0
		"built": tips.build = true
		"crate": tips.crate = true
		"shot": tips.shoot = true
		"shove": tips.shove = true
		"throw": tips.throw = true
		"boom": tips.barrel = true
		"won", "lost":
			var held := world.night if world.phase == World.WON or world.bus_in > 0.0 else world.night - 1
			if e.what == "won" or held > int(best.nights) or (held == int(best.nights) and world.all_killed > int(best.kills)):
				best = {"version": 1, "nights": held, "kills": maxi(world.all_killed, int(best.kills)), "won": best.won or e.what == "won"}
				hud.best = best
				_save()
			_screen("end")


## Short notes next to what they are about, until the player has done it once.
func _hints() -> void:
	hud.hints = []
	hud.arrows = []
	if hud.screen != "":
		return
	if world.pouring():
		for g: int in world.gates():
			var gate := Block.GATES[g].get_center()
			hud.arrows.append(camera.unproject_position(Vector3(gate.x, 0, gate.y)))
	var me := world.players[0]
	var over := func(p: Vector2, high: float) -> Vector2: return camera.unproject_position(Vector3(p.x, high, p.y))
	if world.phase == World.DAY:
		if not tips.has("build"):
			hud.hints.append(["LEFT CLICK: BUILD   R: TURN   RIGHT CLICK: TAKE BACK", get_viewport().get_mouse_position() + Vector2(0, 74)])
		elif me.pos.distance_to(Block.BELL) < 2.2 or world.night == 1:
			hud.hints.append(["HOLD E AT THE BELL OR PRESS ENTER: START THE NIGHT", over.call(Block.BELL, 2.6), me.using])
		if not tips.has("crate"):
			for c in world.crates:
				if me.pos.distance_to(c[0]) < 9.0:
					hud.hints.append(["WALK OVER IT", over.call(c[0], 1.4)])
					break
	elif world.phase == World.NIGHT:
		var close := world.horde.count > 0 and me.crowding > 1
		if not tips.has("shoot") and world.horde.count > 0:
			hud.hints.append(["LEFT CLICK: SHOOT", over.call(me.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("shove") and (close or world.time > 24.0):
			hud.hints.append(["RIGHT CLICK OR SPACE: SHOVE THEM BACK", over.call(me.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("throw") and world.time > 30.0:
			hud.hints.append(["Q: THROW A FIRECRACKER, THEY FOLLOW THE NOISE", over.call(me.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("barrel"):
			for b in world.barrels:
				if b.distance_to(me.pos) < 9.0 and world.horde.crowd[Block.cell_of(b + Vector2(1, 0))] > 0:
					hud.hints.append(["SHOOT IT", over.call(b, 1.6)])
					break
		if not world.power and (not tips.has("power") or me.pos.distance_to(Block.GENERATOR) < 2.8):
			hud.hints.append(["HOLD E", over.call(Block.GENERATOR, 2.0), me.using / World.RESTART])
	elif world.phase == World.BUS:
		hud.hints.append(["THE BUS: GET IN", over.call(Block.BUS, 2.5)])


# --- light and camera ---

func _paint_sky(dt: float) -> void:
	var want := 0.0
	match world.phase:
		World.DAY: want = clampf((World.DAY_TIME - world.time) / 14.0, 0.12, 1.0)
		World.DAWN: want = 0.55
		World.BUS, World.WON: want = 0.6
	day = move_toward(day, want, dt * 0.22)
	var low := 4.0 * day * (1.0 - day)  # dusk and dawn
	var on := 1.0 if world.power else 0.0
	# the lamps flicker as they fail and as they come back
	lamps = move_toward(lamps, on, dt * 2.5)
	var shown := lamps if lamps == on or randf() > 0.35 else 0.15
	var night := 1.0 - day
	var ambient := Color(0.20, 0.23, 0.58).lerp(Color(1.75, 1.90, 2.02), day * day) + Color(0.55, 0.20, 0.16) * low
	var sun := Color(0, 0, 0).lerp(Color(1.15, 1.10, 0.95), day) + Color(1.5, 0.62, 0.22) * low
	var fog := Color(0.008, 0.009, 0.030).lerp(Color(0.42, 0.47, 0.50), day * day) + Color(0.09, 0.03, 0.03) * low
	var me := world.players[0]
	var v := func(c: Color) -> Vector4: return Vector4(c.r, c.g, c.b, 0)
	var at := me.before.lerp(me.pos, clampf(behind / World.STEP, 0, 1))
	var values := {
		"clock": clock, "ambient": v.call(ambient), "sun": v.call(sun), "fog": v.call(fog),
		"night": clampf(night * 1.6 - 0.3, 0.0, 1.0), "lamp_power": shown * clampf(night * 1.5 - 0.15, 0.0, 1.0),
		"flash": effects.flash, "boom": effects.boom,
		"torch": Vector4(at.x, 1.2, at.y, (0.45 if me.alive else 0.0) * night * (1.0 + 1.6 * (1.0 - lamps))),
		"torch_way": Vector4(me.aim.x, -0.07, me.aim.y, 0), "hero": Vector4(at.x, 0, at.y, 0),
		"bus": Vector4(Block.BUS.x, 0, Effects.bus_at(world).z - 3.8, 1.3 * float(world.bus_in > 0.0)),
	}
	for k: String in values:
		RenderingServer.global_shader_parameter_set(k, values[k])
	RenderingServer.set_default_clear_color(fog.linear_to_srgb())


func _camera(dt: float) -> void:
	var me := world.players[0]
	var goal := Vector3(me.pos.x, 0, me.pos.y)
	if hud.screen == "title":
		goal = Vector3(24.0 + sin(clock * 0.1) * 3.0, 0, 25)
	else:
		var lead := _mouse(0.0) - me.pos if not bot else me.aim * 5.0
		lead = lead.limit_length(12.0) * 0.24
		goal += Vector3(lead.x, 0, lead.y)
	goal.x = clampf(goal.x, 13.0, Block.W - 13.0)
	goal.z = clampf(goal.z, 9.0, Block.H - 7.0)
	look = look.lerp(goal, 1.0 - exp(-dt * 6.0))
	var s := effects.shake * effects.shake
	var off := Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * s * 0.75
	camera.basis = Basis(Vector3.RIGHT, PITCH) * Basis(Vector3.BACK, randf_range(-1, 1) * s * 0.015)
	camera.position = look + camera.basis.z * (DISTANCE - s * 0.8) + off


func _loops(dt: float) -> void:
	if hud.screen == "title" or not sound.ready_:
		return
	var h := world.horde
	var me := world.players[0]
	var near := 0.0
	for i in range(0, h.count, 3):
		near += 3.0 / (4.0 + me.pos.distance_squared_to(Vector2(h.x[i], h.z[i])) * 0.12)
	var quiet := 0.25 if hud.screen == "pause" else 1.0
	sound.loop("rain", 0.16 * quiet)
	sound.loop("horde", clampf(near * 0.020, 0.0, 0.75) * quiet)
	var hum := clampf(1.0 - me.pos.distance_to(Block.GENERATOR) / 16.0, 0.0, 1.0) * lamps * 0.16
	sound.loop("hum", hum * quiet, 0.8 + 0.2 * lamps - 0.12 * randf() * float(world.generator < 40.0))
	groan -= dt
	if groan < 0.0 and h.count > 0:
		groan = randf_range(0.25, 1.4) / (1.0 + near * 0.05)
		sound.play("groan%d" % (randi() % 3), clampf(0.12 + near * 0.012, 0.0, 0.55) * quiet, randf_range(0.8, 1.25))
	for l in world.lures:
		if l.age > World.LURE_FLIGHT and randf() < dt * 16.0:
			sound.play("pop", 0.55, randf_range(0.7, 1.4), 0.02)


# --- the save ---

func _load() -> void:
	if FileAccess.file_exists(SAVE):
		var data: Variant = JSON.parse_string(FileAccess.get_file_as_string(SAVE))
		if data is Dictionary and data.get("version", 0) == 1:
			best.merge(data, true)


func _save() -> void:
	var file := FileAccess.open(SAVE, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify(best))
