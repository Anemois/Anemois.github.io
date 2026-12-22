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
var shelf: Shelf
var status: Status
var ladder: Ladder
var title := Title.new()
var mute: Mute
var hint: Hint
var away: Away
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
		if demo == "away":
			report = pool.pass_time(9.4 * 3600.0, rng)
	else:
		var saved := Save.read()
		pool = saved.pool if saved else Pool.new()
		if saved:
			sounds.muted = saved.muted
			report = pool.pass_time(Save.gap(saved.time, last), rng)
	world = World.new(pool, sounds)
	add_child(world)
	if report:
		world.quiet = true
		world.arriving.assign(report.hatched)
	build_front()
	get_viewport().size_changed.connect(fit)
	fit()
	world.start()
	if report:
		show_away(report)
	watch_page()


func build_front() -> void:
	shelf = Shelf.new(pool)
	status = Status.new(pool)
	mute = Mute.new(sounds)
	ladder = Ladder.new(pool)
	hint = Hint.new(pool, world)
	hint.shelf = shelf
	title.mouse_filter = Control.MOUSE_FILTER_IGNORE
	for part: Control in [title, hint, status, shelf, ladder, mute]:
		front.add_child(part)
	add_child(front)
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
	mute.tapped.connect(func() -> void:
		sounds.wake()
		sounds.muted = not sounds.muted
		save())


func show_away(report: Dictionary) -> void:
	world.quiet = true
	save_soon()
	if away and is_instance_valid(away):
		away.queue_free()
	away = Away.new(report)
	away.size = get_viewport_rect().size
	away.closed.connect(func() -> void:
		sounds.wake()
		sounds.plip()
		world.quiet = false)
	front.add_child(away)


func buy(kind: int) -> void:
	sounds.wake()
	var tile := shelf.species[kind]
	var deal := pool.buy(kind, tile.amount)
	if deal.is_empty():
		if tile.wait == Tile.REPEAT_AFTER:
			sounds.tick()
		return
	# holding the button stops at a molt: that one is a choice
	if deal.molt or pool.molt_due(kind):
		tile.down = false
	tile.bought()
	world.bought(kind, deal)
	save_soon()


func buy_hand(which: int) -> void:
	sounds.wake()
	if not pool.buy_hand(which):
		sounds.tick()
		return
	shelf.hands[which].pulse = 1.0
	sounds.swell()
	var middle := world.place.area.get_center()
	world.water.ripple(middle, 1.2)
	world.fx.ring(middle, 260.0, Style.IVORY, 1.2)
	world.fx.burst(middle, 30, Style.IVORY, 300.0, 15.0)
	save_soon()


func buy_wonder(which: int) -> void:
	sounds.wake()
	if not pool.buy_wonder(which):
		sounds.tick()
		return
	shelf.wonders[which].pulse = 1.0
	world.wondered()
	if pool.wonders[which] == 1:
		hint.wonder(which)
	save_soon()


func dive_to(where: int) -> void:
	sounds.wake()
	if away and is_instance_valid(away):
		return
	if not world.dive_to(where) and where != world.where:
		sounds.tick()


func now() -> float:
	return Time.get_unix_time_from_system()


func fit() -> void:
	var area := get_viewport_rect().size
	world.fit(area)
	shelf.fit(area)
	status.position = Vector2(14, 8)
	mute.position = Vector2(area.x - 60.0, 16.0)
	ladder.position = Vector2(area.x - 82.0, (area.y - 150.0 - ladder.size.y) * 0.5 + 30.0)
	hint.size = area
	title.size = area
	if away and is_instance_valid(away):
		away.size = area


func _process(delta: float) -> void:
	var time := now()
	var gap := Save.gap(last, time)
	last = time
	var report := pool.pass_time(gap, rng)
	if report:
		# the tab was hidden for a while
		world.arriving.append_array(report.hatched)
		show_away(report)
	world.advance(minf(delta, 0.1))
	wheel_rest -= delta
	next_save -= delta
	if next_save <= 0.0:
		save()


func save() -> void:
	next_save = SAVE_EVERY
	if demo.is_empty():
		Save.write(Save.encode(pool, now(), sounds.muted))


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
			save()


## After a buy. Not at once, because a held button buys many times a second.
func save_soon() -> void:
	next_save = minf(next_save, 0.25)


func _unhandled_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			sounds.wake()
			world.press(event.position)
		else:
			let_go(event.position)
	elif event is InputEventMouseMotion:
		world.hand.move(event.position)
		Input.set_default_cursor_shape(Input.CURSOR_POINTING_HAND if world.over_hole(event.position) else Input.CURSOR_ARROW)
	elif event is InputEventMouseButton and event.pressed and wheel_rest <= 0.0:
		var way := int(event.button_index == MOUSE_BUTTON_WHEEL_DOWN) - int(event.button_index == MOUSE_BUTTON_WHEEL_UP)
		if way and pool.is_open(clampi(world.where + way, 0, 2)):
			wheel_rest = 0.5
			dive_to(clampi(world.where + way, 0, 2))
	elif event is InputEventKey and event.pressed and not event.echo and event.keycode >= KEY_1 and event.keycode <= KEY_3:
		dive_to(event.keycode - KEY_1)


## A short tap on the open way down dives, unless it caught something. The first time it always does.
func let_go(at: Vector2) -> void:
	var tapped := world.hand.holding and world.hand.held_for < 0.3
	var chain := world.hand.release()
	if tapped and world.over_hole(at) and (chain == 0 or pool.visited[world.where + 1] == 0):
		dive_to(world.where + 1)
