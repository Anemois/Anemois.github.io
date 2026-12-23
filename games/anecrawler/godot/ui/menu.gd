class_name Menu
extends Control
# The title, the way to a friend, the pause and the end of a run.

signal chosen(what: String)

const NONE := ""
const TITLE := "title"
const JOIN := "join"
const WAIT := "wait"
const PAUSE := "pause"
const END := "end"

# how a run ended, by who struck last
const FELLED := {
	"husk": "A husk felled you", "shade": "A shade felled you", "warden": "A warden crushed you", "ring": "The cold took you", "cold": "The cold took you",
	"fire": "Your own fire took you", "drinker": "The Drinker felled you", "dusk": "Dusk felled you", "glare": "Glare crushed you", "bell": "The Cold Bell crushed you",
}

var page := NONE
var time := 0.0
var world: World
# whose end it is
var hero: Hero
var party: Party
# the letters typed so far
var code := ""
# why it did not work
var trouble := ""
# when the link was copied
var copied := -9.0
var best := {}
var muted := false
var record := false
var _spots := {}
# the choices in the order they are drawn, and the one that the keys are on
var _order: Array[String] = []
var _pick := 0
var _pasted: JavaScriptObject


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	_pasted = Address.on_paste(func(text: String) -> void: _type(Address.code_in(text)))


func open(next: String) -> void:
	page = next
	time = 0.0
	copied = -9.0
	# nothing is chosen yet where a key still pressed would do harm: Enter after the letters of a code would go back
	# again, and at the end of a shared run a guest would go off alone
	_pick = -1 if page == WAIT or page == END and party.guest != null else 0
	mouse_filter = Control.MOUSE_FILTER_IGNORE if page == NONE else Control.MOUSE_FILTER_STOP
	queue_redraw()


func _process(dt: float) -> void:
	time += dt
	if page != NONE:
		queue_redraw()


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouseButton and event.pressed and event.button_index == MOUSE_BUTTON_LEFT:
		for what: String in _spots:
			if _spots[what].has_point(event.position):
				chosen.emit(what)
				accept_event()
				return


# Takes a key when it means something here: arrows and Enter choose, letters make a code.
func typed(event: InputEventKey) -> bool:
	if page == NONE:
		return false
	var enter := event.physical_keycode in [KEY_ENTER, KEY_KP_ENTER]
	if page == JOIN:
		if event.physical_keycode == KEY_BACKSPACE:
			code = code.left(-1)
		elif enter and code.length() == Address.LENGTH:
			chosen.emit("enter")
		elif event.unicode > 32 and not event.ctrl_pressed and not event.meta_pressed:
			_type(Address.code_in(char(event.unicode)))
		return event.physical_keycode != KEY_ESCAPE
	# whoever dies is still pressing the keys to run and dash: at the end only arrows, Enter and the mouse choose
	if page == END and event.physical_keycode in [KEY_W, KEY_A, KEY_S, KEY_D, KEY_SPACE]:
		return true
	match event.physical_keycode:
		KEY_UP, KEY_LEFT, KEY_W, KEY_A:
			_pick = posmod(maxi(_pick, 0) - 1, maxi(1, _order.size()))
			return true
		KEY_DOWN, KEY_RIGHT, KEY_S, KEY_D:
			_pick = posmod(_pick + 1, maxi(1, _order.size()))
			return true
		KEY_ENTER, KEY_KP_ENTER, KEY_SPACE:
			if _pick >= 0 and _pick < _order.size() and (page != END or time > 0.8):
				chosen.emit(_order[_pick])
			return true
	return false


# The fourth letter goes in at once.
func _type(letters: String) -> void:
	if letters == "" or page != JOIN:
		return
	trouble = ""
	code = letters if letters.length() == Address.LENGTH else (code + letters).left(Address.LENGTH)
	if code.length() == Address.LENGTH:
		chosen.emit("enter")


func _draw() -> void:
	_spots.clear()
	_order.clear()
	match page:
		TITLE:
			_title()
		JOIN:
			_join()
		WAIT:
			_wait()
		PAUSE:
			_pause()
		END:
			_end()


func _title() -> void:
	var x := size.x * 0.5
	var fade := minf(1.0, time * 0.8)
	# dark behind the words, open below for the little figure and its flame
	var dark := Color(0.02, 0.015, 0.02, 0.92)
	draw_polygon(PackedVector2Array([Vector2.ZERO, Vector2(size.x, 0), Vector2(size.x, size.y * 0.52), Vector2(0, size.y * 0.52)]),
		PackedColorArray([dark, dark, Color(dark, 0.0), Color(dark, 0.0)]))
	var y := size.y * 0.27
	Type.write(self, "ANECRAWLER", Vector2(x + 4, y + 5), 104, Color(Art.RUST * 0.75, fade), 0.5, Type.wide)
	Type.write(self, "ANECRAWLER", Vector2(x, y), 104, Color(Art.BONE, fade), 0.5, Type.wide)
	Type.write(self, "One flame.  Three floors down.  Do not let it die.", Vector2(x, y + 52), 25, Color(Art.EMBER, fade))
	draw_polygon(PackedVector2Array([Vector2(0, size.y * 0.74), Vector2(size.x, size.y * 0.74), size, Vector2(0, size.y)]),
		PackedColorArray([Color(dark, 0.0), Color(dark, 0.0), dark, dark]))
	_choice("start", "Go down alone", 0.845, 0.5 - 350.0 / size.x)
	_choice("host", "Host for friends", 0.845)
	_choice("join", "Join a friend", 0.845, 0.5 + 350.0 / size.x)
	if trouble != "":
		Type.write(self, trouble, Vector2(x, size.y * 0.77), 24, Art.EMBER)
	_controls(0.915)
	if best.get("depth", 0) > 0:
		var line := "Best: depth %s" % Type.roman(best.depth)
		if best.get("time", 0.0) > 0.0:
			line = "Best: out again in %s" % Type.clock(best.time)
		Type.write(self, line, Vector2(x, size.y * 0.965), 20, Art.DIM)


