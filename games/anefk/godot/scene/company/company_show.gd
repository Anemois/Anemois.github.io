class_name CompanyShow
extends Node2D
## What living together looks like. Every frame it tells the creatures in view what the rules (rules/company.gd) want of them: under a
## bell, after the crumbs, on the hunt, or pressed to the rim. And it knows which bells and fat Frills a catch would touch.

## how far a chime carries from one full bell to the next, and how far off the full ones drift to a lantern
const CARRIES := 235.0
const DRAWS := 430.0


## A full bell or a fat Frill that waits for the hand.
class Vessel:
	var who: Creatures.Creature
	var n := 0
	var habit: Habit


var pool: Pool
var creatures: Creatures
var water: Water
var fx: Fx
var sounds: Sounds
var motes: Motes
var hand: Hand
## who hatched while nobody was here and still has to come in: the World's list
var arriving: Array[int] = []
## below the bodies: crumbs and fear
var under := Node2D.new()
var roof := Roof.new()
var trail := Crumbs.new()
var chase := Chase.new()
var fear := Fear.new()
## as in Company.Bond
var habits: Array[Habit] = [roof, trail, chase]
var hollow := Hollow.new()
## which bonds held a moment ago, which water they made, and what is still to be said about it: [bond or -1, water, place or -1]
var held: Array[bool] = []
var mood := -1
var news: Array[Array] = []
## what a catch would touch right now
var touched: Array[Vessel] = []


func _init() -> void:
	material = Textures.additive()


func connect_up() -> void:
	hollow.pool = pool
	for one: Habit in [roof, trail, chase, fear]:
		one.show = self
		one.pool = pool
		one.creatures = creatures
		one.fx = fx
		one.sounds = sounds
	under.add_child(fear)
	under.add_child(trail)
	add_child(roof)
	add_child(chase)
	creatures.startled.connect(roof.shake)


func fit(size: Vector2) -> void:
	hollow.size = size
	chase.size = size


func go_to(where: int) -> void:
	hollow.where = where
	hollow.look = 0.0
	hollow.shown = float(Company.hollow(pool, where))
	touched.clear()
	for one: Habit in [roof, trail, chase, fear]:
		one.clear()


## free: nothing else has the water, so that a hunt may begin and somebody can be heard.
func advance(delta: float, dry: bool, free: bool) -> void:
	hollow.advance(delta)
	visible = not dry
	under.visible = not dry
	if dry:
		return
	if creatures.follow(pool):
		water.ripple(creatures.hole, 1.0)
	for one in creatures.all:
		if not one.out and one.arrive <= 0.0:
			one.goal = Vector2.INF
			one.haste = 1.0
			one.dim_goal = 0.0
			one.fear = 0.0
			one.calm = false
	chase.free = free
	for bond in habits.size():
		var holds := Company.meets(pool, bond as Company.Bond) == creatures.where
		habits[bond].advance(delta, holds, Company.share(pool, bond as Company.Bond) if holds else 0.0)
	fear.advance(delta, false, 0.0)
	reach_out()
	queue_redraw()
	watch()
	if free:
		tell()


# --- bells and Frills that wait for the hand

func waits() -> bool:
	return not roof.waiting().is_empty() or not trail.waiting().is_empty()


## What a ring of the lantern around this point touches: the ones inside it, and from each the chime goes on to the next full one.
func in_ring(at: Vector2) -> Array[Vessel]:
	var some: Array[Vessel] = []
	some.append_array(roof.waiting())
	some.append_array(trail.waiting())
	var found: Array[Vessel] = []
	var from := at
	var far := pool.reach()
	while some:
		some.sort_custom(func(a: Vessel, b: Vessel) -> bool: return a.who.at.distance_squared_to(from) < b.who.at.distance_squared_to(from))
		if some[0].who.at.distance_to(from) > far:
			break
		found.append(some.pop_front())
		# as long as there are more inside the ring itself they come first
		if some.is_empty() or not some.any(func(one: Vessel) -> bool: return one.who.at.distance_to(at) < pool.reach()):
			from = found[-1].who.at
			far = CARRIES
	return found


