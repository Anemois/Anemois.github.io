class_name World
extends Node2D
## The place in view, from its floor up to the light on the water. One of three depths is shown and moved at a
## time; diving swaps it. The rules go on for all of them.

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
var clutch := ClutchShow.new()
var creatures := Creatures.new()
## what wakes in the Pool as the light reaches deeper
var stirs := StirsShow.new()
## who comes by in the Kelp and the Dark
var visits := VisitsShow.new()
var motes := Motes.new()
var water := Water.new()
## darkens the place a little while gold plays, so that it is the brightest thing in the picture
var veil := ColorRect.new()
var dark := 0.0
var drops := Drops.new()
var gold := GoldShow.new()
var hand := Hand.new()
var fx := Fx.new()
var dive := Dive.new()
var shore := Shore.new()
var buoy := Buoy.new()
## who lives together, and what one sees of it
var company := CompanyShow.new()
var guest := Guest.new()
## what this visit's lamps have paid, and the number that says so
var guest_sum := 0.0
var guest_note: Fx.Note
var size := Vector2(1280, 720)
## arrivals after being away, let in one by one
var arriving: Array[int] = []
var next_arrival := 0.0
var idle_ripple := 1.5
## how many places were open a moment ago, and when the open hole calls again
var opened := 1
var next_call := 0.0
## what the shoal brought since it last said so
var shoal_sum := 0.0
var shoal_wait := 6.0
## a title has the middle of the picture
var titled := false
## seconds since somebody came back
var back := 60.0
## what the flood carries in: how far behind the waterline each one rides
var riding: Array[float] = []
var rng := RandomNumberGenerator.new()


func _init(with: Pool, noise: Sounds) -> void:
	pool = with
	sounds = noise
	for node: Node in [below, stirs.shade, stirs.under, visits.traces, guest, eddy, clutch, company.under, creatures, company, stirs, visits, motes, shoal, water, stirs.over, visits.over, shore, above, company.hollow, buoy, veil, drops, gold, hand, fx]:
		picture.add_child(node)
	veil.color = Color(0.0, 0.02, 0.04, 0.0)
	veil.mouse_filter = Control.MOUSE_FILTER_IGNORE
	add_child(picture)
	add_child(dive)
	company.pool = pool
	company.creatures = creatures
	company.water = water
	company.fx = fx
	company.sounds = sounds
	company.motes = motes
	company.hand = hand
	company.arriving = arriving
	hand.company = company
	company.connect_up()
	hand.pool = pool
	hand.motes = motes
	hand.water = water
	hand.creatures = creatures
	hand.fx = fx
	hand.sounds = sounds
	hand.opened.connect(gold.let_go)
	gold.pool = pool
	gold.fx = fx
	gold.sounds = sounds
	gold.water = water
	stirs.pool = pool
	stirs.anemones.pool = pool
	stirs.anemones.motes = motes
	stirs.motes = motes
	stirs.water = water
	stirs.creatures = creatures
	stirs.fx = fx
	stirs.sounds = sounds
	stirs.came.connect(announce)
	hand.gathered.connect(stirs.caught)
	hand.gathered.connect(visits.caught)
	visits.pool = pool
	visits.traces.pool = pool
	visits.motes = motes
	visits.water = water
	visits.creatures = creatures
	visits.fx = fx
	visits.sounds = sounds
	clutch.pool = pool
	clutch.fx = fx
	clutch.sounds = sounds
	clutch.water = water
	clutch.creatures = creatures
	gold.ended.connect(func(at: Vector2, _all: bool) -> void: gold_ended(at))
	creatures.shed.connect(shed)
	creatures.ate.connect(func(at: Vector2, kind: int) -> void: fx.burst(at, 3, Looks.HUES[kind], 45.0, 8.0))
	shoal.brought.connect(func(at: Vector2) -> void: fx.burst(at, 5, Color(0.85, 0.96, 1.0), 80.0, 9.0))
	drops.landed.connect(func(at: Vector2) -> void:
		water.ripple(at, 0.75)
		sounds.plip(-7))
	dive.turned.connect(enter)
	shore.found.connect(show_pearl)
	guest.came.connect(func() -> void:
		guest_sum = 0.0
		guest_note = null
		sounds.call_guest()
		water.ripple(place.area.get_center(), 1.2))
	guest.woke.connect(wake_lamp)
	guest.left.connect(func(_sum: int) -> void: pool.guest_left())
	shore.emptied.connect(empty)
	shore.filled.connect(func() -> void: riding.clear())


