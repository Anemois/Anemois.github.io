class_name Shore
extends Node2D
## The tide on screen: the waterline that sweeps over the pool, the sand behind it and the pearls on the sand.
## It lies over the water and under the stones. What a tide means is up to the rules; this plays it in acts.

enum Act { NONE, PULL, EBB, PEARLS, LOW, FLOOD }

## the waterline, in widths of the screen: beyond these the water covers everything, or nothing
const FULL := -0.32
const HELD := 0.46
const GONE := 1.34
const HOLD := 1.8
const FLOOD := 3.2


class Found:
	var at := Vector2.ZERO
	var age := 0.0


## a pearl came out: which one, and where
signal found(n: int, at: Vector2)
## all pearls are out and counted
signal emptied
## the wave has filled the pool
signal filled

var sheet := ColorRect.new()
var look := Textures.shaded(preload("res://scene/shore.gdshader"))
var act := Act.NONE
var line := FULL
var speed := 0.0
## 0 to 1: how long the hold has lasted
var held := 0.0
var pulling := false
var pearls: Array[Found] = []
var coming := 0
var wait := 0.0
## a click makes the rest of it quick
var hurry := 1.0
## 0 to 1 while the pearls go over to the reef screen, and where each one goes
var leaving := 0.0
var purse: Callable
var size := Vector2(1280, 720)


func _init() -> void:
	sheet.material = look
	sheet.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(sheet)
	var top := Node2D.new()
	top.draw.connect(paint.bind(top))
	add_child(top)
	visible = false


func fit(area: Vector2) -> void:
	size = area
	sheet.size = area
	look.set_shader_parameter("size", area)
	look.set_shader_parameter("moon", Vector2(area.x * 0.665, area.y * 0.335))


## The event runs: nothing else may happen in the water.
func busy() -> bool:
	return act != Act.NONE and act != Act.LOW


## Is the water out, or on its way?
func dry() -> bool:
	return act in [Act.EBB, Act.PEARLS, Act.LOW]


# --- the acts

func pull(on: bool) -> void:
	pulling = on
	if on and act == Act.NONE:
		act = Act.PULL
		line = FULL


func ebb(amount: int) -> void:
	act = Act.EBB
	pulling = false
	coming = amount
	pearls.clear()
	hurry = 1.0
	leaving = 0.0


## The water is out already: a saved game.
func rest() -> void:
	act = Act.LOW
	line = GONE


func flood() -> void:
	act = Act.FLOOD
	line = GONE
	speed = 0.0
	hurry = 1.0
	pearls.clear()


func advance(delta: float) -> void:
	visible = act != Act.NONE
	delta *= hurry
	match act:
		Act.PULL:
			var before := line
			held = clampf(held + (delta / HOLD if pulling else -delta * 2.2), 0.0, 1.0)
			# slow at first, then it gives way
			line = lerpf(FULL, HELD, held * (0.45 + 0.55 * held))
			speed = maxf(0.0, (line - before) / maxf(delta, 1e-4))
			if held == 0.0 and not pulling:
				act = Act.NONE
		Act.EBB:
			held = 0.0
			speed = lerpf(speed, 0.95, 1.0 - exp(-3.0 * delta))
			line += speed * delta
			if line >= GONE:
				line = GONE
				act = Act.PEARLS
				wait = 0.45
		Act.PEARLS:
			wait -= delta
			if wait <= 0.0:
				if pearls.size() < coming:
					var one := Found.new()
					one.at = lying(pearls.size(), coming)
					pearls.append(one)
					found.emit(pearls.size() - 1, one.at)
					wait = 0.42 if pearls.size() < coming else 1.5
				else:
					act = Act.LOW
					hurry = 1.0
					emptied.emit()
		Act.LOW:
			if pearls and purse.is_valid():
				leaving = minf(leaving + delta * 1.1, 1.0)
				if leaving >= 1.0:
					pearls.clear()
		Act.FLOOD:
			speed = lerpf(speed, -(GONE - FULL) / FLOOD * 1.25, 1.0 - exp(-2.6 * delta))
			line += speed * delta
			if line <= FULL:
				act = Act.NONE
				filled.emit()
	for one in pearls:
		one.age += delta
	look.set_shader_parameter("line", line)
	look.set_shader_parameter("surge", 1.0 if act == Act.FLOOD else 0.0)
	if pearls or act == Act.LOW:
		get_child(1).queue_redraw()


## Where along the slanted waterline a point is: below 0 on the sand, above it in the water, in pixels.
func depth_at(at: Vector2) -> float:
	return at.x + (at.y - size.y * 0.5) * 0.28 - line * size.x


## Takes along what swims: nothing stays on the sand.
func carry(at: Vector2, room: float) -> Vector2:
	var under := depth_at(at)
	return at if under > room else at + Vector2(room - under, 0.0)


## A shallow bow across the middle of the sand.
func lying(n: int, all: int) -> Vector2:
	var gap := minf(92.0, 620.0 / all)
	var x := (n - (all - 1) * 0.5) * gap
	return Vector2(size.x * 0.5 + x, size.y * 0.76 + 10.0 * sin(n * 2.4))


func paint(top: Node2D) -> void:
	for n in pearls.size():
		var one := pearls[n]
		# it comes up out of the sand with a hop and rolls to rest
		var t := one.age
		var hop := absf(sin(minf(t * 5.2, TAU))) * 34.0 * exp(-t * 4.5)
		var at := one.at + Vector2(-26.0 * exp(-t * 3.6), -hop)
		var wide := 17.0 * minf(1.0, t * 7.0)
		if leaving > 0.0:
			var go := smoothstep(n * 0.06, 0.6 + n * 0.06, leaving)
			at = at.lerp(purse.call(n), go) + Vector2(0.0, -70.0 * sin(PI * go))
			wide = lerpf(wide, 9.0, go)
		top.draw_circle(one.at + Vector2(-20.0 * exp(-t * 3.6) + 3.0, 13.0), wide * 0.95, Color(0.0, 0.02, 0.04, 0.35 * (1.0 - leaving)), true, -1.0, true)
		Pearl.draw(top, at, wide, 1.0, 0.45 + 0.8 * exp(-t * 3.0))
