extends Node3D
## Runs the game: takes the player's hands, steps the World at a fixed 30 per second, and hands what happened
## to the picture, the sound and the text. No rules in here.

const SAVE := "user://anez.json"
const MOST_STEPS := 3  # per frame: a slow machine slows down instead of freezing
const MOST_TICKS := 8  # the same for a guest, whose steps cost little

var world: World
var crowd: Crowd
var effects: Effects
var props: Props
var loud: Loud
var hud: Hud
var team: Team
var petrol: Petrol
var tonight: Tonight
var jobs: Jobs
var omens: Omens
var sound: Sound
var camera := Camera3D.new()
var rain: MultiMeshInstance3D

# With friends: a host runs the World and tells the guests, a guest draws its Mirror. Alone all three are null.
var relay: Relay
var host: Host
var mirror: Mirror
var me := 0  # which player I am

var order := Order.new()
var bot: Bot  # plays behind the title, or for ?bot
var dev := {}
var stage := Stage.new(dev)
var behind := 0.0  # time not yet simulated
var freeze := 0.0
var day := 0.0  # how light the sky is
var lamps := 1.0
var look := Vector3(30, 0, 25)
var back := Eye.NEAR  # how far away the camera is: further with a crowd around
var clock := 0.0
var step_ms := 0.0
var draw_ms := 0.0  # all other scripts of a frame
var show_numbers := false
var _look_at := 0.0
var _count_until := 0.0  # for the KB/s of F3
var _counted := 0
var _rate := 0.0
var taps := {}  # buttons pressed since the last step, so a quick click is never lost
var gun := Fighter.SHOTGUN  # the one I want in hand
var shouts: Array[Array] = []  # text, place in the street, age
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
	loud = Loud.new()
	sound = Sound.new()
	hud = Hud.new()
	for node: Node in [crowd, effects, props, loud, sound]:
		add_child(node)
	rain = Shapes.multi(Shapes.upright_quad(Shapes.paint("rain"), 0.012, 0.42), 420)
	for i in 420:
		rain.multimesh.set_instance_transform(i, Transform3D(Basis.IDENTITY, Vector3(randf() * 60, randf() * 13, randf() * 48)))
	add_child(rain)
	camera.fov = Eye.FOV
	camera.near = 1.0
	camera.far = 120.0
	add_child(camera)
	var layer := CanvasLayer.new()
	add_child(layer)
	layer.add_child(hud)
	team = Team.new()
	team.hud = hud
	team.camera = camera
	layer.add_child(team)
	petrol = Petrol.new()
	petrol.hud = hud
	petrol.camera = camera
	layer.add_child(petrol)
	tonight = Tonight.new()
	tonight.hud = hud
	layer.add_child(tonight)
	jobs = Jobs.new()
	jobs.hud = hud
	layer.add_child(jobs)
	omens = Omens.new()
	add_child(omens)
	hud.best = best
	Page.listen()
	_title()
	if dev.has("room"):
		_join(Page.code_in(dev.room as String))
	elif dev.has("dev") or dev.has("host"):
		_start(dev.has("host"))


## ?room=CODE joins a friend. For tests: ?dev=night3, day1, bus or shell (one shell into a packed street, &hold=0.5 stops the world that long after it) jumps there, &kind=road, runners, storm, herd or plain says what comes that night, ?host does it with a room, ?bot lets
## the computer play, ?calm keeps everybody alive, ?crowd=300 keeps that many bodies there at night, ?server= is
## another relay, ?bot=call, carry or side plays that job, ?at=30 begins that many seconds into it, ?fuel=12 with so much in the tank at night, ?alarm=3 lets a car howl three seconds later (?car=0 says which), ?gun=1 is the nail gun, ?down=1 knocks that player down six seconds into the night, ?trace writes down where everybody is.
func _read_address() -> void:
	var text := " ".join(OS.get_cmdline_user_args())
	if OS.has_feature("web"):
		text = str(JavaScriptBridge.eval("location.search.slice(1)"))
	for piece in text.replace("&", " ").split(" ", false):
		var two := piece.split("=")
		dev[two[0]] = two[1] if two.size() > 1 else ""


func _title() -> void:
	_hang_up()
	world = World.new(1)
	world.night = 2
	world.wish = Kinds.PLAIN
	world._begin_day()
	world._begin_night()
	world.immortal = true
	world.fuel = World.TANK
	bot = Bot.new()
	day = 0.0
	hud.world = world
	_screen("title")
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


