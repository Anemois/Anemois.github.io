class_name Away
extends Control
## What came in while nobody was here: large, in the middle, until the first touch. The rest lies in the water.

const LIFE := 14.0
const GOES := 1.4

var world: World
var sum := ""
var above := ""
var below := ""
var age := LIFE


func _init() -> void:
	mouse_filter = MOUSE_FILTER_IGNORE


## ready: a species that can molt now, or -1. waits: what hangs full in the water.
func tell(seconds: float, light: float, ready := -1, waits := "") -> void:
	above = "%s away" % Format.duration(seconds)
	sum = "+%s light" % Format.number(light)
	below = waits if waits else ("enough for the %s to molt" % Beam.names(ready) if ready >= 0 else "")
	age = 0.0


func _process(delta: float) -> void:
	if age < LIFE:
		age += delta
		if age > 1.5 and not world.greets():
			age = maxf(age, LIFE - GOES)
		queue_redraw()


func _draw() -> void:
	var seen := clampf(minf(age * 1.6, (LIFE - age) / GOES), 0.0, 1.0)
	if seen <= 0.0:
		return
	var at := Vector2(size.x * 0.5, size.y * 0.27)
	draw_texture_rect(Textures.glow, Rect2(at.x - 460.0, at.y - 160.0, 920.0, 300.0), false, Color(Style.INK, 0.80 * seen))
	Style.text(self, Style.plain(), at + Vector2(0.0, -56.0), above, 24, Color(Style.IVORY, 0.9 * seen), HORIZONTAL_ALIGNMENT_CENTER)
	Style.text(self, Style.bold(), at + Vector2(0.0, 6.0 + 8.0 * (1.0 - seen)), sum, 64, Color(Style.GOLD, seen), HORIZONTAL_ALIGNMENT_CENTER)
	Style.text(self, Style.plain(), at + Vector2(0.0, 44.0), below, 22, Color(Style.IVORY, seen * smoothstep(1.0, 1.8, age)), HORIZONTAL_ALIGNMENT_CENTER)
