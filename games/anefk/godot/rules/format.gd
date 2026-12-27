class_name Format
## Numbers, times and depths as short text.

const NAMES: Array[String] = ["", "K", "M", "B", "T"]


static func number(value: float) -> String:
	if not is_finite(value):
		return "endless"
	if value < 0.0:
		return "-" + number(-value)
	if value < 1000.0:
		var tenths := roundf(value * 10.0) / 10.0
		if value < 10.0 and absf(tenths - roundf(tenths)) > 0.04:
			return "%.1f" % tenths
		if value < 10.0:
			return str(int(roundf(tenths)))
		return str(int(value + 0.0001))
	var tier := int(floorf(log(value) / log(1000.0) + 1e-9))
	var short := value / pow(1000.0, tier)
	# rounded down, so a price never looks affordable a moment too early
	var digits := 2 if short < 10.0 else (1 if short < 100.0 else 0)
	var step := pow(10.0, digits)
	return ("%." + str(digits) + "f") % (floorf(short * step + 1e-6) / step) + suffix(tier)


## K, M, B, T, then aa, ab ... az, ba ...
static func suffix(tier: int) -> String:
	if tier < NAMES.size():
		return NAMES[tier]
	var n := tier - NAMES.size()
	@warning_ignore("integer_division")
	return String.chr(97 + (n / 26) % 26) + String.chr(97 + n % 26)


static func duration(seconds: float) -> String:
	var s := int(seconds)
	@warning_ignore_start("integer_division")
	if s < 60:
		return "%d s" % s
	if s < 3600:
		return "%d min" % (s / 60)
	if s < 86400:
		return "%d h %d min" % [s / 3600, s / 60 % 60]
	return "%d d %d h" % [s / 86400, s / 3600 % 24]
	@warning_ignore_restore("integer_division")


## A time to wait, in one short piece: "40 s", "4 min", "2.5 h".
static func wait(seconds: float) -> String:
	if seconds < 60.0:
		return "%d s" % maxi(1, ceili(seconds))
	if seconds < 5400.0:
		return "%d min" % maxi(1, roundi(seconds / 60.0))
	if seconds < 172800.0:
		var hours := seconds / 3600.0
		return ("%.1f h" if hours < 9.95 and absf(hours - roundf(hours)) > 0.05 else "%.0f h") % hours
	return "%.0f days" % (seconds / 86400.0) if seconds < 8.64e7 else "ages"


static func depth(metres: float) -> String:
	if metres < 1.0:
		return "%d cm" % int(roundf(metres * 100.0))
	return ("%.1f m" if metres < 9.95 and absf(metres - roundf(metres)) > 0.04 else "%.0f m") % metres
