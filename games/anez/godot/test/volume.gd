extends RefCounted
## The slider: what somebody new hears, that 0 is silent, that it is remembered, that a drag presses nothing else, and
## that no sound gets past it. Run by run.gd.

const FILE := "user://volume_test.json"

var expect: Callable


static func all(expect_: Callable) -> void:
	var t: RefCounted = load("res://test/volume.gd").new()
	t.expect = expect_
	t._kept()
	t._steps()
	t._drag()
	t._bus()
	t._mix()
	t._street()


func _slider(screen: String) -> Volume:
	var v := Volume.new()
	v.set_anchors_preset(Control.PRESET_TOP_LEFT)
	v.size = Vector2(1280, 720)
	v.file = FILE
	v.sound = Sound.new()
	v.hud = Hud.new()
	v.hud.screen = screen
	return v


func _gone(v: Volume) -> void:
	v.sound.free()
	v.hud.free()
	v.free()


func _kept() -> void:
	DirAccess.remove_absolute(FILE)
	var v := _slider("title")
	v.open()
	expect.call(v.value == 25 and absf(AudioServer.get_bus_volume_db(0) - Volume.db(25)) < 0.1, "the sound starts at 25")
	v.turn(60)
	v._done()
	v.toggle()
	expect.call(v.value == 0 and AudioServer.is_bus_mute(0) and v.sound.muted, "0 is silent")
	_gone(v)
	v = _slider("title")
	v.open()
	expect.call(v.value == 0 and AudioServer.is_bus_mute(0), "and it still is after a reload")
	v.toggle()
	expect.call(v.value == 60 and not AudioServer.is_bus_mute(0), "M goes back to the last value")
	for bad: String in ["", "[]", "{\"value\": \"loud\"}", "{\"value\": 1e99, \"last\": -4}"]:
		var f := FileAccess.open(FILE, FileAccess.WRITE)
		f.store_string(bad)
		f.close()
		v.open()
		expect.call(v.value in [25, 100] and v.last >= 1, "a broken file does no harm: '%s'" % bad)
	_gone(v)
	DirAccess.remove_absolute(FILE)


## 50 sounds half as loud as 100, which is 10 dB, and no step at the low end is a jump.
func _steps() -> void:
	expect.call(absf(Volume.db(100)) < 0.01 and absf(Volume.db(50) + 10.0) < 0.2 and absf(Volume.db(25) + 20.0) < 0.2, "half as far is half as loud")
	var fine := true
	for at in range(3, 101):
		var up := Volume.db(at) - Volume.db(at - 1)
		fine = fine and up > 0.0 and up < 4.0
	expect.call(fine, "each step up is a little louder")


## The events of a hand on it: only what begins on it moves it, and then nobody else hears of it.
func _drag() -> void:
	var v := _slider("title")
	v.open()
	var on := Volume.track(v.box())
	var mid := on.position + Vector2(on.size.x * 0.4, 5)
	expect.call(not v.hear(_button(Vector2(260, 570), true)) and v.value == 25, "a click elsewhere is not for the slider")
	v.hear(_button(Vector2(260, 570), false))
	expect.call(v.hear(_button(mid, true)) and v.value == 40, "a press on it moves it at once")
	expect.call(v.hear(_moved(Vector2(260, 570), true)) and v.value == 0 and AudioServer.is_bus_mute(0), "dragged past its end, over a button, it is 0")
	expect.call(v.hear(_moved(mid + Vector2(on.size.x * 0.3, -200), true)) and v.value == 70 and not AudioServer.is_bus_mute(0), "and comes back")
	expect.call(v.hear(_button(Vector2(260, 570), false)), "letting go over a button does not press it")
	expect.call(not v.hear(_moved(mid, false)) and v.value == 70, "after that the mouse is free")
	v.hud.screen = ""
	expect.call(not v.hear(_button(v.box().get_center(), true)) and v.value == 70, "a shot down there is a shot")
	v._rest = 1.0
	v._calm = 5.0
	expect.call(v.hear(_button(v.box().get_center(), true)) and v.wide_open(), "a mouse that rests on it opens it while playing")
	_gone(v)
	DirAccess.remove_absolute(FILE)


func _button(at: Vector2, pressed: bool) -> InputEventMouseButton:
	var e := InputEventMouseButton.new()
	e.button_index = MOUSE_BUTTON_LEFT
	e.position = at
	e.pressed = pressed
	return e


func _moved(at: Vector2, held: bool) -> InputEventMouseMotion:
	var e := InputEventMouseMotion.new()
	e.position = at
	e.button_mask = MOUSE_BUTTON_MASK_LEFT if held else 0
	return e


## Every player there is, loops too, plays on the bus the slider turns, and every sound has its level.
func _bus() -> void:
	var s := Sound.new()
	while not s.prepare():
		pass
	var players := s.find_children("*", "AudioStreamPlayer", true, false)
	expect.call(players.size() >= 20 + Synth.LOOPS.size() and players.all(func(p: AudioStreamPlayer) -> bool: return p.bus == &"Master") and AudioServer.bus_count == 1, "all %d players are on the one bus" % players.size())
	var named := true
	for what: String in Synth.LONG:
		named = named and Sound.MIX.has(what) and s._made.has(what)
	expect.call(named, "every sound has a level")
	s.free()


## Everything there is in one moment stays below the ceiling, and a crowd is not a choir.
func _mix() -> void:
	var s := Sound.new()
	while not s.prepare():
		pass
	s.level(100)
	for l in Synth.LOOPS:
		s.loop(l, {"horde": 0.75, "fire": 0.8, "fuse": 0.8}.get(l, 0.3) as float)
	for what: String in Synth.LONG:
		if not what in Synth.LOOPS:
			s.play(what, 1.0, 1.0, 0.0)
	expect.call(s._full(Sound._now()) < 1.1, "everything at once is not a roar (%.2f)" % s._full(Sound._now()))
	for k in 9:
		s.play("groan%d" % (k % 3), 1.0, 1.0, 0.0)
	var groans := 0
	for i in s._what.size():
		groans += int(s._what[i].begins_with("groan"))
	expect.call(groans <= 3, "never more than three groans at once")
	s.free()


## What happens in the street is heard while it does: a fire running along petrol, water, and the current in it.
func _street() -> void:
	var s := Sound.new()
	while not s.prepare():
		pass
	var ground := Ground.new()
	var ear := Vector2(30, 25)
	var here := Block.cell_of(ear)
	s.street(0.11, ground, ear, 1.0)
	expect.call(s._street.values().max() == 0.0, "an empty street is quiet")
	ground.fire[here] = 9.0
	s.street(0.11, ground, ear, 1.0)
	expect.call(s._street.fire > 0.0 and s._street.fuse > 0.3, "a fire that spreads hisses")
	var one: float = s._street.fire
	for k in 12:
		ground.fire[here + k] = 9.0
	s.street(0.11, ground, ear, 1.0)
	s.street(0.11, ground, ear, 1.0)
	expect.call(s._street.fire > one * 3.0 and s._street.fuse == 0.0, "more of it is louder, and one that stands doesn't hiss")
	ground.fire.fill(0.0)
	ground.open.append(0)
	ground.live[here] = 1
	s.street(0.11, ground, ear, 1.0)
	expect.call(s._street.fire == 0.0 and s._street.water > 0.0 and s._street.live > 0.3, "water runs, and hums when there is current in it")
	s.free()
