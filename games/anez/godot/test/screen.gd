extends RefCounted
## Nothing on the screen lies on anything else, and the end can be read. Run by run.gd.

var expect: Callable


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/screen.gd").new()
	t.expect = expect_
	t._apart()
	t._end()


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
		hud.size = Vector2(1280, 720) if i % 3 else Vector2(960, 720)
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
		hud.others = team.panels() + tonight.panels() + jobs.panels()
		tonight.free()
		jobs.free()
		if i % 3 == 0:
			hud.news("YOU ARE YELLOW: PETROL", "WIRE THE DEAD CARS. YELLOW FETCHES PETROL")
		var spot := func() -> Vector2: return Vector2(r.randf_range(-300, hud.size.x + 300), r.randf_range(-200, hud.size.y + 200))
		var me: Vector2 = Vector2(r.randf_range(0.25, 0.75), r.randf_range(0.4, 0.65)) * hud.size
		hud.body = Rect2(me - Vector2(26, 34), Vector2(52, 68))
		hud.hints = [["LEFT CLICK: SHOOT", me + Vector2(0, 90)], ["ITS HUM HIDES YOUR STEPS WHILE IT RUNS", spot.call()], ["TANK FULL: LEAVE IT FOR THE NIGHT", spot.call()]]
		hud.shouts = [["43 HEARD THAT", spot.call(), 1.0]]
		hud.arrows = [spot.call(), spot.call()]
		hud.lay_out()
		var fixed := hud.panels()
		for a in fixed.size():
			for b in a:
				if hud.size.x > 1000.0 and not team.status and fixed[a].intersects(fixed[b]):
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
