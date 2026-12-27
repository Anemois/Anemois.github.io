class_name StirsShow
extends Node2D
## What wakes in the Pool, on screen: lets each thing come up when the rules say so, draws it and lets it sound.
## Three layers in the picture: under (on the floor), this one (between the creatures) and over (light on the water).

## the first time it came up, or not
signal came(which: int, first: bool)

const HUES: Array[Color] = [Color("ffb08a"), Color("bfe6ff"), Color("fff0c4"), Color("f3e6c4"), Color("b9a6ff")]


## A mote on its way into an anemone.
class Gulp:
	var from := Vector2.ZERO
	var which := 0
	var age := 0.0


## A small drop of rain that wakes nothing.
class Pat:
	var at := Vector2.ZERO
	var age := 0.0
	var wide := 14.0


var pool: Pool
var motes: Motes
var water: Water
var creatures: Creatures
var fx: Fx
var sounds: Sounds
var under := Node2D.new()
var over := Node2D.new()
## the floor goes dark while somebody from below is here, and a little in the rain
var shade := ColorRect.new()
var light := Node2D.new()
var anemones := Anemones.new()
var stir: Stir
var gulps: Array[Gulp] = []
var pats: Array[Pat] = []
var next_pat := 0.0
## how far each layer of mood has come in, 0 to 1: the rain, the loose moon
var rain := 0.0
var loose := 0.0
var time := 0.0
## seconds that a hint may still stay: nothing nags
var patience := 45.0
var size := Vector2(1280, 720)
var rng := RandomNumberGenerator.new()


func _init() -> void:
	var look := ShaderMaterial.new()
	look.shader = preload("res://scene/stir/anemone.gdshader")
	under.material = look
	under.draw.connect(paint_anemones)
	material = Looks.material(2)
	for layer: Node2D in [light, over]:
		layer.material = Textures.additive()
	light.show_behind_parent = true
	light.draw.connect(paint_light)
	over.draw.connect(paint_over)
	add_child(light)
	shade.mouse_filter = Control.MOUSE_FILTER_IGNORE
	shade.color = Color(0.0, 0.01, 0.05, 0.0)
	anemones.gulped.connect(gulp)
	anemones.burst.connect(puff)
	anemones.splashed.connect(func(at: Vector2, strength: float) -> void: water.ripple(at, strength))


func fit(to: Vector2, area: Rect2) -> void:
	size = to
	shade.size = to
	anemones.fit(to, area)
	if stir:
		stir.fit(to, area)


## Another place, or the tide: what was up drifts on by itself, and comes again some other time.
func clear() -> void:
	if stir:
		stir.let_loose()
		stir = null
	if pool.stir >= 0:
		Stirs.end(pool, rng)
	gulps.clear()
	pats.clear()
	rain = 0.0
	loose = 0.0
	shade.color.a = 0.0


## awake: nothing else has the water to itself (golden light, a dive, the tide).
func advance(delta: float, awake: bool, hand: Hand) -> void:
	time += delta
	under.visible = pool.woke[Stirs.ANEMONES] > 0
	rain = move_toward(rain, 1.0 if stir is Shower and not stir.over else 0.0, delta * 0.7)
	loose = move_toward(loose, (stir as LooseMoon).left() if stir is LooseMoon else 0.0, delta * 0.8)
	if awake:
		if under.visible:
			anemones.advance(delta, hand.at, hand.holding)
			if anemones.answered:
				anemones.answered = false
				Stirs.answered(pool, Stirs.ANEMONES)
		var which := Stirs.due(pool)
		if which >= 0:
			come(which)
		if stir:
			stir.advance(delta, hand.at, hand.holding)
			if stir.over or pool.stir == Stirs.ANEMONES and stir.age > Stirs.ALL[Stirs.ANEMONES].long:
				leave()
	var deep := (stir as Stray).risen() if stir is Stray else 0.0
	shade.color.a = move_toward(shade.color.a, maxf(0.52 * deep, 0.22 * rain), delta * 0.35)
	shade.visible = shade.color.a > 0.0
	pour(delta)
	for i in range(gulps.size() - 1, -1, -1):
		gulps[i].age += delta * 1.3
		if gulps[i].age >= 1.0:
			gulps.remove_at(i)
	if words():
		patience -= delta
	under.queue_redraw()
	light.queue_redraw()
	over.queue_redraw()
	queue_redraw()


