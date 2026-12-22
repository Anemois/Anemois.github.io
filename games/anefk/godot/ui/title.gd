class_name Title
extends Control
## A few large words: the name of a place the first time one gets there, and what the tide does.

const LONG := 5.0

var words := ""
var line := ""
var age := LONG
## how far down the screen, 0 to 1
var height := 0.36


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE


func say(where: int) -> void:
	words = Balance.PLACES[where].name
	line = "%s down. %s" % [Format.depth(Balance.SPECIES[where * Balance.PER_PLACE].depth), Balance.PLACES[where].about]
	age = 0.0
	height = 0.36


## goes_on: it is up already and only its words change. later: seconds until it shows.
func tell(large: String, small: String, goes_on := false, later := 0.0, down := 0.36) -> void:
	height = down
	words = large
	line = small
	age = maxf(minf(age, 1.7), 1.0) if goes_on else -later


## Fades now instead of later.
func end() -> void:
	age = maxf(age, LONG - 0.8)


func _process(delta: float) -> void:
	if age < LONG:
		age += delta
		queue_redraw()


func _draw() -> void:
	if age >= LONG:
		return
	var seen := smoothstep(0.0, 0.9, age) * smoothstep(LONG, LONG - 1.2, age)
	var at := size * Vector2(0.5, height)
	draw_texture_rect(Textures.glow, Rect2(at.x - 420.0, at.y - 130.0, 840.0, 240.0), false, Color(Style.INK, 0.55 * seen))
	Style.text(self, Style.bold(), at + Vector2(0, 8.0 * (1.0 - seen)), words, 76, Color(Style.IVORY, seen), HORIZONTAL_ALIGNMENT_CENTER)
	Style.text(self, Style.plain(), at + Vector2(0, 42.0), line, 22, Color(Style.IVORY, seen * smoothstep(0.7, 1.6, age) * 0.85), HORIZONTAL_ALIGNMENT_CENTER)
