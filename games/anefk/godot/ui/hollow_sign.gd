class_name HollowSign
extends Control
## The hollow of the place in view, to be touched: who could live there, each with what would come of it, or who lives there and what holds
## right now. Everywhere else the water gets the click.

## the species that shall move in, or -1 to send home whoever is there
signal chosen(kind: int)

const CARD := Vector2(520, 82)
## how tall they are when one of them has three lines to say
const TALL := 90.0
const GAP := 8.0
const BAD := Color("ff9a80")

var pool: Pool
var world: World
var portraits: Array[Portrait] = []
## the cards around it: 0 folded, 1 open
var unfolded := false
var fold := 0.0
## the words step back while a clutch waits for its answer
var quiet := 0.0
var shown := 0.0
## what is under the pointer and was pressed: a card, HOLLOW or -1
var over := -1
var pressed := -1
const HOLLOW := 99
## who could live here now, and what would come of each
var kinds: Array[int] = []
var lines: Array[Array] = []
## and what it would do to all light together
var nets: Array[float] = []
var high := CARD.y
## what holds here, looked up a few times a second
var told: Array[Array] = []
var look := 0.0


func _init(with: Pool, pond: World) -> void:
	pool = with
	world = pond
	mouse_filter = MOUSE_FILTER_STOP
	for kind in 6:
		var one := Portrait.new(kind)
		one.visible = false
		portraits.append(one)
		add_child(one)


func open() -> bool:
	return world.where < 2 and world.company.hollow.there and not world.gold.active() and not world.dive.busy() and world.shore.act == Shore.Act.NONE and not pool.low


func card(n: int) -> Rect2:
	var tall := kinds.size() * (high + GAP) - GAP
	var at := Hollow.spot(size) + Vector2(76.0, -tall * 0.5)
	at.y = clampf(at.y, 208.0, size.y - (190.0 if world.where == 0 else 238.0) - tall)
	return Rect2(at + Vector2(0.0, n * (high + GAP)), Vector2(CARD.x, high))


func what_at(at: Vector2) -> int:
	if shown < 0.5:
		return -1
	if at.distance_to(Hollow.spot(size)) < Hollow.WIDE + 14.0:
		return HOLLOW
	if fold > 0.5:
		for n in kinds.size():
			if card(n).grow(GAP * 0.5).has_point(at):
				return n
	return -1


func _has_point(at: Vector2) -> bool:
	return what_at(at) >= 0


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouse:
		over = what_at(event.position)
		mouse_default_cursor_shape = CURSOR_POINTING_HAND if over >= 0 else CURSOR_ARROW
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			pressed = over
		else:
			if pressed >= 0 and pressed == over:
				touch(pressed)
			pressed = -1
	accept_event()


func touch(which: int) -> void:
	if which == HOLLOW:
		unfolded = not unfolded
		world.sounds.wake()
		world.sounds.plip(3.0 if unfolded else -4.0)
		if unfolded:
			look_up()
		return
	unfolded = false
	chosen.emit(-1 if kinds[which] == pool.lodgers[world.where] else kinds[which])


func _notification(what: int) -> void:
	if what == NOTIFICATION_MOUSE_EXIT:
		over = -1
		pressed = -1


## Who could come. Whoever lives here already has the card that sends them home.
func look_up() -> void:
	# whoever has fled here lives here already
	kinds.assign(Company.choices(pool, world.where).filter(func(kind: int) -> bool: return Company.at(pool, kind) != world.where or kind == pool.lodgers[world.where]))
	var here := pool.lodgers[world.where]
	if here >= 0 and not kinds.has(here):
		kinds.append(here)
	lines.clear()
	nets.clear()
	high = CARD.y
	for kind in kinds:
		lines.append(CompanyWords.would(pool, world.where, -1 if kind == here else kind))
		nets.append(CompanyWords.net(pool, world.where, -1 if kind == here else kind))
		if lines[-1].size() > 2:
			high = TALL


func _process(delta: float) -> void:
	shown = move_toward(shown, 1.0 if open() else 0.0, delta * 3.0)
	if world.hand.holding or not open():
		unfolded = false
	quiet = move_toward(quiet, 1.0 if world.clutch.here() else 0.0, delta * 3.0)
	fold = move_toward(fold, 1.0 if unfolded else 0.0, delta * 5.0)
	world.company.hollow.lit = move_toward(world.company.hollow.lit, 1.0 if over == HOLLOW else 0.0, delta * 5.0)
	visible = shown > 0.0
	if not visible:
		return
	look -= delta
	if look <= 0.0:
		look = 0.25
		told = CompanyWords.here(pool, world.where)
	var here := pool.lodgers[world.where]
	for kind in portraits.size():
		var one := portraits[kind]
		var n := kinds.find(kind) if fold > 0.0 else -1
		one.visible = kind == here or n >= 0
		if not one.visible:
			continue
		one.molts = pool.worn(kind)
		one.modulate.a = shown if kind == here else fold * shown
		var middle := Hollow.spot(size)
		var wide := 84.0
		if kind != here:
			middle = card(n).position + Vector2(43.0, high * 0.5) + Vector2(-30.0 * (1.0 - fold), 0.0)
			wide = 66.0
		one.size = Vector2(wide, wide)
		one.position = middle - one.size * 0.5
	queue_redraw()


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
	if fold < 1.0 and quiet < 1.0:
		tell(at, here, settles, shown * (1.0 - fold) * (1.0 - quiet))
	if fold > 0.0:
		for n in mini(kinds.size(), lines.size()):
			paint(n, fold * shown)


