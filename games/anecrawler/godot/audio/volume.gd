class_name Volume
extends RefCounted
# How loud the whole game is: 0 to 100, remembered in the save. Everything goes through the master bus.

const FIRST := 25
const STEP := 5


# An older save only knows whether the sound was off.
static func from_save(data: Dictionary) -> int:
	if data.has("volume"):
		return clampi(int(data.volume), 0, 100)
	return 0 if data.get("muted", false) else FIRST


# The ear hears steps, not amounts: so half way is a quarter of the loudness.
static func gain(volume: int) -> float:
	return pow(clampi(volume, 0, 100) * 0.01, 2.0)


# Only volume and mute work on a bus in the browser, a limiter does nothing there.
static func apply(volume: int) -> void:
	AudioServer.set_bus_volume_db(0, linear_to_db(maxf(0.0001, gain(volume))))
	AudioServer.set_bus_mute(0, volume <= 0)
