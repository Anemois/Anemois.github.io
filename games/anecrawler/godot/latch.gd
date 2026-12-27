class_name Latch
extends RefCounted
# Keeps a press until a pad has carried it. A tap can begin and end between two frames, and whoever only asks which buttons are
# down right now never hears of it.

var _tapped := 0
var _carried := 0


func press(button: int) -> void:
	_tapped |= button


func clear() -> void:
	_tapped = 0
	_carried = 0


# now: what is down at this moment. Returns what the next pad carries.
func carry(now: int) -> int:
	# pressed anew while the last pad still had it: one pad without it comes in between, or it would look held
	var again := _tapped & _carried
	_carried = (now | _tapped) & ~again
	_tapped = again
	return _carried
