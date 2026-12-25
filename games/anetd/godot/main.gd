extends Node2D
## Puts the rules, the pictures, the sound and the player together.

const RouteView := preload("res://view/route_view.gd")
const Harbour := preload("res://view/harbour.gd")
const TowersView := preload("res://view/towers_view.gd")
const BalloonsView := preload("res://view/balloons_view.gd")
const Effects := preload("res://view/effects.gd")
const Hud := preload("res://ui/hud.gd")
const Pier := preload("res://view/pier.gd")
const Demo := preload("res://demo.gd")
const GustView := preload("res://view/gust_view.gd")
const CarryView := preload("res://view/carry_view.gd")
const Hand := preload("res://hand.gd")

const HINTS := {
	"gust": "They slip away! Hold the mouse on the river by your towers, then let go: once a wave you turn the wind.",
	"place": "Pick a tower below and put it beside the air current.",
	"ghost": "The pale river is where the next wind will take it, and at the top you see who comes with it.",
	"move": "Drag a tower along the pale river. The words tell how it meets the next wave there. Moving is free.",
	"plain": "A crowd comes next. Strung out they sway aside. In the lull, lit up on the pale river, one hit knocks into others.",
	"swift": "Swift ones come next. Racing by they are only grazed. They hang still in the lull, lit up on the pale river.",
	"plated": "Armour comes next. Its plates rattle open in the rapids, lit up on the pale river.",
	"flow": "Balloons race where the air runs thin, and crawl where it is wide.",
	"rise": "You have come far enough to rise to a higher sky. There is no hurry.",
	"start": "Build a whole harbour at once: nothing comes before you press Start.",
	"ships": "Three ships wait at the pier. Each brings a cargo, and the winds of the next 5 waves.",
	"upgrade": "Click a tower to upgrade it. It takes one of its two paths, for good: point at a level to see it first.",
}

## Why a wave was lost, when the towers did reach the route: by the kind that got through most.
const REASONS := {
	"plain": "Strung out, the crowd swayed aside. In the lull they bunch and hits knock into others: put a strong tower there.",
	"swift": "The swift ones raced by, only grazed. They hang still in the lull: put a strong tower there.",
	"plated": "Armour got through. Any hit opens it in the rapids; a Long lance or a Grand finale opens it anywhere.",
	"airship": "The airship got through. Put your strongest towers where it crawls.",
}

const CLIMB_TIME := 5.2
## The first time that towers make something new together the game nearly stands still for so long (seconds), to look at it.
const WONDER := 0.8
const WONDER_PACE := 0.16

var battle := Battle.new()
var world := Node2D.new()
var route_view := RouteView.new()
var harbour := Harbour.new()
var pier := Pier.new()
var towers_view := TowersView.new()
var balloons_view := BalloonsView.new()
var gust_view := GustView.new()
var carry_view := CarryView.new()
var effects := Effects.new()
var hud := Hud.new()
var hand := Hand.new()
var sound := Sound.new()
var sky := ColorRect.new()

var speed := 1
var paused := false
var hints_seen: Array = []
var ready_to_play := false
## A start through the page address for tests: nothing is saved then.
var trial := false

## The clock at the last frame, to notice that the page slept: in a hidden tab nothing runs at all.
var _clock := 0
## When the game was last saved.
var _saved := 0
var _left_over := 0.0
## The player has just come back: the game stands still until they have looked at the ships.
var _been_away := false
## The way up to the next sky: seconds since it began (below 0: not rising), and the pennant chosen for it.
var _climb := -1.0
var _pennant := ""
var _rush := 0.0
var _wonder := 0.0
var _shake := 0.0
var _drift := Vector2.ZERO
var _hint_now := ""
var _hint_time := 0.0
## Why the last wave was lost, shown until it starts again.
var _reason := ""
var _pressed_at := Vector2.ZERO
## The tower under the pressed mouse button: a click or the start of a drag.
var _pressed: Tower = null
## How many the gust carried back when it saved the harbour in this wave.
var _saved_by_gust := 0
var _cost := 0
var _frames := 0


