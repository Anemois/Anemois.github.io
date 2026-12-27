class_name Hand
extends Node2D
## The player's lantern. Hold: nearby motes spiral in. Let go: they pop one after another, each a note
## higher, and every one pays more the more there are. The pool's rules say how much.

class Pop:
	var at := Vector2.ZERO
	var wait := 0.0
	var worth := 0.0
	var step := 0
	var note: Fx.Note
	var last := false
	var total := 0.0
	var golden := false
	## how many plain motes it counts for, its colour, and whether it is a star that bursts once more
	var weight := 1.0
	var hue := Color.WHITE
	var again := false
	## something in the Pool woke it: it counts for more than one, but it is as light as any
	var woken := false
	## what happens at its turn: a bell bursts. And what the number says after its own words from here on
	var begins := Callable()
	var tail := ""


## Light on its way from one mote to the next.
class Leap:
	var from := Vector2.ZERO
	var to := Vector2.ZERO
	var wait := 0.0
	var age := 0.0


const PENTATONIC: Array[int] = [0, 2, 4, 7, 9]

## motes were caught together: how many
signal caught(chain: int)
## the lantern woke this many plankton in one sweep
signal woke(sum: int)
## a catch had so many motes in it that something in the Pool woke
signal gathered(woken: int)
## the button went up here
signal opened(at: Vector2)

var pool: Pool
var motes: Motes
var water: Water
var creatures: Creatures
var fx: Fx
var sounds: Sounds
var company: CompanyShow

var holding := false
var at := Vector2.ZERO
var held_for := 0.0
var next_ripple := 0.0
var glow := 0.0
var pops: Array[Pop] = []
var leaps: Array[Leap] = []
## golden light is playing: the golden catch waits until it is over
var waits := false
## 0 to 1: how golden the lantern is right now. ripe: letting go now makes a golden catch
var gilt := 0.0
var ripe := false
## how many motes this golden catch has lured so far
var lured := 0
## seconds since the pointer moved, and the time that turns the golden sparks around it
var still := 0.0
var time := 0.0
## the Dark's wonder: where the lantern last woke something, how many are ready to wake, and this sweep's sum
var waked := Vector2.ZERO
var ready_sparks := 0.0
var swept := 0
## the ring of the Undertow: where it started, and seconds since
var tow_at := Vector2.ZERO
var tow := -1.0
## empty catches in a row and in all, and the words that lie over everything
var empties := 0
var missed := 0
var words := Node2D.new()


func _init() -> void:
	material = Textures.additive()
	words.draw.connect(paint_words)
	add_child(words)


func press(point: Vector2) -> void:
	holding = true
	at = point
	held_for = 0.0
	ripe = false
	waked = at
	swept = 0
	next_ripple = 0.5
	water.ripple(at, 0.8)
	creatures.startle(at, 0.6)
	sounds.plip()


func move(point: Vector2) -> void:
	at = point
	still = 0.0


## The next real catch is a golden one.
func charged() -> bool:
	return pool.charges > 0 and not waits


## Moving the lantern through the dark leaves a trail of light, and wakes plankton that can be caught.
func sweep() -> void:
	if not holding or waked.distance_to(at) < 34.0:
		return
	var behind := waked.lerp(at, 0.4)
	waked = at
	fx.burst(behind, 5 if pool.wonders[2] == 1 else 9, motes.tint.lerp(Color("b79bff"), randf() * 0.8), 46.0, 9.0)
	if ready_sparks < 1.0:
		return
	ready_sparks -= 1.0
	swept += 1
	motes.wake(behind + Vector2.from_angle(randf() * TAU) * 26.0)
	sounds.pop(-12.0 + PENTATONIC[swept % 5], -17.0)
	woke.emit(swept)


func pull() -> float:
	return reach() * minf(1.0, 0.4 + held_for * 2.0) if holding else 0.0


