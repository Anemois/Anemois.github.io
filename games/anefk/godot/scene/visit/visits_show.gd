class_name VisitsShow
extends Node2D
## Who comes by in the Kelp and the Dark, on screen: lets them in when the rules say so, draws them and lets them sound. Before one
## arrives its outline waits at the edge. Three layers: traces (behind the creatures), this one, over (light on the water).

const SOUNDS: Array[int] = [Stirs.JELLY, Stirs.STAR, Stirs.ANEMONES, Stirs.RAIN, Stirs.MOON]
## from here on its outline shows at the edge
const SEEN := 0.72

var pool: Pool
var motes: Motes
var water: Water
var creatures: Creatures
var fx: Fx
var sounds: Sounds
var traces := Traces.new()
var over := Node2D.new()
var body := Node2D.new()
var stir: Stir
var where := 0
var call := -1
var dress := 3
## the hand has done it on this visit
var greeted := false
var time := 0.0
var patience := 0.0
var size := Vector2(1280, 720)
var rng := RandomNumberGenerator.new()


func _init() -> void:
	over.material = Textures.additive()
	over.draw.connect(paint_over)
	body.draw.connect(paint_body)
	add_child(body)


func fit(to: Vector2, area: Rect2) -> void:
	size = to
	traces.size = to
	if stir:
		stir.fit(to, area)


func go_to(place: int) -> void:
	clear()
	where = place
	traces.go_to(place)
	Visits.welcome(pool, place)


## Another place, or the tide: whoever was here drifts on, and comes again some other time.
func clear() -> void:
	if stir:
		stir.let_loose()
		stir = null
	Visits.end(pool)
	call = -1
	over.queue_redraw()
	body.queue_redraw()


func advance(delta: float, awake: bool, hand: Hand) -> void:
	time += delta
	patience -= delta
	traces.advance(delta)
	if awake:
		var which := Visits.due(pool)
		if which >= 0:
			come(which)
		if stir:
			stir.advance(delta, hand.at, hand.holding)
			if stir.answered and not greeted:
				greet()
			if stir.over:
				clear()
	over.queue_redraw()
	body.queue_redraw()


## In one line why it came: what somebody did.
func cause() -> String:
	var lead := pool.leader(where)
	if call >= Visits.EACH:
		return "strayed up from the dark below"
	match call:
		Visits.Call.CAUGHT:
			return "the light you caught has spilled"
		Visits.Call.HATCHED:
			return "%d of them, out of your clutch" % pool.bounty[where] if pool.bounty[where] > 1 else "out of your clutch"
		Visits.Call.NOBODY when lead < 0:
			return "nobody leads here"
		Visits.Call.FIRST, Visits.Call.SECOND when lead == where * Balance.PER_PLACE + call:
			return "your %s called it" % Beam.names(lead)
	return "in the colours of your %s" % Beam.names(lead) if lead >= 0 else "it found its own way here"


func come(which: int) -> void:
	call = which
	dress = Visits.dress(pool, where)
	var first := pool.visits[Visits.at(where, call)] == 0
	var info := Visits.info(where, call)
	var why := cause()
	stir = Visits.make(where, call)
	stir.extra = Visits.more(pool, call)
	Visits.begin(pool, call)
	greeted = false
	patience = 45.0
	stir.pool = pool
	stir.motes = motes
	stir.rng.seed = rng.randi()
	stir.fit(size, motes.area)
	stir.splashed.connect(func(at: Vector2, strength: float) -> void: water.ripple(at, strength))
	stir.roused.connect(rouse)
	stir.burst.connect(land)
	body.material = null
	if stir is GreatOne:
		var kind := body_kind()
		body.material = Looks.material(kind)
		(body.material as ShaderMaterial).set_shader_parameter("hue", hue(0))
		(body.material as ShaderMaterial).set_shader_parameter("accent", hue(1).lerp(Color.WHITE, 0.2) if dress == 3 else Looks.ACCENTS[Emblem.kind_of(home(), dress, 0)])
	sounds.stir(SOUNDS[info.way], first)
	var at := heart()
	fx.sweep(hue(0))
	water.ripple(at, 1.7)
	creatures.startle(at, 1.2)
	for n in 3:
		fx.ring(at, 130.0 + 90.0 * n, hue(n), 1.2 + 0.4 * n)
	fx.burst(at, 34, hue(0), 280.0, 14.0)
	fx.banners.say("visit", info.name, hue(0).lerp(Color.WHITE, 0.35), 38 if first else 26, 4.4 if first else 2.6, where, why, 0.62 if stir is Trail else 0.37)


