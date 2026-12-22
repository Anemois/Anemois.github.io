class_name Fighter
extends RefCounted
## One player's body and gun.

const SPEED := 4.7
const SHELLS := 6
const HEALTH := 100.0

var id := 0
var pos := Vector2(30, 27)
var before := Vector2(30, 27)  # position one step ago, for drawing in between
var velocity := Vector2.ZERO
var aim := Vector2(1, 0)  # unit vector
var health := HEALTH
var alive := true
var shells := SHELLS
var reserve := 66
var gun_wait := 0.0
var reload_wait := 0.0
var shove_wait := 0.0
var crackers := 2
var using := 0.0  # seconds E has been held on something
var crowding := 0  # bodies touching: slows you down
var kills := 0
var last := Order.new()  # the previous order, to notice a fresh press
