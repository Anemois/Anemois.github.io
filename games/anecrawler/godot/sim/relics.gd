class_name Relics
extends RefCounted
# Relics change how you play. Their effects live where they happen (hero.gd, flame.gd).

const RETURN := "return"
const CATCH := "catch"
const EDGE := "edge"
const ORBIT := "orbit"
const SPIT := "spit"
const SHROUD := "shroud"
const BLOOD := "blood"

const ALL: Array[String] = [RETURN, CATCH, EDGE, ORBIT, SPIT, SHROUD]

const NAMES := {
	RETURN: "Homing Wick",
	CATCH: "Open Palm",
	EDGE: "Tinder Blade",
	ORBIT: "Tame Star",
	SPIT: "Coal Tongue",
	SHROUD: "Black Shroud",
	BLOOD: "Old Blood",
}

const TEXT := {
	RETURN: "Right click calls the flame back from anywhere. It burns all it crosses.",
	CATCH: "Taking the flame back bursts it around you.",
	EDGE: "Dash through the lying flame: your blade burns for a while.",
	ORBIT: "E sets the held flame circling you. Both hands free, but it burns fast.",
	SPIT: "With the flame in hand, every swing spits a coal.",
	SHROUD: "Strike from the dark at something lit: twice the wound.",
	BLOOD: "One more life, and all wounds closed.",
}