## A golden lantern opens wide while it is held.
func reach() -> float:
	return pool.reach() * (lerpf(1.0, Balance.GOLDEN_REACH, smoothstep(0.1, 1.2, held_for)) if holding and charged() else 1.0)


func grip() -> float:
	return Motes.CATCH + (22.0 if charged() else 4.0)


## How many motes the lantern holds right now, precious ones counted for what they are worth.
func holds() -> int:
	var sum := 0.0
	for i in motes.places.size():
		if motes.places[i].distance_to(at) < grip() and motes.ties[i] != Motes.LINE or motes.ties[i] == Motes.TAIL:
			sum += motes.weight(i, false)
	return roundi(sum)


## A lamp of the Guest was woken, the nth of this visit.
func lamp(n: int) -> void:
	@warning_ignore("integer_division")
	sounds.pop(PENTATONIC[(n - 1) % 5] + 12 * ((n - 1) / 5), -5.0)


func tow_reach() -> float:
	return pool.reach() * Balance.UNDERTOW


## Lets go. Returns how many were caught.
func release() -> int:
	if not holding:
		return 0
	var far := grip()
	var gold := charged()
	holding = false
	opened.emit(at)
	if pool.has("undertow"):
		far = tow_reach()
		tow = 0.0
		tow_at = at
		water.ripple(at, 0.9)
	# what the lantern holds first, then what the ring will meet, in the order it does
	var haul := motes.catch_at(at, far, pool.reach())
	var found: Array[int] = haul.found
	leaps.clear()
	for pair: Array in haul.leaps:
		var leap := Leap.new()
		leap.from = pair[0]
		leap.to = pair[1]
		leap.wait = 0.05 * (found.size() - haul.leaps.size()) + 0.07 * leaps.size()
		leaps.append(leap)
	var some: Array[Pop] = []
	var weight := 0.0
	for i in found:
		var pop := Pop.new()
		pop.at = motes.places[i]
		pop.weight = motes.weight(i, false)
		pop.hue = motes.hue_of(i)
		pop.again = motes.kinds[i] & Motes.STAR != 0
		pop.woken = motes.kinds[i] & Motes.WOKEN != 0
		weight += pop.weight
		some.append(pop)
	var woken := motes.count_woken(found)
	company.chase.take(found.filter(func(i: int) -> bool: return motes.ties[i] == Motes.CHARGED).size())
	found.sort()
	found.reverse()
	for i in found:
		motes.remove(i)
	gathered.emit(woken)
	# bells and fat Frills that the ring touches burst into motes of this catch
	var opened_now := company.burst(at)
	some.append_array(opened_now)
	for pop in opened_now:
		weight += pop.weight
	if some.is_empty():
		miss(gold)
		return 0
	empties = 0
	if gold and not pool.golden(weight, held_for) and held_for > 0.3:
		say("The gold stays: it takes %d motes in one catch" % Balance.GOLDEN_CHAIN if weight < Balance.GOLDEN_CHAIN else "The gold stays: hold a little longer", Style.GOLD)
	if gold and pool.golden(weight, held_for):
		lured = 0
		return pop_all(some, pool.spend_golden(), true)
	return pop_all(some)


## Nothing was in the light: a dull answer, and the motes that were nearest glint. In words only until it is clear.
func miss(gold: bool) -> void:
	if waits:
		return
	empties += 1
	missed += 1
	sounds.dull()
	fx.ring(at, 46.0, Color(0.45, 0.60, 0.64), 0.5)
	motes.missed = at
	motes.glint = 1.0
	if missed > 3 and empties % 4:
		return
	if gold and held_for > 0.3:
		say("Nothing in it, the gold stays: it takes %d motes" % Balance.GOLDEN_CHAIN, Style.GOLD)
	else:
		say("Empty: hold until motes are inside" if held_for < 1.0 else "Empty: the motes are over there", Color(0.74, 0.84, 0.84))


