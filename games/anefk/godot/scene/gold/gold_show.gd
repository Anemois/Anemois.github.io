class_name GoldShow
extends Node2D
## Golden light while it plays: draws the gesture of this depth, lets it sound, and has the rules pay it.

signal ended(at: Vector2, all: bool)

## the ring around a goldfin that fills while it is in the light
const FISH_RING := 68.0

var pool: Pool
var fx: Fx
var sounds: Sounds
var water: Water
var gesture: Gesture
var where := 0
var time := 0.0
## what this one has paid so far, and the number that says so
var sum := 0.0
var note: Fx.Note
var spot := Vector2.ZERO
var last_figure := -1
## three layers: solid things, the fish or the stars, light
var solid := Node2D.new()
var body := Node2D.new()
var light := Node2D.new()
var rng := RandomNumberGenerator.new()


func _init() -> void:
	light.material = Textures.additive()
	for layer: Node2D in [solid, body, light]:
		add_child(layer)
	solid.draw.connect(paint_solid)
	body.draw.connect(paint_body)
	light.draw.connect(paint_light)


func active() -> bool:
	return gesture != null


## Touched at this point.
func start(at: Vector2, place: int, size: Vector2, area: Rect2, looks: Array[ShaderMaterial], facing: float) -> void:
	where = place
	spot = at
	var room := Gesture.room_in(size, area)
	body.material = looks[place]
	if place == 0:
		gesture = Beads.new(at, room)
	elif place == 1:
		gesture = Goldfin.new(at, room, facing)
	else:
		var which := rng.randi() % Constellation.FIGURES.size()
		if which == last_figure:
			which = (which + 1) % Constellation.FIGURES.size()
		last_figure = which
		gesture = Constellation.new(at, room, which)
	gesture.reach = pool.reach()
	gesture.got.connect(piece)
	gesture.splashed.connect(func(to: Vector2, strength: float) -> void: water.ripple(to, strength))
	sum = pool.take_drop()
	note = fx.note(at + Vector2(0.0, -52.0), "+" + Format.number(sum), Style.GOLD, 42, 2.2)


## One more was caught: a note higher, and the number grows.
func piece(n: int, at: Vector2) -> void:
	sum += pool.take_gold(1.0 / gesture.total)
	spot = at
	sounds.gold(n)
	fx.burst(at, 14, Style.GOLD, 210.0, 14.0)
	fx.burst(at, 4, Style.IVORY, 90.0, 18.0)
	fx.ring(at, 58.0 + 5.0 * n, Style.GOLD, 0.6)
	if note == null or note.age >= note.life:
		note = fx.note(at, "", Style.GOLD, 34, 1.6)
	note.at = Vector2(clampf(at.x, 120.0, 1e5), maxf(at.y - 62.0, 130.0))
	if gesture is Constellation:
		# above the figure, not over the star that is next
		note.at = Vector2(middle().x, maxf(top() - 34.0, 118.0))
	note.text = "+" + Format.number(sum)
	note.big = 32 + 2 * n
	note.punch = 1.0
	note.age = minf(note.age, 0.3)
	water.ripple(at, 0.3)
	if gesture.all():
		triumph()


## All of it.
func triumph() -> void:
	sum += pool.end_gold(1.0)
	var word := "Every bead!"
	var at := spot
	if gesture is Goldfin:
		word = "Caught!"
	elif gesture is Constellation:
		word = gesture.figure.name + (", in one stroke" if gesture.strokes == 1 else "")
		at = middle()
	note.text = "+" + Format.number(sum)
	note.small = word
	note.big = 50
	note.life = 3.2
	sounds.triumph()
	water.ripple(at, 1.7)
	fx.flash = maxf(fx.flash, 0.55)
	for i in 3:
		fx.ring(at, 150.0 + 110.0 * i, Style.GOLD, 0.8 + 0.3 * i)
	fx.burst(at, 60, Style.GOLD, 480.0, 17.0)
	fx.burst(at, 20, Style.IVORY, 220.0, 24.0)


func middle() -> Vector2:
	var all := Vector2.ZERO
	for goal: Vector2 in gesture.goals:
		all += goal
	return all / gesture.goals.size()


func top() -> float:
	var high := INF
	for goal: Vector2 in gesture.goals:
		high = minf(high, goal.y)
	return high


