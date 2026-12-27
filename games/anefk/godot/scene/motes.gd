class_name Motes
extends Node2D
## The drifting plankton. The hand gathers it and creatures nibble at it (a nibbled mote drifts in again
## elsewhere, so they never take anything from the player). Whoever leads the water decides what the motes
## become: big amber ones, spawn, stars, giants, or motes on strings.

const COLOR := Color(0.83, 0.95, 0.50)
const WOKEN_HUE := Color(0.80, 0.93, 1.0)
const CATCH := 50.0
## what a mote can be, all of them at once too
const AMBER := 1
const STAR := 2
const GIANT := 4
const SPAWN := 8
## light that something in the Pool woke (rules/stirs.gd): a plain mote in any water, and nobody else eats it
const WOKEN := 16
## the space between two motes on a string, and the most strings and giants there are
const LINK := 25.0
const STRINGS := 7
const GIANTS := 6


## A string that hangs in the water: its motes keep to their places on it.
class Strand:
	var at := Vector2.ZERO
	var seed_of := 0.0
	var number := 0


var places := PackedVector2Array()
var speeds := PackedVector2Array()
## 0 to 1 while a new one fades in
var ages := PackedFloat32Array()
var seeds := PackedFloat32Array()
var kinds := PackedInt32Array()
## the string a mote hangs on, 0 for none, and how far down
var threads := PackedInt32Array()
var ranks := PackedInt32Array()
var held: Array[bool] = []
## what a woken mote is tied to, and where that wants it: free, a line that lies in the water, whoever tows it, the
## lantern, or the trail of a hunt, which one catch takes whole. stays: the seconds until it sinks
enum {FREE, LINE, TOWED, TAIL, CHARGED}
var ties := PackedInt32Array()
var homes := PackedVector2Array()
var stays := PackedFloat32Array()
## how many there are of them, what one counts for here, and whether the lantern is close to what tows them
var woken := 0
var plain := 1.0
var beside := false
## how many plain ones a charged one counts for, and whether a lantern keeps the trail alight: then it doesn't fade
var charge := 1.0
var kept := false
## the nearest motes glint after an empty catch: where that was, and what is left of it, 1 to 0
var missed := Vector2.ZERO
var glint := 0.0
var strings := {}
var next_string := 1
var next := 0.0
var next_turn := 0.0
var time := 0.0
## the colour of the light here, and where the water carries it
var tint := COLOR
var current := Vector2.ZERO
## how strongly each species' verb works here (Pool.verb), and the Frills that trail spawn: [at, heading]
var verbs: Array[float] = [0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
var sowers: Array[Array] = []
## the Pool's whirl: it reaches this far, 0 when there is none
var whirl := Vector2.ZERO
var whirl_reach := 0.0
var area := Rect2(100, 100, 1000, 500)
var rng := RandomNumberGenerator.new()


func _init() -> void:
	material = Textures.additive()


## How many times as many motes as in plain water.
func crowd() -> float:
	return (1.0 + 1.6 * verbs[Lead.SOW]) * (1.0 + 0.45 * verbs[Lead.STRING]) * (1.0 + 0.25 * verbs[Lead.ARC]) * (1.0 - 0.25 * verbs[Lead.WARM]) * (1.0 - 0.25 * verbs[Lead.GIANT])


func most() -> int:
	return mini(roundi(Balance.MOTE_MAX * crowd()), 78)


## How many of them are spawn. Strings need motes too.
func eggs() -> int:
	return roundi(most() * verbs[Lead.SOW] * (0.65 - 0.25 * verbs[Lead.STRING]))


## Few of them, a few more where there is more of everything.
func giants() -> int:
	return mini(roundi(3.8 * verbs[Lead.GIANT] * crowd()), GIANTS)


func fill(amount: int) -> void:
	while places.size() < amount:
		add(spot())


func spot() -> Vector2:
	var turn := rng.randf() * TAU
	return area.get_center() + Vector2(cos(turn), sin(turn)) * area.size * 0.5 * sqrt(rng.randf_range(0.02, 1.0))


func add(at: Vector2) -> void:
	places.append(at)
	speeds.append(Vector2.from_angle(rng.randf() * TAU) * 14.0)
	ages.append(0.0)
	seeds.append(rng.randf() * 100.0)
	kinds.append(roll())
	threads.append(0)
	ranks.append(0)
	held.append(false)
	ties.append(FREE)
	homes.append(at)
	stays.append(INF)


## What a new mote becomes in this water.
func roll() -> int:
	var kind := 0
	if rng.randf() < 0.65 * verbs[Lead.WARM]:
		kind |= AMBER
	if rng.randf() < 0.55 * verbs[Lead.STAR]:
		kind |= STAR
	return kind


func number(kind: int) -> int:
	var sum := 0
	for one in kinds:
		if one & kind:
			sum += 1
	return sum


## How many plain motes this one counts for. again: with what a star pays the second time.
func weight(i: int, again := true) -> float:
	if kinds[i] & WOKEN:
		return plain * charge if ties[i] == CHARGED else plain
	return (Balance.AMBER if kinds[i] & AMBER else 1.0) * (Balance.GIANT if kinds[i] & GIANT else 1.0) * (1.0 + Balance.STAR_AGAIN if again and kinds[i] & STAR else 1.0)


## Another place: all of them anew, as if they had always been there.
func scatter() -> void:
	for list: Variant in [places, speeds, ages, seeds, kinds, threads, ranks, held, ties, homes, stays]:
		list.clear()
	strings.clear()
	whirl_reach = 0.0
	fill(roundi(Balance.MOTE_START * crowd()))
	for n in 60:
		turn_one()
	ages.fill(1.0)


## Plankton woken by the lantern: at full light at once.
func wake(at: Vector2) -> void:
	add(at)
	kinds[-1] &= ~GIANT
	ages[-1] = 0.75


## Light that something in the Pool woke. It sinks after some seconds, unless a lantern holds it.
func rouse(at: Vector2, seconds: float, speed := Vector2.ZERO, tie := FREE, rank := 0) -> void:
	add(at)
	kinds[-1] = WOKEN
	ages[-1] = 0.35
	speeds[-1] = speed
	stays[-1] = seconds
	ties[-1] = tie
	ranks[-1] = rank
	woken += 1


## How many of these are woken ones.
func count_woken(some: Array[int]) -> int:
	return some.filter(func(i: int) -> bool: return kinds[i] & WOKEN != 0).size()


## The nearest loose one, for whoever wants to swallow it, or -1.
func loose_near(to: Vector2, within: float) -> int:
	var best := -1
	for i in places.size():
		var far := places[i].distance_to(to)
		if far < within and not held[i] and ages[i] > 0.8 and kinds[i] & (GIANT | WOKEN | SPAWN) == 0 and threads[i] == 0:
			best = i
			within = far
	return best


func remove(i: int) -> void:
	var last := places.size() - 1
	for list: Variant in [places, speeds, ages, seeds, kinds, threads, ranks, held, ties, homes, stays]:
		list[i] = list[last]
		list.resize(last)


## A creature ate this one. An egg of a trail and a mote on a string grow again where they were, or trails and
## strings would soon be gone; a loose one drifts in again somewhere else.
func nibble(i: int) -> void:
	if kinds[i] & SPAWN and verbs[Lead.SOW] > 0.0 or threads[i] and verbs[Lead.STRING] > 0.0:
		ages[i] = -1.0
		return
	places[i] = spot()
	ages[i] = 0.0
	threads[i] = 0
	kinds[i] = 0
	kinds[i] = roll()


func nearest(to: Vector2, within: float) -> int:
	var best := -1
	var best_far := within * within
	for i in places.size():
		var far := places[i].distance_squared_to(to)
		if far < best_far and not held[i] and ages[i] > 0.8 and kinds[i] & (GIANT | WOKEN) == 0:
			best = i
			best_far = far
	return best


## Everything on the same strings as these comes along.
func with_strings(some: Array[int]) -> Array[int]:
	var hit := {}
	for i in some:
		if threads[i]:
			hit[threads[i]] = true
	var all := some.duplicate()
	if hit:
		for i in places.size():
			if hit.has(threads[i]) and not some.has(i):
				all.append(i)
	return all


## Does a ring around this point touch the trail of a hunt?
func on_trail(at: Vector2, ring: float) -> bool:
	return range(places.size()).any(func(i: int) -> bool: return ties[i] == CHARGED and places[i].distance_to(at) < ring)


## What letting go here catches, the nearest first: what is within reach, the strings those hang on, and where
## light leaps from them. A trail comes along whole once the ring touches it. Returns {found: [index, ...], leaps: [[from, to], ...]}.
func catch_at(at: Vector2, far: float, ring := 0.0) -> Dictionary:
	var found: Array[int] = []
	var trail := on_trail(at, ring)
	for i in places.size():
		if ties[i] == CHARGED:
			if trail:
				found.append(i)
		elif ages[i] > 0.0 and (places[i].distance_to(at) < far and ties[i] != LINE or ties[i] == TAIL or ties[i] == TOWED and beside):
			found.append(i)
	found.sort_custom(func(a: int, b: int) -> bool: return places[a].distance_squared_to(at) < places[b].distance_squared_to(at))
	found = with_strings(found)
	var leaps: Array[Array] = []
	var most_leaps := roundi(Balance.LEAPS * verbs[Lead.ARC])
	if most_leaps and found:
		var caught := PackedVector2Array()
		for i in found:
			caught.append(places[i])
		var free := PackedVector2Array()
		var which: Array[int] = []
		for i in places.size():
			if not found.has(i) and ages[i] > 0.0 and ties[i] != CHARGED:
				free.append(places[i])
				which.append(i)
		for pair in Lead.leaps(caught, free, most_leaps):
			leaps.append([pair[0], free[pair[1]]])
			if not found.has(which[pair[1]]):
				found.append(which[pair[1]])
		# a string that light hits comes along whole
		found = with_strings(found)
	return {"found": found, "leaps": leaps}


# --- what the verbs make of them

## One small change towards what the water should be, some times a second.
func turn_one() -> void:
	var loose: Array[int] = []
	var strung := 0
	for i in places.size():
		if threads[i]:
			strung += 1
		elif kinds[i] & WOKEN:
			continue
		elif not held[i] and not kinds[i] & GIANT and (not kinds[i] & SPAWN or verbs[Lead.SOW] == 0.0):
			loose.append(i)
	if strings.size() > ceili(STRINGS * verbs[Lead.STRING]):
		# nobody strings them up any more
		var id: int = strings.keys()[0]
		for i in places.size():
			if threads[i] == id:
				threads[i] = 0
		strings.erase(id)
	elif verbs[Lead.STRING] > 0.0 and loose.size() >= 5 and strings.size() < roundi(STRINGS * verbs[Lead.STRING]):
		hang(loose)
	elif loose and number(GIANT) < giants():
		# one rises from below
		var i := loose[rng.randi() % loose.size()]
		nibble(i)
		kinds[i] |= GIANT
		ages[i] = -0.6
	elif number(SPAWN) + 5 <= eggs() and places.size() - woken + 5 <= most():
		sow()
	elif loose and number(SPAWN) + 5 <= eggs():
		# plain ones make room for the next trail
		remove(loose[rng.randi() % loose.size()])
	elif places.size() - woken > most() + 2 and loose:
		remove(loose[rng.randi() % loose.size()])
	elif loose:
		# an old one becomes what a new one would be
		var i := loose[rng.randi() % loose.size()]
		var kind := roll()
		if kind != kinds[i] and (kind or verbs[Lead.WARM] + verbs[Lead.STAR] == 0.0):
			kinds[i] = kind
			ages[i] = 0.3


## Four to seven of the loose ones go on a new string.
func hang(loose: Array[int]) -> void:
	var one := Strand.new()
	one.at = spot() - Vector2(0.0, 60.0)
	one.at.y = maxf(one.at.y, area.position.y + 20.0)
	one.seed_of = rng.randf() * 100.0
	one.number = mini(rng.randi_range(4, 7), loose.size())
	strings[next_string] = one
	for n in one.number:
		var i: int = loose.pop_at(rng.randi() % loose.size())
		threads[i] = next_string
		ranks[i] = n
		ages[i] = -0.12 * n
		places[i] = hung(one, n)
	next_string += 1


func hung(on: Strand, rank: int) -> Vector2:
	return on.at + Vector2(sin(time * 0.9 + on.seed_of + rank * 0.55) * (3.0 + rank * 3.2), rank * LINK)


## A trail of spawn, behind a Frill when there is one.
func sow() -> void:
	var from := spot()
	var way := rng.randf() * TAU
	if sowers and rng.randf() < 0.5:
		var who: Array = sowers[rng.randi() % sowers.size()]
		from = who[0]
		way = who[1] + PI
	var same := rng.randf() * 100.0
	for n in 6:
		add(from + Vector2.from_angle(way) * (14.0 + 25.0 * n) + Vector2.from_angle(way + PI * 0.5) * sin(n * 1.15) * 19.0)
		# the same seed: they drift together and stay a trail
		seeds[-1] = same
		speeds[-1] = Vector2.ZERO
		kinds[-1] = (kinds[-1] & ~GIANT) | SPAWN
		ages[-1] = -0.1 * n


## Woken light goes again when its time is over.
func sink(delta: float) -> void:
	woken = 0
	for i in range(places.size() - 1, -1, -1):
		if kinds[i] & WOKEN == 0:
			continue
		if not held[i] and ties[i] == FREE or ties[i] == CHARGED and not kept:
			stays[i] -= delta
		if stays[i] <= 0.0:
			remove(i)
		else:
			woken += 1


func drift_strings(delta: float) -> void:
	var alive := {}
	var reeled := {}
	for i in places.size():
		if threads[i]:
			alive[threads[i]] = alive.get(threads[i], 0) + 1
			if held[i]:
				reeled[threads[i]] = true
	for id: int in strings.keys():
		var one: Strand = strings[id]
		if alive.get(id, 0) < 2:
			strings.erase(id)
			for i in places.size():
				if threads[i] == id:
					threads[i] = 0
			continue
		one.at += (Vector2(sin(time * 0.21 + one.seed_of), 0.4 * sin(time * 0.3 + one.seed_of * 2.0)) * 9.0 + current * 0.6) * delta
		var out := (one.at + Vector2(0.0, 70.0) - area.get_center()) / (area.size * 0.5)
		if out.length() > 1.05:
			one.at -= out * 26.0 * delta
	reeling = reeled


## strings that the lantern has got hold of: all of each comes in
var reeling := {}


## pull: how far the lantern reaches, 0 when nobody holds it. haste: a golden lantern draws faster.
func advance(delta: float, lantern: Vector2, pull: float, haste := 1.0) -> void:
	time += delta
	next -= delta
	if next <= 0.0:
		next += Balance.MOTE_EVERY / crowd()
		if places.size() - woken < most():
			if number(SPAWN) + 5 <= eggs():
				if places.size() - woken + 5 <= most():
					sow()
					next += Balance.MOTE_EVERY / crowd() * 5.0
			else:
				add(spot())
	next_turn -= delta
	if next_turn <= 0.0:
		next_turn = 0.3
		turn_one()
	if strings:
		drift_strings(delta)
	else:
		reeling = {}
	glint = maxf(0.0, glint - delta * 0.7)
	sink(delta)
	var middle := area.get_center()
	for i in places.size():
		ages[i] = minf(ages[i] + delta * 0.9, 1.0)
		var at := places[i]
		var speed := speeds[i]
		var to := lantern - at
		var far := to.length()
		var giant := kinds[i] & GIANT != 0
		held[i] = pull > 0.0 and far < CATCH and ties[i] != CHARGED
		if ties[i] == TAIL:
			if pull > 0.0:
				# a tail that follows wherever the lantern goes, and winds around it when it rests
				var goal := lantern + Vector2.from_angle(time * 1.9 - ranks[i] * 0.62) * (28.0 + 5.0 * ranks[i])
				speed = speed.lerp((goal - at) * maxf(8.0 - 0.42 * ranks[i], 2.6), 1.0 - exp(-14.0 * delta))
				held[i] = true
			else:
				ties[i] = FREE
		elif ties[i] != FREE:
			speed = (homes[i] - at) * 6.0
		elif pull > 0.0 and (far < pull or reeling.has(threads[i])):
			# inwards, and around: a spiral. A giant takes its time
			var way := to / maxf(far, 1.0)
			var inwards := clampf((far - 20.0) * 5.0, -60.0, 260.0 * haste * (0.33 if giant else 1.0))
			var wish := way * inwards + way.orthogonal() * (70.0 + 60.0 * maxf(0.0, 1.0 - far / pull)) * (0.25 if giant else 1.0)
			speed = speed.lerp(wish, 1.0 - exp(-(2.5 if giant else 7.0) * delta))
		elif threads[i]:
			speed = (hung(strings[threads[i]], ranks[i]) - at) * 3.0
		else:
			var turn := seeds[i] + time * 0.35 + at.x * 0.006
			var wish := Vector2(cos(turn), sin(turn * 1.3 + at.y * 0.007)) * (7.0 if giant else 15.0)
			wish += current * (0.4 if giant else 1.0)
			var out := (at - middle) / (area.size * 0.5)
			if out.length_squared() > 1.0:
				if current and out.x > 1.0 and kinds[i] & SPAWN:
					# a trail comes in again as a whole
					places[i].x -= area.size.x * 0.96
					ages[i] = -0.6
					continue
				if current and out.x > 1.0:
					# carried out of sight: another one comes in upstream
					nibble(i)
					places[i].x = area.position.x + rng.randf() * area.size.x * 0.3
					continue
				wish -= out * 30.0
			if whirl_reach > 0.0 and not kinds[i] & SPAWN:
				# spawn sticks together and stays out of it
				wish = turn_with(at, wish)
			speed = speed.lerp(wish, 1.0 - exp(-1.6 * delta))
		speeds[i] = speed
		places[i] = at + speed * delta
	queue_redraw()


## In the whirl: a pull from everywhere, and a circle to stay on inside.
func turn_with(at: Vector2, wish: Vector2) -> Vector2:
	var to := whirl - at
	var far := maxf(to.length(), 1.0)
	var way := to / far
	if far > whirl_reach:
		return wish + way * 16.0 * clampf(2.4 - far / whirl_reach, 0.0, 1.0)
	return way * clampf((far - 52.0) * 0.55, -30.0, 42.0) + way.orthogonal() * (34.0 + 30.0 * (1.0 - far / whirl_reach)) + wish * 0.35


# --- drawing

func hue_of(i: int) -> Color:
	if kinds[i] & WOKEN:
		return WOKEN_HUE if ties[i] != CHARGED else Looks.HUES[Lead.ARC]
	if kinds[i] & AMBER:
		return Color(1.0, 0.56, 0.14)
	if kinds[i] & GIANT:
		return Looks.HUES[Lead.GIANT]
	if kinds[i] & STAR:
		return Looks.HUES[Lead.STAR]
	if kinds[i] & SPAWN:
		return Looks.HUES[Lead.SOW]
	if threads[i]:
		return Looks.HUES[Lead.STRING]
	return tint.lerp(Looks.HUES[Lead.ARC], 0.6 * verbs[Lead.ARC])


func _draw() -> void:
	if strings:
		paint_strings()
	if verbs[Lead.ARC] > 0.0 and places.size() > 1:
		paint_flicker()
	if verbs[Lead.SOW] > 0.0:
		paint_trails()
	for i in places.size():
		var shine := maxf(ages[i], 0.0) * (0.75 + 0.25 * sin(time * 2.2 + seeds[i]))
		var kind := kinds[i]
		var at := places[i]
		var wide := 27.0 if not held[i] else 34.0
		var core := 8.5
		if kind & AMBER:
			wide *= 2.1
			core = 19.0
		elif kind & SPAWN:
			wide *= 0.8
			core = 7.5
		if kind & GIANT:
			paint_giant(i, shine, wide)
			continue
		if kind & WOKEN:
			# brighter and cooler than the others, and it flickers before it goes
			shine = maxf(ages[i], 0.0) * minf(stays[i] * 1.2, 1.0) * (0.88 + 0.12 * sin(time * 5.0 + seeds[i]))
			wide = 34.0 if ties[i] != TAIL else 25.0
			core = 11.0 if ties[i] != TAIL else 9.0
		elif glint > 0.0:
			var near := smoothstep(330.0, 60.0, at.distance_to(missed)) * sin(PI * glint)
			wide += 26.0 * near
			core += 7.0 * near
			shine = maxf(shine, near)
		var hue := hue_of(i)
		draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, Color(hue, 0.6 * shine))
		if kind & AMBER:
			# a drop of amber: a warm body with a bright rim
			draw_circle(at, 12.0, Color(1.0, 0.50, 0.10, 0.75 * shine), true, -1.0, true)
			draw_arc(at, 15.5, 0.0, TAU, 28, Color(1.0, 0.76, 0.36, 0.85 * shine), 2.2, true)
		elif kind & SPAWN:
			# an egg: a small coral bead
			draw_circle(at, 7.0, Color(hue, 0.95 * shine), true, -1.0, true)
		if kind & STAR:
			paint_star(at, core * (2.2 if kind & AMBER == 0 else 1.25), time * 0.5 + seeds[i], Color(hue.lerp(Color.WHITE, 0.12), shine))
			core *= 0.75
		draw_texture_rect(Textures.glow, Rect2(at.x - core, at.y - core, core * 2.0, core * 2.0), false, Color(1.0, 0.62, 0.50, 0.55 * shine) if kind & SPAWN else Color(1.0, 1.0, 0.85, shine))


