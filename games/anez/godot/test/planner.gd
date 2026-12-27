extends Bot
## Two plans of one's own, only to see that they can hold at all: loose boards where the chevrons come into the light, and
## FIRE: the small cans across the street in front of them, lit with a nail when the pack is in it; or
## CURRENT: by day the hydrants on the way are opened and a lamp is shoved into the water. It knows what a person sees.

enum {FIRE, CURRENT}

const BEFORE := 12.5  # metres from the generator: there a trail goes across
const APART := 5.0  # metres to the next one, further out
const TRAILS := 6
const ENOUGH := 26.0  # seconds of light
const PACK: Array[int] = [14, 20, 6, 8, 10]  # so many on a trail are worth it, for each kind of night

var what := FIRE
var trails: Array[Array] = []  # from, to
var pools: Array[int] = []  # hydrants on the way
var _day_of := -1
var _spilling := false
var _laid: Array[Array] = []  # trails that lie there, the innermost first
var _around_it := false


## At night it fights as the kind of night wants it, but never by calling them away.
func _suits(world: World) -> int:
	return [USUAL, WALL, WALL, WATCH, USUAL][world.kind]


## Current eats light and holds the ways by itself: whoever trusts it fetches petrol and builds nothing.
func _to_build(world: World) -> Array[Array]:
	return _on_the_way(world) if what == FIRE else ([] as Array[Array])


func _think_it_up(world: World) -> void:
	if _day_of == world.night or world.routes.is_empty():
		return
	_day_of = world.night
	trails = []
	_laid = []
	pools = []
	var gates := world.routes.size() / 3
	for n in TRAILS:
		var way := world.routes[n % gates * 3 + 1]
		for k in range(way.size() - 2, 1, -1):
			if way[k].distance_to(Block.GENERATOR) < BEFORE + APART * (n / gates):
				continue
			var along := (way[k + 1] - way[k - 1]).abs()
			var side := Vector2.DOWN if along.x > along.y else Vector2.RIGHT
			var ends: Array[Vector2] = []
			for sign_: float in [-1.0, 1.0]:
				var at := way[k]
				while at.distance_to(way[k]) < 5.0 and world.grid[Block.cell_of(at + side * sign_)] == Block.OPEN:
					at += side * sign_
				ends.append(at)
			if world.barrels.any(func(b: Vector2) -> bool: return Geometry2D.get_closest_point_to_segment(b, ends[0], ends[1]).distance_to(b) < 2.0):
				continue  # that would go up with the first shot
			trails.append(ends)
			break
	var near: Array[Vector2] = []
	for id in Block.HYDRANTS.size():
		var hit := 0
		for f in Ground.flood(Block.HYDRANTS[id]):
			for i in range(1, world.routes.size(), 3):
				hit += int(world.routes[i].has(Block.centre(int(f.y))))
		if hit > 2:
			near.append(Vector2(-hit, id))
	near.sort()
	for n in near.slice(0, 3):
		pools.append(int(n.y))


func _day(world: World, me: Fighter, o: Order) -> Order:
	_think_it_up(world)
	var left_ := world.day_time - world.time
	if what == FIRE:
		return _lay(world, me, o, left_)
	for id in pools:
		var job := _next_job(world, id)
		if job.is_empty() or me.carrying or me.pos.distance_to(job[0]) / Fighter.SPEED > left_ - 6.0:
			continue
		if me.pos.distance_to(job[0]) > 0.5:
			o.move = me.pos.direction_to(_ahead(me.pos, job[0]) if me.pos.distance_to(job[0]) > 1.5 else job[0])
		if me.pos.distance_to(job[1]) < 1.6 and me.pos.distance_to(job[0]) < 0.7:
			o.aim = job[1]
			o.shove = not me.last.shove
		return o
	return super(world, me, o)


## Where to stand, and what to shove: the hydrant first, then the nearest lamp, from its far side.
func _next_job(world: World, id: int) -> Array:
	var h := Block.HYDRANTS[id]
	if not id in world.ground.open:
		return [_stand(world, h, h + Vector2(0, 1)), h]
	if world.kind == Kinds.STORM:
		return []  # the lightning does it
	var lamp := -1
	for i in Block.LAMPS.size():
		if Block.LAMPS[i].distance_to(h) < 6.5 and (lamp < 0 or Block.LAMPS[i].distance_to(h) < Block.LAMPS[lamp].distance_to(h)):
			lamp = i
	if lamp < 0 or world.ground.lamps.has(lamp):
		return []
	return [_stand(world, Block.LAMPS[lamp], Block.LAMPS[lamp] + h.direction_to(Block.LAMPS[lamp])), Block.LAMPS[lamp]]