func fit(area: Vector2) -> void:
	size = area
	water.size = area
	veil.size = area
	fx.size = area
	fx.banners.size = area
	dive.fit(area)
	shore.fit(area)
	guest.fit(area)
	for one in places:
		if one:
			one.fit(area)
	if place:
		settle()


func start() -> void:
	opened = count_open()
	enter(pool.place)
	if pool.low:
		shore.rest()
		empty()


# --- places

func make(which: int) -> Place:
	var made: Place = [TidePool, Kelp, Dark][which].new()
	below.add_child(made.below)
	above.add_child(made.above)
	made.fit(size)
	return made


## Puts another place in view, at once. The dive does it behind its veil.
func enter(which: int) -> void:
	gold.stop()
	var first := pool.visited[which] == 0
	pool.place = which
	pool.visited[which] = 1
	where = which
	if which == 0 and dive.busy():
		# whoever comes swimming up to them
		Bells.seen(pool, 2.5)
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
	mix(0.0)
	creatures.shine = place.glow
	settle()
	stirs.clear()
	motes.scatter()
	visits.go_to(which)
	clutch.clear()
	creatures.move_to(which, pool, arriving)
	company.go_to(which)
	for kind in creatures.kinds:
		creatures.tight[kind] = pool.ripe(kind)
	# golden light is wherever you are
	drops.go_to(which)
	next_arrival = 0.6
	guest.vanish()
	eddy.visible = false
	eddy.shown = 0.0
	shoal.visible = pool.wonder_here(1) > 0
	shoal_sum = 0.0
	hand.ready_sparks = Balance.SPARK_MOST[pool.wonder_here(2)]
	sounds.go_to(which)
	arrived.emit(which, first)


## The room everything has here.
func settle() -> void:
	motes.area = place.area.grow(-10.0)
	creatures.area = place.area
	creatures.hole = place.hole
	company.fit(size)
	drops.area = place.area.grow(30.0)
	shoal.area = place.area
	shoal.wide = size.x
	stirs.fit(size, motes.area)
	visits.fit(size, motes.area)


func dive_to(which: int) -> bool:
	if dive.busy() or shore.act != Shore.Act.NONE or which == where or which < 0 or which > 2 or not pool.is_open(which):
		return false
	hand.release()
	gold.stop()
	var first := pool.visited[which] == 0
	dive.start(where, which, place.hole, first)
	sounds.dive(which > where, first)
	return true


## Is this point on the open way down?
func over_hole(at: Vector2) -> bool:
	return where < 2 and not shore.visible and pool.is_open(where + 1) and at.distance_to(place.hole) < size.y * 0.13


## The motes become what the leaders of this place and of those above make of them. A new lead comes on slowly.
func mix(delta: float) -> void:
	for kind in 6:
		var goal := pool.verb(kind, where)
		motes.verbs[kind] = goal if delta == 0.0 else move_toward(motes.verbs[kind], goal, delta * 0.35)
	# an ordinary hand gets more out of the Frills' crowded water, so what wakes there counts for more too
	motes.plain = pool.typical(where) * (1.0 + Stirs.CROWDED * pool.verb(Lead.SOW, where))
	motes.sowers.clear()
	if where == 0 and motes.verbs[Lead.SOW] > 0.0:
		for one in creatures.all:
			if one.kind == Lead.SOW:
				motes.sowers.append([one.at, one.heading])


