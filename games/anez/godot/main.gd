extends Node3D
## Runs the game: takes the player's hands, steps the World at a fixed 30 per second, and hands what happened
## to the picture, the sound and the text. No rules in here.

const MOST_STEPS := 3  # per frame: a slow machine slows down instead of freezing
const MOST_TICKS := 8  # the same for a guest, whose steps cost little

var world: World
var crowd: Crowd
var effects: Effects
var soaked: Soaked
var reach: Reach
var deeds: Deeds
var props: Props
var loud: Loud
var outlines: Outlines
var hud: Hud
var team: Team
var petrol: Petrol
var tonight: Tonight
var jobs: Jobs
var radio: Radio
var voice := Voice.new()  # the one thing to do right now
var ask := Ask.new()  # before a night that begins in need
var lesson := {}  # what would have saved me
var omens: Omens
var fork: Fork
var sound: Sound
var volume: Volume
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
var sky := Weather.new()
var look := Vector3(30, 0, 25)
var opening := 0.0  # seconds a new day still shows the whole block, with all that is to do in it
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
var was_best := {}  # the record before this run
var fresh := true  # this run began at its beginning, and nothing of it is kept yet
var let_go := false  # the click that started or resumed the game must not also shoot or build
var tips := {}  # hints already understood
var groan := 0.0
var book := Book.new()  # the record and the run that can go on
var dare := {}  # luck and result out of a friend's link


func _ready() -> void:
	_read_address()
	book = Book.open()
	dare = Page.dared(dev)
	var street := Street.new()
	add_child(street)
	crowd = Crowd.new()
	effects = Effects.new()
	props = Props.new()
	loud = Loud.new()
	outlines = Outlines.new()
	sound = Sound.new()
	hud = Hud.new()
	soaked = Soaked.new()
	reach = Reach.new()
	soaked.street = street.paint
	soaked.effects = effects
	for node: Node in [crowd, effects, soaked, reach, props, loud, outlines, sound]:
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
	radio = Radio.new()
	radio.hud = hud
	radio.camera = camera
	radio.voice = voice
	layer.add_child(radio)
	deeds = Deeds.new()
	deeds.hud = hud
	deeds.camera = camera
	layer.add_child(deeds)
	fork = Fork.new()
	fork.hud = hud
	layer.add_child(fork)
	omens = Omens.new()
	add_child(omens)
	volume = Volume.new()  # last, so that it lies on top
	volume.hud = hud
	volume.sound = sound
	volume.open()
	layer.add_child(volume)
	hud.dare = dare
	stage.fill(book)
	if dev.has("new"):
		book.learned = {}
	voice.learned = book.learned
	for lesson_: String in ["shove", "wire"]:
		if Advice.knows(voice.learned, lesson_):
			tips["wired" if lesson_ == "wire" else lesson_] = true
	Page.listen()
	_title()
	if dev.has("room"):
		_join(Page.code_in(dev.room as String))
	elif (dev.has("dev") and dev.dev != "title") or dev.has("host"):
		_start(dev.has("host"))


## ?room=CODE joins a friend, ?luck=5&beat=2.1.0 is a friend's luck and how far they came (Page.dare). For tests: ?dev=night3, day1, bus, roads (the two signs), lost (the end, &at=60&out=45 in the dark since then), title or shell (one shell into a packed street, &hold=0.5 stops the world that long after it) jumps there, &kind=road, runners, storm, herd or plain says what comes that night, ?host does it with a room, ?bot lets
## the computer play, ?calm keeps everybody alive, ?crowd=300 keeps that many bodies there at night, ?server= is
## another relay, ?bot=call, carry or side plays that job, ?at=30 begins that many seconds into it, ?fuel=12 with so much in the tank at night, ?alarm=3 lets a car howl three seconds later (?car=0 says which), ?gun=1 is the nail gun, ?stop=2&start=boarded, depot, cars or dusk is another stop, ?kept=2.3 is a run on the title that can go on (stop, day), ?road=1 takes the right-hand road by itself, ?save writes the save in spite of ?dev, ?down=1 knocks that player down six seconds into the night, ?new forgets what the voice has taught, ?trace writes down where everybody is, ?petrol=6 is a trail across every way they come, lit six seconds later, ?water=6 hydrant 0 open and its lamp down six seconds later, ?hotcar=3 a car that burns three seconds later.
func _read_address() -> void:
	var text := " ".join(OS.get_cmdline_user_args())
	if OS.has_feature("web"):
		text = str(JavaScriptBridge.eval("location.search.slice(1)"))
	dev.merge(Page.pieces(text), true)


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
	sky.day = 0.0
	hud.world = world
	hud.goes_on = Keep.place(book.run) if book.run else ""
	hud.best = book.best
	hud.guest = false
	_screen("title")
	Input.mouse_mode = Input.MOUSE_MODE_VISIBLE