func paint_star(at: Vector2, wide: float, turn: float, color: Color) -> void:
	var points := PackedVector2Array()
	for n in 10:
		points.append(at + Vector2.from_angle(turn + n * PI / 5.0) * wide * (0.38 if n % 2 else 1.0))
	draw_colored_polygon(points, color)


## A slow light from further down, with a ring that breathes.
func paint_giant(i: int, shine: float, small: float) -> void:
	var at := places[i]
	var hue := hue_of(i)
	var breath := 1.0 + 0.07 * sin(time * 1.1 + seeds[i])
	var wide := (110.0 + small * 0.4) * breath
	draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, Color(hue, 0.75 * shine))
	draw_arc(at, 40.0 * breath, 0.0, TAU, 40, Color(hue.lerp(Color.WHITE, 0.45), 0.60 * shine), 2.5, true)
	draw_arc(at, 53.0 * breath, 0.0, TAU, 40, Color(hue, 0.30 * shine), 1.5, true)
	if kinds[i] & STAR:
		paint_star(at, 30.0, time * 0.2 + seeds[i], Color(Looks.HUES[Lead.STAR].lerp(Color.WHITE, 0.4), shine))
	draw_texture_rect(Textures.glow, Rect2(at.x - 30.0, at.y - 30.0, 60.0, 60.0), false, Color(0.92, 0.94, 1.0, shine))


