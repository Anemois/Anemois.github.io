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
	## only here for the season of its species, and on its way out again
	var guest := false
	var leaving := false
	## seconds until its turn to molt, or -1; and how new its skin is, 1 to 0
	var turn := -1.0
	var fresh := 0.0
	## where living together pulls it (INF: wherever it likes), how much faster it swims, and how afraid it is
	var goal := Vector2.INF
	var haste := 1.0
	var fear := 0.0
	## 0 to 1, slides after the goal: small and pale because something is missing; or well fed
	var dim := 0.0
	var dim_goal := 0.0
	var plump := 0.0
	## it sits under a bell, which carries it along (scene/company/roof.gd)
	var housed := false
	## a hunt moves it (scene/company/chase.gd)
	var driven := false
	## so full that nothing startles it
	var calm := false
	## on its way out for good, or still coming in for so many seconds; and how far below it is, 0 here to 1 out of sight
	var out := false
	var arrive := 0.0
	var gate := Vector2.INF
	var sinks := false
	var deep := 0.0


## a creature reached its mote: where, and which kind
signal ate(at: Vector2, kind: int)
## one of them slipped out of its old skin: the nth of so many
signal shed(at: Vector2, kind: int, n: int, of: int)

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
## how tight the skins are, 0 to 1: slides after Pool.ripe
var tight: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
## what those who wait for their turn still look like: how many molts, how large, how tight
var old_molts: Array[int] = [0, 0, 0, 0, 0, 0]
var old_scales: Array[float] = [1.0, 1.0, 1.0, 1.0, 1.0, 1.0]
var turns: Array[int] = [0, 0, 0, 0, 0, 0]
var turned: Array[int] = [0, 0, 0, 0, 0, 0]
var husks := Husks.new()
var rng := RandomNumberGenerator.new()
## the depth in view, the species that live there now, and who had moved where when that was last looked up
var where := 0
var kinds: Array[int] = []
var lodged: Array[int] = []
## the way down in the middle of the picture
var hole := Vector2(640, 330)
## fear and hurry shake whoever sits under a bell out of it
signal startled(at: Vector2, strength: float)
## how strongly bodies light up the water around them
var shine := 1.0
var hungry := 1.0
var clock := 0.0
## the species in season or -1, and the afterglow of a catch: 0 to 1, slides
var season := -1
var after := 0.0
var young: Young
## they lie still around what they laid until somebody touches the water, or a while has passed: 1 asleep, 0 awake
var rest := 0.0
var asleep := false
var dozed := 0.0


func _init() -> void:
	glow = Node2D.new()
	glow.material = Textures.additive()
	glow.draw.connect(paint_glow)
	add_child(glow)
	young = Young.new(self)
	add_child(young)
	add_child(husks)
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
		if one.kind == kind and not one.guest and not one.out:
			sum += 1
	return sum


## A season begins or ends: more of its species drop in for it, and swim off again.
func show_season(kind: int) -> void:
	season = kind
	for one in all:
		one.leaving = one.guest and not one.driven and one.kind != kind
	if kind >= 0 and kinds.has(kind):
		for i in [7, 5, 4, 3, 3, 2][kind]:
			hatch(kind).guest = true
			all[-1].born = -0.25 * i


## One of them splits: returns where, or INF when none of its kind is in view.
func split(kind: int) -> Vector2:
	var some := all.filter(func(one: Creature) -> bool: return one.kind == kind and one.born >= 1.0)
	if some.is_empty():
		return Vector2.INF
	var one: Creature = some[rng.randi() % some.size()]
	var way := Vector2.from_angle(one.heading).orthogonal()
	one.flash = 1.4
	one.born = 0.45
	one.speed += way * 90.0
	return one.at


## Another place: its own creatures, already at home.
func move_to(place: int, pool: Pool, coming: Array[int]) -> void:
	where = place
	all.clear()
	young.clear()
	husks.clear()
	tight.fill(0.0)
	season = -1
	look_up(pool)
	match_to(pool, Vector2.INF, coming)
	for one in all:
		one.born = 1.0
		one.flash = 0.0
	for layer in layers:
		layer.queue_redraw()


## A guest of a species that lives elsewhere looks as it does at home.
func dress(pool: Pool, kind: int) -> void:
	if not kinds.has(kind):
		molts[kind] = pool.worn(kind)
		scales[kind] = Looks.scale(kind, pool.count(kind), molts[kind])


## Makes the place show what the rules say. at: where a new one hatches (a random place without it).
## coming: kinds that the rules count already but that still have to arrive.
func match_to(pool: Pool, at := Vector2.INF, coming: Array[int] = []) -> void:
	for kind in kinds:
		molts[kind] = pool.worn(kind)
		var swarm := pool.has("budding") and pool.swarming() == kind
		scales[kind] = Looks.scale(kind, pool.count(kind), molts[kind], swarm)
		for n in Looks.shown(kind, pool.count(kind) - coming.count(kind), swarm) - number(kind):
			hatch(kind, at)
	young.match_to(pool, coming, at)


