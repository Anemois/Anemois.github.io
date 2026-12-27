class_name HollowSign
extends Control
## The hollow of the place in view, to be touched: then the three waters lie side by side, each with who makes it and what it brings, and one
## touch moves both halves. It is the same menu in the Pool and in the Kelp. Folded it says who lives here; those words step back once they
## have been read, and come again under the pointer. Everywhere else the water gets the click.

## the water that shall be, as in Company.Mood, or -1 to send everybody home
signal chosen(mood: int)

const CARD := Vector2(316, 172)
const GAP := 10.0
const HOME_LINE := Vector2(190, 30)
## the seconds one has to read
const READ := 9.0
## what can be under the pointer besides a card
const HOME := 3
const HOLLOW := 99

var pool: Pool
var world: World
var tip: Tip
## who lives in the hollow, one for each species, and the two on each card
var lodgers: Array[Portrait] = []
var pairs: Array[Portrait] = []
## the menu: 0 folded, 1 open
var unfolded := false
var fold := 0.0
## the words step back while a clutch waits for its answer
var quiet := 0.0
var shown := 0.0
## what is under the pointer and was pressed: a card, HOME, HOLLOW or -1
var over := -1
var pressed := -1
var cards: Array[Dictionary] = []
## what holds here. All of it is looked up a few times a second
var told: Array[Array] = []
var look := 0.0
## what the words were about when they were last new, the seconds left to read them, and how much of them is there
var about := ""
var fresh := READ
var words := 0.0


func _init(with: Pool, pond: World) -> void:
	pool = with
	world = pond
	mouse_filter = MOUSE_FILTER_STOP
	for kind in 6:
		lodgers.append(portrait(kind, 84.0))
	for pair in CompanyWords.PAIR:
		for kind: int in pair:
			pairs.append(portrait(kind, 56.0))


func portrait(kind: int, wide: float) -> Portrait:
	var one := Portrait.new(kind)
	one.visible = false
	one.size = Vector2(wide, wide)
	add_child(one)
	return one


func open() -> bool:
	return world.where < 2 and world.company.hollow.there and not world.gold.active() and not world.dive.busy() and world.shore.act == Shore.Act.NONE and not pool.low


## Side by side, above the shelf and the small windows of the Kelp.
func card(n: int) -> Rect2:
	var top := clampf(Hollow.spot(size).y - 190.0, 196.0, maxf(196.0, size.y - 224.0 - CARD.y - HOME_LINE.y - GAP))
	return Rect2(Vector2(154.0 + n * (CARD.x + GAP), top), CARD)


func home() -> Rect2:
	return Rect2(card(0).position + Vector2(0.0, CARD.y + GAP), HOME_LINE)


func anybody() -> bool:
	return pool.lodgers.max() >= 0


func what_at(at: Vector2) -> int:
	if shown < 0.5:
		return -1
	if at.distance_to(Hollow.spot(size)) < Hollow.WIDE + 14.0:
		return HOLLOW
	if fold > 0.5:
		for n in 3:
			if card(n).grow(GAP * 0.5).has_point(at):
				return n
		if anybody() and home().has_point(at):
			return HOME
	return -1


func _has_point(at: Vector2) -> bool:
	return what_at(at) >= 0


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouse:
		over = what_at(event.position)
		mouse_default_cursor_shape = CURSOR_POINTING_HAND if over in [HOME, HOLLOW] or over >= 0 and not dim(over) else CURSOR_ARROW
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			pressed = over
		else:
			if pressed >= 0 and pressed == over:
				touch(pressed)
			pressed = -1
	accept_event()


## This water can't begin yet.
func dim(n: int) -> bool:
	return n < cards.size() and cards[n].needs != ""


func touch(which: int) -> void:
	world.sounds.wake()
	if which == HOLLOW:
		unfolded = not unfolded
		world.sounds.plip(3.0 if unfolded else -4.0)
	elif which == HOME:
		unfolded = false
		chosen.emit(-1)
	elif dim(which):
		world.sounds.tick()
	else:
		unfolded = false
		if which == pool.wanted:
			world.sounds.plip(-4.0)
		else:
			chosen.emit(which)


func _notification(what: int) -> void:
	if what == NOTIFICATION_MOUSE_EXIT:
		over = -1
		pressed = -1


