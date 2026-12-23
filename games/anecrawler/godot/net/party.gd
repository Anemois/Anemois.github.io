class_name Party
extends RefCounted
# Playing with friends, as the rest of the game sees it: open the door, go through someone's, and what became of it.

# hosting: the code is there
signal opened
# as a guest: party.guest.world is the world to show from now on
signal arrived
# it did not work, and why
signal failed(why: String)
# the line is gone, but the run goes on
signal alone(why: String)

# the relay's and the host's reasons, in words for the player
const REASONS := {
	"no game with that code": "No game has that code",
	"that game is full": "That game is full:  four is the most",
	"the server is full, try again later": "The relay is full.  Try again later",
	"version": "Your friend has another version of the game.  Reload the page, both of you",
	"no connection": "No way through to the relay.  Try again in a minute",
	"no answer": "Your friend's game does not answer",
}
# a host that says nothing for so long is gone. One who looked away has longer.
const SILENCE := 15.0
const PATIENCE := 180.0
const STALL := 1.2

var url := ""
var lag := 0.0
var code := ""
var host: Host = null
var guest: Guest = null
var _line: Line = null
var _tries := ""
var _greeted := 0.0


func trying() -> bool:
	return _tries != ""


# Seconds spent on finding the relay so far.
func waited() -> float:
	return (_line as Relay).waited if _line is Relay else 0.0


func open() -> void:
	leave()
	_tries = "host"
	_line = Relay.new(url, {"t": "host", "game": "anecrawler", "v": 2}, lag)


func join(to: String) -> void:
	leave()
	code = to
	_tries = "join"
	_line = Relay.new(url, {"t": "join", "code": to, "v": 2}, lag)


func leave() -> void:
	if _line != null:
		_line.close()
	_line = null
	_tries = ""
	code = ""
	host = null
	guest = null


# True while someone on another screen is in this world, so that it can't be stopped.
func shared() -> bool:
	return guest != null or others() > 0


func others() -> int:
	return host.others() if host != null else 0


# What the player should know about the line, or "".
func trouble() -> String:
	if guest == null or guest.world == null or guest.quiet < STALL:
		return ""
	return "Your friend looked away.  The dungeon waits" if guest.away else "Nothing comes through from your friend"


func poll(dt: float) -> void:
	if _line == null:
		return
	_line.poll(dt)
	for news in _line.take():
		match news[0]:
			"room":
				_tries = ""
				code = news[1]
				host = Host.new(_line)
				opened.emit()
			"joined":
				_greeted = 0.0
				guest = Guest.new(_line)
				guest.greet()
			"lost":
				_lost(news[1])
				return
			_:
				if host != null:
					host.hear(news)
				elif guest != null:
					guest.hear(news)
	if guest != null:
		_mind(dt)


func _mind(dt: float) -> void:
	if guest.refused != "":
		_lost(guest.refused)
	elif guest.world == null:
		_greeted += dt
		if _greeted > SILENCE:
			_lost("no answer")
	elif guest.fresh:
		guest.fresh = false
		_tries = ""
		arrived.emit()
	elif guest.quiet > (PATIENCE if guest.away else SILENCE):
		_lost("")


func _lost(why: String) -> void:
	var was_host := host != null
	var was_in := guest != null and guest.world != null
	if was_in:
		guest.take_over()
	elif was_host:
		for friend in host.friends:
			host.world.farewell(friend.hero)
		host.world.shared = false
	leave()
	if was_in:
		alone.emit("Your friend is gone.  The flame is yours")
	elif was_host:
		alone.emit("The line broke.  You go on alone")
	else:
		failed.emit(REASONS.get(why, "It did not work:  " + why))


# A guest walks off and takes a copy of the world along.
func part() -> void:
	if guest != null and guest.world != null:
		guest.take_over()
	leave()


func before_step(left: int) -> void:
	if guest != null and guest.world != null:
		guest.before_step(left)


# After the steps of a frame, before the events are cleared.
func tell(dt: float) -> void:
	if host != null and host.world != null:
		host.tell(dt)
	elif guest != null and guest.world != null:
		guest.tell(dt)
