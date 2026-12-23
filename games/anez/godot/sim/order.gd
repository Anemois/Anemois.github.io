class_name Order
extends RefCounted
## What one player wants during one step. This is all a guest has to send to the host.

var move := Vector2.ZERO
var aim := Vector2.ZERO  # the point on the ground under the mouse
var fire := false  # shoot, by day: place a barricade
var shove := false  # shove, by day: take a barricade back
var use := false
var throw := false
var reload := false
var ready := false  # start the night early
var gun := 0  # the one to have in hand: 0 the shotgun, 1 the nail gun
var turn := 0  # 0 or 1: which way a barricade lies
