class_name Bot
extends RefCounted
## A simple player. By day it fetches petrol, planks and shells and shuts the streets tonight's horde comes through; at
## night it fights where they press, hammers, and runs for a can when the light gets short. For the tests, for
## pictures (?bot) and behind the title.

# where each entrance is narrowest: the middle of each barricade, and which way it lies
const LINES: Array[Array] = [
	[[Vector2(7.5, 21.5), 1], [Vector2(7.5, 24.5), 1], [Vector2(7.5, 27.5), 1]],
	[[Vector2(27.5, 5.5), 0], [Vector2(30.5, 5.5), 0], [Vector2(32.5, 5.5), 0]],
	[[Vector2(51.5, 23.5), 1], [Vector2(51.5, 26.5), 1], [Vector2(56.5, 19.5), 0], [Vector2(58.5, 19.5), 0]],
	[[Vector2(7.5, 37.5), 1]],
]

var home := Vector2(30, 27)
var idle := false  # never does anything
var wastes := false  # stands around all day
var _streets := Block.grid()  # without barricades: players climb over those
var _nobody := PackedInt32Array()
var _way: Flow
var _way_to := -1
var _choice := Vector2.ZERO  # by day: what it is on its way to
var _fetching := false
var _held := Vector2.ZERO  # the barricade it stands behind


func order(world: World, me: Fighter) -> Order:
	var o := Order.new()
	o.aim = me.pos + me.aim
	if idle or (wastes and world.phase == World.DAY):
		return o
	return _day(world, me, o) if world.phase == World.DAY else _night(world, me, o)


# --- finding the way ---

## The next step on the way there.
func _ahead(from: Vector2, to: Vector2) -> Vector2:
	if not _way:
		_way = Flow.new(_streets)
		_nobody.resize(_streets.size())
	var cell := _open_near(to)
	if cell != _way_to:
		_way_to = cell
		_way.begin(PackedInt32Array([cell, 0]))
		_way.work(1 << 20, _streets, _nobody)
	var at := Block.cell_of(from)
	if _way.next[at] < 0 or at == cell:
		return to
	return Block.centre(_way.next[at])


func _open_near(to: Vector2) -> int:
	var cell := Block.cell_of(to)
	if _streets[cell] == Block.OPEN:
		return cell
	var best := cell
	var near := 99.0
	for x in range(-3, 4):
		for z in range(-3, 4):
			var at := to + Vector2(x, z)
			if _streets[Block.cell_of(at)] == Block.OPEN and at.distance_to(to) < near:
				near = at.distance_to(to)
				best = Block.cell_of(at)
	return best


# --- the day ---

func _day(world: World, me: Fighter, o: Order) -> Order:
	var build := _to_build(world)
	if world.planks > 0:
		for b in build:
			if me.pos.distance_to(b[0]) < World.REACH and not me.last.fire:
				o.aim = b[0]
				o.turn = b[1]
				o.fire = true
				break
	if me.carrying:
		o.move = me.pos.direction_to(_ahead(me.pos, Block.GENERATOR))
		return o
	# the best haul for the time it takes; what is on its way already keeps a bonus, so that it doesn't dither
	var left := World.DAY_TIME - world.time
	var best := 0.0
	var to := Vector2.ZERO
	var things: Array[Array] = []
	for c in world.cans:
		var at := Vector2(c.x, c.y)
		var back := at.distance_to(Block.GENERATOR) * 1.2 / (Fighter.SPEED * Fighter.LOADED)
		things.append([at, minf(c.z, World.TANK - world.fuel), back, true])
	if world.planks > 0:
		for b in build:
			things.append([b[0], 9.0 * mini(build.size(), world.planks), -World.REACH / Fighter.SPEED, false])
	for c in world.crates:
		var want: float = [12.0 if build.size() > world.planks else 2.0, 8.0, (Fighter.HEALTH - me.health) * 0.3][c[1]]
		things.append([c[0], want, 0.0, false])
	for t in things:
		var at: Vector2 = t[0]
		var far := at.distance_to(me.pos)
		var takes: float = maxf(0.5, far * 1.2 / Fighter.SPEED + t[2])
		if t[3] and takes > left - 1.0:
			continue
		var worth: float = t[1] / (takes + 1.0) * (1.4 if at == _choice else 1.0)
		for other in world.players:
			if other != me and other.pos.distance_to(at) < far:
				worth *= 0.35
		if worth > best:
			best = worth
			to = at
	_choice = to
	if best < 0.3:
		to = home
		o.ready = world.fuel > World.TANK - 4.0 and build.is_empty() and not me.ready and not me.last.ready
	if me.pos.distance_to(to) > 0.6:
		o.move = me.pos.direction_to(_ahead(me.pos, to))
	return o


