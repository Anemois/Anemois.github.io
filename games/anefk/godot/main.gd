extends Node2D
## Puts everything together: the clock, the save, the pool on screen and the interface over it.

const SAVE_EVERY := 5.0

var pool: Pool
var sounds: Sounds
var world: World
var rng := RandomNumberGenerator.new()
var last := 0.0
var next_save := SAVE_EVERY
var demo := ""
var front := CanvasLayer.new()
## everything that makes room for the tide and its reef
var chrome := Control.new()
var moon: Moon
var reef: ReefView
## the moon was full a moment ago
var was_full := false
## what the last tide was: pool.go_out()
var gone := {}
var shelf: Shelf
var status: Status
var ladder: Ladder
var title := Title.new()
var volume: Volume
## how far the volume has moved out of its corner
var aside := 0.0
var hint: Hint
var away := Away.new()
var clutch: ClutchSign
var hollow: HollowSign
## seconds until the mouse wheel dives again
var wheel_rest := 0.0
## kept here, or the browser would call into nothing
var page_hidden: JavaScriptObject


func _ready() -> void:
	Textures.make()
	sounds = Sounds.new()
	add_child(sounds)
	demo = Demo.asked()
	var report := {}
	last = now()
	if demo:
		pool = Demo.pool(demo)
		if demo.ends_with("away"):
			report = pool.pass_time(Demo.gone(), rng)
	else:
		var saved := Save.read()
		pool = saved.pool if saved else Pool.new()
		if saved:
			sounds.master = saved.volume
			sounds.before = saved.before
			report = pool.pass_time(Save.gap(saved.time, last), rng)
	world = World.new(pool, sounds)
	add_child(world)
	was_full = pool.tide_ready()
	build_front()
	get_viewport().size_changed.connect(fit)
	fit()
	world.start()
	if pool.low:
		reef.show_up()
	if report.has("seconds"):
		returned(report)
	if demo.ends_with("away"):
		hint.moon_seen = true
	watch_page()


func build_front() -> void:
	shelf = Shelf.new(pool)
	status = Status.new(pool)
	volume = Volume.new(sounds)
	ladder = Ladder.new(pool)
	hint = Hint.new(pool, world)
	hint.shelf = shelf
	hint.status = status
	clutch = ClutchSign.new(pool, world)
	hollow = HollowSign.new(pool, world)
	hollow.tip = shelf.tip
	moon = Moon.new(pool)
	reef = ReefView.new(pool, world.shore)
	title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	chrome.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for part: Control in [hollow, clutch, status, away, shelf, ladder, moon]:
		chrome.add_child(part)
	for part: Control in [hint, chrome, reef, title, volume]:
		front.add_child(part)
	add_child(front)
	clutch.chosen.connect(answer)
	hollow.chosen.connect(invite)
	moon.chosen.connect(toggle_reef)
	reef.closed.connect(toggle_reef)
	reef.pulled.connect(pull)
	reef.planted.connect(plant)
	reef.flooded.connect(flood)
	world.shore.purse = reef.purse
	world.shore.found.connect(func(n: int, _at: Vector2) -> void: tally(n + 1))
	world.shore.emptied.connect(func() -> void:
		reef.show_up()
		title.end())
	world.shore.filled.connect(filled)
	shelf.species_tapped.connect(buy)
	shelf.hand_tapped.connect(buy_hand)
	shelf.wonder_tapped.connect(buy_wonder)
	ladder.chosen.connect(dive_to)
	world.arrived.connect(func(where: int, first: bool) -> void:
		shelf.go_to(where)
		if first:
			title.say(where)
		save_soon())
	# a wonder's hint goes once the hand has done what it says
	world.hand.caught.connect(func(chain: int) -> void:
		if hint.fresh == 0 and chain >= 6 and world.hand.at.distance_to(world.eddy.middle) < 120.0:
			hint.fresh = -1)
	world.hand.woke.connect(func(sum: int) -> void:
		if hint.fresh == 2 and sum >= 5:
			hint.fresh = -1)
	volume.turned.connect(save_soon)
	volume.settled.connect(save)


## After some time away: one line, and everything else is in the water.
func returned(report: Dictionary) -> void:
	world.gold.stop()
	world.returned(report)
	var ready := Pool.kinds_in(pool.place).filter(func(kind: int) -> bool: return pool.ripe(kind) >= 1.0)
	away.tell(report.seconds, report.light, ready[0] if ready else -1, CompanyWords.waiting(pool))
	save_soon()


func answer(hatch: bool) -> void:
	sounds.wake()
	if not world.answer(hatch):
		sounds.tick()
	save_soon()


## Somebody moves into the hollow of this place, or home with -1.
func invite(kind: int) -> void:
	sounds.wake()
	if Company.move_in(pool, world.where, kind):
		sounds.swell()
	else:
		sounds.tick()
	save_soon()


