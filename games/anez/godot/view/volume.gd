class_name Volume
extends Control
## How loud the game is, from 0 to 100: a slider on the title and in the pause, and while playing a loudspeaker beside
## the health that opens out into it. M jumps between 0 and the last value. Kept in a file of its own.

const FILE := "user://volume.json"
const START := 25  # for whoever has never set it
const WIDE := 384.0
const TALL := 56.0
const GRAB := 10.0  # a finger is wider than what is drawn, above all in the small card
const REST := 0.2  # seconds: while playing the mouse has to stay on it,
const CALM := 0.8  # and must not have shot just before, or a shot down there would be lost

var hud: Hud
var sound: Sound
var file := FILE
var value := START
var last := START  # where M goes back to

var _held := false  # the button went down here: nobody else hears of it
var _slides := false  # and it moves the slider
var _box := Rect2()  # where the slider was then
var _open := 0.0  # seconds it still stays open while playing
var _rest := 0.0
var _calm := 9.0


func _init() -> void:
	set_anchors_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE


## Decibels for a value. Half as far sounds half as loud, which is 10 dB; at the low end each step stays a small one.
static func db(at: int) -> float:
	return -80.0 if at <= 0 else linear_to_db(pow(maxf(at, 10.0) * 0.01, 1.66) * minf(at, 10.0) * 0.1)


## Reads what was kept, and turns the sound to it.
func open() -> void:
	var json := JSON.new()
	var data: Variant = json.data if FileAccess.file_exists(file) and json.parse(FileAccess.get_file_as_string(file)) == OK else null
	var kept: Dictionary = data if data is Dictionary else {}
	last = int(Keep.number(kept, "last", 1, 100, START))
	turn(int(Keep.number(kept, "value", 0, 100, START)))


func save() -> void:
	var to := FileAccess.open(file, FileAccess.WRITE)
	if to:
		to.store_string(JSON.stringify({"version": 1, "value": value, "last": last}))


func turn(to: int) -> void:
	value = clampi(to, 0, 100)
	sound.level(value)


## M, and a click on the loudspeaker.
func toggle() -> void:
	turn(last if value == 0 else 0)
	_open = 1.6
	_done()


## Kept, and one short sound says how loud it is now.
func _done() -> void:
	if value > 0:
		last = value
	save()
	sound.play("build", 1.0, 1.0, 0.0)


# --- where it is ---

## The loudspeaker while playing: right of the health, below every text.
static func small(size_: Vector2) -> Rect2:
	return Rect2(300, size_.y - 74, TALL, TALL)


func wide_open() -> bool:
	return hud.screen in ["title", "pause"] or _open > 0.0


func box() -> Rect2:
	var out := Rect2(size.x - 24 - TALL, size.y - 74, TALL, TALL)
	match hud.screen:
		"title": return Rect2(558, size.y - 80, WIDE, TALL)
		"pause": return Rect2((size.x - WIDE) * 0.5, size.y * 0.5 + 130, WIDE, TALL)
		"": out = small(size)
	if not wide_open():
		return out
	return Rect2(out.position.x if hud.screen == "" else out.end.x - WIDE, out.position.y, WIDE, TALL)


static func track(of: Rect2) -> Rect2:
	return Rect2(of.position.x + 66, of.position.y + 34, WIDE - 140, 10)


# --- the mouse ---

## True when this event was for the slider, and must not also shoot, build or press a button.
func hear(event: InputEvent) -> bool:
	if event is InputEventMouseButton and event.button_index == MOUSE_BUTTON_LEFT:
		if event.pressed:
			return _press(event.position as Vector2)
		var was := _held
		_let_go()
		return was
	if event is InputEventMouseMotion and _held:
		if not event.button_mask & MOUSE_BUTTON_MASK_LEFT:  # let go outside the window
			_let_go()
		elif _slides:
			_slide(event.position as Vector2)
		return true
	return false


func _press(at: Vector2) -> bool:
	var here := box()
	if not here.grow(GRAB).has_point(at) or (hud.screen == "" and (_calm < CALM or _rest < REST)):
		_calm = 0.0
		return false
	_held = true
	if not wide_open():
		_open = 3.0
	elif at.x < here.position.x + TALL:
		toggle()
	else:
		_slides = true
		_box = here
		_slide(at)
	return true


func _slide(at: Vector2) -> void:
	var on := track(_box)
	turn(roundi((at.x - on.position.x) / on.size.x * 100.0))


func _let_go() -> void:
	if _slides:
		_open = 2.0
		_done()
	_held = false
	_slides = false


func _process(dt: float) -> void:
	_calm += dt
	if not _held and hud.screen == "" and Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT):
		_calm = 0.0
	_open -= dt
	var over := box().grow(GRAB).has_point(get_local_mouse_position())
	_rest = _rest + dt if over else 0.0
	if _slides or (over and _rest > REST and _calm > CALM):
		_open = maxf(_open, 1.0)
	queue_redraw()


# --- the picture ---

func _draw() -> void:
	if not hud or not hud.world:
		return
	var here := _box if _slides else box()
	var mouse := get_local_mouse_position()
	var over := _held or here.grow(GRAB).has_point(mouse)
	var whole := here.size.x > TALL
	draw_rect(here, Color(Hud.DARK, 0.88) if whole else Hud.INK)
	_speaker(here.position + Vector2(TALL * 0.5, TALL * 0.5), Hud.AMBER if over else Color(Hud.PAPER, 0.8 if value else 0.55))
	if not whole:
		return
	if over:
		draw_rect(here, Hud.AMBER, false, 3.0)
	var on := track(here)
	hud.write("SOUND", Vector2(on.position.x, here.position.y + 22), 18, Color(Hud.PAPER, 0.7), 0.0, true, self)
	hud.write("M: MUTE" if value else "M: SOUND ON", Vector2(on.end.x, here.position.y + 22), 18, Color(Hud.PAPER, 0.7), 1.0, true, self)
	draw_rect(on, Color(1, 1, 1, 0.16))
	var x := on.position.x + on.size.x * value * 0.01
	draw_rect(Rect2(on.position, Vector2(x - on.position.x, on.size.y)), Hud.AMBER)
	draw_rect(Rect2(x - 7, on.position.y - 9, 14, 28), Hud.PAPER if over else Hud.AMBER)
	hud.write(str(value), Vector2(here.end.x - 12, here.position.y + 43), 36, Hud.PAPER if value else Hud.RED, 1.0, true, self)
	if hud.screen == "" and over:  # the crosshair lies below
		draw_circle(mouse, 3.0, Hud.PAPER)


## Three waves at 100, none and a cross at 0.
func _speaker(at: Vector2, color: Color) -> void:
	draw_colored_polygon(PackedVector2Array([at + Vector2(-18, -6), at + Vector2(-11, -6), at + Vector2(-1, -15), at + Vector2(-1, 15), at + Vector2(-11, 6), at + Vector2(-18, 6)]), color)
	if value == 0:
		draw_line(at + Vector2(6, -6), at + Vector2(18, 6), Hud.RED, 3.5)
		draw_line(at + Vector2(6, 6), at + Vector2(18, -6), Hud.RED, 3.5)
		return
	for k in 3:
		draw_arc(at + Vector2(-2, 0), 9.0 + k * 6.0, -0.8, 0.8, 10, color if value > k * 33 else Color(color, 0.22), 3.0)
