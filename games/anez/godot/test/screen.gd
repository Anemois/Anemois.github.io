extends RefCounted
## Nothing on the screen lies on anything else, and the end can be read. Run by run.gd.

const WINDOWS: Array[Vector2] = [Vector2(800, 450), Vector2(960, 720), Vector2(1280, 720), Vector2(640, 360), Vector2(1600, 700)]
# the longest the voice can say, see Advice
const SAID: Array[String] = ["RIGHT CLICK THE CAR: THEY FOLLOW ITS ALARM", "THE LIGHT DIES. PETROL, 34 STEPS", "LIGHTNING IN 3: BE AT THE GENERATOR", "LEFT CLICK THERE: BOARDS IN THEIR WAY", "ALL PETROL IS IN. ENTER: READY FOR THE NIGHT", "THE WALL HOLDS: PETROL, 34 STEPS", "THE WALL GIVES WAY. HOLD E: HAMMER"]

var expect: Callable


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/screen.gd").new()
	t.expect = expect_
	t._apart()
	t._words()
	t._end()


## What the game draws on in a window: project.godot stretches 1280x720 and gives more of the longer side.
static func canvas(window: Vector2) -> Vector2:
	return window / minf(window.x / 1280.0, window.y / 720.0)


## Hints, shouts, red arrows and petrol pointers at random places, with the room code, the slow server's line or the
## news on the screen, in a wide window and a narrow one.
func _apart() -> void:
	var r := RandomNumberGenerator.new()
	r.seed = 3
	var bad := 0
	var worst := ""
	var tried := 0
	for i in 300:
		var hud := Hud.new()
		var team := Team.new()
		var petrol := Petrol.new()
		for one: Control in [hud, team, petrol]:
			one.set_anchors_preset(Control.PRESET_TOP_LEFT)
		hud.size = canvas(WINDOWS[i % WINDOWS.size()])
		var world := World.new(1 + i % 4, 9)
		if i % 4 > 1:
			world._begin_night()
		for one: Control in [team, petrol]:
			one.size = hud.size
			one.set("hud", hud)
			one.set("world", world)
		hud.world = world
		team.code = "ABCD" if i % 5 else ""
		team.status = "" if i % 5 else "WAKING THE SERVER...  PLAY ON, FRIENDS CAN JOIN IN A MOMENT"
		var tonight := Tonight.new()
		tonight.set_anchors_preset(Control.PRESET_TOP_LEFT)
		tonight.size = hud.size
		tonight.world = world
		world.kind = i % 5
		var jobs := Jobs.new()
		jobs.set_anchors_preset(Control.PRESET_TOP_LEFT)
		jobs.size = hud.size
		jobs.hud = hud
		jobs.world = world
		world.quiet = 11 if i % 5 == 2 else 0
		world.caller = 1
		if i % 7 == 3:
			world.players[-1].carrying = 26
		var radio := Radio.new()
		radio.set_anchors_preset(Control.PRESET_TOP_LEFT)
		radio.size = hud.size
		radio.hud = hud
		radio.world = world
		radio.voice = Voice.new()
		if i % 2:
			radio.voice.said = {"text": SAID[i / 2 % SAID.size()]}
		hud.others = team.panels() + tonight.panels() + jobs.panels() + radio.panels()
		tonight.free()
		jobs.free()
		radio.free()
		if i % 11 == 4:
			hud.ask = ["YOU ARE HOLDING 26 SECONDS OF LIGHT", "POUR IT INTO THE GENERATOR FIRST"]
		if i % 3 == 0:
			hud.news("YOU ARE YELLOW: PETROL", "WIRE THE DEAD CARS. YELLOW FETCHES PETROL")
		var spot := func() -> Vector2: return Vector2(r.randf_range(-300, hud.size.x + 300), r.randf_range(-200, hud.size.y + 200))
		var me: Vector2 = Vector2(r.randf_range(0.25, 0.75), r.randf_range(0.4, 0.65)) * hud.size
		hud.body = Rect2(me - Vector2(26, 34), Vector2(52, 68))
		hud.hints = [["LEFT CLICK: SHOOT", me + Vector2(0, 90)], ["ITS HUM HIDES YOUR STEPS WHILE IT RUNS", spot.call()], ["TANK FULL: LEAVE IT FOR THE NIGHT", spot.call()]]
		hud.shouts = [["43 HEARD THAT", spot.call(), 1.0]]
		hud.arrows = [spot.call(), spot.call()]
		# cars, howling or not, one of them right where a note wants to be, and a friend's tag
		hud.alarms = [spot.call(), hud.hints[1][1], me + Vector2(0, 90)]
		var tag: Vector2 = spot.call()
		hud.tags = [[1, Rect2(tag, Vector2(120, 27))], ["up", Rect2(me + Vector2(-100, 60), Vector2(210, 30))]]
		hud.lay_out()
		var fixed := hud.panels()
		for a in fixed.size():
			for b in a:
				if fixed[a].intersects(fixed[b]):
					bad += 1
					worst = "panel %s on %s" % [fixed[a], fixed[b]]
		for k in 5:
			petrol.spot_for(spot.call() as Vector2, k % 2 == 0, true)
		tried += hud.places.taken.size()
		var taken := hud.places.taken
		for a in taken.size():
			for b in a:
				# the panels among themselves are laid out by hand
				if a >= hud.panels().size() and taken[a].grow(-Places.GAP).intersects(taken[b].grow(-Places.GAP)):
					bad += 1
					worst = "%s on %s" % [taken[a], taken[b]]
		for one: Control in [hud, team, petrol]:
			one.free()
	expect.call(bad == 0, "no note or pointer lies on another, or on a panel (%d of %d%s)" % [bad, tried, ": " + worst if bad else ""])