# --- every frame

func advance(delta: float) -> void:
	back += delta
	dive.advance(delta)
	picture.transform = dive.view()
	place.advance(delta, pool)
	shore.advance(delta)
	if pool.low and not shore.busy():
		# nothing but sand: the water isn't even drawn
		fx.advance(delta)
		fx.banners.clear()
		return
	if not shore.dry():
		if where == 0:
			settle()
		eddy.advance(delta, place.area, pool.wonder_here(0))
		motes.whirl = eddy.middle
		motes.whirl_reach = eddy.reach() if eddy.level else 0.0
		show_shoal(delta)
		show_buds()
		clutch.match_to(where, place.area, place.hole)
		clutch.advance(delta)
		let_in(delta)
		call_down(delta)
		if pool.guest_due() and not guest.here() and not dive.busy():
			guest.come()
	guest.advance(delta, hand.at, hand.holding)
	hand.advance(delta)
	mix(delta)
	motes.advance(delta, hand.at, hand.pull(), 1.9 if hand.charged() else 1.0)
	gold.advance(delta, hand.at, hand.holding)
	stir_up(delta)
	dark = move_toward(dark, 1.0 if gold.active() else (0.8 if hand.holding and hand.charged() else 0.45 * stirs.rain), delta * 1.8)
	drops.back = move_toward(drops.back, 1.0 if gold.active() else 0.0, delta * 2.0)
	veil.color.a = 0.42 * dark
	veil.visible = dark > 0.0
	creatures.after = move_toward(creatures.after, 1.0 if pool.shine > 0.0 else 0.0, delta * 1.6)
	tighten(delta)
	company.advance(delta, shore.visible, not dive.busy() and not gold.active() and not titled and clutch.act == ClutchShow.Act.NONE)
	creatures.advance(delta, motes)
	buoy.visible = pool.has("buoy") and not shore.visible
	if buoy.visible:
		buoy.tint = place.tint
		buoy.advance(delta, place.area, pool.buoy)
	if shore.visible:
		carry()
	drops.advance(delta)
	if shore.dry() or shore.act == Shore.Act.PULL:
		for drop in drops.all:
			drop.at = shore.carry(drop.at, 80.0)
	fx.advance(delta)
	fx.banners.advance(delta, where, titled or clutch.speaks() or dive.busy())
	# now and then something breaks the surface by itself
	idle_ripple -= delta
	if idle_ripple <= 0.0:
		idle_ripple = rng.randf_range(2.5, 6.0)
		if creatures.all:
			var one := creatures.all[rng.randi() % creatures.all.size()]
			water.ripple(one.at, 0.12)
	water.advance(delta)


## The Pool's own wonders wait while golden light, a dive or the tide has the water.
func stir_up(delta: float) -> void:
	for node: CanvasItem in [stirs, stirs.over, stirs.shade]:
		node.visible = where == 0 and not shore.visible
	stirs.under.visible = stirs.visible and pool.woke[Stirs.ANEMONES] > 0
	for node: CanvasItem in [visits, visits.over, visits.traces]:
		node.visible = where > 0 and not shore.visible
	if visits.visible:
		visits.advance(delta, not gold.active() and not dive.busy() and not titled and clutch.act == ClutchShow.Act.NONE and not company.chase.busy(), hand)
	if not stirs.visible:
		return
	stirs.advance(delta, not gold.active() and not dive.busy() and not creatures.asleep and not company.chase.busy(), hand)
	(place as TidePool).loosened = stirs.loose


## Something new woke: its name, and how deep the light reaches for it.
func announce(which: int, first: bool) -> void:
	if not first:
		return
	var early := pool.tide < Stirs.light_at(Stirs.ALL[which].depth) * 0.98
	fx.banners.say("stir", Stirs.ALL[which].name, StirsShow.HUES[which].lerp(Color.WHITE, 0.25), 38, 4.4, where,
		"it came up to meet your light" if early else "your light reaches %s" % Format.depth(Stirs.ALL[which].depth))