func _process(delta: float) -> void:
	shown = move_toward(shown, 1.0 if open() else 0.0, delta * 3.0)
	if world.hand.holding or not open():
		unfolded = false
	quiet = move_toward(quiet, 1.0 if world.clutch.here() or world.greets() else 0.0, delta * 3.0)
	fold = move_toward(fold, 1.0 if unfolded else 0.0, delta * 5.0)
	world.company.hollow.lit = move_toward(world.company.hollow.lit, 1.0 if over == HOLLOW else 0.0, delta * 5.0)
	visible = shown > 0.0
	if not visible:
		return
	look -= delta
	if look <= 0.0:
		look = 0.25
		told = CompanyWords.here(pool, world.where)
		cards.assign(range(3).map(func(mood: int) -> Dictionary: return CompanyWords.card(pool, mood)))
	var here := pool.lodgers[world.where]
	var now := "%d %d %s %s" % [world.where, here, pool.settling[world.where] > 0.0, told.map(func(line: Array) -> String: return line[0])]
	if now != about:
		about = now
		fresh = READ
	# the tip of a tile lies over the same corner, and goes first
	var covered := tip.shown > 0.0
	if shown >= 1.0 and quiet == 0.0 and not covered:
		fresh -= delta
	words = move_toward(words, 1.0 if fresh > 0.0 and not covered or over == HOLLOW else 0.0, delta * 4.0)
	for kind in lodgers.size():
		var one := lodgers[kind]
		one.visible = kind == here
		one.molts = pool.worn(kind)
		one.modulate.a = shown
		one.position = Hollow.spot(size) - one.size * 0.5
	for i in pairs.size():
		var one := pairs[i]
		one.visible = fold > 0.0
		if one.visible:
			@warning_ignore("integer_division")
			var n := i / 2
			one.shade(not pool.known(one.kind))
			one.molts = pool.worn(one.kind)
			one.modulate.a = fold * shown * (0.55 if dim(n) else 1.0)
			one.position = seat(i) - one.size * 0.5
	queue_redraw()


## Where the ith of the six portraits sits.
func seat(i: int) -> Vector2:
	@warning_ignore("integer_division")
	return card(i / 2).position + Vector2(38.0 + 54.0 * (i % 2), 40.0 + 14.0 * (1.0 - fold))


func _draw() -> void:
	if shown <= 0.0 or world.where > 1:
		return
	var at := Hollow.spot(size)
	var here := pool.lodgers[world.where]
	var hue := Looks.HUES[here] if here >= 0 else Style.GOLD
	var settles := pool.settling[world.where] if here >= 0 else 0.0
	draw_arc(at, 50.0, 0.0, TAU, 64, Color(hue, (0.25 + 0.4 * float(over == HOLLOW)) * shown), 3.0, true)
	if here >= 0:
		draw_arc(at, 50.0, -PI * 0.5, -PI * 0.5 + TAU * (1.0 - settles / Company.SETTLE), 64, Color(hue.lerp(Color.WHITE, 0.25), shown), 4.0, true)
	if fold < 1.0 and quiet < 1.0 and words > 0.0:
		tell(at, here, settles, words * shown * (1.0 - fold) * (1.0 - quiet))
	if fold > 0.0:
		for n in cards.size():
			paint(n, fold * shown)
		if anybody():
			send_home(fold * shown)