## Whose body the great one has. In the Dark always a Ray's, in the leader's colours: an eel is too thin to be large.
func body_kind() -> int:
	return Emblem.kind_of(home(), dress, 0) if home() == 1 else 5


## The place whose shapes this one wears: a stray from the Dark keeps its own.
func home() -> int:
	return Visits.home(where, call)


func hue(n: int) -> Color:
	return Emblem.hue(home(), dress, n)


func heart() -> Vector2:
	if stir is GreatOne:
		return (stir as GreatOne).way(0.12)
	if stir is Trail:
		return (stir as Trail).along(0.0)
	return motes.area.get_center()


## The hand did what it asked for: what it wears settles in this place.
func greet() -> void:
	greeted = true
	var i := Visits.at(where, call)
	var first := pool.greets[i] == 0
	Visits.answered(pool, call)
	if call >= Visits.EACH:
		sounds.bell()
		fx.sweep(hue(0))
		return
	traces.grown[call] = 0.0 if first else 0.7
	var to := Traces.middle(where, call, size)
	sounds.bell()
	sounds.swell()
	water.ripple(to, 1.3)
	for n in 3:
		fx.ring(to, 90.0 + 70.0 * n, hue(n), 1.0 + 0.4 * n)
	fx.burst(to, 40, hue(0), 260.0, 15.0)
	if first:
		fx.banners.say("visit", Visits.info(where, call).left, hue(0).lerp(Color.WHITE, 0.35), 32, 3.4, where)


func caught(woken: int) -> void:
	if stir:
		stir.caught(woken)


## One line for the first time, gone as soon as the hand has done it.
func words() -> String:
	if stir == null or greeted or patience <= 0.0 or pool.greets[Visits.at(where, call)] > 0:
		return ""
	if stir.waiting:
		return "Now let go"
	return Visits.info(where, call).hint if stir.age > 1.4 else ""


func land(at: Vector2) -> void:
	sounds.puff()
	creatures.startle(at, 1.1)
	fx.burst(at, 34, hue(0).lerp(Style.GOLD, 0.25), 400.0, 15.0)
	fx.burst(at, 10, Style.IVORY, 150.0, 22.0)
	for n in 2:
		fx.ring(at, 130.0 + 80.0 * n, hue(n), 0.9 + 0.3 * n)


func rouse(at: Vector2, n: int) -> void:
	if stir is Bubbles:
		sounds.drip(n)
		for wide: float in [92.0, 60.0]:
			fx.ring(at, wide, hue(n), 0.5 + wide * 0.011)
		fx.burst(at, 10, hue(n), 190.0, 11.0)
		return
	sounds.wind(n)
	fx.burst(at, 5, hue(n), 110.0, 9.0)
	fx.ring(at, 30.0, hue(n), 0.45)


# --- drawing

func glow(on: Node2D, at: Vector2, wide: float, color: Color) -> void:
	on.draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, color)


## The shapes; their light is on the layer above. The great one has the body of the species that called it.
func paint_body() -> void:
	if stir is GreatOne:
		paint_great_body(stir)
	elif stir is Trail:
		paint_line(stir)
	elif stir is Pods:
		paint_buds(stir)
	elif stir is Bubbles:
		paint_swelling(stir)
	elif stir is Dance:
		paint_ring(stir)


## One of its small parts: the nth takes its turn at what the leaders wear.
func part(n: int, at: Vector2, wide: float, turn: float, alpha: float, beat := 0.0) -> void:
	Emblem.motif(body, Emblem.kind_of(home(), dress, n), at, wide, turn, Color(hue(n).lerp(Color.WHITE, 0.10), alpha), beat)


func paint_great_body(one: GreatOne) -> void:
	var kind := body_kind()
	var wide: float = [165.0, 155.0, 0.0, 215.0][kind - 2] * (0.92 + 0.08 * sin(time * 0.9))
	body.draw_set_transform(one.at, one.heading if kind != 3 else time * 0.25)
	body.draw_rect(Rect2(-wide, -wide, wide * 2.0, wide * 2.0), Looks.info(one.beat, 3, 0.20 + 0.45 * float(one.with_it), one.risen()))
	body.draw_set_transform(Vector2.ZERO)


func paint_over() -> void:
	if where == 0:
		return
	if stir == null:
		paint_outline()
	elif stir is GreatOne:
		paint_great(stir)
	elif stir is Trail:
		paint_trail(stir)
	elif stir is Pods:
		paint_pods(stir)
	elif stir is Bubbles:
		paint_bubbles(stir)
	elif stir is Dance:
		paint_dance(stir)


