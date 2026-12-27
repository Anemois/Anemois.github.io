class_name Volume
extends Control
## How loud the pool is: a speaker in the corner that opens into a small channel, filled with light up to a mote one can
## drag. The speaker itself is silence and back.

## somebody let go: worth saving at once
signal settled
signal turned

const HIGH := 44.0
const LONG := 164.0
## where the channel starts and ends, from the left edge and from the speaker
const BANK := 22.0
const NOTCH := 4.0

var sounds: Sounds
## the top right corner of it
var corner := Vector2.ZERO
var hover := false
var dragging := false
## touched, not pointed at: a finger that is gone still counts as hover
var finger := false
## seconds it stays open without a pointer over it
var linger := 0.0
## 0 closed to 1 open
var open := 0.0
var warmth := 0.0
## seconds the number is still to be read; while it is, everything counts as one move
var telling := 0.0
## what the number was before this move
var from := 0.0
## 0 to 1: how much the channel sways
var sway := 0.0
var time := 0.0
var next_taste := 0.0
var tasted := 0.0


func _init(with: Sounds) -> void:
	sounds = with
	size = Vector2(HIGH, HIGH)
	mouse_default_cursor_shape = CURSOR_POINTING_HAND
	mouse_entered.connect(func() -> void: hover = true)
	mouse_exited.connect(func() -> void: hover = false)


## Easier to stay on once it is open.
func _has_point(point: Vector2) -> bool:
	return Rect2(Vector2.ZERO, size).grow(8.0 * open).has_point(point)


func _gui_input(event: InputEvent) -> void:
	if event is InputEventMouse:
		finger = event.device == InputEvent.DEVICE_ID_EMULATION
	if event is InputEventMouseButton:
		var button := event as InputEventMouseButton
		if button.button_index == MOUSE_BUTTON_LEFT:
			if button.pressed:
				press(button)
			elif dragging:
				let_go()
		elif button.pressed and button.button_index in [MOUSE_BUTTON_WHEEL_UP, MOUSE_BUTTON_WHEEL_DOWN]:
			linger = 1.0
			turn(roundf(sounds.master) + (NOTCH if button.button_index == MOUSE_BUTTON_WHEEL_UP else -NOTCH))
		accept_event()
	elif event is InputEventMouseMotion and dragging:
		turn(value_at(event.position.x))
		accept_event()


func press(event: InputEventMouseButton) -> void:
	sounds.wake()
	if finger:
		linger = 3.0
		if open < 0.5:
			# the first tap only opens it
			return
	if event.position.x > size.x - HIGH:
		if open < 0.9:
			# somebody who clicks before it has opened wants to see it, not silence
			linger = 1.5
			return
		hush()
	elif open > 0.5:
		dragging = true
		telling = 0.0
		turn(value_at(event.position.x))


func let_go() -> void:
	dragging = false
	linger = 3.0 if finger else 1.2
	taste()
	settled.emit()


## The speaker: silence, or what was there before it.
func hush() -> void:
	if sounds.master > 0.0:
		sounds.before = sounds.master
		sounds.master = 0.0
	else:
		sounds.master = sounds.before
		taste()
	sway = 1.0
	telling = 1.2
	settled.emit()


func turn(to: float) -> void:
	if telling <= 0.0:
		from = sounds.master
	telling = 1.2
	to = clampf(roundf(to), 0.0, 100.0)
	if to == sounds.master:
		return
	sway = minf(sway + absf(to - sounds.master) * 0.06, 1.0)
	sounds.master = to
	if to == 0.0 and from > 0.0:
		# silence comes back to what was before the whole move, not to its last step
		sounds.before = from
	if next_taste <= 0.0 and absf(to - tasted) >= 2.0:
		taste()
	turned.emit()


func taste() -> void:
	next_taste = 0.17
	tasted = sounds.master
	sounds.taste()


func channel() -> Vector2:
	return Vector2(BANK, size.x - HIGH - 8.0)


func value_at(x: float) -> float:
	var ends := channel()
	return 100.0 * inverse_lerp(ends.x, ends.y, x)


func _process(delta: float) -> void:
	time += delta
	next_taste -= delta
	telling = 1.2 if dragging else maxf(0.0, telling - delta)
	linger -= delta
	sway = move_toward(sway, 0.0, delta * 1.1)
	var held := Input.is_mouse_button_pressed(MOUSE_BUTTON_LEFT)
	if dragging and not held:
		# let go outside the window
		let_go()
	# a hand that gathers light only passes by
	var over := hover and not finger and (open > 0.0 or not held)
	var wanted := dragging or linger > 0.0 or over
	if over:
		linger = maxf(linger, 0.35)
	open = move_toward(open, 1.0 if wanted else 0.0, delta * (6.0 if wanted else 3.5))
	warmth = move_toward(warmth, 1.0 if wanted else 0.0, delta * 7.0)
	size = Vector2(HIGH + LONG * smoothstep(0.0, 1.0, open), HIGH)
	position = corner - Vector2(size.x, 0.0)
	queue_redraw()