func let_go(at: Vector2) -> void:
	if gesture:
		gesture.let_go(at)


## Cut short by a dive, the tide or the away panel: what is left is paid at once.
func stop() -> void:
	if gesture:
		gesture.stop()
		finish()


func finish() -> void:
	var all := gesture.all()
	var rest := pool.end_gold(0.0)
	if rest > 0.0 and not all:
		sum += rest
		if note.age < note.life:
			note.text = "+" + Format.number(sum)
			note.life = note.age + 1.2
		else:
			fx.note(spot + Vector2(0.0, -40.0), "+" + Format.number(rest), Style.GOLD, 26, 1.4)
	gesture = null
	for layer: Node2D in [solid, body, light]:
		layer.queue_redraw()
	ended.emit(spot, all)


func advance(delta: float, lantern: Vector2, held: bool) -> void:
	if gesture == null:
		return
	time += delta
	gesture.advance(delta, lantern, held)
	if gesture is Goldfin:
		spot = gesture.at
		if gesture.leap < 0.0 and rng.randf() < delta * 30.0:
			fx.burst(gesture.at - Vector2.from_angle(gesture.heading) * 26.0, 1, Style.GOLD, 50.0, 10.0)
		elif gesture.leap >= 0.0 and rng.randf() < delta * 26.0:
			fx.burst(gesture.at, 5, Style.GOLD, 300.0, 13.0)
	if gesture.over:
		finish()
		return
	for layer: Node2D in [solid, body, light]:
		layer.queue_redraw()


# --- drawing

func glow(at: Vector2, wide: float, color: Color) -> void:
	light.draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, color)


## Where a bead is seen: over the water while it leaps.
func seen(bead: Beads.Bead) -> Vector2:
	return bead.at - Vector2(0.0, 46.0 * Beads.height(bead))


func paint_solid() -> void:
	if gesture is Beads:
		for bead: Beads.Bead in gesture.beads:
			if bead.sunk >= 1.0 or bead.taken and not gesture.queue.has(bead):
				continue
			var up := Beads.height(bead)
			var there := 1.0 - bead.sunk
			var big := (10.0 + 5.0 * up) * (0.55 + 0.45 * there)
			solid.draw_circle(bead.at + Vector2(5.0, 7.0) * (0.4 + up), big * 0.95, Color(0.0, 0.03, 0.05, (0.42 - 0.2 * up) * there), true, -1.0, true)
			var at := seen(bead)
			solid.draw_circle(at, big + 2.0, Color(0.72, 0.33, 0.04, there), true, -1.0, true)
			solid.draw_circle(at, big, Color(1.0, 0.70, 0.18, there), true, -1.0, true)
			solid.draw_circle(at - Vector2(0.18, 0.22) * big, big * 0.62, Color(1.0, 0.90, 0.52, there), true, -1.0, true)
			solid.draw_circle(at - Vector2(0.30, 0.36) * big, big * 0.26, Color(1.0, 1.0, 0.92, there), true, -1.0, true)
	elif gesture is Goldfin and gesture.leap < 0.0:
		# the ring that fills
		var there: float = 1.0 - gesture.leaving
		var wide := FISH_RING
		solid.draw_arc(gesture.at, wide, 0.0, TAU, 56, Color(0.02, 0.05, 0.05, 0.55 * there), 9.0, true)
		if gesture.fill > 0.0:
			solid.draw_arc(gesture.at, wide, -PI * 0.5, -PI * 0.5 + TAU * gesture.fill, 56, Color(Style.GOLD, there), 6.0, true)
	elif gesture is Constellation:
		var up: float = rise()
		for pair: Vector2i in gesture.drawn:
			solid.draw_line(gesture.star(pair.x) + lift(), gesture.star(pair.y) + lift(), Color(0.95, 0.66, 0.22, 0.75 * up * (1.0 if gesture.done < 0.0 else maxf(0.0, 1.0 - gesture.done * 2.0))), 2.6, true)


func rise() -> float:
	if gesture.done > Constellation.RISE:
		return clampf(1.0 - (gesture.done - Constellation.RISE) / (Constellation.SHINE - Constellation.RISE), 0.0, 1.0)
	return 1.0


func lift() -> Vector2:
	return Vector2(0.0, -90.0 * pow(1.0 - rise(), 1.6))


