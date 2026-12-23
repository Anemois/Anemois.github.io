class_name Shoal
extends Node2D
## The Kelp's wonder: a school of small fish that sweeps through and picks up motes. The rules pay it by the
## clock (Pool.income); this only shows it, and says from time to time what it brought.

class Fish:
	var at := Vector2.ZERO
	var speed := Vector2.ZERO
	var slot := Vector2.ZERO
	var beat := 0.0
	var quick := 1.0


signal brought(at: Vector2)

const SWEEP := 11.0
const REST := 5.0

var schools: Array[Array] = []
## one clock for each school: below 0 it is out of sight
var clocks: Array[float] = []
var rows: Array[float] = []
var area := Rect2(100, 100, 1000, 500)
var wide := 1280.0
var golden := 0
var rng := RandomNumberGenerator.new()


func _init() -> void:
	var look := ShaderMaterial.new()
	look.shader = preload("res://scene/kelp/fish.gdshader")
	material = look


func match_to(level: int) -> void:
	while schools.size() < level:
		var school: Array[Fish] = []
		for i in 24:
			var one := Fish.new()
			# a long drop: dense in front, loose behind
			var t := sqrt(float(i) / 24.0)
			one.slot = Vector2(-t * 190.0, rng.randf_range(-1.0, 1.0) * (18.0 + 62.0 * t))
			one.beat = rng.randf()
			one.quick = rng.randf_range(0.8, 1.25)
			school.append(one)
		schools.append(school)
		clocks.append(-1.0 - 6.0 * clocks.size())
		rows.append(0.4)


## Where a school's leader is t seconds after it came in. The second school comes from the other side.
func leader(school: int, t: float) -> Vector2:
	var x := lerpf(-260.0, wide + 330.0, t / SWEEP)
	if school == 1:
		x = wide - x
	var y := area.position.y + area.size.y * (rows[school] + 0.26 * sin(t * 1.15 + rows[school] * 9.0))
	return Vector2(x, y)


func advance(delta: float, motes: Motes) -> void:
	for n in schools.size():
		var before := clocks[n]
		clocks[n] += delta
		if clocks[n] < 0.0:
			continue
		if before < 0.0:
			rows[n] = rng.randf_range(0.3, 0.7)
			for one: Fish in schools[n]:
				one.at = leader(n, 0.0) + one.slot
				one.speed = Vector2.ZERO
		if clocks[n] > SWEEP:
			clocks[n] = -REST
			continue
		swim(schools[n], leader(n, clocks[n]), leader(n, clocks[n] + 0.1), delta)
		var head := leader(n, clocks[n])
		var found := motes.nearest(head, 78.0)
		if found >= 0:
			brought.emit(motes.places[found])
			# another one drifts in at once: the fish take nothing from the hand
			motes.nibble(found)
	if schools:
		queue_redraw()


func swim(school: Array, head: Vector2, next: Vector2, delta: float) -> void:
	var turn := (next - head).angle()
	for one: Fish in school:
		one.beat = fposmod(one.beat + delta * 2.6 * one.quick, 1.0)
		var goal := head + one.slot.rotated(turn) + Vector2.from_angle(one.beat * TAU) * 5.0
		one.speed = one.speed.lerp((goal - one.at) * 3.2, 1.0 - exp(-5.0 * delta))
		one.at += one.speed * delta


func _draw() -> void:
	for n in schools.size():
		if clocks[n] < 0.0:
			continue
		for one: Fish in schools[n]:
			draw_set_transform(one.at, one.speed.angle())
			draw_rect(Rect2(-23.0, -14.0, 46.0, 28.0), Color(one.beat, float(n), 0.0, 0.92))
