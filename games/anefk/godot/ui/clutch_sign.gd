class_name ClutchSign
extends Control
## The two answers to a clutch, as two bubbles under it: what each would bring, in numbers one can compare. They
## step back while the hand is at work, and wait as long as it takes.

signal chosen(hatch: bool)

const BUBBLE := Vector2(262, 80)
const GAP := 10.0

var pool: Pool
var world: World
var shown := 0.0
## the bubble under the pointer: 0 catch, 1 hatch, -1 none
var over := -1
var pressed := -1


func _init(with: Pool, pond: World) -> void:
	pool = with
	world = pond
	mouse_filter = MOUSE_FILTER_STOP


## Is it here to be answered right now?
func open() -> bool:
	# after the sum has been read
	return world.clutch.here() and world.back > 3.0 and not world.hand.holding and not world.gold.active() and not world.dive.busy() and world.shore.act == Shore.Act.NONE


func bubble(which: int) -> Rect2:
	var wide := BUBBLE.x * 2.0 + GAP
	var at := world.clutch.anchor() + Vector2(-wide * 0.5, 8.0)
	# clear of the numbers on the left, the depths on the right and the shelf
	at.x = clampf(at.x, 24.0, size.x - 110.0 - wide)
	at.y = clampf(at.y, 250.0, size.y - (188.0 if world.where == 0 else 236.0) - BUBBLE.y)
	return Rect2(at + Vector2(which * (BUBBLE.x + GAP), 0.0), BUBBLE)


func bubble_at(at: Vector2) -> int:
	if shown > 0.5 and world.clutch.nest:
		for which in 2:
			if bubble(which).grow(5.0).has_point(at):
				return which
	return -1


## Everywhere else the water gets the click.
func _has_point(at: Vector2) -> bool:
	return bubble_at(at) >= 0


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouse:
		over = bubble_at(event.position)
		mouse_default_cursor_shape = CURSOR_POINTING_HAND if over >= 0 else CURSOR_ARROW
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			pressed = over
		elif pressed >= 0 and pressed == over:
			chosen.emit(pressed == 1)
		if not event.pressed:
			pressed = -1
	accept_event()


func _notification(what: int) -> void:
	if what == NOTIFICATION_MOUSE_EXIT:
		over = -1
		pressed = -1


func _process(delta: float) -> void:
	var before := shown
	shown = move_toward(shown, 1.0 if open() else 0.0, delta * 3.0)
	if not world.clutch.nest or world.clutch.act != ClutchShow.Act.NONE:
		shown = 0.0
	if over >= 0:
		world.clutch.bright = 1.0
	if shown > 0.0 or before > 0.0:
		queue_redraw()


## The light in it: a molt it would pay for, or how long the pool needs for as much.
func pays(light: float) -> String:
	for kind in range(5, -1, -1):
		if pool.known(kind) and pool.molt_due(kind):
			var price: float = pool.offer(kind, 1).price
			if price > pool.light and price <= pool.light + light:
				return "light: a %s molt" % Balance.SPECIES[kind].name
	return "light, %s worth" % Format.duration(light / maxf(pool.income(), 1e-9))


func _draw() -> void:
	if shown <= 0.0 or world.clutch.nest == null:
		return
	var where := world.where
	var clutch := pool.clutches[where]
	var young := pool.brood(where)
	var hue := world.clutch.hue().lerp(Color.WHITE, 0.25)
	var who: String = Beam.names(clutch.kind) if clutch.kind >= 0 and young.size() > 1 else ("young" if clutch.kind < 0 else Balance.SPECIES[clutch.kind].name)
	ask("%s laid eggs while you were away" % ("The " + Beam.names(clutch.kind) if clutch.kind >= 0 else "Those who live here"))
	paint(0, Style.GOLD, "Catch the light in them", "+" + Format.number(clutch.light), pays(clutch.light))
	paint(1, hue, "Let them hatch", "+%d %s" % [young.size(), who], "swimming here, this tide")


## What the two answers are about.
func ask(words: String) -> void:
	var from := bubble(0)
	var wide := Style.bold().get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, 17).x
	draw_style_box(Style.box(Color(0.010, 0.040, 0.055, 0.72 * shown), Color.TRANSPARENT, 13), Rect2(from.position.x, from.position.y - 36.0, wide + 28.0, 29.0))
	Style.text(self, Style.bold(), Vector2(from.position.x + 14.0, from.position.y - 15.0), words, 17, Color(Style.IVORY, shown), HORIZONTAL_ALIGNMENT_LEFT, false)


## Whom an answer calls, in one line.
func calls(hatch: bool) -> String:
	var where := world.where
	if where == 0:
		var which := Stirs.called_by(pool, hatch)
		return Stirs.ALL[which].name if pool.woke[which] else "Something new comes up sooner"
	return Visits.info(where, Visits.Call.HATCHED if hatch else Visits.Call.CAUGHT).name + (" now" if Visits.would(pool, where, hatch) >= 1.0 else " nearer")


## On the left who comes of it, on the right what it brings at once.
func paint(which: int, tone: Color, title: String, gives: String, means: String) -> void:
	var box := bubble(which)
	box.position.y += 10.0 * (1.0 - shown)
	var lit := 1.0 if over == which else 0.0
	draw_style_box(Style.box(Color(Color(0.020, 0.062, 0.084).lerp(tone, 0.10 + 0.14 * lit), 0.86 * shown), Color(tone, (0.55 + 0.45 * lit) * shown), 24, 2), box.grow(2.0 * lit))
	var where := world.where
	var at := Vector2(box.position.x + 36.0, box.position.y + 30.0)
	if where == 0:
		var called := Stirs.called_by(pool, which == 1)
		draw_circle(at, 23.0, Color(0.02, 0.06, 0.08, 0.7 * shown), true, -1.0, true)
		Emblem.stir(self, called, at, 14.5, shown, Time.get_ticks_msec() * 0.002)
		draw_arc(at, 23.0, 0.0, TAU, 36, Color(StirsShow.HUES[called], (0.5 + 0.5 * lit) * shown), 2.0, true)
	else:
		var call := Visits.Call.HATCHED if which == 1 else Visits.Call.CAUGHT
		var from := pool.nears[Visits.at(where, call)]
		# under the pointer the ring runs to where this answer brings it
		var near := lerpf(from, Visits.would(pool, where, which == 1), 0.5 + 0.5 * maxf(lit, sin(Time.get_ticks_msec() * 0.003)))
		Emblem.window(self, where, call, Visits.dress(pool, where), at, 23.0, near, 0.35 + 0.65 * lit, shown)
	var left := box.position.x + 68.0
	Style.text(self, Style.plain(), Vector2(left, box.position.y + 20), title, 15, Color(Style.IVORY, 0.85 * shown), HORIZONTAL_ALIGNMENT_LEFT, false)
	var wide := Style.text(self, Style.bold(), Vector2(left, box.position.y + 43), gives, 22, Color(tone, shown), HORIZONTAL_ALIGNMENT_LEFT, false)
	if left + wide + 8.0 + Style.plain().get_string_size(means, HORIZONTAL_ALIGNMENT_LEFT, -1, 13).x < box.end.x - 8.0:
		Style.text(self, Style.plain(), Vector2(left + wide + 7.0, box.position.y + 42), means, 13, Color(Style.IVORY, 0.75 * shown), HORIZONTAL_ALIGNMENT_LEFT, false)
	Style.text(self, Style.plain(), Vector2(box.get_center().x, box.position.y + 69), "then: " + calls(which == 1), 15, Color(Style.IVORY, 0.92 * shown), HORIZONTAL_ALIGNMENT_CENTER, false)