func look_up(pool: Pool) -> void:
	lodged = pool.lodgers.duplicate()
	kinds = Company.living(pool, where)


## Somebody has moved: they leave, one after the other, or come in. True when anything changed here.
func follow(pool: Pool) -> bool:
	if pool.lodgers == lodged:
		return false
	var before := kinds
	look_up(pool)
	for kind in before:
		if not kinds.has(kind):
			var deeper := Company.at(pool, kind) > where
			for one in all:
				if one.kind == kind:
					send(one, deeper)
	for kind in kinds:
		if before.has(kind):
			continue
		# whoever was still on the way out turns round
		for one in all:
			if one.kind == kind and one.out:
				one.out = false
				one.arrive = 2.0
				one.goal = place()
		var from := all.size()
		match_to(pool)
		var below := where == 0 or Pool.place_of(kind) > where
		for i in range(from, all.size()):
			come_in(all[i], below, 0.45 * (i - from))
	return true


## The way out: down through the hole, or over the upper edge.
func door(one: Creature, below: bool) -> Vector2:
	return hole + Vector2.from_angle(one.wander) * 26.0 if below else Vector2(clampf(one.at.x, area.position.x + 160.0, area.end.x - 160.0), -120.0)


func send(one: Creature, below: bool) -> void:
	one.out = true
	one.housed = false
	one.arrive = 9.0
	one.sinks = below
	one.gate = door(one, below)
	one.goal = one.gate


func come_in(one: Creature, below: bool, late: float) -> void:
	one.goal = one.at
	one.gate = door(one, below)
	one.at = one.gate
	one.sinks = below
	one.deep = 1.0 if below else 0.0
	one.born = -late
	one.arrive = 5.0 + late
	one.heading = (one.goal - one.at).angle()
	if one.kind == 4:
		one.chain = Eel.start(one.at, one.heading)


## Those who move swim to where they are going. False once one is gone.
func travel(one: Creature, delta: float) -> bool:
	if one.born < 0.0:
		return true
	one.arrive -= delta
	one.haste = [2.6, 4.0, 4.6, 13.0, 2.6, 2.6][one.kind]
	if one.out:
		var near := one.at.distance_to(one.gate) < 60.0
		if one.sinks and near:
			one.deep = minf(1.0, one.deep + delta * 1.1)
		if one.deep >= 1.0 or not one.sinks and one.at.y < -70.0:
			return false
		if one.arrive < 0.0:
			# it takes too long: it fades
			one.born -= delta * 2.0
			return one.born > 0.0
	else:
		one.deep = maxf(0.0, one.deep - delta * 0.7)
		if one.arrive <= 0.0 or one.at.distance_to(one.goal) < 40.0:
			one.arrive = 0.0
			one.deep = 0.0
	return true


## All of a species molt, one after the other: a wave that starts in the middle of the shoal. Call it before the rules'
## new look comes in with match_to. Returns the seconds it takes.
func molt(kind: int) -> float:
	var some := all.filter(func(one: Creature) -> bool: return one.kind == kind and not one.leaving)
	if some.is_empty():
		return 0.0
	old_molts[kind] = molts[kind]
	old_scales[kind] = scales[kind]
	var middle := Vector2.ZERO
	for one: Creature in some:
		middle += one.at / some.size()
	some.sort_custom(func(a: Creature, b: Creature) -> bool: return a.at.distance_squared_to(middle) < b.at.distance_squared_to(middle))
	var step := clampf(1.7 / some.size(), 0.11, 0.42)
	for i in some.size():
		some[i].turn = 0.30 + step * i
	turns[kind] = some.size()
	turned[kind] = 0
	return 0.30 + step * some.size()


## Its turn: the skin drifts off, and it comes out larger.
func slip_out(one: Creature) -> void:
	one.turn = -1.0
	one.fresh = 1.0
	one.flash = 1.8
	husks.add(one, Looks.RADIUS[one.kind] * old_scales[one.kind], old_molts[one.kind])
	one.speed += Vector2.from_angle(one.heading) * 70.0
	turned[one.kind] += 1
	shed.emit(one.at, one.kind, turned[one.kind], turns[one.kind])


## How large it is now. Out of the old skin it swells, a little too much at first.
func size_of(one: Creature) -> float:
	if one.turn >= 0.0:
		return old_scales[one.kind] * (1.0 + 0.10 * maxf(0.0, 1.0 - one.turn * 2.5))
	if one.fresh <= 0.0:
		return scales[one.kind]
	var t := 1.0 - one.fresh
	return lerpf(old_scales[one.kind] * 0.82, scales[one.kind], minf(t * 3.0, 1.0)) * (1.0 + 0.42 * sin(PI * minf(t * 1.6, 1.0)))