func count_open() -> int:
	return range(3).filter(pool.is_open).size()


## The moment the floor opens, and the bubbles that rise from the hole until somebody dives.
func call_down(delta: float) -> void:
	var fresh := count_open() > opened
	opened = count_open()
	if fresh:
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
	shoal.visible = pool.wonder_here(1) > 0
	if not shoal.visible:
		return
	shoal.match_to(pool.wonders[1])
	shoal.advance(delta, motes)
	shoal_sum += pool.shoal_income() * delta
	shoal_wait -= delta
	if shoal_wait > 0.0:
		return
	for n in shoal.clocks.size():
		if absf(shoal.clocks[n] - Shoal.SWEEP * 0.55) < 0.6:
			var at := shoal.leader(n, shoal.clocks[n])
			fx.note(at + Vector2(0.0, -58.0), "+" + Format.number(shoal_sum), Color(0.84, 0.95, 1.0), 22, 1.8)
			shoal_sum = 0.0
			shoal_wait = 6.0


## Golden light and hatchlings that the rules know of and the screen doesn't yet. Those of another depth wait
## there.
func let_in(delta: float) -> void:
	if greets():
		return
	next_arrival -= delta
	if next_arrival > 0.0:
		return
	if drops.all.size() < pool.drops:
		drops.add()
		next_arrival = 0.8
		return
	for i in arriving.size():
		var kind := arriving[i]
		if Company.at(pool, kind) != where:
			continue
		arriving.remove_at(i)
		var at := creatures.place()
		hatch_show(kind, at)
		if creatures.number(kind) < Looks.shown(kind, pool.count(kind)):
			creatures.hatch(kind, at)
		next_arrival = 0.55
		return


## Somebody is back. The creatures lie still around what they laid until the first touch.
func returned(report: Dictionary) -> void:
	arriving.append_array(report.hatched.slice(0, 12))
	creatures.asleep = true
	creatures.rest = 1.0
	back = 0.0


## Nobody has touched anything since then: what came in stands in the middle, and everything else waits.
func greets() -> bool:
	return creatures.asleep


## The first touch: the bells that hang full open, and only then comes who hatched, and the golden light.
func rise(after: float) -> void:
	if not greets():
		return
	creatures.asleep = false
	next_arrival = after + 1.0 + (Bells.GAP * Bells.full(pool).size() if not Bells.wait(pool) and where == 0 else 0.0)
	Bells.seen(pool, after)


## The answer to the clutch. False when there is none.
func answer(hatch: bool) -> bool:
	if not clutch.here():
		return false
	rise(4.5)
	if not hatch:
		clutch.caught(pool.catch_clutch(where))
		return true
	var young := pool.hatch_clutch(where)
	if young:
		clutch.hatched(young)
	return not young.is_empty()


# --- the tide

## The waterline takes along what swims. Coming back, it brings the first creatures.
func carry() -> void:
	if shore.act == Shore.Act.FLOOD:
		for i in mini(riding.size(), creatures.all.size()):
			var one := creatures.all[i]
			if riding[i] < 0.0:
				continue
			one.at.x += riding[i] - shore.depth_at(one.at)
			one.speed = Vector2(-260.0, 0.0)
			one.heading = PI
			# far enough in: it swims on by itself
			if one.at.x < place.area.position.x + place.area.size.x * (0.30 + 0.17 * (i % 5)):
				riding[i] = -1.0
		return
	for one in creatures.all:
		var to := shore.carry(one.at, 90.0 + 40.0 * sin(one.wander))
		if one.kind == 4 and to != one.at:
			for i in one.chain.size():
				one.chain[i] += to - one.at
		one.at = to
	for i in motes.places.size():
		motes.places[i] = shore.carry(motes.places[i], 40.0 + 60.0 * fposmod(motes.seeds[i], 1.0))


