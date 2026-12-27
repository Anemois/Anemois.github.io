class_name Voice
extends RefCounted
## The calm friend on the radio: says one short thing at a time, and shuts up when you know it. What there is to say
## comes from Advice; here is when it is said. The line on the screen (radio.gd) and the newcomer of the tests
## (test/seen.gd) read the same `said`.

const HOLD := 0.5  # seconds a line stays at least, unless something urgent comes
const EVERY := 3  # steps between two looks at the street
const PATIENT := 13.0  # so long a lesson is repeated to somebody who doesn't follow it
const HUSH := 12.0  # and then it is quiet about that for a while
const ONCE: Array[String] = ["shoot", "hammer"]  # once a day is enough
const TRICKS: Array[String] = ["fire", "water", "lamp"]  # said once a day at most
const LESSONS: Array[String] = ["fire", "water", "petrol", "build", "bell", "shoot", "shove", "hammer", "fix", "wire"]
const TEACHES := {"poured": "petrol", "built": "build", "shove": "shove", "hammer": "hammer", "shot": "shoot", "nail": "shoot", "wired": "wire", "ready": "bell", "spill": "fire", "lamp": "water"}  # what happened to me -> the lesson

var said := {}  # see Advice.now, empty when silent
var age := 0.0  # seconds this has been said
var learned := {}  # lesson -> on how many days it was done: kept in the Book

var _clock := 0.0
var _steps := 0
var _last := {}  # the last thing said, also through a silence
var _hushed := {}  # what -> until when
var _days := {}  # lesson -> the day it was last counted


## Once a step.
func hear(world: World, me: int) -> void:
	_clock += World.STEP
	age += World.STEP
	_steps += 1
	if _steps % EVERY != 1:
		return
	var next := Advice.now(world, me, learned, _last)
	if next and next.lesson in ONCE and _days.get(next.lesson, "") == _day(world):
		next = {}
	if next and not next.urgent and _hushed.get(next.what, 0.0) > _clock:
		next = {}
	if next.get("what", "") == said.get("what", ""):
		if next and not next.urgent and age > PATIENT:
			_hushed[next.what] = _clock + (HUSH if not next.what in TRICKS else 999.0)
			next = {}
		said = next
	elif age > HOLD or said.is_empty() or (next and next.urgent and not said.urgent):
		said = next
		age = 0.0
	if said:
		_last = said


func urgent() -> bool:
	return said.get("urgent", false)


## Somebody has done it, told or not: counted once a day. True when that is news for the Book.
func done(lesson: String, world: World) -> bool:
	var day := _day(world)
	if _days.get(lesson, "") == day or Advice.knows(learned, lesson):
		return false
	_days[lesson] = day
	learned[lesson] = learned.get(lesson, 0) + 1
	return true


static func _day(world: World) -> String:
	return "%d.%d.%d" % [world.luck_, world.way, world.night]