func say(what: String, color: Color) -> void:
	fx.note(Vector2(clampf(at.x, 230.0, maxf(fx.size.x - 300.0, 230.0)), maxf(at.y + 92.0, 130.0)), what, color, 20, 2.6)


## Gives the light back without catching anything.
func drop() -> void:
	holding = false


## The buoy gives plain motes.
func pop_plain(places: PackedVector2Array, times: float) -> int:
	var some: Array[Pop] = []
	for spot in places:
		var pop := Pop.new()
		pop.at = spot
		pop.hue = motes.tint
		# one of these is worth a plain one in any water
		pop.weight = pool.typical(pool.place)
		some.append(pop)
	return pop_all(some, times)


## One catch: they pop one after another, each a note higher, and stars once more at the end. Returns how many.
func pop_all(some: Array[Pop], times := 1.0, golden := false) -> int:
	var chain := some.size()
	if chain == 0:
		return 0
	var weight := 0.0
	var stars: Array[Pop] = []
	for pop in some:
		weight += pop.weight
		if pop.again:
			weight += pop.weight * Balance.STAR_AGAIN
			var second := Pop.new()
			second.at = pop.at
			second.weight = pop.weight * Balance.STAR_AGAIN
			second.hue = Looks.HUES[Lead.STAR]
			second.again = true
			stars.append(second)
			pop.again = false
	var worth := pool.catch_worth(weight, pool.place) * times / weight
	pool.glow_on(weight / pool.typical(pool.place))
	pool.feed(weight / pool.typical(pool.place) * times)
	# well above the flash, which would wash the words out
	var above := Vector2(at.x, maxf(at.y - 78.0, 110.0))
	if waits:
		# out of the way of what golden light says
		above.y = at.y + 92.0
	var note := fx.note(above, "", Style.GOLD if golden else Style.IVORY, mini(24 + chain, 38), 1.5 + chain * 0.05)
	var total := 0.0
	var wait := 0.0
	# many motes rattle, few precious ones ring one by one
	var pace := 0.055 if weight < chain * 1.7 or some[0].woken else 0.13
	if chain > 18:
		pace = 0.038
	for i in chain + stars.size():
		var pop := some[i] if i < chain else stars[i - chain]
		if i:
			wait += (pace if i < 20 else pace * 0.7) * (1.5 if golden else 1.0)
			if pop.begins.is_valid():
				# a breath before each bell
				wait += 0.16
		if i == chain:
			wait += 0.32
		elif i > chain:
			wait += 0.07
		pop.wait = wait
		if tow == 0.0 and i < chain:
			# not before the ring is there
			wait = maxf(wait, minf(pop.at.distance_to(at) - Motes.CATCH, tow_reach()) / Balance.UNDERTOW_SPEED)
			pop.wait = wait
		pop.worth = worth * pop.weight
		total += pop.worth
		pop.total = total
		pop.step = i
		pop.note = note
		pop.last = i == chain + stars.size() - 1
		pop.golden = golden
		pops.append(pop)
	note.life = maxf(note.life, wait + 1.0)
	if golden:
		sounds.bell()
		fx.flash = maxf(fx.flash, 0.4)
		water.ripple(at, 1.4)
	pool.catches += 1
	pool.best_chain = maxi(pool.best_chain, chain)
	water.ripple(at, 0.55 + 0.05 * mini(chain, 14))
	creatures.startle(at, 0.4 + 0.05 * mini(chain, 16))
	caught.emit(chain)
	return chain


