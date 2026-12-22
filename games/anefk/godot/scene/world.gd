class_name World
extends Node2D
## The place in view, from its floor up to the light on the water. One of three depths is shown and moved at a
## time; diving swaps it. The rules go on for all of them.

signal took_drop(worth: float)
## arrived in another place. first: nobody has been there before.
signal arrived(where: int, first: bool)

var pool: Pool
var sounds: Sounds
## everything the dive moves
var picture := Node2D.new()
var below := Node2D.new()
var above := Node2D.new()
## made when they are first seen
var places: Array[Place] = [null, null, null]
var place: Place
var where := 0
var eddy := Eddy.new()
var shoal := Shoal.new()
var creatures := Creatures.new()
var motes := Motes.new()
var water := Water.new()
var drops := Drops.new()
var hand := Hand.new()
var fx := Fx.new()
var dive := Dive.new()
var size := Vector2(1280, 720)
## arrivals after being away, let in one by one
var arriving: Array[int] = []
var next_arrival := 0.0
## true while the away panel is open: nothing arrives yet
var quiet := false
var idle_ripple := 1.5
## how many places were open a moment ago, and when the open hole calls again
var opened := 1
var next_call := 0.0
## what the shoal brought since it last said so
var shoal_sum := 0.0
var shoal_wait := 6.0
var rng := RandomNumberGenerator.new()


func _init(with: Pool, noise: Sounds) -> void:
	pool = with
	sounds = noise
	for node: Node in [below, eddy, creatures, motes, shoal, water, above, drops, hand, fx]:
		picture.add_child(node)
	add_child(picture)
	add_child(dive)
	hand.pool = pool
	hand.motes = motes
	hand.water = water
	hand.creatures = creatures
	hand.fx = fx
	hand.sounds = sounds
	creatures.ate.connect(func(at: Vector2, kind: int) -> void: fx.burst(at, 3, Looks.HUES[kind], 45.0, 8.0))
	shoal.brought.connect(func(at: Vector2) -> void: fx.burst(at, 5, Color(0.85, 0.96, 1.0), 80.0, 9.0))
	drops.landed.connect(func(at: Vector2) -> void:
		water.ripple(at, 0.75)
		sounds.plip(-7))
	dive.turned.connect(enter)


func fit(area: Vector2) -> void:
	size = area
	water.size = area
	dive.fit(area)
	for one in places:
		if one:
			one.fit(area)
	if place:
		settle()


func start() -> void:
	opened = count_open()
	enter(pool.place)


# --- places

func make(which: int) -> Place:
	var made: Place = [TidePool, Kelp, Dark][which].new()
	below.add_child(made.below)
	above.add_child(made.above)
	made.fit(size)
	return made


## Puts another place in view, at once. The dive does it behind its veil.
func enter(which: int) -> void:
	var first := pool.visited[which] == 0
	pool.place = which
	pool.visited[which] = 1
	where = which
	if places[which] == null:
		places[which] = make(which)
	for one in places:
		if one:
			one.show(one == places[which])
	place = places[which]
	place.advance(0.0, pool)
	water.use(place.surface)
	motes.tint = place.tint
	motes.current = place.current
	creatures.shine = place.glow
	settle()
	motes.scatter()
	creatures.move_to(which, pool, arriving)
	# moondrops lie on the surface of wherever you are
	drops.all.clear()
	drops.queue_redraw()
	next_arrival = 0.6
	eddy.visible = false
	shoal.visible = which == 1
	shoal_sum = 0.0
	hand.ready_sparks = Balance.SPARK_MOST[pool.wonders[2]]
	sounds.go_to(which)
	arrived.emit(which, first)


## The room everything has here.
func settle() -> void:
	motes.area = place.area.grow(-10.0)
	creatures.area = place.area
	drops.area = place.area.grow(30.0)
	shoal.area = place.area
	shoal.wide = size.x


func dive_to(which: int) -> bool:
	if dive.busy() or which == where or which < 0 or which > 2 or not pool.is_open(which):
		return false
	hand.release()
	var first := pool.visited[which] == 0
	dive.start(where, which, place.hole, first)
	sounds.dive(which > where, first)
	return true


## Is this point on the open way down?
func over_hole(at: Vector2) -> bool:
	return where < 2 and pool.is_open(where + 1) and at.distance_to(place.hole) < size.y * 0.13


# --- every frame

func advance(delta: float) -> void:
	dive.advance(delta)
	picture.transform = dive.view()
	place.advance(delta, pool)
	if where == 0:
		settle()
		eddy.advance(delta, place.area, pool.wonders[0])
		motes.whirl = eddy.middle
		motes.whirl_reach = eddy.reach() if eddy.level else 0.0
	elif where == 1:
		show_shoal(delta)
	let_in(delta)
	call_down(delta)
	hand.advance(delta)
	motes.advance(delta, hand.at, hand.pull())
	creatures.advance(delta, motes)
	drops.advance(delta)
	fx.advance(delta)
	# now and then something breaks the surface by itself
	idle_ripple -= delta
	if idle_ripple <= 0.0:
		idle_ripple = rng.randf_range(2.5, 6.0)
		if creatures.all:
			var one := creatures.all[rng.randi() % creatures.all.size()]
			water.ripple(one.at, 0.12)
	water.advance(delta)