## A new run, or a kept one from its last dawn on. In a room everybody comes along.
func _start(together := false, from := {}) -> void:
	world = World.new(1, dare.get("luck", 0) as int)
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
	sky.day = 1.0
	order = Order.new()
	taps = {}
	loud.clear()
	outlines.clear()
	gun = int(dev.get("gun", "0") as String) & 1
	hud.record = false
	was_best = book.best
	fresh = from.is_empty()
	if from:
		Keep.restore(world, from)
		world.waiting = host != null and host.friends() == 0 and world.phase == World.DAY
		sky.day = 1.0 if world.phase == World.DAY else 0.1
	var to: String = dev.get("dev", "") if not from else ""
	if to in ["roads", "lost"]:
		stage.end(world, to)
	elif to and to != "title":
		stage.travel(world)
		world.night = clampi(int(to.right(1)), 1, 3) if to != "bus" else 3
		stage.choose(world)
		world._begin_day()
		if to.begins_with("night") or to == "shell":
			world.fuel = float(dev.get("fuel", "70") as String)
			world._begin_night()
			sky.day = 0.0
		elif to == "bus":
			world._begin_bus()
			sky.day = 0.1
		world.immortal = dev.has("calm")
		world.time = float(dev.get("at", "0") as String)
		stage.skip(world)
		if to == "shell":
			stage.pack(world)
		if dev.has("car"):
			world.noises.cars = [int(dev.car as String) % Block.CARS.size()]
	hud.world = world
	lesson = {}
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
		if host.again or host.back:
			_press("new" if host.again else "back")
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
	hud.guest = true
	was_best = book.best
	hud.world = world
	bot = _new_bot()
	order = Order.new()
	effects.clear()
	sky.day = 1.0 if world.phase == World.DAY else 0.0
	sound.start_loops()
	_enter()
	if world.phase >= World.WON:
		_screen("end" if world.phase == World.LOST else "fork")
	else:
		hud.news("YOU ARE %s: %s" % [Team.called(me), Jobs.NAMES[world.player(me).job]], Jobs.told(world, me))


## No line any more: a guest who was playing goes on alone in the copy of the world, others hear why.
func _line_gone(reason: String) -> void:
	if mirror and mirror.ready() and hud.screen != "join":
		world = mirror.carry_on()
		hud.guest = false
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
	hud.copied = 0.0
	Input.mouse_mode = Input.MOUSE_MODE_HIDDEN if what == "" else Input.MOUSE_MODE_VISIBLE


func _notification(what: int) -> void:
	if what == NOTIFICATION_APPLICATION_FOCUS_OUT or what == NOTIFICATION_WM_WINDOW_FOCUS_OUT:
		if hud and hud.screen == "" and not dev.has("bot") and not host and not mirror:
			_screen("pause")