func _ready() -> void:
	_build_sky()
	var baked := await Bake.paint(self, Atlas.Painter.new(), Atlas.SIZE)
	var atlas := Atlas.new(baked)
	harbour.texture = await Bake.paint(self, Harbour.Painter.new(), Harbour.SIZE)

	add_child(world)
	for part in _parts():
		part.set("atlas", atlas)
		part.set("battle", battle)
		world.add_child(part)
	add_child(sound)
	var layer := CanvasLayer.new()
	add_child(layer)
	hand.battle = battle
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
		sound.toggle()
		_settings_changed())
	hud.volume_changed.connect(func(value: int, done: bool) -> void:
		sound.choose(value, done)
		if done:
			_save())
	hud.start_over.connect(_start_over)
	hud.start_pressed.connect(_start_wave)
	hud.pier_pressed.connect(func() -> void:
		_open_ships(0, 0)
		sound.play("click", -14.0))
	hud.ships.taken.connect(_take_ship)
	hud.rise_pressed.connect(_open_rise)
	hud.rise.later.connect(hud.rise.hide)
	hud.rise.risen.connect(_begin_climb)
	hud.ships.later.connect(func() -> void:
		hud.ships.close()
		_save())
	hud.panel.wants_upgrade.connect(func(path: int) -> void:
		if battle.upgrade(hud.panel.tower, path):
			hud.panel.refresh()
			_save())
	hud.panel.looked.connect(func(level: int) -> void:
		if towers_view.dragged == null:
			# it grows on the field, a little higher with each level
			hud.panel.tower.born = 0.5
			sound.play("click", -21.0, 0.9 + 0.2 * level))
	hud.panel.too_dear.connect(func() -> void: sound.play("chip", -22.0, 0.6))
	hud.panel.wants_close.connect(func() -> void:
		_choose(null)
		sound.play("click", -14.0))
	hud.panel.wants_sale.connect(func() -> void:
		battle.sell(hud.panel.tower)
		_choose(null)
		_save())

	towers_view.deeds.joined.connect(func(arc: bool) -> void:
		sound.play("arc" if arc else "solved", -9.0 if arc else -18.0, 1.0, 0.15))

	_load()
	Skies.paint(sky.material, battle.height)
	_clock = Away.now()
	ready_to_play = true
	hud.show_settings(paused, speed, sound.volume)


## Everything on the field, from back to front.
func _parts() -> Array[Node2D]:
	return [route_view, harbour, pier, towers_view, balloons_view, carry_view, gust_view, effects]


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
		if asked.has("away"):
			_come_back.call_deferred(int(asked.away) * 60)
		if asked.has("rise"):
			_open_rise.call_deferred()
		return
	var settings := Save.unpack(Save.read(), battle)
	var number: Variant = settings.get("speed")
	speed = clampi(int(number), 1, 3) if number is float else 1
	sound.volume = Sound.saved_volume(settings)
	sound.before = Sound.saved_volume({"volume": settings.get("volume_before")})
	if settings.get("hints") is Array:
		hints_seen = settings.hints
	_come_back.call_deferred(Away.gap(battle.seen, Away.now()))


func _save() -> void:
	_saved = Away.now()
	battle.seen = _saved
	if not trial:
		Save.write(Save.pack(battle, {"speed": speed, "volume": sound.volume, "volume_before": sound.before, "hints": hints_seen}))


func _start_over() -> void:
	battle = Battle.new()
	battle.enter_wave(1)
	hints_seen = []
	_hint_now = ""
	_reason = ""
	for part in _parts():
		part.set("battle", battle)
	hand.battle = battle
	hud.rebind(battle)
	Skies.paint(sky.material, 0)
	_let_go()
	_set_paused(false)
	_save()


## Nothing is picked, chosen or held any more.
func _let_go() -> void:
	_pick("")
	_choose(null)
	_stop_drag()
	hand.cancel()
	towers_view.hovered = null


# ---------------------------------------------------------------- being away

## The harbour kept watch: gold for the time, and after longer ships to choose from. All of it is saved
## at once, so that a reload pays nothing twice and the ships still wait.
func _come_back(seconds: int) -> void:
	var gold := Away.come_back(battle, seconds)
	if gold <= 0:
		return
	_save()
	if seconds >= Away.SHIPS_AFTER and not battle.ships.is_empty() and _climb < 0.0 and not hud.rise.visible:
		_open_ships(seconds, gold)
	else:
		hud.banner("+%d gold" % gold, "The harbour kept watch while you were away for %s." % Away.span(seconds), 4.0)