func _start(together := false) -> void:
	world = World.new(1)
	if host:
		host.restart(world)
	elif together:
		host = Host.new(world)
		relay = Relay.new(_server())
		world.waiting = true
		Page.keep_running()
	else:
		_hang_up()
	bot = _new_bot()
	effects.clear()
	day = 1.0
	order = Order.new()
	taps = {}
	loud.clear()
	gun = int(dev.get("gun", "0") as String) & 1
	var to: String = dev.get("dev", "")
	if to:
		world.night = clampi(int(to.right(1)), 1, 3) if to != "bus" else 3
		stage.choose(world)
		world._begin_day()
		if to.begins_with("night") or to == "shell":
			world.fuel = float(dev.get("fuel", "70") as String)
			world._begin_night()
			day = 0.0
		elif to == "bus":
			world._begin_bus()
			day = 0.1
		world.immortal = dev.has("calm")
		world.time = float(dev.get("at", "0") as String)
		stage.skip(world)
		if to == "shell":
			stage.pack(world)
		if dev.has("car"):
			world.noises.cars = [int(dev.car as String) % Block.CARS.size()]
	hud.world = world
	_enter()


func _new_bot() -> Bot:
	if not dev.has("bot"):
		return null
	var job := Partner.NAMES.find(dev.bot as String)
	var new := Partner.new(job) if job >= 0 else Bot.new()
	new.home += Vector2(4.5, -3) * me  # friends stand apart
	return new


func _enter() -> void:
	var at := _seen_one().pos
	look = Vector3(at.x, 0, at.y)
	back = Eye.distance(Eye.around(world.horde, at))
	_screen("")


# --- friends ---

func _server() -> String:
	return dev.server.uri_decode() if dev.has("server") else (Relay.LOCAL if Page.is_local() else Relay.SERVER)


func _join(code: String) -> void:
	_title()
	_screen("join")
	hud.typed = code
	hud.trouble = false
	hud.line = ""
	if code.length() == 4:
		mirror = Mirror.new()
		relay = Relay.new(_server(), code)
		Page.keep_running()


func _hang_up() -> void:
	if relay:
		relay.close()
	relay = null
	RenderingServer.render_loop_enabled = true
	host = null
	mirror = null
	me = 0


## Reads what came over the line and says how it is doing.
func _talk(dt: float) -> void:
	if not relay:
		return
	relay.poll(dt)
	if mirror:
		mirror.now += dt
	var inbox := relay.inbox
	relay.inbox = []
	for one in inbox:
		var key: String = one[1]
		match one[0]:
			"room": Page.run("window.anezRoom = '%s'" % relay.code)
			"joined": mirror.hello()
			"guest": host.arrive(key)
			"left": host.leave(key)
			"lost":
				for other: String in host.guests.keys():
					host.leave(other)
			"text":
				if host:
					host.take(key, one[2] as String)
				elif mirror:
					mirror.take(one[2] as String)
			"gone":
				_line_gone(one[2] as String)
				return
	if host:
		if host.again:
			host.again = false
			_start()
		for key in host.kick:
			relay.kick(key)
		host.kick = []
	elif mirror.refused:
		_line_gone(mirror.refused)
	elif hud.screen == "join":
		hud.line = "KNOCKING..." if relay.waited < 4.0 else "WAKING THE SERVER...  THIS CAN TAKE A MINUTE"
		if mirror.ready():
			_drop_in()


func _send() -> void:
	if host:
		host.send(relay.free_line())
		for one in host.out:
			relay.send(one[0] as String, one[1] as String)
		host.out = []
	elif mirror:
		mirror.send()
		for text in mirror.out:
			relay.send("", text)
		mirror.out = []


## The first picture of the host's world is here.
func _drop_in() -> void:
	world = mirror.world
	me = mirror.me
	hud.world = world
	bot = _new_bot()
	order = Order.new()
	effects.clear()
	day = 1.0 if world.phase == World.DAY else 0.0
	sound.start_loops()
	_enter()
	if world.phase >= World.WON:
		_screen("end")
	else:
		hud.news("YOU ARE %s: %s" % [Team.called(me), Jobs.NAMES[world.player(me).job]], Jobs.told(world, me))


## No line any more: a guest who was playing goes on alone in the copy of the world, others hear why.
func _line_gone(reason: String) -> void:
	if mirror and mirror.ready() and hud.screen != "join":
		world = mirror.carry_on()
		var id := me
		_hang_up()
		me = id
		_show_events()
		hud.news(reason, "YOU ARE ON YOUR OWN" if world.phase < World.WON else "")
		return
	var code := hud.typed
	_title()
	_screen("join")
	hud.typed = code
	hud.line = reason
	hud.trouble = true


