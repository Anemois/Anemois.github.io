class_name Guest
extends Node2D
## The huge one from the Dark on a visit: it swims right through the place in view, close below the surface,
## and the lantern wakes the lamps along its back.

const REACH := 74.0

## a lamp was woken: where, and how many are lit now
signal woke(at: Vector2, sum: int)
signal came
signal left(sum: int)

var body := ColorRect.new()
var look := ShaderMaterial.new()
var lamps := Node2D.new()
var passing := -1.0
var from := Vector2.ZERO
var to := Vector2.ZERO
var lit: Array[bool] = []
var size := Vector2(1280, 720)
var time := 0.0


func _init() -> void:
	look.shader = preload("res://scene/guest.gdshader")
	body.material = look
	body.mouse_filter = Control.MOUSE_FILTER_IGNORE
	lamps.material = Textures.additive()
	lamps.draw.connect(paint)
	add_child(body)
	add_child(lamps)
	visible = false


func fit(area: Vector2) -> void:
	size = area
	body.size = Vector2(1.0, 0.56) * area.x * 0.60
	body.pivot_offset = body.size * 0.5


func here() -> bool:
	return passing >= 0.0


func come() -> void:
	passing = 0.0
	lit.clear()
	for i in Balance.GUEST_LAMPS:
		lit.append(false)
	var side := 1.0 if randf() < 0.5 else -1.0
	var way := Vector2.from_angle(randf_range(-0.22, 0.22)) * size.x * 0.86 * side
	var middle := size * Vector2(0.5, 0.42)
	from = middle - way
	to = middle + way
	visible = true
	came.emit()


## Gone at once: the place changed or the water went out.
func vanish() -> void:
	passing = -1.0
	visible = false


## Lamp i on its back, on the screen. The bend is the one in the shader.
func lamp(i: int) -> Vector2:
	var x := lerpf(0.66, -0.62, float(i) / (Balance.GUEST_LAMPS - 1))
	var y := -0.085 * sin(x * 2.2 + time * 0.8) * smoothstep(0.45, -0.95, x)
	return body.position + body.pivot_offset + (Vector2(x, y) * body.size * 0.5).rotated(body.rotation)


func advance(delta: float, lantern: Vector2, holding: bool) -> void:
	if not here():
		return
	time += delta
	passing += delta / Balance.GUEST_LONG
	var way := to - from
	var bow := way.orthogonal() * 0.07
	body.position = from + way * passing + bow * sin(passing * PI) - body.pivot_offset
	body.rotation = (way + bow * PI * cos(passing * PI)).angle()
	look.set_shader_parameter("beat", time * 0.8)
	look.set_shader_parameter("awake", float(lit.count(true)) / lit.size())
	if holding:
		for i in lit.size():
			if not lit[i] and lamp(i).distance_to(lantern) < REACH:
				lit[i] = true
				woke.emit(lamp(i), lit.count(true))
				break
	lamps.queue_redraw()
	if passing >= 1.0:
		vanish()
		left.emit(lit.count(true))


func paint() -> void:
	for i in lit.size():
		var at := lamp(i)
		var beat := 0.5 + 0.5 * sin(time * 2.4 - i * 0.6)
		var wide := 46.0 + 8.0 * beat if lit[i] else 17.0 + 7.0 * beat
		var hue := Color("ffe2a0") if lit[i] else Color("6fd8ff")
		lamps.draw_texture_rect(Textures.glow, Rect2(at - Vector2.ONE * wide, Vector2.ONE * wide * 2.0), false, Color(hue, 0.85 if lit[i] else 0.45 + 0.3 * beat))
		lamps.draw_circle(at, 5.5 if lit[i] else 3.4, Color(hue.lightened(0.5), 0.95 if lit[i] else 0.7), true, -1.0, true)
