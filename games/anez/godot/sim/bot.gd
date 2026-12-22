class_name Bot
extends RefCounted
## A simple player: keeps away from the crowd, shoots the nearest, shoves when surrounded. For the tests, for
## pictures (?bot) and behind the title.

var home := Vector2(30, 27)
var idle := false
var _way: Flow  # by day: the way to the nearest crate
var _way_for := -1


func order(world: World, me: Fighter) -> Order:
	var o := Order.new()
	o.aim = me.pos + me.aim
	if idle:
		return o
	if world.phase == World.DAY:
		return _day(world, me, o)
	var h := world.horde
	var near := 99.0
	var target := -1
	var close := 0
	for i in h.count:
		var d := me.pos.distance_to(Vector2(h.x[i], h.z[i]))
		if d < 1.7:
			close += 1
		if d < near:
			near = d
			target = i
	if target >= 0:
		o.aim = Vector2(h.x[target], h.z[target])
	o.fire = near < 6.5
	o.shove = close >= 2
	var goal := Block.BUS if world.phase == World.BUS else home
	var pull := 1.5 if world.phase == World.BUS else 0.12
	for p in world.players:
		if p.down and p != me and me.standing():
			goal = p.pos
			pull = 1.2
			o.use = true
	# try twelve ways to walk and take the one with the fewest bodies
	var best := -INF
	for k in 12:
		var way := Vector2.from_angle(k * TAU / 12.0)
		var score := -(me.pos + way * 2.0).distance_to(goal) * pull
		for d: float in [0.7, 1.5, 2.5]:
			if not world._free(me.pos + way * d):
				score -= 6.0
		var spot := me.pos + way * 1.8
		for i in h.count:
			var d2 := spot.distance_squared_to(Vector2(h.x[i], h.z[i]))
			if d2 < 36.0:
				score -= 2.0 / (0.3 + d2)
		if score > best:
			best = score
			o.move = way
	if (near > 7.0 or o.use) and me.pos.distance_to(goal) < (1.4 if o.use else 2.0):
		o.move = Vector2.ZERO
	# a crowd and a spare cracker: send them away
	if close >= 4 and me.crackers > 0 and not me.last.throw:
		o.throw = true
		o.aim = me.pos - o.move * 9.0
	return o


## By day: walk to the crates one after the other, then ring the bell.
func _day(world: World, me: Fighter, o: Order) -> Order:
	if world.flow.busy:
		return o
	if world.crates.is_empty() or world.time > 40.0:
		o.ready = not me.ready and not me.last.ready
		return o
	if not _way or _way_for != world.crates.size():
		_way_for = world.crates.size()
		_way = Flow.new(world.grid)
		var targets := PackedInt32Array()
		for c in world.crates:
			targets.append_array([Block.cell_of(c[0]), 0])
		_way.begin(targets)
		_way.work(1 << 20, world.grid, world.horde.crowd)
	var to := _way.next[Block.cell_of(me.pos)]
	if to >= 0:
		o.move = me.pos.direction_to(Block.centre(to))
		if to == Block.cell_of(me.pos):
			o.move = me.pos.direction_to(world.crates[0][0])
	return o