func advance(delta: float) -> void:
	time += delta
	still += delta
	gilt = move_toward(gilt, 1.0 if charged() else 0.0, delta * 2.0)
	glow = move_toward(glow, 1.0 if holding else 0.0, delta * (3.0 if holding else 5.0))
	if holding and charged() and lured < Balance.GOLDEN_MOTES and held_for > 0.35 + 0.1 * lured:
		lured += 1
		var from := at + Vector2.from_angle(randf() * TAU) * reach() * randf_range(0.75, 0.95)
		motes.wake(from.clamp(motes.area.position, motes.area.end))
	if holding and charged() and not ripe and pool.golden(holds(), held_for):
		# from here on letting go is a golden catch
		ripe = true
		sounds.gold(8, -12.0)
		fx.ring(at, 120.0, Style.GOLD, 0.7)
		fx.burst(at, 14, Style.GOLD, 160.0, 12.0)
	var sparks := Balance.SPARK_MOST[pool.wonder_here(2)]
	if tow >= 0.0:
		tow += delta
		if tow * Balance.UNDERTOW_SPEED > tow_reach():
			tow = -1.0
	ready_sparks = minf(ready_sparks + delta / Balance.SPARK_EVERY, sparks)
	if sparks:
		sweep()
	if holding:
		held_for += delta
		next_ripple -= delta
		if next_ripple <= 0.0:
			next_ripple = 0.75
			water.ripple(at, 0.13)
	for i in range(pops.size() - 1, -1, -1):
		pops[i].wait -= delta
		if pops[i].wait <= 0.0:
			pay(pops[i])
			pops.remove_at(i)
	for i in range(leaps.size() - 1, -1, -1):
		leaps[i].wait -= delta
		if leaps[i].wait <= 0.0:
			if leaps[i].age == 0.0:
				sounds.pop(19.0 + i % 3, -17.0)
				fx.burst(leaps[i].to, 6, Looks.HUES[Lead.ARC], 190.0, 9.0)
			leaps[i].age += delta
			if leaps[i].age > 0.7:
				leaps.remove_at(i)
	words.queue_redraw()
	queue_redraw()


## How far a golden catch is: it takes some motes.
func paint_words() -> void:
	if not holding or not charged() or gilt < 0.4 or held_for < 0.25:
		return
	var many := holds()
	var line := "let go" if ripe else ("%d of %d" % [mini(many, Balance.GOLDEN_CHAIN), Balance.GOLDEN_CHAIN] if many < Balance.GOLDEN_CHAIN else "hold")
	var below := at.y + 122.0 if at.y < fx.size.y - 330.0 else at.y - 100.0
	words.draw_texture_rect(Textures.glow, Rect2(at.x - 70.0, below - 32.0, 140.0, 50.0), false, Color(Style.INK, 0.6 * gilt))
	Style.text(words, Style.bold(), Vector2(at.x, below), line, 24, Color(Style.GOLD, gilt), HORIZONTAL_ALIGNMENT_CENTER)


func pay(pop: Pop) -> void:
	pool.earn(pop.worth)
	if pop.begins.is_valid():
		pop.begins.call()
	var chain := pop.step + 1
	@warning_ignore("integer_division")
	var octave := mini(pop.step / 5, 3)
	if pop.golden:
		pay_golden(pop)
		return
	var heavy := pop.weight >= Balance.AMBER and not pop.woken
	if pop.again:
		# the second burst of a star
		sounds.ring(PENTATONIC[pop.step % 5] + 7.0, -9.0)
		fx.rays(pop.at, pop.hue.lerp(Style.GOLD, 0.3))
		fx.burst(pop.at, 10, pop.hue, 260.0, 13.0)
	elif heavy:
		sounds.ring(PENTATONIC[pop.step % 5] - (12.0 if pop.weight >= Balance.GIANT else 5.0), -6.0)
		fx.burst(pop.at, 14, pop.hue, 210.0, 17.0)
		fx.ring(pop.at, 60.0 if pop.weight < Balance.GIANT else 190.0, pop.hue, 0.7)
		if pop.weight >= Balance.GIANT:
			water.ripple(pop.at, 1.3)
			fx.burst(pop.at, 16, Style.IVORY, 330.0, 20.0)
	else:
		sounds.pop(PENTATONIC[pop.step % 5] + 12 * octave)
		fx.burst(pop.at, 5 + mini(pop.step, 9), pop.hue.lerp(Style.GOLD, minf(pop.step * 0.05, 0.6)), 120.0 + pop.step * 9.0)
	fx.ring(pop.at, 26.0 + pop.step * 2.0, pop.hue, 0.4)
	pop.note.text = "+" + Format.number(pop.total)
	pop.note.punch = 1.0
	pop.note.age = minf(pop.note.age, 0.3)
	if pop.again:
		pop.note.small = "and the stars ring again"
	elif chain > 1:
		pop.note.small = "%d in one catch%s" % [chain, pop.tail]
	if not pop.last:
		return
	if chain >= 8:
		water.ripple(at, 1.0)
		fx.ring(at, pool.reach(), Style.GOLD, 0.8)
		fx.burst(at, 16, Style.GOLD, 260.0)
	if pool.echo_share() > 0.0:
		echo(pop.note.at, pop.total * pool.echo_share())