## What is still missing across the ways tonight's horde comes: the streets one after the other.
func _to_build(world: World) -> Array[Array]:
	var out: Array[Array] = []
	for gate: int in world.gates():
		for b: Array in LINES[gate]:
			if world.grid[Block.cell_of(b[0])] == Block.OPEN:
				out.append(b)
	return out


# --- the night ---

func _night(world: World, me: Fighter, o: Order) -> Order:
	var h := world.horde
	var near := 99.0
	var target := -1
	var close := 0
	var many := 0
	var there_ := PackedVector2Array()  # those near enough to matter for where to walk
	for i in h.count:
		var d := me.pos.distance_to(Vector2(h.x[i], h.z[i]))
		if d < 7.8:
			there_.append(Vector2(h.x[i], h.z[i]))
			many += int(d < 7.0)
			close += int(d < 1.7)
		if d < near:
			near = d
			target = i
	if target >= 0:
		o.aim = Vector2(h.x[target], h.z[target])
	# the quiet gun for a few, the loud one for a crowd
	o.gun = me.gun
	if many > 4 and me.shells + me.reserve > 0:
		o.gun = Fighter.SHOTGUN
	elif many < 3:
		o.gun = Fighter.NAILER
	o.fire = near < (7.5 if o.gun == Fighter.SHOTGUN else 11.0)
	o.shove = close >= 2

	var goal := home
	var pull := 0.12
	var stop := 2.0
	var can := _can_to_fetch(world, me)
	var post := _post(world, me, near)
	var at_machine := 0
	for z in range(21, 28):
		for x in range(27, 34):
			at_machine += h.crowd[z * Block.W + x]
	if world.phase == World.BUS:
		goal = Block.BUS + Vector2(0, -1.5)
		pull = 1.5
	elif me.carrying:
		goal = Block.GENERATOR
		pull = 1.6
		o.fire = near < 3.0 and world.lit() and me.pos.distance_to(goal) > 5.0  # drops it
	elif not world.power and near > 2.0:
		goal = Block.GENERATOR
		pull = 1.2
		o.use = me.pos.distance_to(goal) < 2.5
		stop = 2.4
	elif can:
		goal = can
		pull = 1.4
		stop = 0.3
	elif at_machine > 2 and world.lit():
		goal = Block.GENERATOR + Vector2(0, 3)
		pull = 0.5
		stop = 1.0
	elif post:
		goal = post
		pull = 0.6
		stop = 0.7
		o.use = near > 4.0
	for p in world.players:
		if p.down and p != me and me.standing():
			goal = p.pos
			pull = 1.2
			stop = 1.4
			o.use = true
	# not into a barrel next to its own feet
	for b in world.barrels:
		if b.distance_to(me.pos) < 4.2 and (b - me.pos).normalized().dot(me.pos.direction_to(o.aim)) > 0.85:
			o.fire = false
	var toward := _ahead(me.pos, goal) if me.pos.distance_to(goal) > 1.5 else goal

	# try twelve ways to walk and take the one with the fewest bodies
	var best := -INF
	for k in 12:
		var way := Vector2.from_angle(k * TAU / 12.0)
		var score := -(me.pos + way * 2.0).distance_to(toward) * pull
		for d: float in [0.7, 1.5, 2.5]:
			if not world._free(me.pos + way * d):
				score -= 6.0
		var spot := me.pos + way * 1.8
		for b in there_:
			var d2 := spot.distance_squared_to(b)
			if d2 < 36.0:
				score -= 2.0 / (0.3 + d2)
		if score > best:
			best = score
			o.move = way
	var there := me.pos.distance_to(goal)
	if there < stop and (near > 5.0 or o.use):
		o.move = Vector2.ZERO
	elif near > 4.0 and goal != home:
		o.move = me.pos.direction_to(toward)
	if at_machine >= 6 and world.phase == World.NIGHT and world.lit() and not me.carrying:
		_call_away(world, me, o)
	# a crowd and a spare cracker: send them away
	if close >= 4 and me.crackers > 0 and not me.last.throw:
		o.throw = true
		o.aim = me.pos - o.move * 9.0
	return o


