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


const PENTATONIC: Array[int] = [0, 2, 4, 7, 9]

## motes were caught together: how many
signal caught(chain: int)
## the lantern woke this many plankton in one sweep
signal woke(sum: int)

var pool: Pool
var motes: Motes
var water: Water
var creatures: Creatures
var fx: Fx
var sounds: Sounds

var holding := false
var at := Vector2.ZERO
var held_for := 0.0
var next_ripple := 0.0
var glow := 0.0
var pops: Array[Pop] = []
## the Dark's wonder: where the lantern last woke something, how many are ready to wake, and this sweep's sum
var waked := Vector2.ZERO
var ready_sparks := 0.0
var swept := 0


func _init() -> void:
	material = Textures.additive()


func press(point: Vector2) -> void:
	holding = true
	at = point
	held_for = 0.0
	waked = at
	swept = 0
	next_ripple = 0.5
	water.ripple(at, 0.8)
	creatures.startle(at, 0.6)
	sounds.plip()


func move(point: Vector2) -> void:
	at = point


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
	return pool.reach() * minf(1.0, 0.4 + held_for * 2.0) if holding else 0.0


## Returns how many were caught.
func release() -> int:
	if not holding:
		return 0
	holding = false
	var places := PackedVector2Array()
	for i in range(motes.places.size() - 1, -1, -1):
		if motes.places[i].distance_to(at) < Motes.CATCH + 4.0:
			places.append(motes.places[i])
			motes.remove(i)
	var chain := places.size()
	if chain == 0:
		return 0
	var worth := pool.mote_worth(chain)
	# well above the flash, which would wash the words out
	var above := Vector2(at.x, maxf(at.y - 78.0, 110.0))
	var note := fx.note(above, "", Style.IVORY, mini(24 + chain, 38), 1.5 + chain * 0.05)
	var total := 0.0
	for i in chain:
		var pop := Pop.new()
		pop.at = places[i]
		pop.wait = i * 0.055
		pop.worth = worth
		total += worth
		pop.total = total
		pop.step = i
		pop.note = note
		pop.last = i == chain - 1
		pops.append(pop)
	pool.catches += 1
	pool.best_chain = maxi(pool.best_chain, chain)
	water.ripple(at, 0.55 + 0.05 * mini(chain, 14))
	creatures.startle(at, 0.4 + 0.05 * chain)
	caught.emit(chain)
	return chain


func advance(delta: float) -> void:
	glow = move_toward(glow, 1.0 if holding else 0.0, delta * (3.0 if holding else 5.0))
	var sparks := Balance.SPARK_MOST[pool.wonders[2]] if pool.place == 2 else 0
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
	queue_redraw()


func pay(pop: Pop) -> void:
	pool.earn(pop.worth)
	var chain := pop.step + 1
	@warning_ignore("integer_division")
	var octave := mini(pop.step / 5, 3)
	sounds.pop(PENTATONIC[pop.step % 5] + 12 * octave)
	fx.burst(pop.at, 5 + mini(pop.step, 9), motes.tint.lerp(Style.GOLD, minf(pop.step * 0.07, 0.8)), 120.0 + pop.step * 9.0)
	fx.ring(pop.at, 26.0 + pop.step * 2.0, motes.tint, 0.4)
	pop.note.text = "+" + Format.number(pop.total)
	pop.note.punch = 1.0
	pop.note.age = minf(pop.note.age, 0.3)
	if chain > 1:
		pop.note.small = "%d in one catch" % chain
	if not pop.last:
		return
	if chain >= 8:
		water.ripple(at, 1.0)
		fx.ring(at, pool.reach(), Style.GOLD, 0.8)
		fx.burst(at, 16, Style.GOLD, 260.0)
	if pool.echo_share() > 0.0:
		echo(pop.note.at, pop.total * pool.echo_share())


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
	if glow <= 0.0:
		return
	var reach := pool.reach()
	var wide := reach * (0.9 + 0.1 * sin(held_for * 5.0))
	draw_texture_rect(Textures.glow, Rect2(at.x - wide, at.y - wide, wide * 2.0, wide * 2.0), false, Color(Style.IVORY, 0.26 * glow))
	draw_texture_rect(Textures.glow, Rect2(at.x - 24.0, at.y - 24.0, 48.0, 48.0), false, Color(Style.IVORY, 0.55 * glow))
	for i in 5:
		var turn := held_for * 0.8 + TAU * i / 5.0
		draw_arc(at, reach * lerpf(0.6, 1.0, glow), turn, turn + 0.75, 12, Color(Style.IVORY, 0.34 * glow), 1.6, true)