func _open_ships(away: int, gold: int) -> void:
	if battle.ships.is_empty():
		return
	_let_go()
	hud.ships.open(away, gold)
	_been_away = away > 0


func _take_ship(which: int) -> void:
	hud.ships.close()
	Courses.take(battle, which)
	_save()


# ---------------------------------------------------------------- rising

func _open_rise() -> void:
	if not Ascent.ready(battle) or _climb >= 0.0:
		return
	hud.ships.close()
	_let_go()
	hud.rise.open()
	sound.play("click", -14.0)


func _begin_climb(pennant: String) -> void:
	hud.rise.hide()
	_let_go()
	_pennant = pennant
	_climb = 0.0
	_set_paused(false)
	hud.banner("", "", 0.0)
	sound.play("rise", -5.0)


## Everything but the harbour sinks away, clouds rush past, and the new sky comes down from above.
func _rise(delta: float) -> void:
	var half := CLIMB_TIME / 2.0
	var before := _climb
	_climb += delta
	if before < half and _climb >= half:
		Ascent.rise(battle, _pennant)
		_drop_hint()
		_save()
	var part := clampf(_climb / CLIMB_TIME, 0.0, 1.0)
	var over := _climb >= half
	var sunk := -760.0 * pow(1.0 - (part - 0.5) * 2.0, 3.0) if over else 900.0 * pow(part * 2.0, 2.4)
	for each: Node2D in [route_view, pier, towers_view, balloons_view, carry_view, gust_view, effects]:
		each.position.y = sunk
	harbour.position.y = -26.0 * sin(PI * part)
	var thick := sin(PI * part)
	_rush += delta * 2.6 * thick * thick
	hud.modulate.a = 1.0 - minf(1.0, thick * 1.6)
	sky.material.set_shader_parameter("rush", _rush)
	sky.material.set_shader_parameter("veil", thick * thick)
	Skies.paint(sky.material, battle.height - (1.0 if over else 0.0) + smoothstep(0.35, 0.65, part))
	if _climb >= CLIMB_TIME:
		_climb = -1.0
		harbour.sweep = 1.0
		hud.banner(Skies.of(battle.height).name, "%s: %s" % [Pennants.LIST[_pennant].name, Pennants.LIST[_pennant].wants], 6.0)
		sound.play("clear", -9.0)


# ---------------------------------------------------------------- every frame

func _process(delta: float) -> void:
	if not ready_to_play:
		return
	var began := Time.get_ticks_usec()
	delta = minf(delta, 0.1)
	var clock := Away.now()
	if clock - _clock >= Away.LEAST:
		_come_back(clock - _clock)
	_clock = clock
	if clock - _saved >= 20 or clock < _saved:
		_save()
	var still := paused or hud.ships.visible and _been_away or hud.rise.visible or _climb >= 0.0
	if still:
		hand.cancel()
	var aimed := hand.aims()
	hand.update(delta, world.get_local_mouse_position())
	if hand.aims() and not aimed:
		sound.play("hush", -12.0)
	_wonder = maxf(0.0, _wonder - delta)
	if not still:
		var pace := lerpf(Hand.SLOW, _pace(), inverse_lerp(Hand.SLOW, 1.0, hand.slow))
		_left_over += delta * lerpf(pace, WONDER_PACE, smoothstep(0.0, 0.25, _wonder))
		var steps := 0
		while _left_over >= Tuning.STEP and steps < 9:
			battle.step()
			_left_over -= Tuning.STEP
			steps += 1
		_left_over = minf(_left_over, Tuning.STEP)
	_show_events()

	if _climb >= 0.0:
		_rise(delta)

	_shake = move_toward(_shake, 0.0, delta * 14.0)
	var room := get_viewport_rect().size
	world.position = ((room - Tuning.FIELD) / 2.0).round() + Vector2.from_angle(randf() * TAU) * _shake
	var moving := 0.0 if still else delta * hand.slow * lerpf(1.0, 0.3, smoothstep(0.0, 0.25, _wonder))
	_drift -= (battle.wind * 0.030 + Vector2(0.0022, 0)) * moving
	# the y part is kept small: clouds should not fall out of the sky
	sky.material.set_shader_parameter("drift", Vector2(_drift.x, _drift.y * 0.12))
	sky.material.set_shader_parameter("size", room)
	sky.material.set_shader_parameter("dim", (1.0 - harbour.light) * 0.75)

	if towers_view.placing != "" or towers_view.dragged:
		towers_view.spot = world.get_local_mouse_position().round()
		towers_view.hovered = null
	elif hand.aims():
		towers_view.hovered = null
	elif not _touching():
		towers_view.hovered = _tower_at(world.get_local_mouse_position())
	if towers_view.dragged:
		hud.panel.forget()
	towers_view.pointed = hud.panel.pointed if hud.panel.visible else -1
	towers_view.pointed_level = hud.panel.pointed_level
	for tower in battle.towers:
		if tower.sail > 0.0 and tower.sail < 0.9 and randf() < moving * 14.0:
			effects.wake(tower)
	effects.gold_at = hud.gold_spot() - world.position
	var looks := hud.ships.visible and hud.ships.shown >= 0
	route_view.asked = hud.ships.wind() if looks else null
	towers_view.asked = hud.ships.missing() if looks else null
	towers_view.served = hud.ships.served() if looks else []
	route_view.update(delta if looks else moving)
	pier.update(delta)
	harbour.update(delta)
	towers_view.update(delta if looks else moving, delta)
	balloons_view.update(moving)
	carry_view.update(moving, delta, towers_view.deeds.subject)
	gust_view.aim = hand.aim
	gust_view.update(0.0 if still else delta)
	effects.update(moving)
	hud.update(delta)
	# time thickens while the hand aims, and it goes quiet
	sound.update(delta, 0.0 if paused or hand.aims() else battle.wind.length())
	_guide(delta)
	if trial:
		_measure(Time.get_ticks_usec() - began)


