extends RefCounted
## Tests of the volume: what is saved, what older saves get, and that everything goes through it.
## Called by run.gd; `-- only volume` runs just these.

const Volume := preload("res://ui/volume.gd")

## Set by run.gd: its own expect, and the root of the scene.
var expect: Callable
var root: Window


func all() -> void:
	saved()
	on_the_bus()
	by_hand()


func saved() -> void:
	expect.call(Sound.saved_volume({}) == 25, "without a saved volume it is 25")
	expect.call(Sound.saved_volume({"sound": true}) == 25, "an old save with sound starts at 25")
	expect.call(Sound.saved_volume({"sound": false}) == 0, "an old save without sound stays silent")
	expect.call(Sound.saved_volume({"volume": "loud"}) == 25 and Sound.saved_volume({"volume": 900.0}) == 100, "nonsense does no harm")
	var battle := Battle.new()
	battle.enter_wave(1)
	for volume: int in [0, 1, 60, 100]:
		var settings := Save.unpack(Save.pack(battle, {"volume": volume}), Battle.new())
		expect.call(Sound.saved_volume(settings) == volume, "volume %d is still there after a reload" % volume)


func on_the_bus() -> void:
	var sound := Sound.new()
	root.add_child(sound)
	expect.call(absf(AudioServer.get_bus_volume_db(0) + 20.0) < 0.1 and not AudioServer.is_bus_mute(0), "25 is 20 dB down")
	sound.choose(60, true)
	sound.choose(3, false)
	sound.choose(0, true)
	expect.call(AudioServer.is_bus_mute(0), "0 is silent")
	sound.toggle()
	expect.call(sound.volume == 60 and not AudioServer.is_bus_mute(0), "the speaker brings back 60, not what the drag passed")
	sound.toggle()
	expect.call(sound.volume == 0 and AudioServer.is_bus_mute(0), "and mutes again")
	sound.volume = 100
	expect.call(is_zero_approx(AudioServer.get_bus_volume_db(0)), "100 is as loud as it was made")
	for voice in sound.find_children("*", "AudioStreamPlayer", true, false):
		expect.call(voice.bus == &"Master", "every voice goes through it")
	for name: String in Sound.TRIM:
		expect.call(name in sound._todo, "there is a sound called %s" % name)
	sound.free()


func by_hand() -> void:
	var slider := Volume.new()
	root.add_child(slider)
	slider.size = Vector2(136, 44)
	slider.show_value(25)
	var heard := []
	slider.changed.connect(func(value: int, done: bool) -> void: heard.append([value, done]))
	slider.muted.connect(func() -> void: heard.append("mute"))
	_button(slider, 85, true)
	_move(slider, 500)
	_move(slider, -300)
	_button(slider, -300, false)
	expect.call(heard == [[50, false], [100, false], [0, false], [0, true]], "a drag is heard at once and kept at its end: %s" % [heard])
	heard.clear()
	_button(slider, -3, true)
	_button(slider, -2, false)
	expect.call(heard == ["mute"], "the speaker mutes")
	_button(slider, 20, true, MOUSE_BUTTON_WHEEL_UP)
	expect.call(slider.value == 5, "the wheel nudges by 5")
	expect.call(slider.focus_mode == Control.FOCUS_NONE and slider.mouse_filter == Control.MOUSE_FILTER_STOP, "it takes clicks, but no keys")
	slider.free()


func _button(slider: Volume, x: float, down: bool, which := MOUSE_BUTTON_LEFT) -> void:
	var event := InputEventMouseButton.new()
	event.button_index = which
	event.pressed = down
	event.position = Vector2(x, 20)
	slider._gui_input(event)


func _move(slider: Volume, x: float) -> void:
	var event := InputEventMouseMotion.new()
	event.position = Vector2(x, 20)
	slider._gui_input(event)
