extends RefCounted
## Only Homura's new climbs keep a list of the floors where she sent light.
## Each lamp belongs to the climb, even across turn changes and reloads.
const Ink := preload("ink.gd")
const COST := 3
const BLOCK := 5
const GATE := 10
const STOPS := [
	{"name": "School gate", "reply": "Nao slings her satchel over one shoulder and steps into the light."},
	{"name": "Canal bridge", "reply": "A second Nao skips across the water, upside down."},
	{"name": "Bakery", "reply": "Two floury handprints appear on the glass. Mum is waving back."}
]


static func opening(r: Dictionary) -> bool:
	return r.hero == "homura" and r.floor == 1


static func count(r: Dictionary) -> int:
	return r.get("street", []).size()


static func at_gate(r: Dictionary) -> bool:
	return r.floor == GATE and r.has("street")


static func complete(r: Dictionary) -> bool:
	return count(r) == STOPS.size()


static func lit_here(r: Dictionary) -> bool:
	return r.floor in r.get("street", [])


static func on_duty(r: Dictionary) -> bool:
	return r.has("street") and r.floor < GATE and (lit_here(r) or not complete(r))


static func ready(r: Dictionary) -> bool:
	return r.screen == "battle" and on_duty(r) and not lit_here(r) and r.hp > 0 \
		and (r.fight.hp > 0 or r.fight.foe == Ink.FOE) and r.fight.heat >= COST


static func light(r: Dictionary) -> bool:
	if not ready(r):
		return false
	r.fight.heat -= COST
	r.fight.block += BLOCK
	r.street.append(r.floor)
	return true