## The game's speed. The towers' glide is never rushed, nor is thinking after a lost wave.
func _pace() -> int:
	if battle.phase != Battle.Phase.BREAK:
		return speed
	return 1 if battle.break_time > Tuning.BREAK_TIME else mini(speed, 2)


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
			"charged":
				effects.charged(event[1])
			"leap":
				effects.bolt(event[1], 0.75)
				sound.play("live", -13.0, randf_range(0.92, 1.12), 0.09)
			"turned":
				effects.turned(event[1])
				sound.play("ride", -14.0, randf_range(0.92, 1.1), 0.16)
			"woken":
				effects.woken(event[1])
				sound.play("thunder", -9.0, randf_range(0.9, 1.05), 0.4)
			"strike":
				effects.bolt(event[1], 1.1)
				sound.play("zap", -15.0, randf_range(0.62, 0.72), 0.12)
			"found":
				_wonder = WONDER
				carry_view.celebrate(event[1], event[2])
				hud.finds.show_new(event[1])
				sound.play("found", -9.0)
				# the hint that was there comes again later
				_hint_now = "found"
				_hint_time = 0.0
				hud.hint(Carry.FINDS[event[1]].tells, true)
				_save()
			"chip":
				effects.chip(event[1])
				sound.play("chip", -16.0, randf_range(0.95, 1.1))
			"graze":
				effects.graze(event[1], event[2] == "swift")
				sound.play("puff", -23.0, randf_range(1.5, 1.8), 0.14)
			"knock":
				effects.knock(event[1], event[2])
				sound.play("place", -20.0, randf_range(1.5, 1.8), 0.09)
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
			"gust":
				effects.gust(event[1])
				gust_view.blow(event[1])
				route_view.gust = 1.0
				harbour.gust = 1.0
				effects.word(battle.route.at(event[1]) + Vector2(0, -52), "%d carried back" % event[2], GustView.PALE)
				sound.play("gust", -3.0)
				_shake = maxf(_shake, 3.0)
				_saved_by_gust = event[2] if event[3] else 0
				if not "gust" in hints_seen:
					hints_seen.append("gust")
				if _hint_now == "gust":
					_drop_hint()
			"next":
				sound.play("horn", -11.0, 1.25)
				hud.banner("Wave %d comes now" % event[1], "+%d gold once those still flying are down" % event[2], 2.6)
			"called":
				sound.play("horn", -13.0, 1.25)
				effects.word(Harbour.LAMP + Vector2(0, -46), "+%d" % event[2], Look.ACCENT)
			"clear":
				if _saved_by_gust > 0:
					hud.banner("Your gust saved the harbour", "%d were as good as through when the wind turned." % _saved_by_gust, 3.4)
				_saved_by_gust = 0
				harbour.sweep = 1.0
				effects.word(Harbour.LAMP + Vector2(0, -46), "+%d" % event[2], Look.ACCENT)
				sound.play("clear", -9.0)
			"dues":
				for tower: Tower in event[1]:
					effects.word(tower.pos + Vector2(0, -34), "+%d" % event[2], Look.ACCENT)
				sound.play("coin", -10.0)
			"lost":
				_saved_by_gust = 0
				sound.play("lost", -7.0)
				harbour.dark = 2.0
				effects.fly_off(event[3])
				hud.banner("The harbour goes dark", "Wave %d comes again, %s. %s" % [event[1],
					"in the same wind" if battle.tries < 2 else "but wearier",
					"The harbour lends you %d gold; what this wave has paid, it won't pay twice." % event[2] if event[2] > 0
					else "It holds only the gold it has not paid yet."], 5.0)
				_reason = _why_lost(event[4], event[5])
				hud.hint(_reason)
				# the reason stands where the dock is: unless the player is busy with it, it makes room
				if hud.panel.visible and _pressed == null and not hud.panel.under(get_viewport().get_mouse_position()):
					_choose(null)
			"wave":
				_save()
			"ships":
				sound.play("horn", -9.0)
			"taken":
				sound.play("sail", -8.0)
				sound.play("upgrade", -14.0)
				hud.banner(Courses.LIST[event[1].course].name, "It blows for 5 waves, from %s on." % (
					"this one" if battle.phase != Battle.Phase.FIGHT else "the next wave"), 3.6)
			"start":
				if _reason != "":
					_reason = ""
					hud.hint(HINTS.get(_hint_now, ""), _hint_now == "gust")
				if battle.chained() and event[1] == int(battle.course.first):
					sound.play("chain", -7.0, 0.8)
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
		return "The wind took the river away: %s hardly touched it. Drag %s back to it." % [
			"your tower" if count == 1 else "%d of %d towers" % [late, count], "it" if late == 1 else "them"]
	return REASONS[worst]


