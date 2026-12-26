class_name Away
extends Control
## What came in while nobody was here, in one line under the light, for a few seconds. The rest lies in the water.

const LIFE := 11.0

var words := ""
var age := LIFE


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE


## ready: a species that can molt now, or -1. waits: what hangs full in the water.
func tell(seconds: float, light: float, ready := -1, waits := "") -> void:
	words = "%s away: +%s light" % [Format.duration(seconds), Format.number(light)]
	if ready >= 0:
		words += ", enough for the %s to molt" % Beam.names(ready)
	elif waits:
		words += ", and " + waits
	age = 0.0


func _process(delta: float) -> void:
	if age < LIFE:
		age += delta
		queue_redraw()


func _draw() -> void:
	var seen := clampf(minf(age * 2.0, (LIFE - age) * 0.8), 0.0, 1.0)
	if seen <= 0.0:
		return
	var wide := Style.bold().get_string_size(words, HORIZONTAL_ALIGNMENT_LEFT, -1, 21).x
	draw_style_box(Style.box(Color(0.02, 0.06, 0.08, 0.62 * seen), Color(Style.GOLD, 0.24 * seen), 17), Rect2(0, 0, wide + 34.0, 35.0))
	Style.text(self, Style.bold(), Vector2(17, 25), words, 21, Color(Style.GOLD, seen), HORIZONTAL_ALIGNMENT_LEFT, false)
