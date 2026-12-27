extends RefCounted
## Tamamo still owns the first gate. On watch she leads the carts while
## the player faces the Gate Eater. Ordinary Vault oni never guard a gate.
const GATE := 10
const WARDEN := "kitsune"
const FOE := "oni"
const CARTS := 3
const COST := 1
const GOLD := 10
const PATTERN := ["ram", "hunt"]
const SHIFT := {"ram": -8, "hunt": 8}


static func offered(r: Dictionary) -> bool:
	return r.screen == "route" and r.tier >= 2 and r.floor == GATE - 1


static func at_gate(r: Dictionary) -> bool:
	return r.floor == GATE and r.get("watch", false)


static func active(f: Dictionary) -> bool:
	return f.foe == FOE and f.boss


static func warden(f: Dictionary) -> String:
	return WARDEN if active(f) else f.foe


static func all_sent(f: Dictionary) -> bool:
	return active(f) and f.get("offerings", 0) == CARTS


static func shift(f: Dictionary) -> int:
	return SHIFT[f.move]
