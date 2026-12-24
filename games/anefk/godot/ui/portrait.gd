class_name Portrait
extends Control
## A small living picture of one species, drawn with the same body as in the pool.

var kind := 0
var molts := 0
var flash := 0.0
## how near its next molt it is, 0 to 1
var tight := 0.0
var alive := true
var beat := 0.0
var chain := PackedVector2Array()
var look: ShaderMaterial


func _init(of: int) -> void:
	kind = of
	mouse_filter = MOUSE_FILTER_IGNORE
	look = Looks.material(kind)
	material = look
	if kind == 4:
		chain = Eel.start(Vector2.ZERO, 0.0)


## Something down there that nobody has seen yet.
func shade(unknown: bool) -> void:
	alive = not unknown
	look.set_shader_parameter("unknown", 1.0 if unknown else 0.0)


func _process(delta: float) -> void:
	beat = fposmod(beat + delta * Creatures.TEMPO[kind] * (1.0 if alive else 0.4), 1.0)
	flash = maxf(0.0, flash - delta * 1.8)
	queue_redraw()


func _draw() -> void:
	var info := Looks.info(beat, molts, flash, 1.0 if alive else 0.8, tight)
	var middle := size * 0.5
	var wide := size.x * 0.5 * (1.0 + flash * 0.12)
	if kind == 4:
		for i in chain.size():
			var t := float(i) / (chain.size() - 1)
			chain[i] = middle + Vector2((0.44 - t * 0.88) * size.x, sin(t * 7.5 + beat * TAU) * size.y * 0.20 * (0.4 + t))
		Eel.paint(get_canvas_item(), chain, size.x * 0.12, info)
		return
	draw_set_transform(middle, -0.5 if kind in [1, 5] else 0.0)
	draw_rect(Rect2(-wide, -wide, wide * 2.0, wide * 2.0), info)
