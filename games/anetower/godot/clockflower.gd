extends RefCounted
## A single real card waits outside the piles. Its age is measured in deals,
## so no timer or second draw stream has to survive a save.
const Book := preload("book.gd")
const Familiar := preload("familiar.gd")
const COST := 1
const GARDENS := {
	"Ward": {
		"root": "Veria leaves the first flower on a child’s windowsill.",
		"dawn": "Veria wakes to a flower in every window, all facing east."
	},
	"Strike": {
		"root": "Veria slips the first roots between the teeth of a gear.",
		"dawn": "Veria walks through a meadow where the clocks once stood."
	}
}


static func active(r: Dictionary) -> bool:
	return r.wing == 1 and not r.fight.boss and r.fight.foe != Familiar.CAPTOR


static func plantable(id: String) -> bool:
	return id != "" and not id.ends_with("+")


static func can_plant(r: Dictionary) -> bool:
	var f: Dictionary = r.fight
	return r.screen == "battle" and active(r) and not f.has("flower") and f.energy >= COST and f.hand.any(plantable)


static func plant(r: Dictionary, index: int) -> bool:
	var f: Dictionary = r.fight
	if not can_plant(r) or index < 0 or index >= f.hand.size() or not plantable(f.hand[index]):
		return false
	f.energy -= COST
	f.flower = {"card": f.hand[index], "turn": f.turn}
	f.hand[index] = ""
	return true


static func ripe_card(f: Dictionary) -> String:
	if not f.has("flower") or f.flower.has("picked") or f.turn <= f.flower.turn:
		return ""
	return f.flower.card + ("+" if f.turn - f.flower.turn >= 2 else "")


static func keep(r: Dictionary) -> void:
	var flower: Dictionary = r.fight.get("flower", {})
	var id: String = flower.get("picked", "")
	if not id.ends_with("+"):
		return
	var index: int = r.deck.find(flower.card)
	if index < 0:
		return
	r.deck[index] = id
	r.harvest = id
	if r.hero == "veria" and not r.has("garden"):
		r.garden = {"suit": Book.card(id).suit, "floor": r.floor}