## The water draws back for good: what lies on it goes too.
func ebb(amount: int) -> void:
	hand.drop()
	gold.stop()
	arriving.clear()
	guest.vanish()
	clutch.clear()
	stirs.clear()
	visits.clear()
	company.chase.clear()
	fx.banners.clear()
	motes.whirl_reach = 0.0
	eddy.level = 0
	shore.ebb(amount)
	opened = 1


func show_pearl(n: int, at: Vector2) -> void:
	sounds.pearl(n)
	fx.burst(at, 12, Color(0.95, 0.90, 0.80), 150.0, 9.0)
	fx.ring(at, 62.0, Style.IVORY, 0.8)


## Bare sand: the water below it needs no drawing.
func empty() -> void:
	creatures.all.clear()
	creatures.young.clear()
	for node: CanvasItem in [below, stirs.shade, stirs.under, visits.traces, guest, eddy, clutch, creatures, stirs, visits, motes, shoal, water, stirs.over, visits.over, drops, gold, hand, buoy, company, company.under, company.hollow]:
		node.visible = false
	# nor does the light on its floor; enter() wakes it again
	(place as TidePool).light.render_target_update_mode = SubViewport.UPDATE_DISABLED


func flood() -> void:
	for node: CanvasItem in [below, clutch, creatures, stirs, motes, water, stirs.over, drops, gold, hand, company, company.under, company.hollow]:
		node.visible = true
	enter(0)
	opened = count_open()
	shore.flood()
	riding.clear()
	for i in creatures.all.size():
		riding.append(70.0 + 34.0 * i)
		creatures.all[i].at = place.area.position + place.area.size * Vector2(2.0, 0.28 + 0.44 * fposmod(i * 0.618, 1.0))


# --- what the reef's buds do

## Creatures that split, and the seasons.
func show_buds() -> void:
	if creatures.season != pool.season:
		creatures.show_season(pool.season)
		if pool.season >= 0:
			sounds.swell()
			if Company.at(pool, pool.season) == where:
				water.ripple(place.area.get_center(), 1.0)
				fx.banners.say("season", "%s season" % Balance.SPECIES[pool.season].name, Looks.HUES[pool.season].lerp(Color.WHITE, 0.3), 34, 3.0, where)


func split(kind: int) -> void:
	if Company.at(pool, kind) != where or shore.visible:
		return
	var at := creatures.split(kind)
	if not at.is_finite():
		return
	creatures.match_to(pool, at, arriving)
	if creatures.all[-1].kind == kind and creatures.all[-1].born < 0.1:
		creatures.all[-1].speed = -Vector2.from_angle(creatures.all[-1].heading) * 90.0
	water.ripple(at, 0.6)
	fx.ring(at, 90.0, Looks.HUES[kind], 0.9)
	fx.burst(at, 18, Looks.HUES[kind], 170.0, 12.0)
	fx.note(at + Vector2(0.0, -44.0), "+%d %s" % [pool.split_of, Balance.SPECIES[kind].name if pool.split_of == 1 else Beam.names(kind)], Looks.HUES[kind].lerp(Color.WHITE, 0.35), 24, 2.0)
	sounds.pop(-5)
	sounds.pop(2)