func _shared() -> bool:
	return mirror != null or (host != null and host.friends() > 0)


## Whom the picture follows: me, or a friend once I have bled out.
func _seen_one() -> Fighter:
	var mine := world.player(me)
	if mine and mine.alive:
		return mine
	for p in world.players:
		if p.standing():
			return p
	return mine if mine else world.players[0]


func _screen(what: String) -> void:
	hud.screen = what
	let_go = false
	taps = {}
	hud.age = 0.0
	hud.quiet = 0.0
	hud.may_leave = false
	Input.mouse_mode = Input.MOUSE_MODE_HIDDEN if what == "" else Input.MOUSE_MODE_VISIBLE


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		if hud and hud.screen == "" and not dev.has("bot") and not host and not mirror:
			_screen("pause")


func _input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed:
		sound.start_loops()
		if hud.screen != "":
			var what := hud.hit(hud.get_local_mouse_position())
			hud.quiet = 0.0
			_press(what)
		elif event.button_index == MOUSE_BUTTON_LEFT:
			taps.fire = true
		elif event.button_index == MOUSE_BUTTON_RIGHT:
			taps.shove = true
		elif event.button_index == MOUSE_BUTTON_WHEEL_UP or event.button_index == MOUSE_BUTTON_WHEEL_DOWN:
			if world.phase == World.DAY:
				turn = 1 - turn
			else:
				gun = 1 - gun
	elif event is InputEventKey and event.pressed and not event.echo:
		if hud.screen == "join":
			_type(event as InputEventKey)
			return
		match event.physical_keycode:
			KEY_C:
				if host and relay.code:
					DisplayServer.clipboard_set(Page.invite(relay.code))
					team.copied = 2.0
			KEY_SPACE:
				if world.phase != World.DAY:  # by day a shove takes a barricade back, that needs the mouse
					taps.shove = true
			KEY_Q: taps.throw = true
			KEY_F: gun = 1 - gun
			KEY_1: gun = Fighter.SHOTGUN
			KEY_2: gun = Fighter.NAILER
			KEY_R:
				turn = 1 - turn
			KEY_ENTER:
				if hud.screen == "end":
					_press("again" if hud.may_leave else "")
				else:
					taps.ready = true
			KEY_M: sound.mute(not sound.muted)
			KEY_F3: show_numbers = not show_numbers
			KEY_ESCAPE, KEY_P:
				if hud.screen in ["", "pause"]:
					_screen("pause" if hud.screen == "" else "")


## A button on one of the screens.
func _press(what: String) -> void:
	match what:
		"alone", "friends":
			if sound.ready_:
				_start(what == "friends")
		"join": _join("")
		"title": _title()
		"on": _screen("")
		"again":
			if mirror:
				relay.send("", JSON.stringify({"again": true}))
			else:
				_start()


func _type(event: InputEventKey) -> void:
	if event.physical_keycode == KEY_ESCAPE:
		_title()
	elif event.physical_keycode == KEY_BACKSPACE:
		_join(hud.typed.left(-1))
	elif event.physical_keycode == KEY_ENTER:
		_join(hud.typed)
	elif event.unicode and not event.ctrl_pressed and not event.meta_pressed and hud.typed.length() < 4:
		var code := Page.code_in(hud.typed + char(event.unicode))
		if code != hud.typed:
			_join(code)


## What the player's hands are doing now.
func _hands() -> Order:
	var o := Order.new()
	o.aim = order.aim
	o.turn = turn
	o.gun = gun
	if hud.screen != "":
		taps.clear()
		return o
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
	if hud.screen == "join":
		var text := Page.code_in(Page.pasted())
		if text.length() == 4:
			_join(text)
	if relay and clock > _look_at:
		_look_at = clock + 0.4
		RenderingServer.render_loop_enabled = not Page.hidden()  # the game goes on, but nobody sees it
	_talk(dt)
	var halted := (hud.screen == "pause" and not _shared()) or stage.halted()
	if not halted:
		_run(dt)
	var stepped := Time.get_ticks_usec() - began
	if relay:
		_send()
	_paint_sky(dt)
	_camera(dt)
	var part := clampf(behind / World.STEP, 0.0, 1.0)
	crowd.draw(world, part)
	effects.draw(dt if not halted and freeze <= 0.0 else 0.0, world, lamps, 1.0 - day)
	props.draw(dt, world, part, clock)
	omens.draw(dt if not halted else 0.0, world, clock, day)
	loud.draw(dt if not halted else 0.0, world, effects, clock, day)
	var building := world.phase == World.DAY and hud.screen == "" and not bot
	var i := world.player(me)
	props.ghost(world, _mouse(0.0), turn, building or clock < 0.5, i.pos if i else Vector2.ZERO)
	_tell_texts(part)
	_hints()
	_shout(dt)
	tonight.world = world
	jobs.world = world
	jobs.me = me
	hud.others = team.panels() + tonight.panels() + jobs.panels()
	_loops(dt)
	hud.overlay = _numbers() if show_numbers or dev.has("numbers") else ""
	draw_ms = lerpf(draw_ms, (Time.get_ticks_usec() - began - stepped) / 1000.0, 0.05)


