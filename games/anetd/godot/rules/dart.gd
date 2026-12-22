class_name Dart
extends RefCounted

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
var spark := 0
var gifts := 0
## Balloons it already went through.
var seen: Array[int] = []