## Each lamp a note higher; the last one lets all of them ring.
func wake_lamp(at: Vector2, sum: int) -> void:
	guest_sum += pool.take_lamp()
	hand.lamp(sum)
	fx.burst(at, 12, Color("ffe2a0"), 190.0, 13.0)
	fx.ring(at, 70.0, Color("ffe2a0"), 0.7)
	# one number that follows the hand and grows
	if guest_note == null or guest_note.age >= guest_note.life:
		guest_note = fx.note(at, "", Style.GOLD, 26, 1.6)
	guest_note.at = Vector2(clampf(at.x, 90.0, size.x - 170.0), at.y - 56.0)
	guest_note.text = "+" + Format.number(guest_sum)
	guest_note.big = 25 + sum
	guest_note.punch = 1.0
	guest_note.age = minf(guest_note.age, 0.3)
	water.ripple(at, 0.35)
	if sum == Balance.GUEST_LAMPS:
		sounds.bell()
		sounds.call_guest()
		water.ripple(at, 1.6)
		creatures.startle(at, 1.2)
		for i in Balance.GUEST_LAMPS:
			fx.burst(guest.lamp(i), 9, Style.GOLD, 260.0, 14.0)
			fx.ring(guest.lamp(i), 120.0, Style.GOLD, 0.9)


func pop_buoy() -> void:
	hand.at = buoy.at
	var places := buoy.places()
	pool.take_buoy()
	buoy.pulse = 1.0
	sounds.plip()
	hand.pop_plain(places, Balance.BUOY_WORTH)


func hatch_show(kind: int, at: Vector2) -> void:
	water.ripple(at, 0.45)
	fx.ring(at, 70.0, Looks.HUES[kind], 0.8)
	fx.burst(at, 14, Looks.HUES[kind], 130.0)
	sounds.pop(-12 + kind * 2)


## Another species leads the water, or nobody does: light sweeps through it, and one line says what is new.
func turn(leader: int) -> void:
	var middle := place.area.get_center()
	if leader < 0:
		fx.banners.say("lead", "Nobody leads %s now" % Balance.PLACES[where].name.replace("The", "the"), Style.DIM, 24, 2.6, where, brings())
		sounds.plip(-9.0)
		return
	var hue := Looks.HUES[leader]
	fx.sweep(hue)
	fx.banners.say("lead", "The %s lead %s" % [Beam.names(leader), Balance.PLACES[where].name.replace("The", "the")], hue.lerp(Color.WHITE, 0.4), 38, 4.2, where,
		Lead.SAYS[leader] if where == 0 else brings())
	# the shoal keeps its number to itself for so long
	shoal_wait = maxf(shoal_wait, 5.0)
	water.ripple(middle, 1.6)
	sounds.lead(leader in [Lead.WARM, Lead.STAR, Lead.GIANT])
	creatures.molt_flash[leader] = 1.6
	for one in creatures.all:
		if one.kind == leader:
			fx.ring(one.at, 120.0, hue, 1.3)
			fx.burst(one.at, 6, hue, 200.0, 13.0)


## Whom a new lead calls, unless that one is here already.
func brings() -> String:
	var call := Visits.favour(pool, where) if where > 0 else -1
	if call < 0 or pool.visit == call:
		return ""
	var who: String = Visits.info(where, call).name
	return "that calls " + who.left(1).to_lower() + who.substr(1)


## The skins grow tight while light gathers for a molt. The moment there is enough of it, they are about to burst.
func tighten(delta: float) -> void:
	for kind in creatures.kinds:
		var goal := pool.ripe(kind)
		var before := creatures.tight[kind]
		creatures.tight[kind] = move_toward(before, goal, delta * maxf(0.25, absf(goal - before) * 2.0))
		if creatures.tight[kind] >= 1.0 and before < 1.0 and before > 0.0:
			sounds.ripen()
			for one in creatures.all:
				if one.kind == kind:
					fx.ring(one.at, 26.0 + Looks.RADIUS[kind] * 1.1, Looks.ACCENTS[kind], 0.9)


## A species molts: light runs through the water, and one after another slips out of its old skin.
func molt(kind: int, gain: float) -> void:
	var hue := Looks.ACCENTS[kind]
	var middle := place.area.get_center()
	var long := creatures.molt(kind)
	creatures.match_to(pool, Vector2.INF, arriving)
	sounds.molt(long)
	fx.sweep(hue)
	water.ripple(middle, 0.9)
	fx.banners.say("molt", "The %s molt" % Beam.names(kind) if pool.count(kind) != 1 else "The %s molts" % Balance.SPECIES[kind].name, hue.lerp(Color.WHITE, 0.45), 40, long + 2.0, where,
		"each gives x%s from now on" % Format.number(gain))
	shoal_wait = maxf(shoal_wait, long + 3.0)


