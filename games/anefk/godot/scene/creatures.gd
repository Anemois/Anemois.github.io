class_name Creatures
extends Node2D
## Everything that lives in the place in view: how it moves, looks for motes and gets drawn.


class Creature:
	var kind := 0
	var at := Vector2.ZERO
	var speed := Vector2.ZERO
	var heading := 0.0
	var beat := 0.0
	var tempo := 1.0
	var born := 0.0
	var flash := 0.0
	var target := -1
	var patience := 0.0
	var wander := 0.0
	var chain := PackedVector2Array()


## a creature reached its mote: where, and which kind
signal ate(at: Vector2, kind: int)

const PACE: Array[float] = [46.0, 24.0, 26.0, 7.0, 62.0, 40.0]
const TURN: Array[float] = [4.5, 1.3, 1.2, 0.5, 1.15, 0.7]
const TEMPO: Array[float] = [0.9, 0.55, 0.42, 0.16, 0.7, 0.24]
const SIGHT := 210.0

var all: Array[Creature] = []
var layers: Array[Node2D] = []
var glow: Node2D
var area := Rect2(100, 100, 1000, 500)
var scales: Array[float] = [1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
var molts: Array[int] = [0, 0, 0, 0, 0, 0]
var molt_flash: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var rng := RandomNumberGenerator.new()
## the depth in view: only its species are here
var where := 0
## how strongly bodies light up the water around them
var shine := 1.0
var hungry := 1.0
var clock := 0.0


func _init() -> void:
	glow = Node2D.new()
	glow.material = Textures.additive()
	glow.draw.connect(paint_glow)
	add_child(glow)
	# the floor dwellers first, the small swimmers on top
	for kind: int in [3, 5, 1, 2, 4, 0]:
		var layer := Node2D.new()
		layer.material = Looks.material(kind)
		layer.draw.connect(paint.bind(layer, kind))
		layers.append(layer)
		add_child(layer)


func number(kind: int) -> int:
	var sum := 0
	for one in all:
		if one.kind == kind:
			sum += 1
	return sum


## Another place: its own creatures, already at home.
func move_to(place: int, pool: Pool, coming: Array[int]) -> void:
	where = place
	all.clear()
	match_to(pool, Vector2.INF, coming)
	for one in all:
		one.born = 1.0
		one.flash = 0.0
	for layer in layers:
		layer.queue_redraw()


## Makes the place show what the rules say. at: where a new one hatches (a random place without it).
## coming: kinds that the rules count already but that still have to arrive.
func match_to(pool: Pool, at := Vector2.INF, coming: Array[int] = []) -> void:
	for kind in Pool.kinds_in(where):
		molts[kind] = pool.molts[kind]
		scales[kind] = Looks.scale(kind, pool.count(kind), pool.molts[kind])
		for n in Looks.shown(kind, pool.count(kind) - coming.count(kind)) - number(kind):
			hatch(kind, at)


func hatch(kind: int, at := Vector2.INF) -> Creature:
	var one := Creature.new()
	one.kind = kind
	one.at = at if at.is_finite() else place()
	one.heading = rng.randf() * TAU
	one.beat = rng.randf()
	one.tempo = rng.randf_range(0.85, 1.15)
	one.wander = rng.randf() * 100.0
	one.flash = 1.0
	if kind == 4:
		one.chain = Eel.start(one.at, one.heading)
	all.append(one)
	return one


## Somewhere with room: the best of a few random spots.
func place() -> Vector2:
	var best := area.get_center()
	var most := -1.0
	for tries in 7:
		var turn := rng.randf() * TAU
		var at := area.get_center() + Vector2(cos(turn), sin(turn)) * area.size * 0.5 * rng.randf_range(0.2, 0.88)
		var room := INF
		for one in all:
			room = minf(room, one.at.distance_squared_to(at))
		if room > most:
			best = at
			most = room
	return best


## The water moved: what is near gets pushed and startled.
func startle(at: Vector2, strength: float) -> void:
	for one in all:
		var away := one.at - at
		var far := away.length()
		if far < 150.0 and one.kind != 3:
			one.speed += away / maxf(far, 1.0) * (150.0 - far) * strength * 0.9


func advance(delta: float, motes: Motes) -> void:
	clock += delta
	hungry -= delta
	for kind in 6:
		molt_flash[kind] = maxf(0.0, molt_flash[kind] - delta * 0.6)
	var chooser := -1
	if hungry <= 0.0 and all:
		# one at a time gets an appetite, so the water never empties at once
		hungry = rng.randf_range(0.5, 1.1)
		chooser = rng.randi() % all.size()
	for i in all.size():
		var one := all[i]
		var kind := one.kind
		one.born = minf(one.born + delta * 0.9, 1.0)
		one.flash = maxf(0.0, one.flash - delta * 1.6)
		one.beat = fposmod(one.beat + delta * TEMPO[kind] * one.tempo, 1.0)
		if i == chooser and one.target < 0:
			one.target = motes.nearest(one.at, SIGHT)
			one.patience = 6.0
		steer(one, delta, motes)
		one.at += one.speed * delta
		if kind == 4:
			Eel.follow(one.chain, one.at, Eel.GAP * scales[kind] * one.born)
	keep_apart(delta)
	glow.queue_redraw()
	for layer in layers:
		layer.queue_redraw()


## Nobody likes to be swum over: close ones drift apart.
func keep_apart(delta: float) -> void:
	for i in all.size():
		var one := all[i]
		var room := Looks.ROOM[one.kind] * scales[one.kind]
		for n in range(i + 1, all.size()):
			var other := all[n]
			var near := room + Looks.ROOM[other.kind] * scales[other.kind]
			var away := one.at - other.at
			var far := away.length_squared()
			if far < near * near and far > 0.01:
				far = sqrt(far)
				var push := away / far * (near - far) * 3.0 * delta
				one.speed += push * (0.3 if one.kind == 3 else 1.0)
				other.speed -= push * (0.3 if other.kind == 3 else 1.0)


func steer(one: Creature, delta: float, motes: Motes) -> void:
	var kind := one.kind
	var pace := PACE[kind]
	# the long ones wander in wider bends
	var bend := 0.45 if kind >= 4 else 1.0
	var wish := one.heading + (sin(clock * 0.31 * one.tempo + one.wander) * 0.9 + sin(clock * 0.83 + one.wander * 3.0) * 0.5) * bend

	if one.target >= 0:
		one.patience -= delta
		if one.target >= motes.places.size() or motes.held[one.target] or one.patience < 0.0:
			one.target = -1
		else:
			var to := motes.places[one.target] - one.at
			wish = to.angle()
			pace *= 1.6
			if to.length() < 12.0 + Looks.RADIUS[kind] * 0.35:
				ate.emit(motes.places[one.target], kind)
				motes.nibble(one.target)
				one.target = -1
				one.flash = 1.0

	# back towards the middle when it gets too close to the rocks
	var out := (one.at - area.get_center()) / (area.size * 0.5)
	var edge := out.length()
	if edge > 0.82:
		wish = lerp_angle(wish, (-out).angle(), clampf((edge - 0.82) * 4.0, 0.0, 1.0))

	one.heading = rotate_toward(one.heading, wish, TURN[kind] * delta * (2.0 if one.target >= 0 and kind != 4 else 1.0))

	match kind:
		0:
			# hums: small darts
			pace *= 0.55 + 0.9 * maxf(0.0, sin(one.beat * TAU))
		2:
			# one push with every squeeze of the bell
			pace *= 0.35 + 1.5 * maxf(0.0, -sin(one.beat * TAU + 0.6))
		4:
			one.heading += sin(one.beat * TAU) * 1.2 * delta
	var goal := Vector2.from_angle(one.heading) * pace
	one.speed = one.speed.lerp(goal, 1.0 - exp(-2.6 * delta))


## Hatching: grows with a little overshoot.
func growth(one: Creature) -> float:
	var t := one.born
	return 1.0 - pow(1.0 - t, 3.0) * cos(t * 9.0)


func paint_glow() -> void:
	for one in all:
		var kind := one.kind
		var wide := (Looks.RADIUS[kind] if kind != 4 else 46.0) * scales[kind] * (1.9 + one.flash * 0.7) * (0.8 + 0.2 * shine)
		var strength := (0.30 if kind != 5 else 0.22) + one.flash * 0.35 + molt_flash[kind] * 0.5
		var at := one.at if kind != 4 else one.chain[4]
		glow.draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false,
			Color(Looks.HUES[kind], strength * one.born * shine))


func paint(layer: Node2D, kind: int) -> void:
	for one in all:
		if one.kind != kind:
			continue
		var info := Looks.info(one.beat, molts[kind], one.flash * 0.6 + molt_flash[kind], minf(one.born * 3.0, 1.0))
		var wide := Looks.RADIUS[kind] * scales[kind] * growth(one)
		if kind == 4:
			Eel.paint(layer.get_canvas_item(), one.chain, wide, info)
			continue
		# a starfish turns slowly, whatever way it crawls; a jelly just drifts
		var turn := one.heading
		if kind == 3:
			turn = one.wander + clock * 0.03 * one.tempo
		layer.draw_set_transform(one.at, turn)
		layer.draw_rect(Rect2(-wide, -wide, wide * 2.0, wide * 2.0), info)
