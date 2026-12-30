extends Node
## The room's end of the line to the page (deadlock/next/bridge.js is the other end).
## One message is one line of JSON: {"is": "go", "place": "desk"}.
##   to the room:    go {place, cut}, skip
##                   car: one passes in the street, and its light goes along the wall (only at the board; a `go` ends it)
##                   file {n, none} (what stands in the drawer: n folders, or the card that says nobody), touch {i}, jam
##                   line {who, tiers, walk}: who stands in the line-up, each as [number, place along the line, height], and where each
##                   tier begins and ends; walk: from where they stand now. slide {to, s}: the line moves until `to` is before the
##                   middle, in s seconds. lean {ids}: these are pointed at. dress {what}: a station's own picture is here
##                   (lineup.grey, where nobody stands before; projector.grey)
##                   screen {at, side}: the match projector's: where the page has its picture (x, y, width, height as shares of the window), and
##                   whether the machine has space beside it. thread {at}: the match there is picked, or one that isn't in the picture
##                   map {at}: the map table's: where the page has the map, as in screen
##                   rack {at}: the item shelf's: where the page has the shelves, as in screen; wall {at}, report {at}, notes {at}: and the wanted wall's, the pros' report's and the patch notes'
##                   open {sheet, cover, from, cut}: a file comes to the desk (just before the `go` there, or alone for another
##                   one in its place); sheet and cover: where the page has its papers (x, y, width, height as shares of the
##                   window, no cover: null), from: its folder in the drawer, -1 for none; line: or who of
##                   the line-up brings it, -1 for nobody; reel: it is a match's, and comes from the projector; item, stood: an
##                   item's, from the shelf, and where the item stands (as in screen); wanted, stood: the same for a player's, from the wanted wall. spots {sheet, cover}: they lie elsewhere now.
##                   shut {back, line, reel, item, wanted, stood, cut}: it is put away, `back`: into the drawer (file's `picked` says into which place), `line`:
##                   into the hands of that one in the line-up. (go's `wait`: the camera stands still for so long first)
##   from the room:  ready (its first picture is drawn: at the place the page named as the line opened), arrived {place}, still
##                   board {at}: where the board lies on the screen, four corners as in papers, [] when it isn't seen; with every
##                   picture in which it moved
##                   case {sheet, cover, tab, rest, way}: the same as papers for the folder that is open; rest: it lies where the page has
##                   it; way: how far it has come, 0 to 1
##                   line {who, ruler, at, half, wide, rest, sorts}: the line-up's: who: [number, picture, label, shadow, how far before the
##                   others] of all in view, the scale; where the line stands, half the wall and half the window there (metres), whether it
##                   rests and whether they are changing places. Without anything once the camera is elsewhere
##                   film {at, rest}: where the projector's whole picture lies, four corners as in papers. Without anything once the camera is elsewhere
##                   map {at, rest}: the same for the map on the table; rack {at, rest}: and for the item shelves; wall, report, notes {at, rest}: and for the wanted wall, the pros' report and the patch notes
##                   papers {card, pull, files, slip}: where these lie on the screen, each as four corners (x, y from 0 to 1,
##                   clockwise from the top left), [] for what isn't seen; with every picture in which they moved
## After "still" the page stops the engine's loop; any message starts it again.

signal told(message: Dictionary)
signal said(message: Dictionary)

## loops without a new picture before the room calls itself still
const QUIET := 10

var _page: JavaScriptObject
# the page holds only a number for this callback: let go of it, and the line is dead
var _ear: JavaScriptObject
var _heard: Array[Dictionary] = []
var _due: Array[Dictionary] = []
var _drawn := -1
var _quiet := 0


func _ready() -> void:
	if OS.has_feature("web"):
		_page = JavaScriptBridge.get_interface("room")
		_ear = JavaScriptBridge.create_callback(func(args: Array) -> void: hear(args[0]))


## Everything in the room is there (main.gd): the page says at once where to stand and what is there to see, so the very first
## picture is already the one that is wanted, and nothing is drawn or compiled for another.
func open() -> void:
	if _page:
		_page.listen(_ear)
	var first := _heard
	_heard = []
	for message in first:
		told.emit(message)
	await RenderingServer.frame_post_draw
	say("ready")


func say(what: String, more := {}) -> void:
	var message := {"is": what}
	message.merge(more)
	said.emit(message)
	if _page:
		_page.hear(JSON.stringify(message))


func hear(line: String) -> void:
	var message: Variant = JSON.parse_string(line)
	if message is Dictionary:
		_heard.append(message)
		_quiet = 0


func _process(_delta: float) -> void:
	# A message waits one loop: the first loop after a stop is told of all the time that went by, and a
	# move that began in it would jump ahead.
	var now := _due
	_due = _heard
	_heard = []
	for message in now:
		told.emit(message)
	_watch(not now.is_empty() or not _due.is_empty())


## Says "still" once nothing is drawn and nothing is on its way. Godot draws only when something changed
## (low processor mode), so whatever moves in the room keeps it awake by itself.
func _watch(busy: bool) -> void:
	var drawn := Engine.get_frames_drawn()
	if busy or drawn != _drawn or not get_tree().get_processed_tweens().is_empty():
		_drawn = drawn
		_quiet = 0
		return
	_quiet += 1
	if _quiet == QUIET:
		_quiet = 0
		say("still")
