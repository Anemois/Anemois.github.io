class_name Menu
extends Control
# The title, the pause and the end of a run.

signal chosen(what: String)

const NONE := ""
const TITLE := "title"
const PAUSE := "pause"
const END := "end"

var page := NONE
var time := 0.0
var world: World
var best := {}
var muted := false
var record := false
var _spots := {}


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)


func open(next: String) -> void:
	page = next
	time = 0.0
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
		if page == TITLE:
			chosen.emit("start")


func _draw() -> void:
	_spots.clear()
	match page:
		TITLE:
			_title()
		PAUSE:
			draw_rect(Rect2(Vector2.ZERO, size), Color(0.02, 0.015, 0.02, 0.72))
			Type.write(self, "PAUSED", size * Vector2(0.5, 0.3), 54, Art.BONE, 0.5, Type.wide)
			_choice("resume", "Go on", 0.45)
			_choice("restart", "Start over", 0.54)
			_choice("mute", "Sound: off" if muted else "Sound: on", 0.63)
			_controls(0.84)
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
	var pulse := 0.82 + 0.18 * sin(time * 3.0)
	Type.write(self, "Click to go down", Vector2(x, size.y * 0.845), 32, Color(Art.GOLD, pulse * fade))
	_controls(0.915)
	if best.get("depth", 0) > 0:
		var line := "Best: depth %s" % Type.roman(best.depth)
		if best.get("time", 0.0) > 0.0:
			line = "Best: out again in %s" % Type.clock(best.time)
		Type.write(self, line, Vector2(x, size.y * 0.965), 20, Art.DIM)


func _controls(y: float) -> void:
	Type.write(self, "WASD move    Left click strike    Right click throw or take the flame    Space dash    E use    M sound    Esc pause",
		size * Vector2(0.5, y), 20, Art.DIM, 0.5, Type.plain)


func _choice(what: String, text: String, y: float) -> void:
	var p := size * Vector2(0.5, y)
	var spot := Rect2(p.x - 170, p.y - 36, 340, 52)
	var over := spot.has_point(get_local_mouse_position())
	_spots[what] = spot
	if over:
		draw_line(p + Vector2(-120, 12), p + Vector2(120, 12), Art.EMBER, 2.0)
	Type.write(self, text, p, 32, Art.GOLD if over else Art.BONE)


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
	Type.write(self, "You carried it through all three floors." if won else "You fell on floor %s, %s" % [Type.roman(world.depth), "and the flame was too weak to lift you." if world.is_lit(world.heroes[0].pos) else "out of the light's reach."],
		middle + Vector2(0, size.y * 0.435), 24, Color(Art.EMBER, a))
	var facts := [["DEPTH", Type.roman(world.depth)], ["TIME", Type.clock(world.time)], ["SLAIN", str(world.kills)]]
	for i in 3:
		var p := middle + Vector2((i - 1) * 190.0, size.y * 0.56)
		Type.write(self, facts[i][1], p, 44, Color(Art.GOLD, a))
		Type.write(self, facts[i][0], p + Vector2(0, 30), 20, Color(Art.DIM, a))
	var relics := world.heroes[0].relics
	for i in relics.size():
		Glyphs.relic(self, relics[i], middle + Vector2((i - (relics.size() - 1) * 0.5) * 52.0, size.y * 0.68), 15.0, Color(Art.BONE, a))
	if record:
		Type.write(self, "Your best yet", middle + Vector2(0, size.y * 0.755), 24, Color(Art.EMBER, a))
	if time > 0.6:
		_choice("restart", "Go down again", 0.87)