## Each one of a golden catch: louder light, a longer run of notes, and an end that shakes the whole place.
func pay_golden(pop: Pop) -> void:
	sounds.gold(pop.step + 1)
	fx.burst(pop.at, 9, Style.GOLD, 230.0 + pop.step * 14.0, 15.0)
	fx.burst(pop.at, 2, Style.IVORY, 90.0, 22.0)
	fx.ring(pop.at, 44.0 + pop.step * 4.0, Style.GOLD, 0.5)
	if pop.step % 4 == 3:
		water.ripple(pop.at, 0.7)
	var note := pop.note
	note.text = "+" + Format.number(pop.total)
	note.small = "and the stars ring again" if pop.again else "%d in one golden catch%s" % [pop.step + 1, pop.tail]
	note.big = mini(34 + pop.step * 2, 68)
	note.punch = 1.0
	note.age = minf(note.age, 0.3)
	if not pop.last:
		return
	note.life = 3.6
	sounds.triumph()
	fx.flash = 1.0
	for i in 4:
		fx.ring(at, 170.0 + 170.0 * i, Style.GOLD.lerp(Style.IVORY, 0.25 * i), 0.8 + 0.28 * i)
	fx.burst(at, 90, Style.GOLD, 720.0, 19.0)
	fx.burst(at, 26, Style.IVORY, 300.0, 28.0)
	water.ripple(at, 2.0)
	creatures.startle(at, 1.6)
	if pool.echo_share() > 0.0:
		echo(note.at, pop.total * pool.echo_share())


## The second ring, a moment later.
func echo(from: Vector2, worth: float) -> void:
	await get_tree().create_timer(0.38).timeout
	pool.earn(worth)
	water.ripple(at, 0.7)
	fx.ring(at, pool.reach() * 0.9, Color(0.65, 0.85, 1.0), 0.8)
	fx.note(from + Vector2(0.0, 48.0), "echo +" + Format.number(worth), Color(0.78, 0.90, 1.0), 20)
	sounds.pop(-5)