func _input(event: InputEvent) -> void:
	if volume.hear(event):
		let_go = false
		hud.quiet = 0.0
		return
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
			KEY_1, KEY_2, KEY_KP_1, KEY_KP_2:
				var second: bool = event.physical_keycode in [KEY_2, KEY_KP_2]
				if hud.screen == "fork":
					_press("road%d" % int(second) if hud.may_leave else "")
				else:
					gun = Fighter.NAILER if second else Fighter.SHOTGUN
			KEY_R:
				turn = 1 - turn
			KEY_ENTER:
				if hud.screen == "end":
					_press("back" if hud.may_leave else "")
				else:
					taps.ready = true
			KEY_L:
				if hud.screen == "end":
					_press("dare")
			KEY_M: volume.toggle()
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
		"go":
			if sound.ready_ and book.run:
				var from := Book.once_more(book.run, book.tried)
				_start(book.friends, from)
		"back", "new":
			if mirror:
				relay.send("", JSON.stringify({"back" if what == "back" else "again": true}))
			elif what == "back":
				_start(false, Book.once_more(world.kept, true))
			else:
				_start()
		"road0", "road1":
			if not mirror:
				sound.play("horn", 0.7)
				world.take_road(int(what == "road1"))
		"dare":
			DisplayServer.clipboard_set(Page.dare(world.luck_, Book.far_of(world)))
			hud.copied = 2.5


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
	ask.hear(o, world, me)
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
	sky.paint(dt, world, _seen_one(), behind, clock, omens, effects, rain)
	_camera(dt)
	var part := clampf(behind / World.STEP, 0.0, 1.0)
	crowd.draw(world, part)
	effects.draw(dt if not halted and freeze <= 0.0 else 0.0, world, sky.lamps, 1.0 - sky.day)
	soaked.draw(dt if not halted and freeze <= 0.0 else 0.0, world, part, clock, 1.0 - sky.day)
	props.draw(dt, world, part, clock)
	outlines.draw(dt, world, world.player(me), voice.said, clock, not hud.screen in ["title", "join"])
	reach.draw(dt, world, world.player(me), _mouse(0.0), hud.screen == "")
	omens.draw(dt if not halted else 0.0, world, clock, sky.day)
	loud.matters = outlines.car if hud.screen == "" else -1
	loud.now = outlines.now
	loud.draw(dt if not halted else 0.0, world, effects, clock, sky.day)
	var building := world.phase == World.DAY and hud.screen == "" and not bot
	var i := world.player(me)
	props.ghost(world, _mouse(0.0), turn, building or clock < 0.5, i.pos if i else Vector2.ZERO)
	_tell_texts(part)
	Hints.collect(hud, world, me, tips, clock, camera, voice.said if hud.screen == "" else {})
	loud.beacon = voice.said.at if voice.urgent() and voice.said.what == "can" and hud.screen == "" else (outlines.can if hud.screen == "" else Vector2.ZERO)
	_shout(dt)
	tonight.world = world
	jobs.world = world
	jobs.me = me
	deeds.world = world
	deeds.me = me
	deeds.mouse = _mouse(0.0)
	deeds.reach = reach
	radio.world = world
	radio.me = me
	hud.others = team.panels() + tonight.panels() + jobs.panels() + radio.panels() + deeds.panels()
	hud.tags = team.tags()
	hud.ask = ask.text if hud.screen == "" else ([] as Array[String])
	hud.lesson = lesson
	_loops(dt)
	if hud.screen == "fork" and dev.has("road") and hud.age > 5.0 and not mirror:
		_press("road%d" % (int(dev.road as String) & 1))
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
	voice.hear(world, me)
	if voice.urgent() and voice.age == 0.0 and hud.screen == "":
		sound.play("empty", 0.7, 1.7)  # the radio clicks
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
	outlines.take(events)
	loud.take(events)
	jobs.take(events)
	omens.take(events)
	deeds.take(events)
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
	# by night a lamp may have fallen by accident: that teaches nothing
	if Voice.TEACHES.has(e.what) and (e.what != "ready" or e.on) and (e.what != "lamp" or world.phase == World.DAY) and not bot and voice.done(Voice.TEACHES[e.what] as String, world):
		book.learned = voice.learned
		if not dev.has("dev") or dev.has("save"):
			book.save()
	match e.what:
		"hurt": hud.hurt = 1.0
		"crate": tips.crate = true
		"can": tips.can = true
		"poured": tips.pour = true
		"down", "fall":  # the World is still as it was: what lay where, and for how long it was dark
			lesson = Lesson.of(world, me, world.lost_at if world.phase == World.LOST else world.time)
		"up": lesson = {}
		"throw": tips.throw = true
		"swap": tips.swap = true
		"wired": tips.wired = true
		"spill": tips.spill = tips.get("spill", 0) + 1


func _news(e: Dictionary) -> void:
	match e.what:
		"day":
			_note()
			opening = Eye.OPENING
			lesson = {}
			if hud.screen in ["end", "fork"]:  # down the road, or the host has started the next run
				if mirror and hud.screen == "end":
					was_best = book.best
				effects.clear()
				sky.day = 1.0
				_enter()
		"night", "bus": _note(true)
		"dawn": _note()
		"dropped":
			if e.who == me:
				shouts.append(["CAN DOWN", e.at, 0.0])
		"poured":
			petrol.glow = 1.0
			if world.phase == World.NIGHT:
				shouts.append([("+%d" if e.who == me else Team.called(e.who as int) + ": +%d") % e.kind, Block.GENERATOR, 0.0])
		"boom": tips.barrel = true
		"fire": tips.lit = true
		"hydrant", "lamp":
			if world.phase == World.DAY:  # by hand
				tips[e.what] = tips.get(e.what, 0) + 1
		"alarm":
			tips.alarm = true
			if _shared() and e.who != me and e.who < 4:
				sound.play("howl", 0.6)
		"heard":
			if e.count > 0 and e.kind in [Noises.ALARM, Noises.CRACKER]:
				shouts.append(["%d HEARD THAT" % e.count, e.at, 0.0])
		"won", "lost":
			if e.what == "lost" and lesson.is_empty():
				lesson = Lesson.of(world, me, world.lost_at)
			_note(e.what == "lost")
			_screen("end" if e.what == "lost" else "fork")
	var two := News.of(e, world, me, _shared())
	if two:
		hud.news(two[0], two[1])