## They are at the generator: a howling car if one is in sight, else a cracker down the street.
func _call_away(world: World, me: Fighter, o: Order) -> void:
	for n in world.noises.list:
		if n.loud > 0.0:
			return
	if world.lures.size() > 0:
		return
	for car in world.noises.cars:
		var at := Noises.car_middle(car)
		var far := me.pos.distance_to(at)
		if far < World.NAIL_FAR and at.distance_to(Block.GENERATOR) > 8.0 and world._ray(me.pos, me.pos.direction_to(at), far) >= far - 0.5:
			o.aim = at
			o.gun = Fighter.NAILER
			o.fire = true
			return
	if me.crackers > 0 and not me.last.throw:
		o.throw = true
		o.aim = me.pos + Block.GENERATOR.direction_to(me.pos) * 12.0


## The nearest can, once the light won't last and nobody nearer goes for it.
func _can_to_fetch(world: World, me: Fighter) -> Vector2:
	var left := World.NIGHT_TIME - world.time
	if world.phase != World.NIGHT or world.fuel >= left - 2.0:
		_fetching = false
		return Vector2.ZERO
	_fetching = _fetching or world.fuel < 26.0 or world.horde.count < 8
	if not _fetching:
		return Vector2.ZERO
	var best := 30.0
	var to := Vector2.ZERO
	for c in world.cans:
		var at := Vector2(c.x, c.y)
		var far := at.distance_to(me.pos)
		if far < best and not world.players.any(func(p: Fighter) -> bool: return p != me and p.standing() and (p.carrying > 0 or p.pos.distance_to(at) < far)):
			best = far
			to = at
	return to


## Behind the barricade they press hardest, or one that wants a hammer while it is quiet.
func _post(world: World, me: Fighter, near: float) -> Vector2:
	var best := -99.0
	var to := Vector2.ZERO
	var h := world.horde
	for b in world.boards:
		var press := 0
		for z in range(-2, 3):
			for x in range(-2, 3):
				press += h.crowd[clampi(Block.cell_of(b.at) + z * Block.W + x, 0, h.crowd.size() - 1)]
		var worn := 1.0 - b.health / World.BOARDS_HEALTH
		var worth := minf(press, 14.0) + worn * 6.0 - me.pos.distance_to(b.at) * 0.32 + (4.0 if b.at == _held else 0.0)
		if press == 0 and (worn < 0.1 or near < 8.0):
			continue
		if worth > best:
			best = worth
			_held = b.at
			var inside := _inside(b)
			to = b.at + inside * (1.5 if press < 3 else 4.5)
	return to


## The side of a barricade that looks away from the nearest entrance.
func _inside(b: World.Boards) -> Vector2:
	var gate := Vector2.ZERO
	for g in Block.GATES:
		if not gate or g.get_center().distance_to(b.at) < gate.distance_to(b.at):
			gate = g.get_center()
	var side := Vector2.RIGHT if b.turn == 1 else Vector2.DOWN
	return side if side.dot(b.at - gate) > 0.0 else -side