func _numbers() -> String:
	var draws := RenderingServer.get_rendering_info(RenderingServer.RENDERING_INFO_TOTAL_DRAW_CALLS_IN_FRAME)
	var text := "%d FPS   STEP %.2f MS   DRAW %.2f MS   %d ALIVE   %d DRAWS" % [Engine.get_frames_per_second(), step_ms, draw_ms, world.horde.count, draws]
	if host or mirror:
		if clock > _count_until:
			var bytes := host.bytes if host else mirror.bytes
			_rate = (bytes - _counted) / 1000.0 / 2.0
			_counted = bytes
			_count_until = clock + 2.0
		text += "   %.1f KB/S" % _rate
	return text


## Steps the world as far as the time has come. A hit-stop halts the world when alone; with friends only the
## picture stands still for a moment and catches up.
func _run(dt: float) -> void:
	freeze -= dt
	var playing := mirror != null and mirror.ready() and world == mirror.world
	if _shared():
		freeze = minf(freeze, 0.05)
	if freeze <= 0.0 or _shared():
		behind += minf(dt, 0.25 if playing else 0.12) * (mirror.pace() if playing else 1.0)
	if freeze > 0.0:
		return
	var most := MOST_TICKS if playing else MOST_STEPS
	var steps := 0
	while behind >= World.STEP:
		behind -= World.STEP
		steps += 1
		if steps > most:
			behind = 0.0
			break
		_step()


func _step() -> void:
	var at := Time.get_ticks_usec()
	var mine := world.player(me)
	order = bot.order(world, mine) if bot and mine else _hands()
	var staged := stage.order(world)
	order = staged if staged else order
	if mirror and world == mirror.world:
		mirror.tick(order)
	else:
		var orders := host.orders() if host else {}
		orders[me] = order
		stage.before_step(world, hud.screen == "")
		world.step(orders)
		if host:
			host.stepped()
	if dev.has("trace"):
		_trace()
	step_ms = lerpf(step_ms, (Time.get_ticks_usec() - at) / 1000.0, 0.05)
	_show_events()


func _show_events() -> void:
	var events := world.events
	world.events = []
	if events.is_empty():
		return
	effects.me = me
	effects.take(events, world)
	freeze = maxf(freeze, effects.freeze)
	effects.freeze = 0.0
	props.take(events)
	loud.take(events)
	jobs.take(events)
	omens.take(events)
	if hud.screen in ["title", "join"]:
		return
	sound.take(events, _seen_one().pos, me)
	for e in events:
		if e.get("who", me) == me:
			_mine(e)
		_news(e)


## Every 15th step: where the bodies are, for test/friends.mjs to compare the host's with the guest's.
func _trace() -> void:
	var step := host.step if host else (mirror.shown if mirror else 0)
	if step % 15 or step == 0:
		return
	var places := {}
	for i in world.horde.count:
		places[str(world.horde.uid[i])] = [snappedf(world.horde.x[i], 0.01), snappedf(world.horde.z[i], 0.01)]
	var people := {}
	for p in world.players:
		people[str(p.id)] = [snappedf(p.pos.x, 0.01), snappedf(p.pos.y, 0.01)]
	Page.run("(window.anezTrace ??= {})[%d] = %s" % [step, JSON.stringify({"bodies": places, "people": people})])