## Everything the game can say as news, and every line of the voice, against the panels that always stand there: in the
## windows people play in, on every kind of night, alone and with friends, on their feet, down and bled out.
func _words() -> void:
	var bad := {}
	var tried := 0
	for window in WINDOWS:
		var hud := Hud.new()
		var tonight := Tonight.new()
		var jobs := Jobs.new()
		var radio := Radio.new()
		for one: Control in [hud, tonight, jobs, radio]:
			one.set_anchors_preset(Control.PRESET_TOP_LEFT)
			one.size = canvas(window)
			one.set("hud", hud)
		radio.voice = Voice.new()
		for how_many: int in [1, 2, 4]:
			for scene in 10:
				var world := World.new(how_many, 9)
				world.night = 1 + scene % 3
				world.kind = scene % 5
				world.phase = World.NIGHT if scene > 4 else World.DAY
				world.total = 1350
				world.killed = 1287
				world.led = 1160
				world.broken = 12
				world.dark = 48.0
				world.fuel = 31.0
				if how_many > 1 and scene % 3 == 1:
					world.players[0].down = true
				elif how_many > 1 and scene % 3 == 2:
					world.players[0].alive = false
					hud.lesson = {"kind": "can", "died": 58.0, "out": 40.0, "steps": 24, "cans": [26]}
				else:
					hud.lesson = {}
				for one: Control in [hud, tonight, jobs, radio]:
					one.set("world", world)
				for e in _events(world):
					var two := News.of(e, world, 0, how_many > 1)
					if two.is_empty():
						continue
					hud.news(two[0], two[1])
					for line in SAID.size() if e.what in ["dry", "dusk", "night"] else 1:
						radio.voice.said = {"text": SAID[line]}
						hud.others = tonight.panels() + jobs.panels() + radio.panels()
						var all := hud.panels()
						tried += 1
						for a in all.size():
							if not Rect2(Vector2.ZERO, hud.size).encloses(all[a]):
								bad[two[1] + " hangs out of the window"] = true
							for b in a:
								if all[a].intersects(all[b]):
									bad["%s / %s (%s on %s)" % [two[0], two[1], all[a], all[b]]] = true
		for one: Control in [hud, tonight, jobs, radio]:
			one.free()
	expect.call(bad.is_empty(), "no news and no line of the voice lies on a panel or on another, in any window (%d tried, %d wrong%s)" % [tried, bad.size(), ": " + bad.keys()[0] if bad else ""])


## One of each, as often as it can sound different.
func _events(world: World) -> Array[Dictionary]:
	var out: Array[Dictionary] = []
	for what: String in ["day", "dusk", "night", "dawn", "bus", "low", "dry"]:
		out.append({"what": what})
	for on: bool in [true, false]:
		out.append_array([{"what": "strike", "on": on}, {"what": "power", "on": on}] as Array[Dictionary])
	for number in 4:
		out.append({"what": "surge", "number": number})
	out.append({"what": "boomed", "kills": 128})
	for who in world.players.size():
		for what: String in ["joined", "left", "down", "died"]:
			out.append({"what": what, "who": who})
		out.append({"what": "up", "who": who, "by": 0})
	out.append({"what": "no", "who": 0, "at": Vector2(3, 3)})
	return out


## Dying with the button held and the finger hammering must not leave the end; a calm click or Enter does.
func _end() -> void:
	var hud := Hud.new()
	hud.world = World.new(1, 9)
	hud.screen = "end"
	var early := false
	for i in 30 * 4:
		if i % 5 == 0:
			hud.quiet = 0.0  # a shot
		hud._process(1.0 / 30.0)
		early = early or hud.may_leave
	var waited := 0.0
	while not hud.may_leave and waited < 9.0:
		hud._process(1.0 / 30.0)
		waited += 1.0 / 30.0
	expect.call(not early and waited < 1.0, "shots fired while dying don't leave the end, a calm click does (after %.1f s)" % waited)
	hud.free()