## Next to the hollow: who lives here, and what holds.
func tell(at: Vector2, here: int, settles: float, strength: float) -> void:
	var left := at.x + 66.0
	var high := told.reduce(func(sum: float, line: Array) -> float: return sum + (40.0 if line[1] else 21.0), 0.0) as float
	var y := at.y + 6.0 - high * 0.5
	var reach := 200.0
	for line: Array in told:
		reach = maxf(reach, 34.0 + maxf(Style.plain().get_string_size(line[0], HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x, Style.plain().get_string_size(line[1], HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x))
	draw_style_box(Style.box(Color(0.010, 0.040, 0.055, 0.62 * strength), Color.TRANSPARENT, 16), Rect2(left - 12.0, y - 21.0, reach + 14.0, (34.0 if here >= 0 else 66.0) + high))
	if here < 0:
		var taken := world.company.hollow.taken()
		Style.text(self, Style.bold(), Vector2(left, y + 10.0), "The Jellies hide here" if taken else "An empty hollow", 17, Color(Style.IVORY, strength))
		Style.text(self, Style.plain(), Vector2(left, y + 30.0), "They fled from the Ribbons" if taken else "Three waters to choose from", 15, Color(Style.IVORY, 0.8 * strength))
		y += 54.0
	else:
		var title := "%s live here" % Beam.names(here)
		if settles > 0.0:
			title = "%s settle in: %d s" % [Beam.names(here), ceili(settles)]
		Style.text(self, Style.bold(), Vector2(left, y), title, 17, Color(Looks.HUES[here].lerp(Color.WHITE, 0.45), strength))
		y += 22.0
	for line: Array in told:
		draw_circle(Vector2(left + 5.0, y - 5.0), 4.0, Color(Style.GOLD, strength), true, -1.0, true)
		Style.text(self, Style.plain(), Vector2(left + 17.0, y), line[0], 16, Color(Style.IVORY, strength))
		if line[1]:
			Style.text(self, Style.plain(), Vector2(left + 17.0, y + 19.0), line[1], 15, Color(Style.GOLD, 0.95 * strength))
			y += 19.0
		y += 21.0


## One water: who makes it, what it is for, what happens in it and what that brings, or the one thing it needs.
func paint(n: int, strength: float) -> void:
	var box := card(n)
	box.position.y += 14.0 * (1.0 - fold)
	var hue := CompanyWords.HUES[n]
	var off := dim(n)
	var yours := n == pool.wanted
	var lit := 1.0 if over == n and not off else 0.0
	var ink := strength * (0.62 if off else 1.0)
	draw_style_box(Style.box(Color(Color(0.016, 0.052, 0.072).lerp(hue, 0.0 if off else 0.05 + 0.09 * lit + 0.05 * float(yours)), 0.93 * strength), Color(hue, (0.9 if yours else 0.35 + 0.5 * lit) * ink), 22, 3 if yours else 2), box.grow(2.0 * lit))
	for i in 2:
		var at := seat(n * 2 + i)
		draw_circle(at, 27.0, Color(0.01, 0.04, 0.055, 0.9 * strength), true, -1.0, true)
		draw_arc(at, 27.0, 0.0, TAU, 40, Color(hue, 0.6 * ink), 1.6, true)
	var left := box.position.x + 130.0
	Style.text(self, Style.bold(), Vector2(left, box.position.y + 36.0), CompanyWords.WATERS[n], 18, Color(hue.lerp(Color.WHITE, 0.35), ink), HORIZONTAL_ALIGNMENT_LEFT, false)
	Style.text(self, Style.plain(), Vector2(left, box.position.y + 56.0), CompanyWords.PROMISES[n], 15, Color(Style.IVORY, 0.9 * ink), HORIZONTAL_ALIGNMENT_LEFT, false)
	if yours:
		var wide := Style.bold().get_string_size("yours", HORIZONTAL_ALIGNMENT_LEFT, -1, 14).x
		draw_style_box(Style.box(Color(hue, 0.95 * strength), Color.TRANSPARENT, 9), Rect2(box.end.x - wide - 30.0, box.position.y - 10.0, wide + 18.0, 20.0))
		Style.text(self, Style.bold(), Vector2(box.end.x - wide - 21.0, box.position.y + 5.0), "yours", 14, Color(Style.INK, strength), HORIZONTAL_ALIGNMENT_LEFT, false)
	left = box.position.x + 18.0
	var y := box.position.y + 93.0
	if off:
		Style.text(self, Style.plain(), Vector2(left, y + 8.0), cards[n].needs, 16, Color(Style.IVORY, 0.92 * strength), HORIZONTAL_ALIGNMENT_LEFT, false)
		return
	for line: Array in cards[n].lines:
		Style.text(self, Style.plain(), Vector2(left, y), line[0], 16, Color(Style.IVORY, strength), HORIZONTAL_ALIGNMENT_LEFT, false)
		var small := 14
		while small > 11 and Style.plain().get_string_size(line[1], HORIZONTAL_ALIGNMENT_LEFT, -1, small).x > CARD.x - 32.0:
			small -= 1
		Style.text(self, Style.plain(), Vector2(left, y + 18.0), line[1], small, Color(Style.GOLD, strength), HORIZONTAL_ALIGNMENT_LEFT, false)
		y += 42.0


func send_home(strength: float) -> void:
	var box := home()
	var lit := 1.0 if over == HOME else 0.0
	draw_style_box(Style.box(Color(0.016, 0.052, 0.072, 0.90 * strength), Color(Style.DIM, (0.3 + 0.6 * lit) * strength), 14, 1), box)
	Style.text(self, Style.plain(), Vector2(box.get_center().x, box.position.y + 20.0), "Send everybody home", 15, Color(Style.IVORY, (0.75 + 0.25 * lit) * strength), HORIZONTAL_ALIGNMENT_CENTER, false)