## Hints I have understood, and what I feel.
func _mine(e: Dictionary) -> void:
	match e.what:
		"hurt": hud.hurt = 1.0
		"crate": tips.crate = true
		"can": tips.can = true
		"poured": tips.pour = true
		"hammer": tips.hammer = true
		"no":
			var mine := world.player(me)
			if mine and world.phase == World.DAY and mine.pos.distance_to(e.at as Vector2) > World.REACH:
				hud.news("", "TOO FAR AWAY TO BUILD: GO NEARER")
			elif world.planks <= 0:
				hud.news("", "NO PLANKS LEFT: LOOK FOR CRATES WITH WOOD")
		"shot", "nail": tips.shoot = true
		"shove": tips.shove = true
		"throw": tips.throw = true
		"swap": tips.swap = true
		"wired": tips.wired = true


func _news(e: Dictionary) -> void:
	match e.what:
		"day":
			if hud.screen == "end":  # the host has started the next run
				effects.clear()
				day = 1.0
				_enter()
			if _shared():
				hud.news("YOU: %s" % Jobs.NAMES[world.player(me).job], Jobs.told(world, me))
			elif world.night == 1:
				hud.news("KEEP THE LIGHTS ON", "BRING PETROL TO THE GENERATOR BEFORE NIGHT")
			else:
				hud.news("DAY %d" % world.night, "%d COME TONIGHT, FROM %s" % [world.total, Words.from_where(world)])
		"dusk": hud.news("TONIGHT: %s" % Words.kind(world), " ".join(Words.plan(world)))
		"night": hud.news("NIGHT %d: %s" % [world.night, Words.kind(world)], Words.night(world))
		"strike":
			if e.on:
				hud.news("LIGHTS OUT", "LIGHTNING STOPPED THE GENERATOR: HOLD E THERE")
		"dropped":
			if e.who == me:
				shouts.append(["CAN DOWN", e.at, 0.0])
		"dawn": hud.news("DAWN", Words.dawn(world))
		"bus": hud.news("THE GENERATOR IS FINISHED", "RUN FOR THE BUS: SOUTH, DOWN THE AVENUE")
		"low": hud.news("THE LIGHT IS GOING", "%s OF PETROL LEFT" % Words.seconds(world.fuel))
		"dry": hud.news("LIGHTS OUT", "PETROL WITHIN %d SECONDS, OR THE BLOCK FALLS" % ceili(World.DARK_SHARED) if _shared() else "NOW THEY HEAR YOUR STEPS, AND THEY RUN." if world.cans.is_empty() else "NOW THEY HEAR YOUR STEPS, AND THEY RUN. THERE IS STILL PETROL OUT THERE.")
		"poured":
			petrol.glow = 1.0
			if world.phase == World.NIGHT:
				shouts.append([("+%d" if e.who == me else Team.called(e.who as int) + ": +%d") % e.kind, Block.GENERATOR, 0.0])
		"power":
			if not e.on:
				hud.news("LIGHTS OUT", "THEY BROKE THE GENERATOR: HOLD E THERE" if _shared() else "THEY BROKE THE GENERATOR. NOW THEY HEAR YOUR STEPS, AND THEY RUN.")
			else:
				hud.news("LIGHT", "THEY SLOW DOWN AGAIN")
			tips.power = tips.has("power") or e.on
		"surge": hud.news("", ["", "MORE OF THEM", "THEY KEEP COMING", "THE LAST WAVE"][e.number])
		"boomed":
			if e.kills >= 6:
				hud.news("%d AT ONCE" % e.kills)
		"built": tips.build = true
		"boom": tips.barrel = true
		"alarm":
			tips.alarm = true
			if _shared() and e.who != me and e.who < 4:
				sound.play("howl", 0.6)
		"heard":
			if e.count > 0 and e.kind in [Noises.ALARM, Noises.CRACKER]:
				shouts.append(["%d HEARD THAT" % e.count, e.at, 0.0])
		"joined":
			if e.who != me:
				hud.news("%s JOINED" % Team.called(e.who as int), "YOU: %s. %s" % [Jobs.NAMES[world.player(me).job], Jobs.told(world, me)] if world.phase == World.DAY else "")
		"left": hud.news("%s LEFT" % Team.called(e.who as int))
		"down":
			if e.who != me:
				hud.news("%s IS DOWN" % Team.called(e.who as int), "GET THERE AND HOLD E")
		"up":
			if e.by < 4 and e.by >= 0:
				hud.news("BACK ON YOUR FEET" if e.who == me else "%s IS BACK UP" % Team.called(e.who as int))
		"died":
			if e.who != me:
				hud.news("%s BLED OUT" % Team.called(e.who as int), "BACK AT DAWN, IF YOU HOLD")
		"won", "lost":
			var held := world.night if world.phase == World.WON or world.bus_in > 0.0 else world.night - 1
			if e.what == "won" or held > int(best.nights) or (held == int(best.nights) and world.all_killed > int(best.kills)):
				best = {"version": 1, "nights": held, "kills": maxi(world.all_killed, int(best.kills)), "won": best.won or e.what == "won"}
				hud.best = best
				_save()
			_screen("end")


