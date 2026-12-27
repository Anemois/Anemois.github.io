class_name Balloon
extends RefCounted

var id := 0
var kind := "plain"
var layers := 1
## The wave it came with: after an early call two are in the sky.
var wave := 1
## Health left in the layer on top (or of the whole airship).
var hp := 1.0
var hp_max := 1.0
var armour := 0.0
## How it takes the air, see Route.
var ride := 0
var d := 0.0
## Where it was one step ago.
var was := 0.0
var lane := 0.0
var pos := Vector2.ZERO
var pace := 60.0
var weight := 1.0
## Later waves drift faster.
var haste := 1.0
## Speed it is being blown back with; fades by itself.
var push := 0.0
## How far the player's gust still carries it back, see Gust.
var blown := 0.0
## It tumbles in the still air that the gust made.
var tumbling := false
## In the state in which its kind takes hits in full, see Mood.
var caught := true
## Grows each time it is blown or held and makes that weaker, so nothing can be stalled forever.
var tired := 0.0
var chill := 0.0
var slow := 1.0
var frozen := 0.0
var crack := 0.0
var crack_count := 0
## Its brittle pops chill others too.
var catching := false
var held := false
## The whirl that holds it, 0 for none.
var bound := 0
## Seconds that a Beacon's beam still makes every hit on it harder.
var lit := 0.0
## Seconds it still smoulders.
var burn := 0.0
## For drawing only: 1 right after a hit, fading.
var squash := 0.0
## For drawing only: how far it has settled into being caught.
var ease := 0.0
var phase := 0.0


func refresh_pace() -> void:
	var base: float = Tuning.LAYER_SPEED[mini(layers, 5)]
	pace = base * float(Tuning.KINDS[kind].speed) * haste


## Blows it back by about this many pixels, less when heavy or tired.
func blow(far: float) -> void:
	push = maxf(push, far * 5.0 / (weight * (1.0 + maxf(0.0, tired))))
	tired = maxf(0.0, tired) + 0.55


## Shut plates keep the cold out.
func cool(time: float, slower: float, radius: float, count: int, spreads: bool) -> void:
	if armour > 0.0:
		return
	chill = time
	slow = slower if kind != "airship" else 0.8
	crack = radius
	crack_count = count
	catching = spreads
