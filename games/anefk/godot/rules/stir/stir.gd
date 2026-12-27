class_name Stir
extends RefCounted
## One thing that wakes in the Pool while it is there: where it is, and what the lantern does to it. It works on the
## motes only; scene/stir/ draws it, test/stirs.gd plays it.

## the water moves here
signal splashed(at: Vector2, strength: float)
## a woken mote came up here, the nth of this one
signal roused(at: Vector2, n: int)
## something is worth a big sound and a burst of light
signal burst(at: Vector2)

var pool: Pool
var motes: Motes
var area := Rect2()
var size := Vector2(1280, 720)
var age := 0.0
var over := false
## the hand has done what this asks for
var answered := false
## all of it is on the lantern: now it only has to let go
var waiting := false
## so many motes more than usual
var extra := 0
var rng := RandomNumberGenerator.new()


func fit(to: Vector2, water: Rect2) -> void:
	size = to
	area = water


func advance(delta: float, _hand: Vector2, _holding: bool) -> void:
	age += delta


## The lantern let go: so many woken motes were in the catch.
func caught(_woken: int) -> void:
	pass


## It is over, or something else takes the water: what is tied to it drifts on by itself.
func let_loose() -> void:
	over = true
	for i in motes.places.size():
		if motes.ties[i] == Motes.LINE or motes.ties[i] == Motes.TOWED:
			motes.ties[i] = Motes.FREE
			motes.stays[i] = 25.0
	motes.beside = false
