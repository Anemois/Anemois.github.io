class_name Pad
extends RefCounted
# What one player wants during one step. Small on purpose: this is what a guest will send.

const STRIKE := 1
const DASH := 2
const THROW := 4
const USE := 8

var move := Vector2.ZERO
var aim := Vector2.ZERO
var buttons := 0