## One line of help at a time, each shown once.
func _guide(delta: float) -> void:
	# after a lost wave its place belongs to the reason, and to the dock while a tower is chosen
	_hint_time += delta if _reason == "" and (not hud.panel.visible or _hint_now in ["gust", "found"]) else 0.0
	# the one that can't wait
	if gust_view.needed and _reason == "" and _hint_now != "gust" and not "gust" in hints_seen:
		_hint_now = "gust"
		_hint_time = 0.0
		hud.hint(HINTS.gust, true)
	if _reason != "":
		pass
	elif _hint_now == "":
		var next := ""
		if battle.towers.is_empty():
			next = "start" if battle.height > 0 and not "start" in hints_seen else "place"
		elif not "rise" in hints_seen and Ascent.ready(battle):
			next = "rise"
		elif not "ghost" in hints_seen and battle.phase == Battle.Phase.FIGHT and battle.wave >= 2:
			next = "ghost"
		elif not "move" in hints_seen and battle.phase == Battle.Phase.FIGHT and not battle.late(1).is_empty() \
				and battle.wind_of(battle.wave + 1) != Vector2.ZERO:
			next = "move"
		elif _news() != "" and battle.phase == Battle.Phase.FIGHT and battle.wave >= 2:
			next = _news()
		elif not "flow" in hints_seen and battle.phase == Battle.Phase.FIGHT and battle.wave >= 3:
			next = "flow"
		elif not "ships" in hints_seen and not battle.ships.is_empty():
			next = "ships"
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
		elif _hint_now == "found":
			done = _hint_time > 8.0
		elif _hint_now == "ships" and (hud.ships.visible or battle.ships.is_empty()):
			done = true
		elif _hint_now == "move":
			done = _hint_time > 16.0 or battle.towers.any(func(tower: Tower) -> bool: return tower.plan != tower.pos)
		elif _hint_now == "gust":
			# a lost wave may be over and begun again before anyone looks here
			done = battle.phase != Battle.Phase.FIGHT or (_hint_time > 9.0 and not gust_view.needed)
		elif _hint_now == "start":
			done = not battle.resting
		elif _hint_now == "rise":
			done = done or hud.rise.visible
		if done:
			_drop_hint()
	var kind := towers_view.placing if towers_view.placing != "" else hud.pointed_card()
	var other := hud.pointed_kind() if towers_view.dragged == null else ""
	hud.tip(Tuning.TOWERS[kind].about if kind != "" else other if other != "" else hud.finds.pointed() if hud.finds.pointed() != "" else hud.pointed_pennant())


