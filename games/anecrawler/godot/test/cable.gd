class_name Cable
extends Line
# A line between a host and guests in the same process, in place of the relay, with the delays of a real one.

var to_host: Cable
var id := ""
var guests := {}
var delay := 0.0
var jitter := 0.0
var cut := false
# the longest message and how many there were, to keep an eye on them
var longest := 0
var count := 0
var _time := 0.0
var _coming: Array[Array] = []
var _last := 0.0


static func plug(host: Cable, name: String, latency: float, spread: float) -> Cable:
	var guest := Cable.new()
	guest.to_host = host
	guest.id = name
	guest.delay = latency
	guest.jitter = spread
	guest._time = host._time
	host.guests[name] = guest
	guest._news.append(["joined"])
	host._arrive(["guest", name], latency, spread)
	return guest


# In order, as on a real connection: a late message holds up the ones behind it.
func _arrive(news: Array, latency: float, spread: float) -> void:
	_last = maxf(_last, _time + latency + randf_range(-spread, spread))
	_coming.append([_last, news])


func poll(dt: float) -> void:
	_time += dt
	while not _coming.is_empty() and _coming[0][0] <= _time:
		_news.append(_coming.pop_front()[1])


func send(to: String, text: String) -> void:
	longest = maxi(longest, text.length())
	count += 1
	if to_host != null and not cut:
		to_host._arrive(["text", id, text], delay, jitter)
	elif guests.has(to) and not guests[to].cut:
		guests[to]._arrive(["text", "", text], guests[to].delay, guests[to].jitter)


func close() -> void:
	if to_host != null and not cut:
		to_host._arrive(["left", id], delay, 0.0)
	for guest: Cable in guests.values():
		if not guest.cut:
			guest._arrive(["lost", "the host left"], guest.delay, 0.0)
			guest.cut = true
	cut = true