func buy(kind: int) -> void:
	sounds.wake()
	var tile := shelf.species[kind]
	var where := Pool.place_of(kind)
	if tile.wait != Tile.REPEAT_AFTER:
		# a held button never buys a molt by itself, and never eats the light somebody is saving for one: a click still can
		var saving := pool.saving_for(where)
		if pool.molt_due(kind) or saving >= 0:
			tile.down = false
			if saving >= 0:
				shelf.species[saving].pulse = 1.0
			return
	var led := pool.leader(where)
	var deal := pool.buy(kind, tile.amount)
	if deal.is_empty():
		if tile.wait == Tile.REPEAT_AFTER:
			sounds.tick()
		return
	hint.spent(kind, deal.price)
	# holding the button stops at a molt: that one is a choice
	if deal.molt or pool.molt_due(kind):
		tile.down = false
	tile.bought()
	world.bought(kind, deal)
	var leads := pool.leader(Pool.place_of(kind))
	if leads != led:
		# a choice as well: holding the button stops here
		tile.down = false
		shelf.beam.pulse = 1.0
		world.turn(leads)
	save_soon()


func buy_hand(which: int) -> void:
	sounds.wake()
	var cost := pool.hand_price(which)
	if not pool.buy_hand(which):
		sounds.tick()
		return
	hint.spent(-1, cost)
	shelf.hands[which].pulse = 1.0
	sounds.swell()
	var middle := world.place.area.get_center()
	world.water.ripple(middle, 1.2)
	world.fx.ring(middle, 260.0, Style.IVORY, 1.2)
	world.fx.burst(middle, 30, Style.IVORY, 300.0, 15.0)
	save_soon()


func buy_wonder(which: int) -> void:
	sounds.wake()
	var cost := pool.wonder_price(which)
	if not pool.buy_wonder(which):
		sounds.tick()
		return
	hint.spent(-1, cost)
	shelf.wonders[which].pulse = 1.0
	world.wondered()
	if pool.wonders[which] == 1:
		hint.wonder(which)
	save_soon()


func dive_to(where: int) -> void:
	sounds.wake()
	if not world.dive_to(where) and where != world.where:
		sounds.tick()


# --- the tide

## Nothing of the usual interface while the reef is open or the water is on the move.
func bare() -> bool:
	return reef.open or pool.low or world.shore.act in [Shore.Act.EBB, Shore.Act.PEARLS, Shore.Act.FLOOD]


func toggle_reef() -> void:
	sounds.wake()
	if pool.low or world.shore.busy() or not pool.moon_known():
		return
	world.hand.release()
	world.gold.stop()
	hint.moon_seen = true
	sounds.plip()
	if reef.open:
		reef.go()
	else:
		reef.show_up()


## The button is held or let go. Elsewhere the way up to the Pool comes first.
func pull(on: bool) -> void:
	sounds.wake()
	if on and world.where != 0:
		world.dive_to(0)
	if not on:
		world.shore.pull(false)


func run_tide(delta: float) -> void:
	var shore := world.shore
	if reef.holding and not shore.pulling and world.where == 0 and not world.dive.busy():
		shore.pull(true)
	if shore.pulling and shore.held >= 1.0:
		go_out()
	match shore.act:
		Shore.Act.PULL: sounds.surf_goal = 0.15 + 0.6 * shore.held
		Shore.Act.EBB: sounds.surf_goal = 0.85
		Shore.Act.FLOOD: sounds.surf_goal = 1.0
		Shore.Act.LOW: sounds.surf_goal = 0.05
		_: sounds.surf_goal = 0.0
	sounds.bare = shore.act in [Shore.Act.PEARLS, Shore.Act.LOW]
	if pool.tide_ready() != was_full:
		was_full = not was_full
		if was_full:
			hint.moon_seen = false
			sounds.swell()
			sounds.bell()
	chrome.modulate.a = move_toward(chrome.modulate.a, 0.0 if bare() else 1.0, delta * 3.0)
	chrome.visible = chrome.modulate.a > 0.0
	hint.visible = not bare()
	hint.room = volume.size.x - Volume.HIGH
	# beside the reef's own way back, which stands in this corner
	aside = move_toward(aside, 56.0 if reef.open and not pool.low else 0.0, delta * 340.0)
	volume.corner = Vector2(get_viewport_rect().size.x - 16.0 - aside, 16.0)


func go_out() -> void:
	gone = pool.go_out()
	was_full = false
	world.ebb(gone.pearls)
	reef.go()
	sounds.swell()
	save()


## The pearls count up under what the tide was.
func tally(amount: int) -> void:
	title.tell(ReefView.pearls(amount), "The %s tide: %s, %s light" % [ReefView.ordinal(pool.tides), Format.duration(gone.seconds), Format.number(gone.light)], amount > 1, 0.0, 0.60)


