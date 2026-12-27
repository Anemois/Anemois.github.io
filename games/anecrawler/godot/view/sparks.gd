class_name Sparks
extends Node2D
# All particles, in plain arrays that are reused round and round. Fire is drawn by a second node that adds light.

const MAX := 320
const EMBER := 0
const SHARD := 1
const SMOKE := 2
const MOTE := 3
# a thin line of wind
const STREAK := 4
# burnt stuff: it leaves glowing, turns black and flutters down
const FLAKE := 5

var pos := PackedVector2Array()
var vel := PackedVector2Array()
var life := PackedFloat32Array()
var full := PackedFloat32Array()
var size := PackedFloat32Array()
var kind := PackedByteArray()
var color := PackedColorArray()
# where motes fly to
var home := Vector2.ZERO
var fire := Node2D.new()
var _next := 0


func _init() -> void:
	pos.resize(MAX)
	vel.resize(MAX)
	life.resize(MAX)
	full.resize(MAX)
	size.resize(MAX)
	kind.resize(MAX)
	color.resize(MAX)


func _ready() -> void:
	material = Art.flat
	fire.material = Art.add
	add_child(fire)
	fire.draw.connect(_draw_fire)


func add(what: int, p: Vector2, v: Vector2, time: float, big: float, tint: Color) -> void:
	var i := _next
	_next = (_next + 1) % MAX
	kind[i] = what
	pos[i] = p
	vel[i] = v
	life[i] = time
	full[i] = time
	size[i] = big
	color[i] = tint


# n particles flying out of p, around the angle within spread.
func spray(what: int, p: Vector2, n: int, angle: float, spread: float, speed: float, time: float, big: float, tint: Color) -> void:
	for i in n:
		var a := angle + randf_range(-spread, spread)
		add(what, p + Vector2.from_angle(a) * 4.0, Vector2.from_angle(a) * speed * randf_range(0.25, 1.0), time * randf_range(0.5, 1.0), big * randf_range(0.6, 1.2), tint)


func advance(dt: float) -> void:
	for i in MAX:
		if life[i] <= 0.0:
			continue
		life[i] -= dt
		match kind[i]:
			EMBER:
				vel[i] = vel[i] * (1.0 - 3.0 * dt) + Vector2(sin(life[i] * 9.0 + i) * 60.0, -70.0) * dt
			SHARD:
				vel[i] *= 1.0 - 5.0 * dt
			FLAKE:
				vel[i] = vel[i] * (1.0 - 2.6 * dt) + Vector2(sin(life[i] * 7.0 + i) * 190.0, 95.0) * dt
			SMOKE:
				vel[i] = vel[i] * (1.0 - 3.5 * dt) + Vector2(0, -26.0) * dt
			MOTE:
				var way := home - pos[i]
				var age := full[i] - life[i]
				vel[i] = vel[i] * (1.0 - 4.0 * dt) + way.normalized() * (500.0 + 5200.0 * age) * dt
				if way.length() < 18.0 and age > 0.2:
					life[i] = 0.0
		pos[i] += vel[i] * dt
	queue_redraw()
	fire.queue_redraw()


func _draw() -> void:
	for i in MAX:
		if life[i] <= 0.0:
			continue
		var part := life[i] / full[i]
		if kind[i] == SMOKE:
			var r := size[i] * (1.6 - part)
			draw_texture_rect(Art.glow, Rect2(pos[i].x - r, pos[i].y - r, r * 2.0, r * 2.0), false, Color(color[i], color[i].a * part))
		elif kind[i] == STREAK:
			draw_line(pos[i], pos[i] - vel[i] * 0.06, Color(color[i], color[i].a * sin(part * PI)), size[i])
		elif kind[i] == FLAKE:
			var bit := Vector2.from_angle(life[i] * 6.0 + i) * size[i]
			var tint := Color(0.03, 0.022, 0.025).lerp(color[i], clampf((part - 0.72) * 4.0, 0.0, 1.0))
			draw_line(pos[i] - bit, pos[i] + bit, Color(tint, minf(1.0, part * 3.0)), size[i] * 0.9)
		elif kind[i] == SHARD:
			draw_line(pos[i], pos[i] - vel[i] * 0.03 - Vector2(0, 1), Color(color[i], minf(1.0, part * 2.0)), size[i] * (0.4 + part * 0.6))


func _draw_fire() -> void:
	for i in MAX:
		if life[i] <= 0.0 or (kind[i] != EMBER and kind[i] != MOTE):
			continue
		var part := life[i] / full[i]
		var s := size[i] * (0.4 + 0.6 * part)
		if kind[i] == MOTE:
			var r := s * 3.5
			fire.draw_texture_rect(Art.glow, Rect2(pos[i].x - r, pos[i].y - r, r * 2.0, r * 2.0), false, Color(color[i], 0.7))
			fire.draw_line(pos[i], pos[i] - vel[i] * 0.03, color[i], s)
		fire.draw_rect(Rect2(pos[i].x - s * 0.5, pos[i].y - s * 0.5, s, s), Color(color[i], minf(1.0, part * 1.6)))
