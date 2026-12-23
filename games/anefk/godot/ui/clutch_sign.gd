class_name ClutchSign
extends Control
## The two answers to a clutch, as two bubbles under it: what each would bring, in numbers one can compare. They
## step back while the hand is at work, and wait as long as it takes.

signal chosen(hatch: bool)

const BUBBLE := Vector2(212, 72)
const GAP := 10.0

var pool: Pool
var world: World
var shown := 0.0
## the bubble under the pointer: 0 catch, 1 hatch, -1 none
var over := -1
var pressed := -1
var shake := 0.0


func _init(with: Pool, pond: World) -> void:
	pool = with
	world = pond
	mouse_filter = MOUSE_FILTER_STOP


## Is it here to be answered right now?
func open() -> bool:
	return world.clutch.here() and not world.hand.holding and not world.gold.active() and not world.dive.busy() and world.shore.act == Shore.Act.NONE


func bubble(which: int) -> Rect2:
	var wide := BUBBLE.x * 2.0 + GAP
	var at := world.clutch.anchor() + Vector2(-wide * 0.5, 8.0)
	# clear of the numbers on the left, the depths on the right and the shelf
	at.x = clampf(at.x, 24.0, size.x - 110.0 - wide)
	at.y = clampf(at.y, 215.0, size.y - 188.0 - BUBBLE.y)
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
			if pressed == 1 and pool.clutches[world.where].young() == 0:
				shake = 1.0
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
	shake = maxf(0.0, shake - delta * 2.0)
	if over >= 0:
		world.clutch.bright = 1.0
	if shown > 0.0 or before > 0.0:
		queue_redraw()


## What the light would pay for that is out of reach now: a molt before anything else.
func pays(light: float) -> String:
	for kind in range(5, -1, -1):
		if pool.known(kind) and pool.molt_due(kind):
			var price: float = pool.offer(kind, 1).price
			if price > pool.light and price <= pool.light + light:
				return "enough for the %s molt" % Balance.SPECIES[kind].name
	return "%s of your light, now" % Format.duration(light / maxf(pool.income(), 1e-9))


func _draw() -> void:
	if shown <= 0.0 or world.clutch.nest == null:
		return
	var where := world.where
	var clutch := pool.clutches[where]
	var young := pool.brood(where)
	var hue := world.clutch.hue().lerp(Color.WHITE, 0.25)
	paint(0, Style.GOLD, "Catch it", "+%s light" % Format.number(clutch.light), pays(clutch.light))
	if young.is_empty():
		paint(1, hue, "Let it ripen", "none would hatch yet", "it grows while you are away", 0.62)
		return
	var who: String = Beam.names(clutch.kind) if clutch.kind >= 0 and young.size() > 1 else ("young" if clutch.kind < 0 else Balance.SPECIES[clutch.kind].name)
	var gain := 100.0 * Pool.worth_of(young)
	paint(1, hue, "Let it hatch", "+%d %s" % [young.size(), who], "+%s%% light, all this tide" % (("%.1f" % gain) if gain < 10.0 else str(roundi(gain))))


func paint(which: int, tone: Color, title: String, gives: String, means: String, strength := 1.0) -> void:
	var box := bubble(which)
	box.position.y += 10.0 * (1.0 - shown)
	if which == 1:
		box.position.x += sin(shake * 22.0) * 5.0 * shake
	var lit := 1.0 if over == which else 0.0
	draw_style_box(Style.box(Color(Color(0.020, 0.062, 0.084).lerp(tone, 0.10 + 0.14 * lit), 0.84 * shown), Color(tone, (0.55 + 0.45 * lit) * shown * strength), 24, 2), box.grow(2.0 * lit))
	var middle := box.get_center().x
	Style.text(self, Style.plain(), Vector2(middle, box.position.y + 20), title, 16, Color(Style.IVORY, 0.85 * shown * strength), HORIZONTAL_ALIGNMENT_CENTER, false)
	Style.text(self, Style.bold(), Vector2(middle, box.position.y + 43), gives, 23 if strength == 1.0 else 18, Color(tone, shown * strength), HORIZONTAL_ALIGNMENT_CENTER, false)
	Style.text(self, Style.plain(), Vector2(middle, box.position.y + 62), means, 14, Color(Style.IVORY, 0.80 * shown * strength), HORIZONTAL_ALIGNMENT_CENTER, false)