func plant(id: String, on: bool) -> void:
	sounds.wake()
	if on:
		sounds.pearl(Reef.find(id).step + 1)
	else:
		sounds.plip(-5.0)
	save_soon()


func flood() -> void:
	sounds.wake()
	pool.come_in()
	hint.moon_seen = true
	world.flood()
	reef.go()
	sounds.swell()
	var names: Array[String] = []
	for id in pool.planted:
		names.append(Reef.find(id).name)
	var line := "The water is back."
	if names:
		line = names[0] + " is in the water now." if names.size() == 1 else ", ".join(names.slice(0, -1)) + " and " + names[-1] + " are in the water now."
	title.tell("The %s tide" % ReefView.ordinal(pool.tides + 1), line, false, 0.9, 0.60)
	save()


## The wave has passed. With the floor open it goes on downwards.
func filled() -> void:
	if pool.has("openfloor"):
		await get_tree().create_timer(0.9).timeout
		if world.where == 0 and not reef.open:
			world.dive_to(1)


func now() -> float:
	return Time.get_unix_time_from_system()


func fit() -> void:
	var area := get_viewport_rect().size
	world.fit(area)
	shelf.fit(area)
	status.position = Vector2(14, 8)
	ladder.position = Vector2(area.x - 82.0, (area.y - 150.0 - ladder.size.y) * 0.5 + 30.0)
	moon.position = ladder.position - Vector2(0.0, Ladder.STEP)
	chrome.size = area
	reef.size = area
	hint.size = area
	title.size = area
	clutch.size = area
	hollow.size = area
	away.position = Vector2(22.0, 188.0)


func _process(delta: float) -> void:
	var time := now()
	var gap := Save.gap(last, time)
	last = time
	var report := pool.pass_time(gap, rng)
	if report.has("seconds"):
		# the tab was hidden for a while
		returned(report)
	for kind: int in report.get("split", []):
		world.split(kind)
	world.titled = title.age < Title.LONG - 0.8
	world.advance(minf(delta, 0.1))
	run_tide(minf(delta, 0.1))
	wheel_rest -= delta
	next_save -= delta
	if next_save <= 0.0:
		save()


func save() -> void:
	next_save = SAVE_EVERY
	if demo.is_empty():
		Save.write(Save.encode(pool, now(), sounds.master, sounds.before))


## Browsers stop a hidden tab at once, so save the moment it goes out of sight.
func watch_page() -> void:
	if not OS.has_feature("web"):
		return
	page_hidden = JavaScriptBridge.create_callback(func(_event: Array) -> void: save())
	JavaScriptBridge.get_interface("document").addEventListener("visibilitychange", page_hidden)
	JavaScriptBridge.get_interface("window").addEventListener("pagehide", page_hidden)


func _notification(what: int) -> void:
	if what == NOTIFICATION_WM_WINDOW_FOCUS_OUT or what == NOTIFICATION_APPLICATION_FOCUS_OUT:
		if world:
			world.hand.release()
			reef.release()
			save()


## After a buy. Not at once, because a held button buys many times a second.
func save_soon() -> void:
	next_save = minf(next_save, 0.25)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouse and reef.open:
		return
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			sounds.wake()
			world.press(event.position)
		else:
			let_go(event.position)
	elif event is InputEventMouseMotion:
		world.hand.move(event.position)
		Input.set_default_cursor_shape(Input.CURSOR_POINTING_HAND if world.over_hole(event.position) or world.buoy.has_point(event.position) else Input.CURSOR_ARROW)
	elif event is InputEventMouseButton and event.pressed and wheel_rest <= 0.0:
		var way := int(event.button_index == MOUSE_BUTTON_WHEEL_DOWN) - int(event.button_index == MOUSE_BUTTON_WHEEL_UP)
		if way and pool.is_open(clampi(world.where + way, 0, 2)):
			wheel_rest = 0.5
			dive_to(clampi(world.where + way, 0, 2))
	elif event is InputEventKey and event.pressed and not event.echo:
		if event.keycode >= KEY_1 and event.keycode <= KEY_3 and not reef.open:
			dive_to(event.keycode - KEY_1)
		elif event.keycode in [KEY_4, KEY_T] or event.keycode == KEY_ESCAPE and reef.open:
			toggle_reef()


## A short tap on the open way down dives, unless it caught something. The first time it always does.
func let_go(at: Vector2) -> void:
	# not while there are bubbles to tap: they burst over the hole too
	var tapped := world.hand.holding and world.hand.held_for < 0.3 and not world.visits.stir is Bubbles
	if tapped and not world.gold.active() and world.over_hole(at) and (world.hand.holds() == 0 or pool.visited[world.where + 1] == 0):
		world.hand.drop()
		dive_to(world.where + 1)
		return
	world.hand.release()
