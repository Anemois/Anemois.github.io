class_name Young
extends Node2D
## Every creature beyond the ones drawn in full is a young one: a small light that follows a grown one in the way
## of its species. Exactly one for each, so that one more always shows.

## the most of one species, and how wide a light is
const MOST := 420
const WIDE: Array[float] = [6.0, 7.0, 7.0, 7.0, 7.0, 8.0]
const FLY := 2.4
const SWARM := 4.0
## the most young ones of one species that swim in a school
const MOST_SCHOOL := 160


## One that has just hatched: it swims from where that was to its place.
class Fresh:
	var kind := 0
	var n := 0
	var from := Vector2.ZERO
	var age := 0.0


var creatures: Creatures
var counts: Array[int] = [0, 0, 0, 0, 0, 0]
var fresh: Array[Fresh] = []
## the young that hatched from clutches, and those of them that are still on their way (kind * 1000 + n)
var schools: Array[int] = [0, 0, 0, 0, 0, 0]
var hatched := {}
## so many small Glims sit under bells (scene/company/roof.gd)
var inside := 0


func _init(of: Creatures) -> void:
	creatures = of
	material = Textures.additive()


static func number(kind: int, count: int) -> int:
	return clampi(count - Looks.MOST[kind], 0, MOST)


## Shows what the rules count. at: new ones start here, or are simply there without it.
func match_to(pool: Pool, coming: Array[int], at := Vector2.INF) -> void:
	for kind in counts.size():
		var want := number(kind, pool.count(kind) - coming.count(kind)) if creatures.kinds.has(kind) else 0
		if want == 0 and counts[kind] and creatures.all.any(func(one: Creatures.Creature) -> bool: return one.kind == kind and one.out):
			# they follow their parents out
			continue
		if at.is_finite():
			for n in range(maxi(counts[kind], want - 24), want):
				var one := Fresh.new()
				one.kind = kind
				one.n = n
				one.from = at
				one.age = -0.05 * (n - counts[kind])
				fresh.append(one)
		counts[kind] = want
		schools[kind] = mini(pool.broods[kind], MOST_SCHOOL) if creatures.kinds.has(kind) else 0


## The young of a clutch, each out of its own egg and one after the other. They stay together as a school.
func pour(pool: Pool, coming: Array[int], from: PackedVector2Array, long: float) -> void:
	for kind in creatures.kinds:
		var want := mini(pool.broods[kind], MOST_SCHOOL)
		var n := want - coming.count(kind)
		for i in from.size():
			if coming[i] != kind:
				continue
			var one := Fresh.new()
			one.kind = kind
			one.n = n
			one.from = from[i]
			one.age = -long * i / from.size() / SWARM
			hatched[kind * 1000 + n] = one
			n += 1
		schools[kind] = want


## One of a kind that has moved away is out of the picture, and with the last one its young.
func gone(kind: int, kinds: Array[int]) -> void:
	if not kinds.has(kind) and not creatures.all.any(func(one: Creatures.Creature) -> bool: return one.kind == kind and one.deep < 0.9):
		counts[kind] = 0


func clear() -> void:
	counts.fill(0)
	schools.fill(0)
	fresh.clear()
	hatched.clear()


func advance(delta: float) -> void:
	for i in range(fresh.size() - 1, -1, -1):
		fresh[i].age += delta / FLY
		if fresh[i].age >= 1.0:
			fresh.remove_at(i)
	for key: int in hatched.keys():
		hatched[key].age += delta / SWARM
		if hatched[key].age >= 1.0:
			hatched.erase(key)
	queue_redraw()


## Where the nth young one of a species keeps itself around its parent.
func home(parent: Creatures.Creature, n: int, small: float) -> Vector2:
	var time := creatures.clock
	var own := fposmod(n * 0.618, 1.0)
	var far := Looks.RADIUS[parent.kind] * small
	match parent.kind:
		0:
			# hums around it
			return parent.at + Vector2.from_angle(n * 2.4 + time * (0.5 + 0.5 * own)) * (far * (0.9 + 1.5 * own) + 5.0 * sin(time * 2.6 + n))
		1:
			# a wavy file behind it
			var step := 0.8 + 0.105 * n / maxf(creatures.number(1), 1.0) * 2.4
			var way := Vector2.from_angle(parent.heading)
			return parent.at - way * far * step * 0.95 + way.orthogonal() * (sin(step * 4.0 - time * 1.6) * 11.0 + (own - 0.5) * 16.0)
		2:
			# rises and sinks below the bell
			var beat := sin(time * 1.3 + own * TAU)
			return parent.at + Vector2((own - 0.5) * far * 2.3, far * (0.75 + 0.75 * fposmod(n * 0.381, 1.0)) + 7.0 * beat)
		3:
			# crawls around it in rings
			return parent.at + Vector2.from_angle(n * 2.4 + time * 0.09) * far * (1.0 + 0.75 * own)
		4:
			# along the whole eel, winding around it
			var along := fposmod(own + time * 0.05, 1.0) * (parent.chain.size() - 1.01)
			var i := int(along)
			var at := parent.chain[i].lerp(parent.chain[i + 1], along - i)
			return at + (parent.chain[i] - parent.chain[i + 1]).normalized().orthogonal() * sin(time * 1.5 + n * 1.7) * far * 1.7
	# a wedge behind the wings
	var row := 1.0 + floorf(own * 4.0)
	var turned := Vector2.from_angle(parent.heading)
	return parent.at - turned * far * (0.45 + 0.17 * row) + turned.orthogonal() * (fposmod(n * 0.381, 1.0) - 0.5) * far * (0.6 + 0.45 * row)