func _draw() -> void:
	for pop in pops:
		draw_texture_rect(Textures.glow, Rect2(pop.at.x - 20.0, pop.at.y - 20.0, 40.0, 40.0), false, Color(1.0, 1.0, 0.8, 0.9))
	for i in leaps.size():
		var leap := leaps[i]
		if leap.wait > 0.0:
			continue
		var left := 1.0 - leap.age / 0.7
		for n in 2:
			Motes.bolt(self, leap.from, leap.to, Color(Looks.HUES[Lead.ARC].lerp(Color.WHITE, 0.5 * n), left), i * 5 + int(leap.age * 14.0), 7.0 - 4.5 * n)
	if tow >= 0.0:
		# a band of light that runs outward and thins
		var out := Motes.CATCH + tow * Balance.UNDERTOW_SPEED
		var left := clampf(1.0 - out / (tow_reach() + 30.0), 0.0, 1.0)
		for i in 5:
			draw_arc(tow_at, maxf(out - i * 9.0, 1.0), 0.0, TAU, 72, Color(motes.tint.lerp(Style.IVORY, 0.5), (0.75 - i * 0.14) * sqrt(left)), 3.4 - i * 0.5, true)
	if gilt > 0.0 and at != Vector2.ZERO:
		paint_golden()
	if glow <= 0.0:
		return
	var hue := Style.IVORY.lerp(Style.GOLD, gilt)
	var reach := reach()
	var wide := reach * (0.9 + 0.1 * sin(held_for * 5.0))
	draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, Color(hue, (0.26 + 0.12 * gilt) * glow))
	draw_texture_rect(Textures.glow, Rect2(at.x - 24.0, at.y - 24.0, 48.0, 48.0), false, Color(hue, 0.55 * glow))
	for i in 5:
		var turn := held_for * 0.8 + TAU * i / 5.0
		draw_arc(at, reach * lerpf(0.6, 1.0, glow), turn, turn + 0.75, 24, Color(hue, (0.34 + 0.2 * gilt) * glow), 1.6 + gilt, true)


## The golden lantern. Held: motes turn gold on their way in, and a ring counts them up to a golden catch.
## At rest: a spark circles the pointer for every golden catch, fainter when it lies still.
func paint_golden() -> void:
	if not holding:
		var there := gilt * lerpf(1.0, 0.45, smoothstep(2.0, 4.0, still))
		draw_texture_rect(Textures.glow, Rect2(at.x - 60.0, at.y - 60.0, 120.0, 120.0), false, Color(1.0, 0.70, 0.25, there * (0.34 + 0.08 * sin(time * 3.0))))
		for i in pool.charges:
			for n in 9:
				var spot := at + Vector2.from_angle(time * 2.6 + TAU * i / pool.charges - n * 0.13) * 30.0
				var small := 19.0 - 1.7 * n
				draw_texture_rect(Textures.glow, Rect2(spot.x - small, spot.y - small, small * 2.0, small * 2.0), false, Color(1.0, 0.78, 0.34, there * (1.0 - 0.11 * n)))
			draw_circle(at + Vector2.from_angle(time * 2.6 + TAU * i / pool.charges) * 30.0, 3.2, Color(1.0, 0.95, 0.75, there), true, -1.0, true)
		return
	var far := maxf(pull(), 1.0)
	for i in motes.places.size():
		var spot := motes.places[i]
		var near := smoothstep(far, far * 0.75, spot.distance_to(at)) * gilt * motes.ages[i]
		if near <= 0.0:
			continue
		draw_line(spot, spot - motes.speeds[i] * 0.13, Color(1.0, 0.72, 0.28, 0.55 * near), 3.0, true)
		draw_texture_rect(Textures.glow, Rect2(spot.x - 30.0, spot.y - 30.0, 60.0, 60.0), false, Color(1.0, 0.62, 0.16, 0.85 * near))
		draw_texture_rect(Textures.glow, Rect2(spot.x - 9.0, spot.y - 9.0, 18.0, 18.0), false, Color(1.0, 0.94, 0.70, near))
	var full := clampf(float(holds()) / Balance.GOLDEN_CHAIN, 0.0, 1.0)
	var beat := 0.75 + 0.25 * sin(time * 9.0) if ripe else 0.55
	# the more it holds, the more it glows
	var crowd := clampf(holds() / 24.0, 0.0, 1.0)
	var wide := 120.0 + 170.0 * crowd + 10.0 * sin(time * 9.0)
	draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, Color(1.0, 0.62, 0.20, (0.25 + 0.55 * crowd) * gilt))
	draw_arc(at, 84.0, 0.0, TAU, 64, Color(Style.GOLD, 0.16 * gilt), 5.0, true)
	draw_arc(at, 84.0, -PI * 0.5, -PI * 0.5 + TAU * full, 64, Color(Style.GOLD, beat * gilt), 5.0, true)