func count_open() -> int:
	return range(3).filter(pool.is_open).size()


## The moment the floor opens, and the bubbles that rise from the hole until somebody dives.
func call_down(delta: float) -> void:
	var fresh := count_open() > opened
	if fresh:
		opened = count_open()
		sounds.swell()
		sounds.bell()
	if where == 2 or not pool.is_open(where + 1) or pool.visited[where + 1] or dive.busy():
		return
	var hue := Ladder.HUES[where + 1]
	if fresh:
		water.ripple(place.hole, 1.6)
		creatures.startle(place.hole, 1.4)
		fx.burst(place.hole, 60, hue, 460.0, 17.0)
		for i in 3:
			fx.ring(place.hole, 160.0 + 120.0 * i, hue, 1.2 + 0.4 * i)
	next_call -= delta
	if next_call <= 0.0:
		next_call = 1.7
		fx.ring(place.hole, size.y * 0.16, hue, 1.5)
		fx.burst(place.hole, 7, hue, 120.0, 9.0)


## The rules pay the shoal by the clock; here it says what that was, whenever a school is in the middle.
func show_shoal(delta: float) -> void:
	shoal.match_to(pool.wonders[1])
	shoal.advance(delta, motes)
	if pool.wonders[1] == 0:
		return
	shoal_sum += pool.shoal_income() * delta
	shoal_wait -= delta
	if shoal_wait > 0.0 or quiet:
		return
	for n in shoal.clocks.size():
		if absf(shoal.clocks[n] - Shoal.SWEEP * 0.55) < 0.6:
			var at := shoal.leader(n, shoal.clocks[n])
			fx.note(at + Vector2(0.0, -58.0), "+" + Format.number(shoal_sum), Color(0.84, 0.95, 1.0), 22, 1.8)
			shoal_sum = 0.0
			shoal_wait = 6.0


## Moondrops and hatchlings that the rules know of and the screen doesn't yet. Those of another depth wait
## there.
func let_in(delta: float) -> void:
	next_arrival -= delta
	if next_arrival > 0.0 or quiet:
		return
	if drops.all.size() < pool.drops:
		drops.add()
		next_arrival = 0.8
		return
	for i in arriving.size():
		var kind := arriving[i]
		if Pool.place_of(kind) != where:
			continue
		arriving.remove_at(i)
		var at := creatures.place()
		hatch_show(kind, at)
		if creatures.number(kind) < Looks.shown(kind, pool.count(kind)):
			creatures.hatch(kind, at)
		next_arrival = 0.55
		return


func hatch_show(kind: int, at: Vector2) -> void:
	water.ripple(at, 0.45)
	fx.ring(at, 70.0, Looks.HUES[kind], 0.8)
	fx.burst(at, 14, Looks.HUES[kind], 130.0)
	sounds.pop(-12 + kind * 2)


## A buy: new ones hatch near the middle, a molt runs through the whole species.
func bought(kind: int, deal: Dictionary) -> void:
	if deal.molt:
		creatures.match_to(pool, Vector2.INF, arriving)
		creatures.molt_flash[kind] = 1.6
		sounds.swell()
		var shown := 0
		for one in creatures.all:
			if one.kind == kind and shown < 6:
				shown += 1
				water.ripple(one.at, 0.7)
				fx.ring(one.at, 110.0, Looks.ACCENTS[kind], 1.1)
				fx.burst(one.at, 12, Looks.ACCENTS[kind], 190.0, 14.0)
		return
	var at := creatures.place()
	hatch_show(kind, at)
	creatures.match_to(pool, at, arriving)


## A wonder came into this water.
func wondered() -> void:
	sounds.swell()
	var at := place.area.get_center()
	if where == 0:
		eddy.shown = 0.0
		eddy.advance(0.0, place.area, pool.wonders[0])
		at = eddy.middle
	elif where == 1:
		shoal.match_to(pool.wonders[1])
		shoal.clocks[-1] = -0.3
	else:
		hand.ready_sparks = Balance.SPARK_MOST[pool.wonders[2]]
	for i in 3:
		fx.ring(at, 180.0 + 130.0 * i, place.tint.lerp(Style.IVORY, 0.4), 1.0 + 0.4 * i)
	fx.burst(at, 50, place.tint, 420.0, 16.0)
	water.ripple(at, 1.6)
	creatures.startle(at, 1.0)


func press(at: Vector2) -> void:
	if dive.busy():
		return
	var found := drops.at(at)
	if found < 0:
		hand.press(at)
		return
	drops.all.remove_at(found)
	drops.queue_redraw()
	var worth := pool.take_drop()
	sounds.bell()
	water.ripple(at, 1.7)
	creatures.startle(at, 1.4)
	fx.burst(at, 46, Style.GOLD, 420.0, 17.0)
	fx.burst(at, 26, Style.IVORY, 170.0, 24.0)
	fx.ring(at, 210.0, Style.GOLD, 0.9)
	fx.ring(at, 120.0, Style.IVORY, 0.6)
	fx.note(at + Vector2(0.0, -46.0), "+" + Format.number(worth), Style.GOLD, 46, 2.2)
	took_drop.emit(worth)
	# a second, slower wave
	await get_tree().create_timer(0.22).timeout
	water.ripple(at, 1.1)