## Next to the hollow: who lives here, and what holds.
func tell(at: Vector2, here: int, settles: float, strength: float) -> void:
	var left := at.x + 66.0
	var y := at.y + 6.0 - 11.0 * told.size()
	var reach := 200.0
	for line: Array in told:
		reach = maxf(reach, 40.0 + Style.plain().get_string_size(line[0] + line[2], HORIZONTAL_ALIGNMENT_LEFT, -1, 16).x)
	draw_style_box(Style.box(Color(0.010, 0.040, 0.055, 0.55 * strength), Color.TRANSPARENT, 16), Rect2(left - 12.0, y - 21.0, reach + 14.0, (34.0 if here >= 0 else 66.0) + 21.0 * told.size()))
	if here < 0:
		Style.text(self, Style.bold(), Vector2(left, y + 10.0), "The Jellies hide here" if world.company.hollow.taken() else "An empty hollow", 17, Color(Style.IVORY, strength))
		Style.text(self, Style.plain(), Vector2(left, y + 30.0), "They fled from the Ribbons" if world.company.hollow.taken() else "Who shall live here?", 15, Color(Style.IVORY, 0.8 * strength))
		y += 54.0
	else:
		var title := "%s live here" % Beam.names(here)
		if settles > 0.0:
			title = "%s settle in: %d s" % [Beam.names(here), ceili(settles)]
		Style.text(self, Style.bold(), Vector2(left, y), title, 17, Color(Looks.HUES[here].lerp(Color.WHITE, 0.45), strength))
		y += 22.0
	for line: Array in told:
		mark(Vector2(left + 5.0, y - 5.0), line[1], strength)
		var wide := Style.text(self, Style.plain(), Vector2(left + 17.0, y), line[0], 16, Color(Style.IVORY if line[1] else BAD, strength))
		if line[2]:
			Style.text(self, Style.plain(), Vector2(left + 25.0 + wide, y), line[2], 15, Color(Style.GOLD, 0.95 * strength))
		y += 21.0


## Gold for what is good, a red cross for what goes wrong. The words say it as well.
func mark(at: Vector2, good: bool, strength: float) -> void:
	if good:
		draw_circle(at, 4.0, Color(Style.GOLD, strength), true, -1.0, true)
		return
	for way: Vector2 in [Vector2(4, 4), Vector2(4, -4)]:
		draw_line(at - way, at + way, Color(BAD, strength), 2.5, true)


func paint(n: int, strength: float) -> void:
	var kind := kinds[n]
	var home := kind == pool.lodgers[world.where]
	var box := card(n)
	box.position.x -= 30.0 * (1.0 - fold)
	var lit := 1.0 if over == n else 0.0
	var tone := Style.DIM if home else Looks.HUES[kind]
	draw_style_box(Style.box(Color(Color(0.020, 0.062, 0.084).lerp(tone, 0.08 + 0.12 * lit), 0.90 * strength), Color(tone, (0.5 + 0.5 * lit) * strength), 26, 2), box.grow(2.0 * lit))
	var middle := box.position + Vector2(43.0, box.size.y * 0.5)
	draw_circle(middle, 32.0, Color(0.01, 0.04, 0.055, 0.8 * strength), true, -1.0, true)
	draw_arc(middle, 32.0, 0.0, TAU, 40, Color(tone, (0.6 + 0.4 * lit) * strength), 2.0, true)
	if home:
		# an arrow back to where they came from
		var way := 1.0 if Pool.place_of(kind) > world.where else -1.0
		draw_line(middle - Vector2(0.0, 13.0 * way), middle + Vector2(0.0, 11.0 * way), Color(Style.IVORY, strength), 4.0, true)
		draw_polyline(PackedVector2Array([middle + Vector2(-9.0, 3.0 * way), middle + Vector2(0.0, 13.0 * way), middle + Vector2(9.0, 3.0 * way)]), Color(Style.IVORY, strength), 4.0, true)
	var left := box.position.x + 86.0
	var some: Array = lines[n]
	var step := 19.0 if some.size() > 2 else 21.0
	var y := box.position.y + (21.0 if some.size() > 2 else (24.0 if some.size() > 1 else 33.0))
	Style.text(self, Style.bold(), Vector2(left, y), ("Send the %s home" if home else "Invite the %s") % Beam.names(kind), 18, Color(tone.lerp(Color.WHITE, 0.45), strength), HORIZONTAL_ALIGNMENT_LEFT, false)
	var sum := roundi(100.0 * nets[n])
	Style.text(self, Style.bold(), Vector2(box.end.x - 20.0, y), "all light %s%d%%" % ["+" if sum > 0 else "-", absi(sum)] if sum else "no more light yet", 16,
		Color(Style.GOLD if sum > 0 else (BAD if sum < 0 else Style.DIM), strength), HORIZONTAL_ALIGNMENT_RIGHT, false)
	y += step + 1.0
	if some.is_empty():
		Style.text(self, Style.plain(), Vector2(left, y), "Nothing changes for the others" if home else "Nobody here they care for", 15, Color(Style.IVORY, 0.7 * strength), HORIZONTAL_ALIGNMENT_LEFT, false)
	for i in mini(some.size(), 3):
		var line: Array = some[i]
		mark(Vector2(left + 5.0, y - 5.0), line[1], strength)
		var wide := Style.text(self, Style.plain(), Vector2(left + 16.0, y), line[0], 16, Color(Style.IVORY if line[1] else BAD, strength), HORIZONTAL_ALIGNMENT_LEFT, false)
		if line[2]:
			var small := 15 if left + 26.0 + wide + Style.plain().get_string_size(line[2], HORIZONTAL_ALIGNMENT_LEFT, -1, 15).x < box.end.x - 10.0 else 13
			Style.text(self, Style.plain(), Vector2(left + 25.0 + wide, y), line[2], small, Color(Style.GOLD, strength), HORIZONTAL_ALIGNMENT_LEFT, false)
		y += step