func _draw() -> void:
	draw_style_box(Style.box(Color(Style.PANEL, 0.45 + warmth * 0.4), Color(Style.IVORY, 0.14 + warmth * 0.2), 22), Rect2(Vector2.ZERO, size))
	speaker(Vector2(size.x - HIGH, 0.0))
	if open > 0.35:
		water(smoothstep(0.35, 1.0, open))


func speaker(at: Vector2) -> void:
	var ink := Color(Style.IVORY, 0.6 + warmth * 0.4)
	draw_colored_polygon(PackedVector2Array([at + Vector2(12, 18), at + Vector2(17, 18), at + Vector2(23, 12), at + Vector2(23, 32), at + Vector2(17, 26), at + Vector2(12, 26)]), ink)
	if sounds.master <= 0.0:
		draw_line(at + Vector2(27, 18), at + Vector2(34, 26), ink, 2.0, true)
		draw_line(at + Vector2(34, 18), at + Vector2(27, 26), ink, 2.0, true)
		return
	# the second ring comes with the loudness
	draw_arc(at + Vector2(23, 22), 6.0, -0.9, 0.9, 10, ink, 2.0, true)
	draw_arc(at + Vector2(23, 22), 11.0, -0.9, 0.9, 14, Color(ink, ink.a * clampf(sounds.master / 50.0, 0.25, 1.0)), 2.0, true)


## A channel of dark water with light in it as far as the mote.
func water(seen: float) -> void:
	var ends := channel()
	var share := sounds.master / 100.0
	var mote := Vector2(lerpf(ends.x, ends.y, share), HIGH * 0.5)
	draw_style_box(Style.box(Color(Style.INK, 0.8 * seen), Color(Style.IVORY, 0.16 * seen), 7), Rect2(ends.x - 7.0, mote.y - 7.0, ends.y - ends.x + 14.0, 14.0))
	# half of the loudest: something to find by eye
	draw_circle(Vector2(lerpf(ends.x, ends.y, 0.5), mote.y), 1.5, Color(Style.IVORY, 0.35 * seen), true, -1.0, true)
	if share > 0.0:
		var light := PackedVector2Array()
		var under := PackedVector2Array()
		var steps := maxi(2, int((mote.x - ends.x) / 4.0))
		for i in range(-3, steps + 1):
			# round where it begins
			var x: float = lerpf(ends.x, mote.x, float(i) / steps) if i >= 0 else ends.x + [-1.6, -3.2, -4.2][-i - 1]
			var deep: float = 4.4 * sqrt(1.0 - pow(minf(x - ends.x, 0.0) / 4.4, 2.0))
			var swell := (0.5 + 1.9 * sway) * sin(x * 0.17 - time * 3.4) + 0.35 * sin(x * 0.31 + time * 2.1)
			light.append(Vector2(x, mote.y - deep + clampf(swell, -2.4, 2.4) * deep / 4.4))
			under.append(Vector2(x, mote.y + deep))
		var crest := light.duplicate()
		under.reverse()
		light.append_array(under)
		var hues := PackedColorArray()
		for point in light:
			var t := clampf((point.x - ends.x) / (ends.y - ends.x), 0.0, 1.0)
			hues.append(Color(Color("2f8f93").lerp(Style.GOLD, t * 0.85 + 0.1), (0.55 + 0.35 * t) * seen))
		draw_polygon(light, hues)
		draw_polyline(crest, Color(Style.IVORY, 0.55 * seen), 1.2, true)
	var wide := 6.0 + 1.4 * float(dragging) + 0.8 * sway
	var bright := 0.25 + 0.75 * minf(share * 2.0, 1.0)
	draw_texture_rect(Textures.glow, Rect2(mote - Vector2.ONE * wide * 3.4, Vector2.ONE * wide * 6.8), false, Color(Style.GOLD, bright * 0.55 * seen))
	draw_circle(mote, wide, Color(Style.DIM.lerp(Style.IVORY, bright), seen), true, -1.0, true)
	var told := minf(telling * 2.5, 1.0) * seen
	if told > 0.0:
		Style.text(self, Style.bold(), Vector2(mote.x, HIGH + 20.0), "%d" % roundi(sounds.master), 18, Color(Style.IVORY, told), HORIZONTAL_ALIGNMENT_CENTER)