func tight_of(one: Creature) -> float:
	return 1.0 if one.turn >= 0.0 else (tight[one.kind] if one.fresh <= 0.0 else 0.0)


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
	startled.emit(at, strength)
	for one in all:
		var away := one.at - at
		var far := away.length()
		if far < 150.0 and one.kind != 3 and not one.calm and not one.driven:
			one.speed += away / maxf(far, 1.0) * (150.0 - far) * strength * 0.9


func advance(delta: float, motes: Motes) -> void:
	clock += delta
	rest = move_toward(rest, float(asleep), delta * 1.4)
	dozed = dozed + delta if asleep else 0.0
	if dozed > 25.0:
		asleep = false
	hungry -= delta
	for kind in 6:
		molt_flash[kind] = maxf(0.0, molt_flash[kind] - delta * 0.6)
	husks.advance(delta)
	var chooser := -1
	if hungry <= 0.0 and all and not asleep:
		# one at a time gets an appetite, so the water never empties at once
		hungry = rng.randf_range(0.5, 1.1)
		chooser = rng.randi() % all.size()
	for i in range(all.size() - 1, -1, -1):
		if all[i].leaving:
			all[i].born -= delta * 2.2
			if all[i].born <= 0.0:
				all.remove_at(i)
				chooser = -1
		elif (all[i].out or all[i].arrive > 0.0) and not travel(all[i], delta):
			var kind := all[i].kind
			all.remove_at(i)
			young.gone(kind, kinds)
			chooser = -1
	for i in all.size():
		var one := all[i]
		var kind := one.kind
		one.born = minf(one.born + delta * 0.9, 1.0)
		one.flash = maxf(0.0, one.flash - delta * 1.6)
		one.fresh = maxf(0.0, one.fresh - delta * 0.75)
		one.dim = move_toward(one.dim, one.dim_goal, delta * 0.8)
		if one.turn >= 0.0:
			one.turn -= delta
			if one.turn < 0.0:
				slip_out(one)
		one.beat = fposmod(one.beat + delta * TEMPO[kind] * one.tempo, 1.0)
		if one.housed or one.driven:
			one.target = -1
			if one.kind == 4:
				Eel.follow(one.chain, one.at, Eel.GAP * scales[4])
			continue
		if one.born < 0.0:
			continue
		if i == chooser and one.target < 0 and not one.goal.is_finite():
			one.target = motes.nearest(one.at, SIGHT)
			one.patience = 6.0
		steer(one, delta, motes)
		one.at += one.speed * delta
		if kind == 4:
			Eel.follow(one.chain, one.at, Eel.GAP * lerpf(scales[kind], size_of(one), 0.5) * one.born)
	keep_apart(delta)
	young.advance(delta)
	glow.queue_redraw()
	for layer in layers:
		layer.queue_redraw()


## A bell with a light in it keeps further away from the others, or they melt into one.
func room_of(one: Creature) -> float:
	return Looks.ROOM[one.kind] * scales[one.kind] * (1.0 + (0.7 * one.plump if one.kind == 2 else 0.0))


## Nobody likes to be swum over: close ones drift apart.
func keep_apart(delta: float) -> void:
	for i in all.size():
		var one := all[i]
		var room := room_of(one)
		for n in range(i + 1, all.size()):
			var other := all[n]
			if one.housed or other.housed or one.driven or other.driven or one.deep > 0.0 or other.deep > 0.0:
				continue
			var near := room + room_of(other)
			var away := one.at - other.at
			var far := away.length_squared()
			if far < near * near and far > 0.01:
				far = sqrt(far)
				var push := away / far * (near - far) * 3.0 * delta
				one.speed += push * (0.3 if one.kind == 3 else 1.0)
				other.speed -= push * (0.3 if other.kind == 3 else 1.0)


