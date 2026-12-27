extends RefCounted
## A seal can break once per deal. The lantern may come before or after
## either name, so read the existing signal record instead of copying it.
const FLOOR := 21
const FOE := "moth"
const NAMES := ["Mio", "Sota"]
const ENERGY := 1


static func on_break(r: Dictionary) -> void:
	var f: Dictionary = r.fight
	if f.foe == FOE:
		f.names = mini(NAMES.size(), f.get("names", 0) + 1)
	elif r.get("chorus", false) and not f.has("sang"):
		f.sang = f.turn
		f.energy += ENERGY


static func lit(r: Dictionary) -> bool:
	return FLOOR in r.get("signals", {}).values()


static func reunited(r: Dictionary) -> bool:
	return r.fight.foe == FOE and r.fight.get("names", 0) == NAMES.size() and lit(r)
