class_name Young
extends Node2D
## Every creature beyond the ones drawn in full is a young one: a small light that follows a grown one in the way
## of its species. Exactly one for each, so that one more always shows.

## the most of one species, and how wide a light is
const MOST := 420
const WIDE: Array[float] = [6.0, 7.0, 7.0, 7.0, 7.0, 8.0]
const FLY := 2.4


## One that has just hatched: it swims from where that was to its place.
class Fresh:
	var kind := 0
	var n := 0
	var from := Vector2.ZERO
	var age := 0.0


var creatures: Creatures
var counts: Array[int] = [0, 0, 0, 0, 0, 0]
var fresh: Array[Fresh] = []


func _init(of: Creatures) -> void:
	creatures = of
	material = Textures.additive()


static func number(kind: int, count: int) -> int:
	return clampi(count - Looks.MOST[kind], 0, MOST)


## Shows what the rules count. at: new ones start here, or are simply there without it.
func match_to(pool: Pool, coming: Array[int], at := Vector2.INF) -> void:
	for kind in counts.size():
		var want := number(kind, pool.count(kind) - coming.count(kind)) if Pool.place_of(kind) == creatures.where else 0
		if at.is_finite():
			for n in range(maxi(counts[kind], want - 24), want):
				var one := Fresh.new()
				one.kind = kind
				one.n = n
				one.from = at
				one.age = -0.05 * (n - counts[kind])
				fresh.append(one)
		counts[kind] = want


func clear() -> void:
	counts.fill(0)
	fresh.clear()


func advance(delta: float) -> void:
	for i in range(fresh.size() - 1, -1, -1):
		fresh[i].age += delta / FLY
		if fresh[i].age >= 1.0:
			fresh.remove_at(i)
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


func _draw() -> void:
	for kind in Pool.kinds_in(creatures.where):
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
		for n in counts[kind]:
			var at := home(parents[n % parents.size()], n, small)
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
			draw_texture_rect(Textures.glow, Rect2(at.x - size, at.y - size, size * 2.0, size * 2.0), false, Color(hue, strength))
