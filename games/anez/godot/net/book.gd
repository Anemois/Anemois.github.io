class_name Book
extends RefCounted
## The file with how far somebody has come, the run that can go on, and what the voice need not say any more. Version 1
## knew only the first stop, version 2 nothing of lessons.

const FILE := "user://anez.json"
const NOBODY := {"stop": 1, "nights": 0, "back": 0, "kills": 0}

var best := NOBODY.duplicate()  # stop, nights held there, times gone back to a dawn, kills
var run := {}  # as Keep makes it, empty when there is none
var friends := false  # it was played with friends
var learned := {}  # lesson -> on how many days it was done, see Voice
var tried := false  # its night has begun since: going on from here is going back


static func open() -> Book:
	if not FileAccess.file_exists(FILE):
		return Book.new()
	var json := JSON.new()
	return read(json.data if json.parse(FileAccess.get_file_as_string(FILE)) == OK else null)


func save() -> void:
	var file := FileAccess.open(FILE, FileAccess.WRITE)
	if file:
		file.store_string(JSON.stringify({"version": 3, "learned": learned, "best": best, "run": run, "friends": friends, "tried": tried}))


static func read(data: Variant) -> Book:
	var book := Book.new()
	if not (data is Dictionary):
		return book
	match int(Keep.number(data, "version", 0, 99)):
		1:
			var out: bool = data.get("won") is bool and data.won
			book.best = far(2 if out else 1, 0 if out else int(Keep.number(data, "nights", 0, 3)), 0, int(Keep.number(data, "kills", 0, 1e9)))
			book._veteran()
		2, 3:
			var was: Variant = data.get("best")
			if was is Dictionary:
				book.best = far(int(Keep.number(was, "stop", 1, 99)), int(Keep.number(was, "nights", 0, 3)), int(Keep.number(was, "back", 0, 200)), int(Keep.number(was, "kills", 0, 1e9)))
			if Keep.fine(data.get("run")):
				book.run = data.run
			book.friends = data.get("friends") is bool and data.friends
			book.tried = data.get("tried") is bool and data.tried
			var known: Variant = data.get("learned")
			if known is Dictionary:
				for lesson: String in Voice.LESSONS:
					if known.has(lesson):
						book.learned[lesson] = int(Keep.number(known, lesson, 0, 9))
			else:
				book._veteran()
	return book


## Whoever held a night before there were lessons knows them all.
func _veteran() -> void:
	if best.stop < 2 and best.nights < 1:
		return
	for lesson: String in Voice.LESSONS:
		learned[lesson] = Advice.TAUGHT


static func far(stop: int, nights: int, back: int, kills: int) -> Dictionary:
	return {"stop": stop, "nights": nights, "back": back, "kills": kills}


## How far this run has come. Out of the last night's bus is the first night of the next stop.
static func far_of(w: World) -> Dictionary:
	if w.phase == World.WON:
		return far(w.stop() + 1, 0, w.back, w.all_killed)
	return far(w.stop(), w.held(), w.back, w.all_killed)


## The stop first, then the nights there, then who went back less often, then the kills.
static func beats(a: Dictionary, b: Dictionary) -> bool:
	for what: String in ["stop", "nights"]:
		if a[what] != b[what]:
			return a[what] > b[what]
	return a.back < b.back or (a.back == b.back and a.kills > b.kills)


## True when that is a new record.
func note(w: World) -> bool:
	var now := far_of(w)
	if not beats(now, best):
		return false
	best = now
	return true


## A kept run to begin again. It counts as going back when its night had begun already.
static func once_more(kept: Dictionary, counts: bool) -> Dictionary:
	var out := kept.duplicate(true)
	out.back = int(Keep.number(kept, "back", 0, 200)) + int(counts)
	return out
