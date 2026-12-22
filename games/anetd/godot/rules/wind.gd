class_name Wind
extends RefCounted
## The wind of each wave: a vector pointing where it blows TO, 0 (calm) to 1 (gale) long.
## It only depends on the wave number, so a wave that restarts has the same wind.

const FROM_NAMES: Array[String] = [
	"Westerly", "Northwesterly", "Northerly", "Northeasterly", "Easterly", "Southeasterly", "Southerly", "Southwesterly",
]


static func vector(wave: int) -> Vector2:
	if wave <= 2:
		return Vector2.ZERO
	return Vector2.from_angle(_compass(wave) * TAU / 8.0) * strength(wave)


static func strength(wave: int) -> float:
	if wave <= 2:
		return 0.0
	if wave <= 5:
		return 0.35 + 0.05 * (wave - 3)
	# gales only come later
	return minf(0.45 + 0.55 * _random(wave, 2), 0.2 + 0.07 * wave)


## "Easterly, fresh"
static func title(wind: Vector2) -> String:
	var force := wind.length()
	if force < 0.05:
		return "Calm air"
	var word := "light"
	if force > 0.8:
		word = "gale"
	elif force > 0.62:
		word = "strong"
	elif force > 0.42:
		word = "fresh"
	return "%s, %s" % [FROM_NAMES[posmod(roundi(wind.angle() * 8.0 / TAU), 8)], word]


## Which of 8 directions: always at least a quarter turn from the wave before,
## so a layout never gets the same wind twice in a row.
static func _compass(wave: int) -> int:
	var at := 2
	for i in range(3, wave + 1):
		at = (at + 2 + int(_random(i, 1) * 5.0)) % 8
	return at


static func _random(wave: int, salt: int) -> float:
	return fposmod(sin(wave * 127.1 + salt * 311.7) * 43758.5453, 1.0)