func _controls(y: float) -> void:
	Type.write(self, "WASD move    Left click strike    Right click throw or take the flame    Space dash    E use    M sound    Esc pause",
		size * Vector2(0.5, y), 20, Art.DIM, 0.5, Type.plain)


# Four letters, big enough to read from the other end of the table.
func _join() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.015, 0.02, 0.8))
	Type.write(self, "JOIN A FRIEND", size * Vector2(0.5, 0.2), 54, Art.BONE, 0.5, Type.wide)
	Type.write(self, "Type the four letters your friend sees, or paste their link", size * Vector2(0.5, 0.29), 26, Art.DIM)
	for i in Address.LENGTH:
		var box := Rect2(size.x * 0.5 + (i - 2) * 150.0 + 10.0, size.y * 0.37, 130, 160)
		var now := i == code.length()
		draw_rect(box, Color(Art.INK, 0.95))
		draw_rect(box, Art.EMBER if now else Color(Art.BONE, 0.45), false, 4.0 if now else 2.0)
		if i < code.length():
			Type.write(self, code[i], box.get_center() + Vector2(0, 42), 116, Art.GOLD)
		elif now and fmod(time, 1.0) < 0.55:
			draw_line(box.get_center() + Vector2(-26, 50), box.get_center() + Vector2(26, 50), Art.EMBER, 5.0)
	if trouble != "":
		Type.write(self, trouble, size * Vector2(0.5, 0.69), 27, Art.EMBER)
	if code.length() == Address.LENGTH:
		_choice("enter", "Try again", 0.79)
	_choice("back", "Back", 0.88)


func _wait() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.015, 0.02, 0.8))
	var hosting := code == ""
	Type.write(self, "OPENING THE DOOR" if hosting else "LOOKING FOR  " + code, size * Vector2(0.5, 0.3), 54, Art.BONE, 0.5, Type.wide)
	Art.disc(self, size * Vector2(0.5, 0.47), 90.0, Color(1.0, 0.45, 0.1, 0.4))
	Art.fire(self, size * Vector2(0.5, 0.52), 50.0, time)
	Type.write(self, _progress(), size * Vector2(0.5, 0.66), 27, Art.EMBER)
	_choice("back", "Back", 0.82)


# The server that connects players sleeps when nobody plays.
func _progress() -> String:
	if party.waited() < 3.0:
		return "One moment"
	return "Waking the relay...  up to a minute the first time   %d s" % int(party.waited())


func _pause() -> void:
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.015, 0.02, 0.72))
	Type.write(self, "PAUSED" if not party.shared() else "THE DARK DOES NOT WAIT", size * Vector2(0.5, 0.17), 54, Art.BONE, 0.5, Type.wide)
	var line := ""
	if party.shared():
		line = "Your friends play on, and you stand there"
	if party.trying():
		line = _progress()
	elif trouble != "":
		line = trouble
	Type.write(self, line, size * Vector2(0.5, 0.235), 24, Art.EMBER)
	var list := [["resume", "Go on"]]
	if party.host != null:
		Type.write(self, "Friends join with", size * Vector2(0.5, 0.31), 24, Art.DIM)
		Type.write(self, party.code, size * Vector2(0.5, 0.4), 72, Art.GOLD, 0.5, Type.wide)
		list.append(["link", "Copied.  Send it to them" if time - copied < 2.5 else "Copy a link"])
	elif party.guest != null:
		list.append(["part", "Go on alone"])
	elif not party.trying():
		list.append(["open", "Let a friend in"])
	if party.guest == null:
		list.append(["restart", "Start over"])
	list.append(["mute", "Sound: off" if muted else "Sound: on"])
	list.append(["title", "Back to the title"])
	var from := 0.5 if party.host != null else 0.38
	for i in list.size():
		_choice(list[i][0], list[i][1], from + i * 0.08)
	_controls(0.93)


# One line to click, or to reach with the arrows.
func _choice(what: String, text: String, y: float, x := 0.5) -> void:
	var p := size * Vector2(x, y)
	var spot := Rect2(p.x - 170, p.y - 36, 340, 52)
	if spot.has_point(get_local_mouse_position()):
		_pick = _order.size()
	var over := _pick == _order.size()
	_spots[what] = spot
	_order.append(what)
	if over:
		draw_line(p + Vector2(-120, 12), p + Vector2(120, 12), Art.EMBER, 2.0)
	Type.write(self, text, p, 32, Art.GOLD if over else Art.BONE)