func paint_body() -> void:
	if gesture is Goldfin:
		var wide := Drops.DRAWN[1]
		var there: float = 1.0 - gesture.leaving
		if gesture.leap >= 0.0:
			# out of the water in one bow, and gone in scales of light
			var t: float = gesture.leap / Goldfin.LEAP
			wide *= 1.0 + 0.7 * sin(PI * t)
			there = 1.0 - smoothstep(0.65, 1.0, t)
		body.draw_set_transform(gesture.at, gesture.heading)
		body.draw_rect(Rect2(-wide, -wide, wide * 2.0, wide * 2.0), Color(fposmod(time * 2.6, 1.0), 1.0, 0.0, there))
	elif gesture is Constellation:
		for i: int in gesture.total:
			var bright: float = 1.0 if gesture.lit[i] else 0.45 + 0.12 * sin(time * 4.0 + i)
			var wide := (82.0 if gesture.lit[i] else 58.0) * (1.0 + (0.25 * sin(minf(gesture.done, 1.2) / 1.2 * PI) if gesture.done >= 0.0 else 0.0))
			var there: float = (1.0 if gesture.lit[i] else 1.0 - gesture.leaving) * (1.0 - gesture.leaving) * rise()
			var at: Vector2 = gesture.star(i) + lift() * (1.0 + 0.25 * sin(i * 2.4))
			body.draw_set_transform(at)
			body.draw_rect(Rect2(-wide, -wide, wide * 2.0, wide * 2.0), Color(fposmod(time * 0.25 + i * 0.37, 1.0), bright, 0.0, there))


func paint_light() -> void:
	if gesture is Beads:
		for bead: Beads.Bead in gesture.beads:
			if bead.sunk >= 1.0 or bead.taken and not gesture.queue.has(bead):
				continue
			var there := 1.0 - bead.sunk
			glow(seen(bead), 40.0, Color(1.0, 0.72, 0.28, 0.62 * there))
			if bead.sunk > 0.0:
				glow(bead.at, 40.0 + 50.0 * bead.sunk, Color(1.0, 0.70, 0.25, 0.5 * there))
			if bead.speed.length() > 70.0:
				var tail := bead.speed * -0.10
				for i in 3:
					glow(seen(bead) + tail * (0.4 + 0.4 * i), 17.0 - 4.0 * i, Color(1.0, 0.74, 0.30, 0.5 - 0.13 * i))
	elif gesture is Goldfin:
		var there: float = 1.0 - gesture.leaving
		for i: int in gesture.trail.size():
			var t: float = float(i) / gesture.trail.size()
			glow(gesture.trail[i], 8.0 + 20.0 * t, Color(1.0, 0.70, 0.26, 0.34 * t * there))
		if gesture.lit:
			light.draw_arc(gesture.at, FISH_RING, 0.0, TAU, 56, Color(1.0, 0.8, 0.4, 0.45), 2.0, true)
			glow(gesture.at, 92.0, Color(1.0, 0.76, 0.34, 0.35))
	elif gesture is Constellation:
		var up := rise()
		if gesture.done >= 0.0:
			# its real lines draw themselves in
			var along := clampf(gesture.done * 1.6, 0.0, 1.0)
			for pair: Array in gesture.figure.lines:
				var a: Vector2 = gesture.goals[pair[0]] + lift()
				var b: Vector2 = a.lerp(gesture.goals[pair[1]] + lift(), along)
				light.draw_line(a, b, Color(1.0, 0.74, 0.32, 0.30 * up), 9.0, true)
				light.draw_line(a, b, Color(1.0, 0.90, 0.62, 0.95 * up), 2.6, true)
			glow(middle() + lift(), 330.0, Color(1.0, 0.72, 0.30, 0.30 * up * sin(minf(gesture.done, 1.6) / 1.6 * PI * 0.5)))
		else:
			for pair: Vector2i in gesture.drawn:
				light.draw_line(gesture.star(pair.x), gesture.star(pair.y), Color(1.0, 0.76, 0.36, 0.35 * (1.0 - gesture.leaving)), 8.0, true)
			if gesture.last >= 0:
				# the thread that follows the lantern
				light.draw_line(gesture.goals[gesture.last], gesture.before, Color(1.0, 0.82, 0.48, 0.6), 2.4, true)
