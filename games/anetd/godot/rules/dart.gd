class_name Dart
extends RefCounted

## Who shot it.
var by: Tower = null
var pos := Vector2.ZERO
var velocity := Vector2.ZERO
var angle := 0.0
var left := 1.0
var damage := 1.0
## More damage for each balloon it already went through.
var grow := 0.0
var pierce := 1
var breaks := false
var drag := 0.0
var gifts := 0
## What it took along on its way, see Carry: the lightning of a lantern and how often that still leaps,
var charge := {}
var leaps := Carry.LEAPS
## and the air of a Bellows: how far it still rides, where on the river, how far beside it, and from where.
var rode := false
var riding := 0.0
var d := 0.0
var off := Vector2.ZERO
var from_d := 0.0
## Balloons it already went through.
var seen: Array[int] = []