## The kind that leads the next wave, when it is one with a rule the player has not met yet.
func _news() -> String:
	for kind: String in Waves.leads(battle.wave + 1):
		if kind in HINTS and not kind in hints_seen:
			return kind
	return ""


func _drop_hint() -> void:
	if _hint_now in HINTS and not _hint_now in hints_seen:
		hints_seen.append(_hint_now)
	_hint_now = ""
	hud.hint("")


# ---------------------------------------------------------------- the player

func _touching() -> bool:
	return DisplayServer.is_touchscreen_available() and not Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)


func _tower_at(at: Vector2) -> Tower:
	var nearest: Tower = null
	for tower in battle.towers:
		if tower.pos.distance_to(at) < (27.0 if nearest == null else nearest.pos.distance_to(at)):
			nearest = tower
	return nearest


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
	if hud.ships.visible or hud.rise.visible or _climb >= 0.0:
		return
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
	if hand.busy() and (event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT and not event.pressed
			or event is InputEventKey and event.keycode == KEY_G and not event.pressed):
		hand.release()
	if _pressed == null:
		return
	if event is InputEventMouseMotion and towers_view.dragged == null:
		if get_viewport().get_mouse_position().distance_to(_pressed_at) > 9.0:
			towers_view.dragged = _pressed
			if hud.panel.visible:
				# the dock stays, for the tower in the hand
				_choose(_pressed)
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
	var which := battle.moves_for()
	var right := towers_view.is_right(tower, spot)
	if not battle.move(tower, spot):
		towers_view.say(battle.refusal(spot, tower), spot, Look.BAD)
		if battle.chained():
			towers_view.rattle(tower)
			sound.play("chain", -9.0)
		else:
			sound.play("chip", -20.0, 0.6)
		return
	# which wave it is for: just after the wind turned that is still this one
	towers_view.say("sails now, for wave %d" % battle.wave if which == 0 else "sails when wave %d comes" % (battle.wave + 1),
		spot, Look.ACCENT if which == 0 else Look.NEXT)
	if right:
		effects.solved(spot)
		sound.play("solved", -13.0)
	_save()


func _stop_drag() -> void:
	_pressed = null
	towers_view.dragged = null


## The player is done thinking about a lost wave.
func _start_wave() -> void:
	if hud.ships.visible or hud.rise.visible:
		return
	if battle.can_call_next():
		battle.call_next()
	elif battle.can_call():
		battle.call_early()
	elif battle.break_time > Tuning.BREAK_TIME:
		battle.hurry_up()
		hud.banner("", "", 0.0)


func _unhandled_input(event: InputEvent) -> void:
	if not ready_to_play or _climb >= 0.0:
		return
	if hud.rise.visible:
		if event.is_action_pressed("ui_cancel"):
			hud.rise.hide()
		return
	if event is InputEventMouseButton and event.pressed:
		sound.awake = true
		if event.button_index == MOUSE_BUTTON_RIGHT:
			hand.cancel()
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
					if not paused:
						hand.press(world.get_local_mouse_position())
	elif event is InputEventKey and event.pressed and not event.echo:
		sound.awake = true
		match event.keycode:
			KEY_SPACE:
				_set_paused(not paused)
			KEY_G:
				if not paused and towers_view.placing == "" and towers_view.dragged == null:
					hand.press(world.get_local_mouse_position(), true)
			KEY_ESCAPE:
				hand.cancel()
				hud.ships.close()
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
	hud.show_settings(paused, speed, sound.volume)


func _set_speed(now: int) -> void:
	speed = now
	_settings_changed()


func _settings_changed() -> void:
	hud.show_settings(paused, speed, sound.volume)
	sound.play("click", -14.0)
	_save()