## Into the book: how far this run has come, and where it can go on. `tried` once something has begun that can be lost:
## whoever begins again from there goes back. A new run takes the place of an older one at its first dawn.
func _note(began := false) -> void:
	if dev.has("dev") and not dev.has("save"):
		hud.best = book.best
		return
	book.note(world)
	hud.record = Book.beats(Book.far_of(world), was_best)
	hud.best = book.best
	if not mirror and world.kept and (not fresh or world.kept.night > 1 or world.way > 1):
		fresh = false
		book.run = world.kept
		book.friends = host != null
		book.tried = began
	book.save()


func _tell_texts(part: float) -> void:
	hud.mine = _seen_one()
	hud.me = me
	hud.shared = _shared()
	fork.world = world
	fork.me = me
	petrol.world = world
	petrol.outlines = outlines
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


# --- the camera ---

func _camera(dt: float) -> void:
	var mine := _seen_one()
	var goal := Vector3(mine.pos.x + mine.off.x, 0, mine.pos.y + mine.off.y)
	if hud.screen in ["title", "join"]:
		goal = Vector3(24.0 + sin(clock * 0.1) * 3.0, 0, 25)
	else:
		var lead := _mouse(0.0) - mine.pos if not bot else mine.aim * 5.0
		goal = Eye.goal(Vector2(goal.x, goal.z), lead)
	var far := Eye.distance(Eye.around(world.horde, Vector2(goal.x, goal.z))) if hud.screen != "title" else Eye.NEAR
	opening = maxf(0.0, opening - dt)
	if opening > 0.0 and world.phase == World.DAY and hud.screen == "":
		far = Eye.ALL
		back = maxf(back, lerpf(back, far, 1.0 - exp(-dt * 9.0)))
		goal = goal.lerp(Eye.MIDDLE, 0.8)
	back = lerpf(back, far, 1.0 - exp(-dt * Eye.PACE * (1.0 if world.phase != World.DAY else 2.0)))
	look = look.lerp(goal, 1.0 - exp(-dt * 6.0))
	var s := effects.shake * effects.shake
	var off := Vector3(randf_range(-1, 1), randf_range(-1, 1), 0) * s * 0.75
	camera.basis = Basis(Vector3.RIGHT, Eye.PITCH) * Basis(Vector3.BACK, randf_range(-1, 1) * s * 0.015)
	camera.position = look - Vector3(effects.kick.x, 0, effects.kick.y) + camera.basis.z * (back - s * 0.8) + off


func _loops(dt: float) -> void:
	if not sound.ready_:
		return
	if hud.screen in ["title", "join"]:
		sound.hush()
		return
	var h := world.horde
	var mine := _seen_one()
	var near := 0.0
	for i in range(0, h.count, 3):
		near += 3.0 / (4.0 + mine.pos.distance_squared_to(Vector2(h.x[i], h.z[i])) * 0.12)
	var quiet := 0.25 if hud.screen == "pause" else 1.0
	sound.loop("rain", (0.16 + 0.22 * omens.gloom) * quiet * (1.0 - 0.75 * sky.day))
	sound.street(dt, world.ground, mine.pos, quiet)
	sound.loop("horde", clampf(near * 0.020 + omens.rumble, 0.0, 0.75) * quiet)
	if omens.thunder > 0.0:
		sound.play("boom", omens.thunder * quiet, 0.45)
	var hum := clampf(1.0 - mine.pos.distance_to(Block.GENERATOR) / 16.0, 0.0, 1.0) * sky.lamps * 0.16
	sound.loop("hum", hum * quiet, 0.8 + 0.2 * sky.lamps - (0.12 * randf() + 0.15 * float(sin(clock * 23.0) > 0.3)) * float(world.generator < 40.0 or world.fuel < World.LOW))
	groan -= dt
	if groan < 0.0 and h.count > 0:
		groan = randf_range(0.25, 1.4) / (1.0 + near * 0.05)
		sound.play("groan%d" % (randi() % 3), clampf(0.12 + near * 0.012, 0.0, 0.55) * quiet, randf_range(0.8, 1.25))
	for l in world.lures:
		if l.age > World.LURE_FLIGHT and randf() < dt * 16.0:
			sound.play("pop", 0.55, randf_range(0.7, 1.4), 0.02)