## Where the nth of a school swims: all of them follow each other around the pool, each a little beside the way.
func school(kind: int, n: int, late := 0.0) -> Vector2:
	var time := creatures.clock - late
	var way := 1.0 if kind % 2 == 0 else -1.0
	var own := fposmod(n * 0.618, 1.0)
	var turn := way * (time * 0.13 - n * 0.062 * (1.0 if n < 80 else 1.13)) + kind
	var out := 0.31 + 0.035 * sin(turn * 3.0 + time * 0.21) + (own - 0.5) * 0.085
	return creatures.area.get_center() + Vector2.from_angle(turn) * creatures.area.size * out + Vector2(4.0, 6.0) * sin(time * 2.2 + n * 1.9)


func paint_school(kind: int) -> void:
	var hue := Looks.HUES[kind]
	var wide := WIDE[kind] * 2.8
	for n in schools[kind]:
		var at := school(kind, n)
		var tail := school(kind, n, 0.42)
		var size := wide * (0.92 + 0.12 * sin(creatures.clock * 3.0 + n))
		if hatched.has(kind * 1000 + n):
			var one: Fresh = hatched[kind * 1000 + n]
			if one.age < 0.0:
				continue
			var t := smoothstep(0.0, 1.0, one.age)
			var side := (at - one.from).orthogonal() * 0.35 * sin(PI * t) * (1.0 if n % 2 else -1.0)
			tail = one.from.lerp(at, maxf(t - 0.05, 0.0)) + side
			at = one.from.lerp(at, t) + side
			size *= lerpf(2.4, 1.0, t)
		# a head, a core and a short tail
		var back := (tail - at).normalized() * size
		if back != Vector2.ZERO:
			draw_primitive(PackedVector2Array([at + back.orthogonal() * 0.20, at - back.orthogonal() * 0.20, at + back * 1.7]),
				PackedColorArray([Color(hue, 0.6), Color(hue, 0.6), Color(hue, 0.0)]), PackedVector2Array())
		draw_texture_rect(Textures.glow, Rect2(at.x - size, at.y - size, size * 2.0, size * 2.0), false, Color(hue, 0.92))
		draw_texture_rect(Textures.glow, Rect2(at.x - size * 0.4, at.y - size * 0.4, size * 0.8, size * 0.8), false, Color(1.0, 1.0, 0.92, 1.0))


func _draw() -> void:
	for kind in counts.size():
		paint_school(kind)
		if counts[kind] == 0:
			continue
		var parents: Array[Creatures.Creature] = []
		for one in creatures.all:
			if one.kind == kind and not one.guest:
				parents.append(one)
		if parents.is_empty():
			continue
		var small := creatures.scales[kind]
		var hue := Looks.HUES[kind].lerp(Color.WHITE, 0.22)
		var wide := WIDE[kind]
		var late := {}
		for one in fresh:
			if one.kind == kind:
				late[one.n] = one
		for n in counts[kind] - (inside if kind == Company.GLIM else 0):
			var parent := parents[n % parents.size()]
			var at := home(parent, n, small)
			var size := wide
			var strength := 0.62 + 0.18 * sin(creatures.clock * 2.0 + n * 1.3)
			if late.has(n):
				var one: Fresh = late[n]
				if one.age < 0.0:
					continue
				var t := smoothstep(0.12, 1.0, one.age)
				at = one.from.lerp(at, t) + Vector2(0.0, -46.0 * sin(PI * t))
				size = wide * lerpf(4.2, 1.0, t)
				strength = 1.0
			draw_texture_rect(Textures.glow, Rect2(at.x - size, at.y - size, size * 2.0, size * 2.0), false, Color(hue, strength * (1.0 - parent.deep) * (1.0 - 0.5 * parent.dim) * clampf(parent.born * 2.0, 0.0, 1.0)))
