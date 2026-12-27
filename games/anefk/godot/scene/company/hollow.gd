class_name Hollow
extends Node2D
## Where somebody from another place can live: a dark hollow between the stones of the Pool, a knot of roots in the Kelp. While it is empty
## and somebody could come, light breathes in it. Who lives there is drawn by ui/hollow_sign.gd.

const WIDE := 46.0

var pool: Pool
var size := Vector2(1280, 720)
var where := 0
var shown := 0.0
var clock := 0.0
## the pointer is on it
var lit := 0.0
## is it there at all? Looked up a few times a second
var there := false
var look := 0.0


## Empty, and somebody could come.
func calls() -> bool:
	return there and pool.wanted < 0 and pool.lodgers[where] < 0 and not taken()


## Nobody was invited, and still it is not empty: the Jellies hide here from the Ribbons.
func taken() -> bool:
	return where == 0 and pool.lodgers[0] < 0 and pool.lodgers[1] == Company.RIBBON


static func spot(area: Vector2) -> Vector2:
	return Vector2(84.0, area.y * 0.575)


func advance(delta: float) -> void:
	clock += delta
	look -= delta
	if look <= 0.0:
		look = 0.25
		there = Company.hollow(pool, where)
	shown = move_toward(shown, 1.0 if there else 0.0, delta * 0.8)
	if visible:
		queue_redraw()


func _draw() -> void:
	if shown <= 0.0 or where > 1:
		return
	var at := spot(size)
	var empty := pool.lodgers[where] < 0 and not taken()
	var breath := 0.5 + 0.5 * sin(clock * 1.7)
	draw_texture_rect(Textures.glow, Rect2(at - Vector2(130, 120), Vector2(260, 240)), false, Color(0.0, 0.01, 0.02, 0.85 * shown))
	if where == 0:
		stones(at)
	else:
		roots(at)
	draw_circle(at, WIDE, Color(0.006, 0.022, 0.032, shown), true, -1.0, true)
	if empty:
		var tone := Style.GOLD if where == 0 else Color("b8f08a")
		var wide := WIDE * (1.25 + 0.35 * breath + 0.3 * lit)
		draw_texture_rect(Textures.glow, Rect2(at - Vector2(wide, wide), Vector2(wide, wide) * 2.0), false, Color(tone, (0.30 + 0.45 * breath + 0.25 * lit) * shown))
		for i in 5:
			var t := fposmod(clock * 0.17 + i * 0.2, 1.0)
			var mote := at + Vector2(sin(clock * 0.9 + i * 2.1) * 20.0, 26.0 - 62.0 * t)
			draw_circle(mote, 2.2, Color(tone.lerp(Color.WHITE, 0.5), sin(PI * t) * shown), true, -1.0, true)
	else:
		draw_texture_rect(Textures.glow, Rect2(at - Vector2(74, 74), Vector2(148, 148)), false, Color(Looks.HUES[Company.JELLY if taken() else pool.lodgers[where]], 0.30 * shown))


func stones(at: Vector2) -> void:
	for i in 11:
		var turn := TAU * i / 11.0 + 0.2
		var wide := 17.0 + 7.0 * fposmod(i * 0.618, 1.0)
		var stone := at + Vector2.from_angle(turn) * (WIDE + 9.0)
		var light := 0.5 + 0.5 * cos(turn + 0.7)
		draw_circle(stone, wide, Color(Color(0.035, 0.075, 0.095).lerp(Color(0.13, 0.22, 0.25), light), shown), true, -1.0, true)
		draw_circle(stone + Vector2(3.0, -4.0), wide * 0.62, Color(Color(0.05, 0.10, 0.12).lerp(Color(0.22, 0.34, 0.36), light), 0.8 * shown), true, -1.0, true)


func roots(at: Vector2) -> void:
	for i in 9:
		var from := TAU * i / 9.0 + 0.05 * sin(clock * 0.5 + i)
		var far := WIDE + 3.0 + 4.0 * (i % 4)
		var tone := Color(0.13, 0.16, 0.06).lerp(Color(0.36, 0.36, 0.14), 0.5 + 0.5 * sin(i * 2.4))
		draw_arc(at + Vector2.from_angle(from) * 5.0, far, from, from + 2.3, 26, Color(tone, shown), 8.0 - (i % 3) * 1.6, true)
		draw_line(at + Vector2.from_angle(from) * far, at + Vector2.from_angle(from + 0.35) * (far + 34.0), Color(tone, 0.8 * shown), 4.5, true)