## Somebody waits at the edge: an outline that grows clearer.
func paint_outline() -> void:
	var next := Visits.next(pool, where)
	if next < 0:
		return
	var near := pool.nears[Visits.at(where, next)]
	if pool.visit_soon > 0.0 and pool.visit_soon < Visits.AFTER_AWAY:
		near = maxf(near, 1.0 - 0.25 * pool.visit_soon / Visits.AFTER_AWAY)
	if near < SEEN:
		return
	var t := (near - SEEN) / (1.0 - SEEN)
	var at := size * Vector2(0.075 + 0.03 * t, 0.37) + Vector2(6.0 * sin(time * 0.5), 9.0 * sin(time * 0.8))
	var now := Visits.dress(pool, where)
	glow(over, at, 120.0, Color(Emblem.hue(Visits.home(where, next), now), (0.10 + 0.20 * t) * (0.8 + 0.2 * sin(time * 2.0))))
	Emblem.visitor(over, where, next, now, at, 46.0 + 10.0 * t, 0.10 + 0.34 * t, time * 1.5)


func paint_great(one: GreatOne) -> void:
	var out := one.risen()
	glow(over, one.at, 230.0, Color(hue(0), (0.26 + 0.20 * float(one.with_it)) * out))
	var line := PackedVector2Array([one.at])
	for n in one.strung:
		line.append(one.on_trail(n))
	if line.size() > 1:
		over.draw_polyline(line, Color(hue(0).lerp(Color.WHITE, 0.3), 0.5 * out), 2.0, true)
	# small ones of its kind keep it company
	for n in 6:
		var turn := time * 0.5 + TAU * n / 6.0
		Emblem.motif(over, Emblem.kind_of(home(), dress, n), one.at + Vector2.from_angle(turn) * Vector2(178.0, 148.0), 15.0, 0.2 * sin(turn), Color(hue(n), 0.65 * out), time * 2.0 + n)
	if pool.greets[Visits.at(where, call)] == 0 and not one.with_it and out > 0.5:
		var t := fposmod(time * 0.6, 1.0)
		over.draw_arc(one.at, lerpf(190.0, 110.0, t), 0.0, TAU, 48, Color(Style.IVORY, 0.6 * sin(PI * t)), 2.5, true)


func paint_trail(one: Trail) -> void:
	var t := one.age / FallenStar.FALL
	if t < 1.5:
		for n in 30:
			var back := t - n * 0.014
			if back > 0.0 and back < 1.0:
				var fade := 1.0 - n / 30.0
				glow(over, one.along(back), 60.0 * fade * fade + 8.0, Color(hue(n), 0.85 * fade))
	var spots := lying()
	for rank: int in spots:
		glow(over, spots[rank], 48.0 + 6.0 * sin(time * 3.0 + rank), Color(hue(rank), 0.50))
	if pool.greets[Visits.at(where, call)] == 0 and spots.size() == one.most() and one.age > 1.8:
		glow(over, one.along(fposmod(time * 0.30, 1.0)), 46.0, Color(1.0, 1.0, 0.92, 0.8))


## Where the lights of the trail lie that nobody has taken up yet, by their number.
func lying() -> Dictionary:
	var spots := {}
	for i in motes.places.size():
		if motes.ties[i] == Motes.LINE:
			spots[motes.ranks[i]] = motes.places[i]
	return spots


func paint_line(one: Trail) -> void:
	var spots := lying()
	for rank in range(1, one.most()):
		if spots.has(rank) and spots.has(rank - 1):
			for thick: float in [9.0, 2.5]:
				body.draw_line(spots[rank - 1], spots[rank], Color(hue(0).lerp(Color.WHITE, 0.35), 0.18 if thick > 3.0 else 0.80), thick, true)
	for rank: int in spots:
		part(rank, spots[rank], 21.0 if rank % 2 else 15.0, 0.3 * sin(time * 0.7 + rank), 0.95, time * 2.0 + rank)


func paint_pods(one: Pods) -> void:
	var there := minf(one.age / 1.2, 1.0) * clampf(Pods.LONG - one.age, 0.0, 1.0)
	for n in Pods.SPOTS.size():
		var at := pod_at(one, n)
		var open := clampf(one.warm[n], 0.0, 1.0)
		var gone := clampf(3.0 - one.warm[n], 0.0, 1.0) if one.warm[n] >= 1.0 else 1.0
		glow(over, at, 130.0 + 40.0 * open, Color(hue(n), (0.42 + 0.12 * sin(time * 2.4 + n)) * there * gone))
		if one.warm[n] >= 1.0:
			continue
		if open > 0.0:
			over.draw_arc(at, 60.0, -PI * 0.5, -PI * 0.5 + TAU * open, 48, Color(Style.IVORY, 0.85), 4.0, true)
		elif pool.greets[Visits.at(where, call)] == 0:
			var t := fposmod(time * 0.6 + n * 0.25, 1.0)
			over.draw_arc(at, lerpf(90.0, 48.0, t), 0.0, TAU, 40, Color(Style.IVORY, 0.45 * sin(PI * t) * there), 2.0, true)