# The way this run took: each floor's sign, its boss under it, and where it ended.
func _road(p: Vector2, a: float, won: bool) -> void:
	for i in World.LAST_DEPTH:
		var at := p + Vector2((i - 1) * 230.0, 0)
		var been := i < world.passed.size()
		var beaten := i < world.passed.size() - 1 or won
		if i > 0:
			draw_line(at + Vector2(-196, 0), at + Vector2(-34, 0), Color(Art.EMBER if been else Art.DIM * 0.6, a * (1.0 if been else 0.5)), 3.0)
		draw_circle(at, 26.0, Color(Art.INK, a))
		draw_arc(at, 26.0, 0.0, TAU, 32, Color(Art.EMBER if beaten else (Art.RUST if been else Art.DIM * 0.6), a), 3.0)
		if not been:
			Type.write(self, "?", at + Vector2(0, 9), 26, Color(Art.DIM, a * 0.7))
			continue
		Glyphs.place(self, world.passed[i], at, 14.0, Color(Art.BONE, a))
		Type.write(self, Place.NAMES[world.passed[i]], at + Vector2(0, 50), 18, Color(Art.BONE if beaten else Art.EMBER, a))
		if beaten:
			Glyphs.boss(self, world.bosses_of[i], at + Vector2(30, -20), 9.0, Color(Art.GOLD, a))


func _end() -> void:
	var a := minf(1.0, time * 0.7)
	draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.015, 0.02, 0.86 * a))
	var won := world.over == "won"
	var middle := size * Vector2(0.5, 0.0)
	if won:
		Art.disc(self, size * Vector2(0.5, 0.17), 190.0, Color(1.0, 0.45, 0.1, 0.5 * a))
		Art.fire(self, size * Vector2(0.5, 0.215), 84.0, time)
	else:
		# a spent bowl and its last smoke
		var p := size * Vector2(0.5, 0.2)
		for i in 7:
			var rise := fmod(time * 0.25 + i / 7.0, 1.0)
			Art.disc(self, p + Vector2(sin(rise * 7.0 + i) * 12.0, -rise * 90.0), 10.0 + 22.0 * rise, Color(0.6, 0.58, 0.55, 0.28 * (1.0 - rise) * a))
		draw_colored_polygon(PackedVector2Array([p + Vector2(-34, 0), p + Vector2(34, 0), p + Vector2(21, 24), p + Vector2(-21, 24)]), Color(0.13, 0.1, 0.09, a))
		draw_line(p + Vector2(-34, 0), p + Vector2(34, 0), Color(Art.BONE, a * 0.7), 3.0)
		Art.disc(self, p, 13.0, Color(1.0, 0.3, 0.08, (0.4 + 0.3 * sin(time * 2.0)) * a))
	Type.write(self, "THE FLAME LIVES" if won else "THE DARK KEEPS YOU", middle + Vector2(0, size.y * 0.37), 62, Color(Art.BONE, a), 0.5, Type.wide)
	Type.write(self, "You carried it through all three floors." if won else "%s %s, %s" % [FELLED.get(hero.fell_to, "You fell"), Place.IN[world.place], "and the flame was too weak to lift you." if world.is_lit(hero.pos) else "out of the light's reach."],
		middle + Vector2(0, size.y * 0.435), 24, Color(Art.EMBER, a))
	_road(middle + Vector2(0, size.y * 0.505), a, won)
	var facts := [["TIME", Type.clock(world.time)], ["SLAIN", str(world.kills)]]
	if float(best.get("time", 0.0)) > 0.0:
		facts.append(["BEST TIME", Type.clock(best.time)])
	elif int(best.get("depth", 0)) > 0:
		facts.append(["DEEPEST", Type.roman(best.depth)])
	for i in facts.size():
		var p := middle + Vector2((i - (facts.size() - 1) * 0.5) * 190.0, size.y * 0.662)
		Type.write(self, facts[i][1], p, 38, Color(Art.GOLD, a))
		Type.write(self, facts[i][0], p + Vector2(0, 26), 18, Color(Art.DIM, a))
	var relics := hero.relics
	for i in relics.size():
		Glyphs.relic(self, relics[i], middle + Vector2((i - (relics.size() - 1) * 0.5) * 52.0, size.y * 0.74), 15.0, Color(Art.BONE, a))
	if record:
		Type.write(self, "Your best yet", middle + Vector2(0, size.y * 0.79), 22, Color(Art.EMBER, a))
	if time < 0.6:
		return
	if party.guest != null:
		Type.write(self, "Your friend can take you down again", middle + Vector2(0, size.y * 0.82), 26, Color(Art.EMBER, 0.75 + 0.25 * sin(time * 3.0)))
		_choice("restart", "Go down again alone", 0.9)
	else:
		_choice("restart", "Go down again" if not party.shared() else "Go down again, together", 0.85)
		_choice("title", "Back to the title", 0.93)