func _stand(world: World, by: Vector2, wish: Vector2) -> Vector2:
	var best := by
	var near := INF
	for dz in range(-1, 2):
		for dx in range(-1, 2):
			var at := Block.centre(Block.cell_of(by)) + Vector2(dx, dz)
			if (dx or dz) and world.grid[Block.cell_of(at)] == Block.OPEN and at.distance_to(wish) < near:
				near = at.distance_to(wish)
				best = at
	return best


func _lay(world: World, me: Fighter, o: Order, left_: float) -> Order:
	if not me.carrying or trails.is_empty() or (me.carrying > World.CAN_NEAR and world.fuel < 30.0 and not _spilling):
		_spilling = false
		return super._day(world, me, o)
	var t: Array = trails[0]
	if not _spilling:
		if me.pos.distance_to(t[1]) < me.pos.distance_to(t[0]):
			t.reverse()
		if left_ < me.pos.distance_to(t[0]) / 2.9 + 4.0:
			return super._day(world, me, o)
		o.move = me.pos.direction_to(_ahead(me.pos, t[0]) if me.pos.distance_to(t[0]) > 1.5 else t[0])
		_spilling = me.pos.distance_to(t[0]) < 0.5
		return o
	o.use = true
	o.move = me.pos.direction_to(t[1])
	if me.pos.distance_to(t[1]) < 0.5:
		_laid.append(trails.pop_front())
		_laid.sort_custom(func(a: Array, b: Array) -> bool: return a[0].distance_to(Block.GENERATOR) < b[0].distance_to(Block.GENERATOR))
		_spilling = false
	return o


func _night(world: World, me: Fighter, o: Order) -> Order:
	_walk_around(world)
	super(world, me, o)
	if what != FIRE or me.carrying or world.phase != World.NIGHT:
		return o
	# the innermost trail first: whoever burns runs on and lights what lies ahead
	var g := world.ground
	var h := world.horde
	for t in _laid:
		if not _still_there(g, t):
			continue
		var all := 0
		var best := -1
		var most := 0
		var on := {}
		for i in h.count:
			var at := Vector2(h.x[i], h.z[i])
			if Geometry2D.get_closest_point_to_segment(at, t[0] as Vector2, t[1] as Vector2).distance_to(at) < 1.6:
				all += 1
				var c := Block.cell_of(at)
				for n: int in [c, c - 1, c + 1, c - Block.W, c + Block.W]:
					if g.petrol[n]:
						on[n] = on.get(n, 0) + 1
		for c: int in on:
			var far := me.pos.distance_to(Block.centre(c))
			if on[c] > most and far < World.NAIL_FAR and world._ray(me.pos, me.pos.direction_to(Block.centre(c)), far) >= far - 0.5:
				most = on[c]
				best = c
		if best >= 0 and all >= PACK[world.kind]:
			o.gun = Fighter.NAILER
			o.aim = Block.centre(best)
			o.fire = true
		return o  # that one is next, and not another one further out
	return o


func _still_there(g: Ground, t: Array) -> bool:
	var n := 0
	var from: Vector2 = t[0]
	for d in ceili(from.distance_to(t[1] as Vector2)) + 1:
		n += g.petrol[Block.cell_of(from.move_toward(t[1] as Vector2, d))]
	return n > 2


## Live water is a wall for me, too: around it, or not at all.
func _walk_around(world: World) -> void:
	var on := world.lit()
	if on == _around_it:
		return
	_around_it = on
	_streets = Block.grid()
	if on:
		for id in world.ground.open:
			if not id in world.ground.cracked:
				for f in Ground.flood(Block.HYDRANTS[id]):
					_streets[int(f.y)] = Block.WALL
	_way = null
	_way_to = -1


## With light enough nobody runs towards the horde for more. But while the water holds them, and drinks the light, there is time.
func _can_to_fetch(world: World, me: Fighter) -> Vector2:
	_fetching = what == CURRENT and world.kind != Kinds.STORM and world.fuel < World.TANK - 20.0
	if world.phase == World.NIGHT and world.fuel > ENOUGH and not _fetching:
		return Vector2.ZERO
	var to := super(world, me)
	if to and what == CURRENT:
		_ahead(me.pos, to)
		if _way.next[Block.cell_of(me.pos)] < 0 or (world.lit() and _around(world.horde, to, 6.0) > 5):
			return Vector2.ZERO
	return to


## Behind the pool with the most of them in it: there every shell finds a pack that stands still.
func _post(world: World, me: Fighter, near: float) -> Vector2:
	if what == FIRE or not world.lit():
		return super(world, me, near)
	var most := 2
	var to := Vector2.ZERO
	for id in world.ground.open:
		var at := Block.HYDRANTS[id]
		var n := _around(world.horde, at, Ground.FLOODS)
		if n > most:
			most = n
			to = at.move_toward(Block.GENERATOR, minf(Ground.FLOODS + 3.0, at.distance_to(Block.GENERATOR) - 2.0))
	return to
