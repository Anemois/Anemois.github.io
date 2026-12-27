class_name Relics
extends RefCounted
# Relics change how you play. Their effects live where they happen (hero.gd, flame.gd, blaze.gd).

const RETURN := "return"
const CATCH := "catch"
const EDGE := "edge"
const ORBIT := "orbit"
const SPIT := "spit"
const SHROUD := "shroud"
const GOLF := "golf"
const TRAIL := "trail"
const BANK := "bank"
const OATH := "oath"
const PROWL := "prowl"
const FEAST := "feast"
const BLOOD := "blood"

const ALL: Array[String] = [RETURN, CATCH, EDGE, ORBIT, SPIT, SHROUD, GOLF, TRAIL, BANK, OATH, PROWL, FEAST]

const NAMES := {
	RETURN: "Homing Wick",
	CATCH: "Open Palm",
	EDGE: "Tinder Blade",
	ORBIT: "Tame Star",
	SPIT: "Coal Tongue",
	SHROUD: "Black Shroud",
	GOLF: "Long Swing",
	TRAIL: "Comet Heel",
	BANK: "Banked Coal",
	OATH: "Last Oath",
	PROWL: "Night Legs",
	FEAST: "Glutton Wick",
	BLOOD: "Old Blood",
}

const TEXT := {
	RETURN: "Once it has lain a moment, right click calls the flame back. It burns all it crosses.",
	CATCH: "The light that opens when you fetch the flame burns them. Every caught throw bursts.",
	EDGE: "Dash through the lying flame: your blade burns for a while, and gives light.",
	ORBIT: "E sets the held flame circling you. Both hands free, but it burns fast.",
	SPIT: "With the flame in hand, every swing spits a coal.",
	SHROUD: "Your blade never goes cold. From the dark, it wounds twice what stands in light.",
	GOLF: "Strike the lying flame: it flies off like a ball, bounces, and burns all it hits.",
	TRAIL: "Dash with the flame in hand and leave a trail of fire.",
	BANK: "Every throw leaves a coal where you stood. In its light your blade stays warm.",
	OATH: "Once a floor, the flame takes a deadly blow for you and bursts.",
	PROWL: "Kill in the dark: your dash is back at once, and you run.",
	FEAST: "A full flame bursts much wider. What fire kills feeds it double.",
	BLOOD: "One more life, and all wounds closed.",
}
