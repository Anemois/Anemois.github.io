class_name Traces
extends Node2D
## What visitors have left standing in the place in view, in the shape and colour of whoever led when they came. Behind the creatures.

var pool: Pool
var where := 0
var size := Vector2(1280, 720)
## how much of each one is there, 0 to 1: a new one comes out piece by piece
var grown: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0]
var time := 0.0
var next_look := 0.0


## Another place: all of it as if it had always been there.
func go_to(place: int) -> void:
	where = place
	for call in Visits.EACH:
		grown[call] = 1.0 if where and pool.traces[Visits.at(where, call)] else 0.0
	visible = where > 0
	queue_redraw()


func advance(delta: float) -> void:
	time += delta
	next_look -= delta
	for call in Visits.EACH:
		if pool.traces[Visits.at(where, call)] and grown[call] < 1.0:
			grown[call] = minf(1.0, grown[call] + delta * 0.45)
			next_look = 0.0
	# it only sways
	if next_look <= 0.0:
		next_look = 0.045
		queue_redraw()


## In parts of the picture. The Dark is the other way round.
func spot(x: float, y: float) -> Vector2:
	return size * Vector2(x if where == 1 else 1.0 - x, y)


static func middle(place: int, call: int, room: Vector2) -> Vector2:
	var at: Vector2 = [Vector2(0.17, 0.52), Vector2(0.75, 0.19), Vector2(0.37, 0.24), Vector2(0.60, 0.69), Vector2(0.79, 0.47)][Visits.info(place, call).way]
	return room * Vector2(at.x if place == 1 else 1.0 - at.x, at.y + (0.17 if place == 2 and at.y == 0.19 else 0.0))


## Where its pieces are: [at, half the width, turn]. More of them the more often it was answered.
func pieces(call: int) -> Array[Array]:
	var found: Array[Array] = []
	var more := mini(pool.greets[Visits.at(where, call)], 3) - 1
	match Visits.info(where, call).way:
		Visits.Way.STAY:
			for n in 8 + 2 * more:
				var y := 0.40 + 0.26 * fposmod(n * 0.618 + 0.2, 1.0)
				found.append([spot(0.065 + 0.21 * (n + 0.5) / (8 + 2 * more), y) + Vector2(5.0 * sin(time * 0.7 + n), 3.0 * sin(time * 1.1 + n * 2.0)), 19.0 + 11.0 * fposmod(n * 0.382, 1.0), 0.10 * sin(time * 0.7 + n)])
		Visits.Way.DRAW:
			var down := 0.17 if where == 2 else 0.0
			for one: Vector2 in ([Vector2(0.58, 0.14), Vector2(0.645, 0.23), Vector2(0.71, 0.13), Vector2(0.775, 0.235), Vector2(0.84, 0.15), Vector2(0.90, 0.26)] as Array[Vector2]).slice(0, 6):
				var n := found.size()
				found.append([spot(one.x, one.y + down) + Vector2(0.0, 4.0 * sin(time * 0.8 + n)), (22.0 if n % 2 else 16.0) + 2.0 * more, 0.25 * sin(time * 0.4 + n)])
		Visits.Way.HOLD:
			for one: Vector2 in [Vector2(0.37, 0.22), Vector2(0.885, 0.62), Vector2(0.35, 0.69)]:
				for n in 5 + more:
					var turn := TAU * n / (5 + more) + 0.12 * sin(time * 0.5 + one.x * 9.0)
					found.append([spot(one.x, one.y) + Vector2.from_angle(turn) * 27.0, 15.0, turn + PI * 0.5])
		Visits.Way.TAP:
			for n in 7 + more:
				found.append([spot(0.43 + 0.052 * n, 0.69 + 0.035 * sin(n * 2.3)) + Vector2(3.0 * sin(time * 0.6 + n * 2.0), 6.0 * sin(time * 0.9 + n * 1.3)), 12.0 + 5.0 * fposmod(n * 0.618, 1.0), 0.15 * sin(time + n)])
		Visits.Way.CIRCLE:
			for n in 9 + more:
				var turn := TAU * n / (9 + more) + time * 0.10
				found.append([spot(0.79, 0.47) + Vector2.from_angle(turn) * Vector2(80.0, 62.0), 14.0, turn + PI * 0.5])
	return found


func _draw() -> void:
	if where == 0:
		return
	for call in Visits.EACH:
		var dress := pool.traces[Visits.at(where, call)]
		if dress and grown[call] > 0.0:
			paint(call, dress)


func paint(call: int, dress: int) -> void:
	var all := pieces(call)
	var way: Visits.Way = Visits.info(where, call).way
	var hue := Emblem.hue(where, dress)
	var line := PackedVector2Array()
	for one in all:
		line.append(one[0])
	if way == Visits.Way.DRAW and grown[call] * all.size() >= 2.0:
		var part := line.slice(0, ceili(grown[call] * all.size()))
		draw_polyline(part, Color(hue, 0.22), 9.0, true)
		draw_polyline(part, Color(hue.lerp(Color.WHITE, 0.4), 0.75), 2.2, true)
	elif way == Visits.Way.CIRCLE:
		line.append(line[0])
		draw_polyline(line, Color(hue, 0.35 * grown[call]), 2.0, true)
	for n in all.size():
		var there := clampf(grown[call] * all.size() - n, 0.0, 1.0)
		if there <= 0.0:
			break
		var at: Vector2 = all[n][0]
		var wide: float = all[n][1] * (0.5 + 0.5 * there)
		var kind := Emblem.kind_of(where, dress, n)
		var tone := Looks.HUES[kind]
		var bright := there * (0.86 + 0.14 * sin(time * 1.4 + n * 1.7))
		draw_texture_rect(Textures.glow, Rect2(at - Vector2.ONE * wide * 2.5, Vector2.ONE * wide * 5.0), false, Color(tone, 0.48 * bright))
		if way == Visits.Way.STAY and kind != 5:
			draw_line(at - Vector2(0.0, wide * 0.8), at - Vector2(14.0, 90.0 + wide), Color(tone, 0.30 * there), 1.6, true)
		elif way == Visits.Way.TAP:
			draw_circle(at, wide * 1.55, Color(tone, 0.16 * bright), true, -1.0, true)
			draw_arc(at, wide * 1.55, 0.0, TAU, 26, Color(tone.lerp(Color.WHITE, 0.35), 0.75 * bright), 1.8, true)
			draw_circle(at + Vector2(-0.6, -0.8) * wide, wide * 0.17, Color(1.0, 1.0, 1.0, 0.7 * bright), true, -1.0, true)
			wide *= 0.85
		Emblem.motif(self, kind, at, wide, all[n][2], Color(tone.lerp(Color.WHITE, 0.10), 0.90 * bright), time * 1.6 + n)