## The nth of them is out of its skin. The last one sends a wave through all of the water.
func shed(at: Vector2, kind: int, n: int, of: int) -> void:
	var hue := Looks.ACCENTS[kind]
	var wide := Looks.RADIUS[kind] * creatures.scales[kind]
	sounds.shed(n, of)
	water.ripple(at, 0.55)
	fx.ring(at, 60.0 + wide * 1.7, hue, 1.0)
	@warning_ignore("integer_division")
	fx.burst(at, clampi(110 / of, 8, 22), hue, 120.0 + wide * 2.4, 9.0 + wide * 0.12)
	if n < of:
		return
	var middle := place.area.get_center()
	sounds.triumph()
	water.ripple(middle, 1.8)
	creatures.molt_flash[kind] = 0.9
	for i in 3:
		fx.ring(middle, 260.0 + 210.0 * i, hue, 1.0 + 0.45 * i)
	for one in creatures.all:
		if one.kind != kind:
			one.speed += (one.at - middle).normalized() * 60.0


## A buy: new ones hatch near the middle, a molt runs through the whole species.
func bought(kind: int, deal: Dictionary) -> void:
	rise(Bells.SOON)
	if deal.molt:
		molt(kind, deal.times)
		return
	var at := creatures.place()
	hatch_show(kind, at)
	creatures.match_to(pool, at, arriving)
	if not creatures.kinds.has(kind) and creatures.all.size() < 40:
		# it hatches at home and swims after the others
		creatures.send(creatures.hatch(kind, at), Company.at(pool, kind) > where)


## A wonder came into this water.
func wondered() -> void:
	sounds.swell()
	var at := place.area.get_center()
	shoal.visible = pool.wonder_here(1) > 0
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
	if greets():
		# the first touch only wakes the water
		rise(Bells.SOON)
		water.ripple(at, 1.1)
		sounds.plip()
		return
	if shore.act != Shore.Act.NONE:
		if shore.act != Shore.Act.FLOOD:
			shore.hurry = 4.0
		return
	if dive.busy():
		return
	var found := -1 if gold.active() else drops.at(at)
	if found < 0 and buoy.has_point(at):
		pop_buoy()
		return
	if found < 0:
		hand.press(at)
		return
	var facing := drops.all[found].heading
	var from := drops.all[found].at
	drops.all.remove_at(found)
	drops.queue_redraw()
	hand.waits = true
	gold.start(from, where, size, place.area, drops.looks, facing)
	# the same touch goes on as the lantern
	hand.press(at)
	sounds.bell()
	water.ripple(from, 1.7)
	creatures.startle(from, 1.4)
	fx.burst(from, 46, Style.GOLD, 420.0, 17.0)
	fx.burst(from, 26, Style.IVORY, 170.0, 24.0)
	fx.ring(from, 210.0, Style.GOLD, 0.9)
	fx.ring(from, 120.0, Style.IVORY, 0.6)
	# a second, slower wave
	await get_tree().create_timer(0.22).timeout
	water.ripple(from, 1.1)


## What is left of it goes into the lantern.
func gold_ended(at: Vector2) -> void:
	hand.waits = false
	# whoever is still holding begins anew, or the golden catch would be gone before it was seen
	hand.held_for = 0.0
	fx.burst(at, 12, Style.GOLD, 120.0, 12.0)
	if hand.at != Vector2.ZERO:
		fx.burst(hand.at, 18, Style.GOLD, 150.0, 13.0)
		fx.ring(hand.at, 90.0, Style.GOLD, 0.9)
	sounds.gold(6, -13.0)
