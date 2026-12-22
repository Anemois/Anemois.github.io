class_name NetClock
extends RefCounted
# Which moment of the host's world a guest looks at: as close behind the newest news as the line allows, and running
# evenly although the news comes in unevenly. Assumes nothing about how often either side draws.

const LEAST := 0.05
const MOST := 0.7
const SPARE := 0.012

# the host's time being shown, in seconds
var now := 0.0
# how far behind the newest possible news it stays
var delay := 0.1
# the smallest difference seen between arriving and leaving: the line at its fastest
var _base := INF
var _base_next := INF
var _base_t := 0.0
var _newest := -1.0
var _time := 0.0


func restart(stamp: float) -> void:
	_newest = stamp
	_base = _time - stamp
	_base_next = _base
	now = stamp - 0.05


func heard(stamp: float) -> void:
	var trip := _time - stamp
	if stamp - _newest > 1.0:
		restart(stamp)
		return
	_base = minf(_base, trip)
	_base_next = minf(_base_next, trip)
	# how old the previous news had become when this came
	var need := _time - _base - _newest + SPARE
	# quick to fall back, slow to trust the line again
	delay = clampf(maxf(need, lerpf(delay, need, clampf((stamp - _newest) * 0.6, 0.0, 1.0))), LEAST, MOST)
	_newest = stamp


func advance(dt: float) -> void:
	_time += dt
	_base_t += dt
	if _base_t > 5.0:
		# forget the old best, in case the way has become longer
		_base = _base_next
		_base_next = INF
		_base_t = 0.0
	if _base == INF:
		return
	var goal := _time - _base - delay
	var gap := goal - now - dt
	if absf(gap) > 0.6:
		now = goal
	else:
		now += dt * (1.0 + clampf(gap * 4.0, -0.25, 0.3))