func steer(one: Creature, delta: float, motes: Motes) -> void:
	var kind := one.kind
	var pace := PACE[kind] * one.haste
	# the long ones wander in wider bends
	var bend := 0.45 if kind >= 4 else 1.0
	var wish := one.heading + (sin(clock * 0.31 * one.tempo + one.wander) * 0.9 + sin(clock * 0.83 + one.wander * 3.0) * 0.5) * bend

	if one.goal.is_finite():
		one.target = -1
		var to := one.goal - one.at
		wish = to.angle()
		pace *= clampf(to.length() / (30.0 + 20.0 * float(kind == 4)), 0.08, 1.0)
	elif one.target >= 0:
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
	if edge > 0.82 and not one.goal.is_finite():
		wish = lerp_angle(wish, (-out).angle(), clampf((edge - 0.82) * 4.0, 0.0, 1.0))

	one.heading = rotate_toward(one.heading, wish, TURN[kind] * delta * (2.0 if one.target >= 0 and kind != 4 else 1.0) * (maxf(1.0, one.haste) if one.goal.is_finite() else 1.0))

	match kind:
		0:
			# hums: small darts
			pace *= 0.55 + 0.9 * maxf(0.0, sin(one.beat * TAU))
		2:
			# one push with every squeeze of the bell
			pace *= 0.35 + 1.5 * maxf(0.0, -sin(one.beat * TAU + 0.6))
		4:
			one.heading += sin(one.beat * TAU) * 1.2 * delta
	var goal := Vector2.from_angle(one.heading) * pace * (1.0 - 0.85 * rest)
	one.speed = one.speed.lerp(goal, 1.0 - exp(-2.6 * delta))


## Hatching: grows with a little overshoot.
func growth(one: Creature) -> float:
	var t := maxf(one.born, 0.0)
	return 1.0 - pow(1.0 - t, 3.0) * cos(t * 9.0)


## Larger when it is well off, small when it hides, is ill at ease or far below.
func body(one: Creature) -> float:
	return (1.0 + (0.48 if one.kind == 1 else 0.30) * one.plump) * (1.0 - 0.20 * one.dim) * (1.0 - 0.6 * one.deep) * (0.62 if one.housed else 1.0)


func paint_glow() -> void:
	for one in all:
		var kind := one.kind
		var wide := (Looks.RADIUS[kind] if kind != 4 else 46.0) * scales[kind] * (1.9 + minf(one.flash, 1.3) * 0.7) * (0.8 + 0.2 * shine)
		var strength := (0.30 if kind != 5 else 0.22) + minf(one.flash, 1.0) * 0.35 + molt_flash[kind] * 0.5
		strength += 0.13 * after * (0.8 + 0.2 * sin(clock * 5.0 + one.wander))
		wide *= 1.0 + 0.18 * after
		if kind == season:
			strength += 0.10
			wide *= 1.12
		# the light in a tight skin shines out of it: this is what one sees from the other side of the room
		var near := tight_of(one)
		var tone := Looks.HUES[kind].lerp(Style.GOLD, 0.35 * after)
		if near > 0.0:
			var throb := sin(clock * (2.0 + 4.0 * float(near >= 1.0)) + one.wander * 0.2)
			strength += near * near * (0.34 + 0.12 * throb)
			wide *= 1.0 + 0.30 * near * near + 0.05 * near * throb
			tone = tone.lerp(Looks.ACCENTS[kind].lerp(Color.WHITE, 0.25), 0.7 * near)
		var at := one.at if kind != 4 else one.chain[4]
		strength *= (1.0 - one.deep) * (1.0 - 0.75 * one.dim) * (0.5 if one.housed else 1.0) * (1.0 + (0.7 if kind == 1 else 0.0) * one.plump)
		wide *= body(one)
		glow.draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false,
			Color(tone, strength * maxf(one.born, 0.0) * shine * (1.0 - (0.6 - 0.45 * near) * rest)))


func paint(layer: Node2D, kind: int) -> void:
	for one in all:
		if one.kind != kind:
			continue
		var near := tight_of(one)
		var info := Looks.info(one.beat, molts[kind] if one.turn < 0.0 else old_molts[kind], one.flash * 0.6 + molt_flash[kind] + after * 0.40 + (0.25 if kind == season else 0.0), clampf(one.born * 3.0, 0.0, 1.0) * (1.0 - one.deep) * (1.0 - 0.45 * one.dim), near)
		if kind == 1:
			info.b += 0.35 * one.plump
		var wide := Looks.RADIUS[kind] * size_of(one) * growth(one) * body(one)
		# at the very end they shiver
		var at := one.at
		if near >= 1.0:
			at += Vector2(sin(clock * 41.0 + one.wander), cos(clock * 37.0 + one.wander * 2.0)) * (0.7 if one.turn < 0.0 else 2.2)
		if one.fear > 0.0:
			at += Vector2(sin(clock * 37.0 + one.wander), cos(clock * 43.0 + one.wander)) * 1.6 * one.fear
		if kind == 4:
			Eel.paint(layer.get_canvas_item(), one.chain, wide, info)
			continue
		# a starfish turns slowly, whatever way it crawls; a jelly just drifts
		var turn := one.heading
		if kind == 3:
			turn = one.wander + clock * 0.03 * one.tempo
		layer.draw_set_transform(at, turn)
		layer.draw_rect(Rect2(-wide, -wide, wide * 2.0, wide * 2.0), info)