func come(which: int) -> void:
	var first := pool.woke[which] == 0
	Stirs.begin(pool, which)
	patience = 45.0
	if which == Stirs.ANEMONES:
		# they are there from now on: this is only their moment
		stir = Stir.new()
	else:
		stir = Stirs.make(which)
	stir.pool = pool
	stir.motes = motes
	stir.rng.seed = rng.randi()
	stir.fit(size, motes.area)
	stir.splashed.connect(func(at: Vector2, strength: float) -> void: water.ripple(at, strength))
	stir.roused.connect(rouse)
	stir.burst.connect(land)
	sounds.stir(which, first)
	match which:
		Stirs.ANEMONES:
			for n in Anemones.SPOTS.size():
				water.ripple(anemones.spot(n), 1.0)
				fx.ring(anemones.spot(n), 130.0, HUES[0], 1.3)
				fx.burst(anemones.spot(n), 14, HUES[0], 150.0, 12.0)
		Stirs.MOON:
			var moon := (stir as LooseMoon).moon
			water.ripple(moon, 1.7)
			creatures.startle(moon, 1.0)
			for n in 3:
				fx.ring(moon, 120.0 + 90.0 * n, HUES[3], 1.1 + 0.4 * n)
			fx.burst(moon, 30, HUES[3], 260.0, 13.0)
		Stirs.JELLY:
			var hole := (stir as Stray).hole
			water.ripple(hole, 1.7)
			creatures.startle(hole, 1.3)
			fx.burst(hole, 34, HUES[4], 230.0, 15.0)
			for n in 3:
				fx.ring(hole, 110.0 + 90.0 * n, HUES[4], 1.3 + 0.5 * n)
	came.emit(which, first)


func leave() -> void:
	if stir.answered:
		Stirs.answered(pool, pool.stir)
	stir.let_loose()
	stir = null
	Stirs.end(pool, rng)


## The lantern let go, with so many woken motes in it.
func caught(woken: int) -> void:
	if stir:
		stir.caught(woken)
		if stir.answered and pool.stir > Stirs.ANEMONES and pool.tended[pool.stir] == 0:
			# it has been understood: the hint goes at once
			Stirs.answered(pool, pool.stir)
			stir.answered = false


## One line for the first time, gone as soon as the hand has done it.
func words() -> String:
	if patience <= 0.0:
		return ""
	if stir and stir.waiting and pool.tended[pool.stir] == 0:
		return "Now let go"
	if stir and pool.stir > Stirs.ANEMONES:
		return Stirs.ALL[pool.stir].hint if pool.tended[pool.stir] == 0 and stir.age > 1.6 else ""
	if pool.woke[Stirs.ANEMONES] and pool.tended[Stirs.ANEMONES] == 0 and pool.fed.max() >= 1.0:
		return Stirs.ALL[Stirs.ANEMONES].hint
	return ""


# --- what happens

func gulp(which: int, from: Vector2) -> void:
	var one := Gulp.new()
	one.which = which
	one.from = from
	gulps.append(one)
	sounds.plip(-14.0)


## A full anemone lets go of everything.
func puff(at: Vector2) -> void:
	sounds.puff()
	creatures.startle(at, 1.2)
	fx.burst(at, 40, HUES[0].lerp(Style.GOLD, 0.4), 420.0, 15.0)
	fx.burst(at, 12, Style.IVORY, 150.0, 24.0)
	for n in 2:
		fx.ring(at, 130.0 + 80.0 * n, HUES[0].lerp(Style.IVORY, 0.4 * n), 0.9 + 0.3 * n)


## The end of the star's line.
func land(at: Vector2) -> void:
	sounds.bell()
	creatures.startle(at, 1.4)
	fx.burst(at, 34, HUES[2], 380.0, 15.0)
	fx.ring(at, 150.0, HUES[2], 0.9)


