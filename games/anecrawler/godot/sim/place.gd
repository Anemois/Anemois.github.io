class_name Place
extends RefCounted
# The kinds of floors. Each has one law about light, its own stone and its own mix of enemies.

const HALLS := "halls"
const CISTERN := "cistern"
const BELLOWS := "bellows"
const TINDER := "tinder"
const ALL: Array[String] = [HALLS, CISTERN, BELLOWS, TINDER]

const NAMES := {HALLS: "The Old Halls", CISTERN: "The Cistern", BELLOWS: "The Bellows", TINDER: "The Tinder Halls"}
const LAWS := {
	HALLS: "Only stone, and the dark",
	CISTERN: "Black water puts the flame out",
	BELLOWS: "The wind rolls a lying flame",
	TINDER: "Dry brush burns, and burns you",
}
const IN := {HALLS: "in the Old Halls", CISTERN: "in the Cistern", BELLOWS: "in the Bellows", TINDER: "in the Tinder Halls"}