## Tight round buds, their petals folded over each other; open ones spread them.
func paint_buds(one: Pods) -> void:
	var there := minf(one.age / 1.2, 1.0) * clampf(Pods.LONG - one.age, 0.0, 1.0)
	for n in Pods.SPOTS.size():
		var at := pod_at(one, n)
		if one.warm[n] >= 1.0:
			var gone := clampf(3.0 - one.warm[n], 0.0, 1.0)
			for k in 7:
				var turn := TAU * k / 7.0 + time * 0.2
				part(k, at + Vector2.from_angle(turn) * (38.0 + 10.0 * minf(one.warm[n] - 1.0, 1.0)), 18.0, turn + PI * 0.5, 0.9 * gone)
			continue
		var open := one.warm[n]
		var wide := (30.0 + 2.5 * sin(time * 2.4 + n)) * there
		body.draw_line(at, at + Vector2(-60.0, -70.0), Color(hue(n).darkened(0.35), 0.7 * there), 4.0, true)
		for k in 6:
			var turn := TAU * k / 6.0 + 0.2 * sin(time * 0.5 + n)
			part(n, at + Vector2.from_angle(turn) * wide * (0.75 + 0.45 * open), 13.0 * there, turn + PI * 0.5, 0.9)
		body.draw_circle(at, wide, Color(hue(n).darkened(0.25), 0.92 * there), true, -1.0, true)
		body.draw_circle(at, wide * 0.72, Color(hue(n), 0.85 * there), true, -1.0, true)
		body.draw_circle(at - Vector2(5, 6), wide * (0.34 + 0.4 * open), Color(Style.IVORY, 0.9 * there), true, -1.0, true)


func pod_at(one: Pods, n: int) -> Vector2:
	return one.spot(n) + Vector2(4.0 * sin(time * 0.7 + n), 5.0 * sin(time * 0.9 + n * 2.0))


func paint_bubbles(one: Bubbles) -> void:
	var swell := one.swollen()
	if swell > 0.0 and one.next_at.is_finite():
		var wide := 14.0 + 30.0 * swell * swell
		var at := bubble_at(one)
		glow(over, at, wide * 2.4, Color(hue(one.fallen), 0.45 * swell))
		over.draw_arc(at, wide, 0.0, TAU, 40, Color(hue(one.fallen).lerp(Color.WHITE, 0.4), 0.9 * swell), 2.6, true)
	for n in one.shown.size():
		var age: float = one.shown[n][1]
		if age < Shower.LIVES:
			glow(over, one.shown[n][0], 100.0, Color(hue(n), 0.5 * (1.0 - age / Shower.LIVES)))


## It rises to where it bursts.
func bubble_at(one: Bubbles) -> Vector2:
	return one.next_at + Vector2(0.0, 40.0 * (1.0 - one.swollen()))


func paint_swelling(one: Bubbles) -> void:
	var swell := one.swollen()
	if swell > 0.0 and one.next_at.is_finite():
		part(one.fallen, bubble_at(one), 8.0 + 17.0 * swell * swell, 0.0, 0.9 * swell, time * 3.0)


func paint_dance(one: Dance) -> void:
	var there := minf(one.age * 0.8, 1.0)
	glow(over, one.moon, 190.0, Color(hue(0), 0.30 * there * one.left()))
	for n in dancers(one):
		glow(over, dancer(one, n), 34.0, Color(hue(n), 0.45 * there))
	if pool.greets[Visits.at(where, call)] == 0 and one.wound < 3:
		for n in 14:
			glow(over, one.moon + Vector2.from_angle(time * 1.5 - n * 0.09) * 165.0, 19.0 - n, Color(Style.IVORY, there * (0.7 - 0.045 * n)))


func dancers(one: Dance) -> int:
	return ceili(one.most() * one.left())


func dancer(one: Dance, n: int) -> Vector2:
	return one.moon + Vector2.from_angle(TAU * n / one.most() + time * 0.55) * (92.0 + 16.0 * sin(time * 1.6 + n * 1.3) + 34.0 * float(n % 2))


func paint_ring(one: Dance) -> void:
	for n in dancers(one):
		part(n, dancer(one, n), 17.0, TAU * n / one.most() + time * 0.55 + PI, 0.95 * minf(one.age * 0.8, 1.0), time * 4.0 + n)