func rouse(at: Vector2, n: int) -> void:
	if stir is Shower:
		sounds.drip(n)
		for wide: float in [92.0, 62.0, 30.0]:
			fx.ring(at, wide, HUES[1], 0.5 + wide * 0.011)
		fx.burst(at, 7, HUES[1], 130.0, 9.0)
		return
	# up a scale: more in the tail, a higher note
	sounds.wind(n)
	fx.burst(at, 5, HUES[pool.stir], 110.0, 9.0)
	fx.ring(at, 30.0, HUES[pool.stir], 0.45)


## Small drops all over while it rains.
func pour(delta: float) -> void:
	for i in range(pats.size() - 1, -1, -1):
		pats[i].age += delta * 1.5
		if pats[i].age >= 1.0:
			pats.remove_at(i)
	if rain <= 0.1:
		return
	next_pat -= delta
	while next_pat <= 0.0:
		next_pat += 0.075 / rain
		var one := Pat.new()
		one.at = Vector2(rng.randf_range(0.05, 0.95) * size.x, rng.randf_range(0.03, 0.82) * size.y)
		one.wide = rng.randf_range(10.0, 30.0)
		pats.append(one)
		if rng.randf() < 0.16:
			sounds.patter()


# --- drawing

func paint_anemones() -> void:
	for n in Anemones.SPOTS.size():
		var at := anemones.spot(n)
		var fill := pool.fed[n]
		var wide := (76.0 + 16.0 * fill) * (1.0 + 0.16 * anemones.spent[n] + 0.05 * anemones.warm[n])
		under.draw_rect(Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), Color(0.15 + 0.35 * n, fill, maxf(anemones.spent[n], anemones.warm[n] * 0.6), 1.0))


func glow(on: Node2D, at: Vector2, wide: float, color: Color) -> void:
	on.draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, color)


func paint_light() -> void:
	if under.visible:
		for n in Anemones.SPOTS.size():
			var at := anemones.spot(n)
			var full := 1.0 if anemones.full(n) else 0.35 * pool.fed[n]
			glow(light, at, 150.0 + 14.0 * sin(time * 2.6 + n), Color(1.0, 0.66, 0.38, 0.50 * full))
			if anemones.warm[n] > 0.0:
				light.draw_arc(at, 82.0, -PI * 0.5, -PI * 0.5 + TAU * minf(anemones.warm[n], 1.0), 48, Color(Style.IVORY, 0.7), 3.0, true)
	for one in gulps:
		var t := one.age * one.age
		var to := anemones.spot(one.which)
		for n in 5:
			var back := maxf(t - n * 0.05, 0.0)
			glow(light, one.from.lerp(to, back) + (to - one.from).orthogonal() * 0.12 * sin(PI * back), 17.0 - 2.4 * n, Color(Motes.COLOR, 0.8 - 0.15 * n))
	if stir is Stray:
		paint_stray_light(stir)


## The Jelly itself, larger than those of the Kelp ever look from here.
func _draw() -> void:
	if not stir is Stray:
		return
	var stray := stir as Stray
	var out := stray.risen()
	if out <= 0.0:
		return
	var wide := Looks.RADIUS[2] * 1.75 * (0.42 + 0.58 * out)
	draw_set_transform(stray.at, stray.heading)
	draw_rect(Rect2(-wide, -wide, wide * 2.0, wide * 2.0), Looks.info(stray.beat, 1, 0.25 + 0.45 * float(stray.with_it), minf(out * 1.4, 1.0)))
	draw_set_transform(Vector2.ZERO)


