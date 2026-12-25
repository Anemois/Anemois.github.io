extends Bot
## Two plans of one's own, only to see that they can hold at all: loose boards where the chevrons come into the light, and
## FIRE: the small cans across the street in front of them, lit with a nail when the pack is in it; or
## CURRENT: by day the hydrants on the way are opened and a lamp is shoved into the water. It knows what a person sees.

enum {FIRE, CURRENT}

const BEFORE := 12.5  # metres from the generator: there a trail goes across
const APART := 5.0  # metres to the next one, further out
const TRAILS := 4
const PACK: Array[int] = [14, 20, 8, 8, 14]  # so many on a trail are worth it, for each kind of night

var what := FIRE
var trails: Array[Array] = []  # from, to
var pools: Array[int] = []  # hydrants on the way
var _day_of := -1
var _spilling := false
var _click2 := 0.0


## At night it fights as the kind of night wants it, but never by calling them away.
func _suits(world: World) -> int:
	return [USUAL, WALL, WALL, WATCH, USUAL][world.kind]


func _to_build(world: World) -> Array[Array]:
	return _on_the_way(world)


func _think_it_up(world: World) -> void:
	if _day_of == world.night or world.routes.is_empty():
		return
	_day_of = world.night
	trails = []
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
			trails.append(ends)
			break
	var near: Array[Vector2] = []
	for id in Block.HYDRANTS.size():
		var hit := 0
		for f in Ground._flood(Block.HYDRANTS[id]):
			for i in range(1, world.routes.size(), 3):
				hit += int(world.routes[i].has(Block.centre(int(f.y))))
		if hit > 2:
			near.append(Vector2(-hit, id))
	near.sort()
	for n in near.slice(0, 2):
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
		trails.pop_front()
		_spilling = false
	return o


func _night(world: World, me: Fighter, o: Order) -> Order:
	super(world, me, o)
	if what != FIRE or me.carrying or world.phase != World.NIGHT:
		return o
	# where the most of them stand in petrol
	var g := world.ground
	var h := world.horde
	var on := {}
	for i in h.count:
		var c := Block.cell_of(Vector2(h.x[i], h.z[i]))
		for n: int in [c, c - 1, c + 1, c - Block.W, c + Block.W]:
			if g.petrol[n]:
				on[n] = on.get(n, 0) + 1
	var all := 0
	var best := -1
	for c: int in on:
		var at := Block.centre(c)
		all += on[c]
		var far := me.pos.distance_to(at)
		if far < World.NAIL_FAR and (best < 0 or on[c] > on[best]) and world._ray(me.pos, me.pos.direction_to(at), far) >= far - 0.5:
			best = c
	if best >= 0 and all > PACK[world.kind]:
		o.gun = Fighter.NAILER
		o.aim = Block.centre(best)
		o.fire = true
	return o
