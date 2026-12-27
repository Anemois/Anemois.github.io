extends RefCounted
## The clock keeps both cards outside the battle piles. The deck changes
## only when the Archivist receives the invitation.
const Book := preload("book.gd")
const FLOOR := 13
const DEADLINE := 3
const COST := 1


static func delivered(f: Dictionary) -> bool:
	return f.has("stamps") and f.stamps.size() == 2


static func too_late(f: Dictionary) -> bool:
	return f.turn + (1 if f.stamps.is_empty() else 0) > DEADLINE


static func needed(f: Dictionary) -> String:
	if f.stamps.is_empty():
		return ""
	return "Ward" if Book.card(f.stamps[0]).suit == "Strike" else "Strike"


static func accepts(f: Dictionary, id: String) -> bool:
	if id.is_empty() or not f.has("stamps") or too_late(f) or delivered(f):
		return false
	if f.get("posted_turn") == f.turn or f.energy < COST:
		return false
	return f.stamps.is_empty() or Book.card(id).suit == needed(f)


static func stamp(r: Dictionary, index: int) -> bool:
	var f: Dictionary = r.fight
	if r.screen != "battle" or r.hp <= 0 or f.hp <= 0 or index < 0 or index >= f.hand.size():
		return false
	var id: String = f.hand[index]
	if not accepts(f, id):
		return false
	f.energy -= COST
	f.stamps.append(id)
	f.hand[index] = ""
	f.posted_turn = f.turn
	return true


static func receive(r: Dictionary) -> void:
	var id: String = r.fight.stamps[0]
	var slot: int = r.deck.find(id)
	if slot < 0:
		return
	if not id.ends_with("+"):
		r.deck[slot] += "+"
	r.invitation = r.deck[slot]