func paint_stray_light(stray: Stray) -> void:
	var out := stray.risen()
	# the crack glows as long as somebody from down there is up here
	var there := smoothstep(0.0, 1.2, stray.age) * smoothstep(stray.long(), stray.long() - 1.2, stray.age)
	glow(light, stray.hole, 190.0 + 16.0 * sin(time * 1.7), Color(0.42, 0.30, 0.95, 0.55 * there))
	glow(light, stray.hole, 90.0, Color(0.55, 0.60, 1.0, 0.45 * there * (1.0 - 0.6 * out)))
	glow(light, stray.at, 175.0 * (0.6 + 0.4 * out), Color(HUES[4], (0.34 + 0.20 * float(stray.with_it)) * out))
	var line := PackedVector2Array([stray.at])
	for n in stray.strung:
		line.append(stray.on_trail(n))
	if line.size() > 1:
		light.draw_polyline(line, Color(HUES[4].lerp(Color.WHITE, 0.3), 0.45 * out), 2.0, true)
	if pool.tended[Stirs.JELLY] == 0 and not stray.with_it and stray.age > Stray.RISE * 0.6 and out > 0.5:
		# where the lantern belongs
		var t := fposmod(time * 0.6, 1.0)
		light.draw_arc(stray.at, lerpf(125.0, 70.0, t), 0.0, TAU, 48, Color(Style.IVORY, 0.5 * sin(PI * t)), 2.0, true)


func paint_over() -> void:
	for one in pats:
		over.draw_arc(one.at, one.wide * (0.2 + 0.8 * one.age), 0.0, TAU, 20, Color(0.75, 0.90, 1.0, 0.55 * (1.0 - one.age)), 1.5, true)
	if stir is FallenStar:
		paint_star(stir)
	if loose > 0.0 and stir is LooseMoon:
		paint_moon(stir)


## The streak in the sky, then the line it left on the water.
func paint_star(star: FallenStar) -> void:
	var t := star.age / FallenStar.FALL
	if t < 1.5:
		for n in 26:
			var back := t - n * 0.016
			if back < 0.0 or back > 1.0:
				continue
			var fade := 1.0 - n / 26.0
			glow(over, star.along(back), 46.0 * fade * fade + 7.0, Color(HUES[2].lerp(Color("bfe6ff"), n / 26.0), 0.85 * fade))
		if t < 1.0:
			glow(over, star.along(t), 74.0, Color(1.0, 0.97, 0.86, 0.95))
	var last := Vector2.INF
	var spots := {}
	for i in motes.places.size():
		if motes.ties[i] == Motes.LINE:
			spots[motes.ranks[i]] = motes.places[i]
	for rank in star.most():
		if not spots.has(rank):
			last = Vector2.INF
			continue
		glow(over, spots[rank], 26.0 + 6.0 * sin(time * 3.0 + rank), Color(HUES[2], 0.55))
		if last.is_finite():
			for thick: float in [7.0, 2.0]:
				over.draw_line(last, spots[rank], Color(HUES[2], 0.14 if thick > 3.0 else 0.60), thick, true)
		last = spots[rank]
	if pool.tended[Stirs.STAR] == 0 and spots.size() == star.most() and star.age > 2.0:
		# a light that runs along it shows the way
		glow(over, star.along(fposmod(time * 0.35, 1.0)), 40.0, Color(1.0, 1.0, 0.92, 0.7))


## Splinters of moonlight that circle around it, fewer with every one that was wound off.
func paint_moon(on: LooseMoon) -> void:
	var there := minf(on.age * 0.8, 1.0) * loose
	for n in 34:
		if n > 34.0 * on.left():
			break
		var turn := n * 2.39996 + time * (0.34 + 0.05 * (n % 4))
		var far := 71.0 + 7.0 * (n % 5) + 4.0 * sin(time * 1.3 + n)
		var spot := on.moon + Vector2.from_angle(turn) * far
		var bright := (0.35 + 0.35 * sin(time * 3.1 + n * 1.7)) * there
		glow(over, spot, 13.0, Color(HUES[3], bright))
		over.draw_line(spot, on.moon + Vector2.from_angle(turn - 0.16) * far, Color(HUES[3], bright * 0.8), 1.6, true)
	if pool.tended[Stirs.MOON] == 0 and on.wound < 3:
		# this way round, or the other
		var head := time * 1.5
		for n in 14:
			glow(over, on.moon + Vector2.from_angle(head - n * 0.09) * 116.0, 17.0 - n, Color(Style.IVORY, there * (0.65 - 0.045 * n)))
