class_name LoudTest
extends RefCounted
# The volume: what is remembered, and how loud a real floor gets.

const RATE := 22050

var _check: Callable


# Writes down what would be played, and when.
class Ear extends Sounds:
	var time := 0.0
	var heard: Array[Array] = []

	func now() -> int:
		return int(time * 1000.0)

	func play(name: String, db := 0.0, pitch := 1.0) -> void:
		if db < -34.0:
			return
		var less := room_for(name)
		if less > -INF:
			heard.append([time, name, db + _level[name] + less, pitch])


func _init(check: Callable) -> void:
	_check = check


func all(tell := false) -> void:
	_check.call(Save.complete(null).volume == 25, "a new player starts at 25")
	_check.call(Save.complete({"v": 1, "muted": true}).volume == 0, "who had it off keeps it off")
	_check.call(Save.complete({"v": 1, "muted": false}).volume == 25, "an older save starts at 25")
	_check.call(Save.complete({"muted": true, "volume": 60.0}).volume == 60, "the saved volume counts")
	Volume.apply(0)
	_check.call(AudioServer.is_bus_mute(0), "0 is silent")
	Volume.apply(25)
	_check.call(not AudioServer.is_bus_mute(0) and AudioServer.get_bus_volume_db(0) < -20.0, "25 is quiet, not silent")
	var ear := Ear.new()
	var highest := -99.0
	for name: String in Sounds.RECIPES:
		ear.ready_one(name)
		var one := Synth.loudness(ear._made[name])
		highest = maxf(highest, one.x + ear._level[name])
		if tell:
			print("%-10s raw %6.1f peak %6.1f   level %6.1f -> %6.1f peak %6.1f" % [name, one.x, one.y, ear._level[name], one.x + ear._level[name], one.y + ear._level[name]])
		_check.call(one.x + ear._level[name] <= Sounds.LOUD + 0.1 and one.y + ear._level[name] <= Sounds.PEAK + 0.1, name + " jumps out of the rest")
	for event: String in Sounds.FOR:
		_check.call(Sounds.FOR[event][1] <= 3 and Sounds.RECIPES.has(Sounds.FOR[event][0]), event + " is louder than a burst")
	var at_25 := linear_to_db(Volume.gain(25))
	for floor_no in ([1, 2, 3] if tell else [1]):
		var peak := _floor(ear, floor_no, 40 + floor_no)
		if tell:
			print("floor %d: %d sounds, peak at 100 %.1f dB, at 25 %.1f dB" % [floor_no, ear.heard.size(), peak, peak + at_25])
		_check.call(peak + at_25 < -18.0, "floor %d peaks at %.1f dB" % [floor_no, peak + at_25])
		_check.call(peak < 1.5, "floor %d is too loud at 100: %.1f dB" % [floor_no, peak])
	ear.free()
	Volume.apply(Volume.FIRST)


# A bot plays a floor, and everything it hears is laid over each other as the mixer does it.
func _floor(ear: Ear, depth: int, run_seed: int) -> float:
	ear.heard.clear()
	ear._began.clear()
	ear._crowd_at = 0
	var world := World.new(run_seed, 1, depth)
	world.god = true
	var bot := Bot.new(world.heroes[0])
	while world.depth == depth and world.over == "" and world.time < 420.0:
		var pads: Array[Pad] = [bot.think(world)]
		world.step(pads)
		ear.time = world.time
		for e in world.events:
			ear.hear(e, world.heroes[0].pos)
		world.events.clear()
	var mix := PackedFloat32Array()
	mix.resize(int((world.time + 4.0) * RATE))
	for one: Array in ear.heard:
		var data: PackedByteArray = ear._made[one[1]].data
		var from := int(one[0] * RATE)
		var gain := db_to_linear(one[2]) / 32768.0
		for i in int(data.size() / 2 / one[3]):
			if from + i < mix.size():
				mix[from + i] += data.decode_s16(int(i * one[3]) * 2) * gain
	# the fire in the hand and the hum of the place, at their loudest
	var peak := 0.0
	for v in mix:
		peak = maxf(peak, absf(v))
	return linear_to_db(peak + db_to_linear(-14.0) * 0.6 + db_to_linear(-17.0) * 0.6)
