class_name Balloon
extends RefCounted

var id := 0
var kind := "plain"
var layers := 1
## Health left in the layer on top (or of the whole airship).
var hp := 1.0
var hp_max := 1.0
var armour := 0.0
var d := 0.0
var lane := 0.0
var pos := Vector2.ZERO
var pace := 60.0
var weight := 1.0
## Later waves drift faster.
var haste := 1.0
## Speed it is being blown back with; fades by itself.
var push := 0.0
## Grows each time it is blown or held and makes that weaker, so nothing can be stalled forever.
var tired := 0.0
var chill := 0.0
var slow := 1.0
var frozen := 0.0
var crack := 0.0
var crack_count := 0
var held := false
## For drawing only: 1 right after a hit, fading.
var squash := 0.0
var phase := 0.0


func refresh_pace() -> void:
	var base: float = Tuning.LAYER_SPEED[mini(layers, 5)]
	pace = base * float(Tuning.KINDS[kind].speed) * haste