## While the lantern is held the full ones drift to it, and one sees which it would catch.
func reach_out() -> void:
	touched.clear()
	if not hand.holding or hand.waits:
		return
	touched = in_ring(hand.at)
	for one in roof.waiting() + trail.waiting():
		var to: Vector2 = hand.at - one.who.at
		if to.length() < DRAWS and to.length() > 70.0:
			one.who.goal = hand.at - to.normalized() * 62.0
			one.who.haste = 2.3


## A thread of light from the lantern's ring to each one that it would touch.
func _draw() -> void:
	var from := hand.at
	for i in touched.size():
		var to := touched[i].who.at
		var way := (to - from).normalized()
		var start := from + way * (pool.reach() * 0.55 if i == 0 else 34.0)
		if start.distance_to(to) > 30.0:
			draw_line(start, to - way * 26.0, Color(1.0, 0.86, 0.50, 0.55), 2.2, true)
		draw_arc(to, 58.0 + 4.0 * sin(creatures.clock * 8.0), 0.0, TAU, 40, Color(1.0, 0.93, 0.70, 0.85), 2.4, true)
		from = to


## The hand lets go here. Returns the motes that they burst into, for the same catch.
func burst(at: Vector2) -> Array[Hand.Pop]:
	var pops: Array[Hand.Pop] = []
	if hand.waits:
		return pops
	var some := in_ring(at)
	touched.clear()
	for i in some.size():
		var one := some[i]
		var motes_in: float = Bells.ring(pool, one.n) if one.habit == roof else Feast.give(pool, one.n)
		var many := clampi(roundi(motes_in), 4, 12)
		for k in many:
			var pop := Hand.Pop.new()
			pop.at = one.habit.scatter(one.who, k, many)
			pop.weight = motes_in / many * pool.typical(pool.place)
			pop.hue = Roof.WARM if one.habit == roof else Crumbs.CRUMB
			pop.woken = true
			pop.tail = ", " + [["%d bell", "%d bells"], ["%d fat Frill", "%d fat Frills"]][int(one.habit == trail)][int(i > 0)] % (i + 1)
			if k == 0:
				var before: Vector2 = some[i - 1].who.at if i else at
				pop.begins = func() -> void: one.habit.open(one.who, i, before)
			pops.append(pop)
	return pops


# --- what is said about it

## The moment two species have found each other is said once in large words, where one can see it.
func watch() -> void:
	var first := held.is_empty()
	for bond in habits.size():
		var holds := Company.paired(pool, bond as Company.Bond) > 0
		if first:
			held.append(holds)
		elif held[bond] != holds:
			held[bond] = holds
			news = news.filter(func(one: Array) -> bool: return one[0] != bond)
			if holds:
				news.append([bond, -1, -1 if bond == Company.Bond.HUNT else Company.meets(pool, bond as Company.Bond)])
	var now := Company.whole(pool)
	if now != mood and not first:
		news = news.filter(func(one: Array) -> bool: return one[0] >= 0)
		if now >= 0:
			news.append([-1, now, -1])
	mood = now


func tell() -> void:
	if fx.banners.busy() or fx.banners.queue:
		return
	for one in news:
		if one[2] >= 0 and one[2] != creatures.where:
			continue
		news.erase(one)
		if one[0] < 0:
			fx.banners.say("company", CompanyWords.WATERS[one[1]], CompanyWords.HUES[one[1]].lerp(Color.WHITE, 0.3), 44, 4.6, creatures.where, CompanyWords.PROMISES[one[1]])
			return
		var hue := Looks.HUES[Company.PAIRS[one[0]][0]]
		fx.sweep(hue)
		sounds.bond(one[0])
		fx.banners.say("company%d" % one[0], CompanyWords.habit(pool, one[0]), hue.lerp(Color.WHITE, 0.4), 32, 4.6, creatures.where, CompanyWords.size(pool, one[0]))
		return