func _tell_texts(part: float) -> void:
	hud.mine = _seen_one()
	hud.me = me
	hud.shared = _shared()
	petrol.world = world
	petrol.me = me
	team.world = world
	team.me = me
	team.part = part
	team.code = relay.code if host and relay.code else ""
	team.status = ""
	if host and not relay.code:
		team.status = "OPENING A ROOM..." if relay.waited < 4.0 else "WAKING THE SERVER...  PLAY ON, FRIENDS CAN JOIN IN A MOMENT"


## How many turned their heads, over the place that called them.
func _shout(dt: float) -> void:
	hud.shouts = []
	for i in range(shouts.size() - 1, -1, -1):
		var s := shouts[i]
		s[2] += dt
		if s[2] > 2.6 or hud.screen != "":
			shouts.remove_at(i)
			continue
		var at: Vector2 = s[1]
		hud.shouts.append([s[0], camera.unproject_position(Vector3(at.x, 3.0 + s[2] * 0.5, at.y)), minf(1.0, (2.6 - s[2]) * 2.0)])


## Short notes next to what they are about, until the player has done it once. Only the first two are shown, so
## what is urgent goes to the front.
func _hints() -> void:
	hud.hints = []
	hud.arrows = []
	hud.alarms = []
	if hud.screen != "":
		return
	for car in world.noises.cars:
		var on_car := Noises.car_middle(car)
		hud.alarms.append(camera.unproject_position(Vector3(on_car.x, 2.6, on_car.y)))
	if world.pouring():
		for g: int in world.gates():
			var gate := Block.GATES[g].get_center()
			hud.arrows.append(camera.unproject_position(Vector3(gate.x, 0, gate.y)))
	var mine := world.player(me)
	hud.body = Rect2()
	if not mine or not mine.standing():
		return
	var on := camera.unproject_position(Vector3(mine.pos.x, 0.8, mine.pos.y))
	hud.body = Rect2(on - Vector2(26, 34), Vector2(52, 68))
	var over := func(p: Vector2, high: float) -> Vector2: return camera.unproject_position(Vector3(p.x, high, p.y))
	hud.hints.append_array(Tonight.notes(world, mine, over))
	hud.hints.append_array(Jobs.notes(world, mine, tips, over))
	if world.phase == World.DAY:
		if mine.carrying:
			if not tips.has("pour"):
				hud.hints.append(["POUR IT IN HERE", over.call(Block.GENERATOR, 3.4), mine.using / World.POUR])
		elif not tips.has("pour") and world.time < 20.0 and Jobs.mine(world, me, Fighter.PETROL):
			var can := _nearest_can(mine.pos)
			if can and Rect2(60, 150, hud.size.x - 120, hud.size.y - 280).has_point(over.call(can, 1.0) as Vector2):
				hud.hints.append(["PETROL: WALK OVER IT", over.call(can, 0.0) + Vector2(0, 52)])
		elif not tips.has("build"):
			hud.hints.append(["LEFT CLICK: BUILD IN THEIR WAY   R: TURN   RIGHT CLICK: TAKE BACK", get_viewport().get_mouse_position() + Vector2(0, 74)])
		elif not mine.ready and (mine.pos.distance_to(Block.BELL) < 2.2 or (world.night == 1 and (world.players.size() < 2 or world.time > 25.0))):
			hud.hints.append(["HOLD E AT THE BELL OR PRESS ENTER: %s" % ("READY FOR THE NIGHT" if world.players.size() > 1 else "START THE NIGHT"), over.call(Block.BELL, 2.6), mine.using if mine.pos.distance_to(Block.BELL) < 2.2 else 0.0])
		var parked := world.noises.car_at(mine.pos, 4.0)
		if parked >= 0 and parked != world.strays.car and not tips.has("alarm") and not tips.has("wired"):
			hud.hints.append(["ITS ALARM STILL WORKS: IT WILL CALL THEM AT NIGHT", over.call(Noises.car_middle(parked), 2.6) + Vector2(0, -36)])
		if not tips.has("crate") and tips.has("pour"):
			for c in world.crates:
				if mine.pos.distance_to(c[0]) < 9.0:
					hud.hints.append(["WALK OVER IT", over.call(c[0], 1.4)])
					break
	elif world.phase == World.NIGHT:
		var close := world.horde.count > 0 and mine.crowding > 1
		if not tips.has("shoot") and world.horde.count > 0:
			hud.hints.append(["LEFT CLICK: SHOOT", over.call(mine.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("swap") and clock < tips.get_or_add("swap_until", clock + 12.0):
			hud.hints.append(["THE SHOTGUN CALLS THEM. THE NAIL GUN DOESN'T: F", over.call(mine.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("shove") and (close or world.time > 24.0):
			hud.hints.append(["RIGHT CLICK OR SPACE: SHOVE THEM BACK", over.call(mine.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("throw") and world.time > 30.0:
			hud.hints.append(["Q: THROW A FIRECRACKER, THEY FOLLOW THE NOISE", over.call(mine.pos + Vector2(0, 3.4), 0.0)])
		elif not tips.has("barrel"):
			for b in world.barrels:
				if b.distance_to(mine.pos) < 9.0 and world.horde.crowd[Block.cell_of(b + Vector2(1, 0))] > 0:
					hud.hints.append(["SHOOT IT", over.call(b, 1.6)])
					break
		if world.lit() and world.time > 1.5 and clock < tips.get_or_add("hum_until", clock + 8.0):
			hud.hints.append(["ITS HUM HIDES YOUR STEPS WHILE IT RUNS", over.call(Block.GENERATOR, 3.0)])
		var parked := world.noises.car_at(mine.pos, 8.0)
		if parked >= 0 and not tips.has("alarm"):
			hud.hints.append(["RIGHT CLICK IT: ITS ALARM CALLS THEM AWAY" if parked in world.noises.wired else "SHOOT OR SHOVE IT: THE ALARM CALLS THEM AWAY", over.call(Noises.car_middle(parked), 2.6) + Vector2(0, -36)])
		var worn := world.worn_near(mine)
		if worn and not tips.has("hammer") and worn.health < World.BOARDS_HEALTH * 0.8:
			hud.hints.push_front(["HOLD E: HAMMER IT UP AGAIN", over.call(worn.at, 2.2)])
		if mine.carrying and close:
			hud.hints.append(["SHOOTING DROPS THE CAN", over.call(mine.pos + Vector2(0, 3.4), 0.0)])
		if not world.power and (not tips.has("power") or mine.pos.distance_to(Block.GENERATOR) < 2.8):
			hud.hints.push_front(["HOLD E", over.call(Block.GENERATOR, 2.0), mine.using / world.restart_time()])
	elif world.phase == World.BUS:
		var text := ("THE BUS COMES HERE IN %d" % ceili(World.BUS_COMES - world.time) if world.bus_in < 1.0 else "THE BUS: GET IN") if world.bus_wait <= 0.0 else "THE BUS LEAVES IN %d" % ceili(World.BUS_WAIT - world.bus_wait)
		hud.hints.append([text, over.call(Block.BUS, 2.5)])


func _nearest_can(from: Vector2) -> Vector2:
	var best := Vector2.ZERO
	for c in world.cans:
		var at := Vector2(c.x, c.y)
		if not best or at.distance_to(from) < best.distance_to(from):
			best = at
	return best


# --- light and camera ---

func _paint_sky(dt: float) -> void:
	var want := 0.0
	match world.phase:
		World.DAY: want = clampf((World.DAY_TIME - world.time) / 14.0, 0.12, 1.0)
		World.DAWN: want = 0.55 if world.night < World.NIGHTS else 0.22
		World.BUS: want = 0.12
		World.WON: want = 0.5
	want *= 1.0 - 0.55 * omens.gloom
	day = move_toward(day, want, dt * 0.22)
	var low := 4.0 * day * (1.0 - day)  # dusk and dawn
	# after the last night they go off one after the other, from the north end towards the bus
	effects.sweep = floorf(world.time / 1.3) * 6.0 if world.phase == World.BUS else (48.0 if world.phase >= World.WON and world.last_run else -9.0)
	var on := 1.0 if world.lit() or world.phase == World.BUS else 0.0
	# the lamps flicker as they fail and as they come back
	lamps = move_toward(lamps, on, dt * 2.5)
	var shown := lamps if lamps == on or randf() > 0.35 else 0.15
	if world.phase == World.NIGHT and world.lit() and world.fuel < World.LOW and world.fuel < World.NIGHT_TIME - world.time:
		# the generator coughs, more and more often
		if sin(clock * 9.0) + sin(clock * 23.0) > lerpf(0.4, 1.5, world.fuel / World.LOW):
			shown *= 0.25
	shown *= omens.dim
	var night := 1.0 - day
	var ambient := (Color(0.20, 0.23, 0.58) * lerpf(0.55, 1.0, shown)).lerp(Color(2.35, 2.25, 1.95), day * day) + Color(0.55, 0.20, 0.16) * low
	ambient += Color(2.6, 2.9, 3.6) * omens.flash * omens.flash
	var sun := Color(0, 0, 0).lerp(Color(3.3, 2.8, 1.9), day * day) + Color(1.5, 0.62, 0.22) * low
	var fog := Color(0.008, 0.009, 0.030).lerp(Color(0.62, 0.60, 0.52), day * day) + Color(0.09, 0.03, 0.03) * low
	var mine := _seen_one()
	var v := func(c: Color) -> Vector4: return Vector4(c.r, c.g, c.b, 0)
	var at := mine.seen(clampf(behind / World.STEP, 0, 1))
	var values := {
		"clock": clock, "ambient": v.call(ambient), "sun": v.call(sun), "fog": v.call(fog),
		"night": clampf(night * 1.6 - 0.3, 0.0, 1.0), "lamp_power": shown * clampf(night * 1.5 - 0.15, 0.0, 1.0),
		"lamp_sweep": effects.sweep, "flash": effects.flash, "boom": effects.boom,
		"torch": Vector4(at.x, 1.2, at.y, (0.45 if mine.alive else 0.0) * night * (1.0 + 1.6 * (1.0 - lamps))),
		"torch_way": Vector4(mine.aim.x, -0.07, mine.aim.y, 0), "hero": Vector4(at.x, 0, at.y, 0),
		"bus": Vector4(Block.BUS.x, 0, Effects.bus_at(world).z - 3.8, 1.3 * float(world.bus_in > 0.0)),
	}
	for k: String in values:
		RenderingServer.global_shader_parameter_set(k, values[k])
	rain.multimesh.visible_instance_count = int(420 * clampf(1.0 - day * 0.9 + omens.gloom, 0.0, 1.0))
	RenderingServer.set_default_clear_color(fog.linear_to_srgb())


func _camera(dt: float) -> void:
	var mine := _seen_one()
	var goal := Vector3(mine.pos.x + mine.off.x, 0, mine.pos.y + mine.off.y)
	if hud.screen in ["title", "join"]:
		goal = Vector3(24.0 + sin(clock * 0.1) * 3.0, 0, 25)
	else:
		var lead := _mouse(0.0) - mine.pos if not bot else mine.aim * 5.0
		goal = Eye.goal(Vector2(goal.x, goal.z), lead)
	var far := Eye.distance(Eye.around(world.horde, Vector2(goal.x, goal.z))) if hud.screen != "title" else Eye.NEAR
	back = lerpf(back, far, 1.0 - exp(-dt * Eye.PACE))
	look = look.lerp(goal, 1.0 - exp(-dt * 6.0))
	var s := effects.shake * effects.shake
	var off := Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * s * 0.75
	camera.basis = Basis(Vector3.RIGHT, Eye.PITCH) * Basis(Vector3.BACK, randf_range(-1, 1) * s * 0.015)
	camera.position = look - Vector3(effects.kick.x, 0, effects.kick.y) + camera.basis.z * (back - s * 0.8) + off


func _loops(dt: float) -> void:
	if hud.screen in ["title", "join"] or not sound.ready_:
		return
	var h := world.horde
	var mine := _seen_one()
	var near := 0.0
	for i in range(0, h.count, 3):
		near += 3.0 / (4.0 + mine.pos.distance_squared_to(Vector2(h.x[i], h.z[i])) * 0.12)
	var quiet := 0.25 if hud.screen == "pause" else 1.0
	sound.loop("rain", (0.16 + 0.22 * omens.gloom) * quiet * (1.0 - 0.75 * day))
	sound.loop("horde", clampf(near * 0.020 + omens.rumble, 0.0, 0.75) * quiet)
	if omens.thunder > 0.0:
		sound.play("boom", omens.thunder * quiet, 0.45)
	var hum := clampf(1.0 - mine.pos.distance_to(Block.GENERATOR) / 16.0, 0.0, 1.0) * lamps * 0.16
	sound.loop("hum", hum * quiet, 0.8 + 0.2 * lamps - (0.12 * randf() + 0.15 * float(sin(clock * 23.0) > 0.3)) * float(world.generator < 40.0 or world.fuel < World.LOW))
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