func paint_strings() -> void:
	var lines := {}
	for i in places.size():
		if threads[i] and ages[i] > 0.0:
			lines.get_or_add(threads[i], {})[ranks[i]] = places[i]
	for id: int in lines:
		var points := PackedVector2Array()
		if not reeling.has(id):
			points.append(strings[id].at - Vector2(0.0, 30.0))
		for rank in 8:
			if lines[id].has(rank):
				points.append(lines[id][rank])
		if points.size() > 1:
			draw_polyline(points, Color(Looks.HUES[Lead.STRING].lerp(Color.WHITE, 0.25), 0.55), 2.0, true)


## The slime a Frill leaves between its eggs: neighbours of one trail share their seed.
func paint_trails() -> void:
	for i in range(1, places.size()):
		if kinds[i] & kinds[i - 1] & SPAWN and seeds[i] == seeds[i - 1] and places[i].distance_squared_to(places[i - 1]) < 2500.0:
			draw_line(places[i - 1], places[i], Color(Looks.HUES[Lead.SOW], 0.5 * maxf(minf(ages[i], ages[i - 1]), 0.0)), 3.0, true)


## Light that can't wait: small arcs flicker between close motes.
func paint_flicker() -> void:
	var tick := int(time * 7.0)
	for n in roundi(5.0 * verbs[Lead.ARC]):
		var i := posmod(hash(tick * 13 + n * 101), places.size())
		var best := -1
		var near := Balance.LEAP
		for k in places.size():
			var far := places[k].distance_to(places[i])
			if k != i and far < near and far > 30.0:
				best = k
				near = far
		if best >= 0:
			bolt(self, places[i], places[best], Color(Looks.HUES[Lead.ARC], 0.7), tick + n, 1.6)


## A jagged line of light.
static func bolt(on: CanvasItem, from: Vector2, to: Vector2, color: Color, seed_of: int, thick: float) -> void:
	var points := PackedVector2Array([from])
	var side := (to - from).orthogonal() * 0.13
	for n in range(1, 6):
		points.append(from.lerp(to, n / 6.0) + side * (float(posmod(hash(seed_of * 7 + n), 200)) / 100.0 - 1.0))
	points.append(to)
	on.draw_polyline(points, color, thick, true)
