extends RefCounted
## The cover holds real cards outside the deck. A new seam can be undone
## until the player chooses a chapter gift and leaves the bookbinder.
const Book := preload("book.gd")
const PRICE := 80


static func offer(r: Dictionary) -> bool:
	return r.screen == "chapter" and r.floor in [10, 20]


static func can_sew(r: Dictionary) -> bool:
	return offer(r) and not r.has("stitch_at") and r.gold >= PRICE \
		and r.deck.size() > Book.MIN_DECK and r.get("pockets", []).size() <= r.wing


static func sew(r: Dictionary, index: int) -> bool:
	if not can_sew(r) or index < 0 or index >= r.deck.size():
		return false
	if not r.has("pockets"):
		r.pockets = []
	r.stitch_at = index
	r.pockets.append(r.deck.pop_at(index))
	r.gold -= PRICE
	return true


static func undo(r: Dictionary) -> void:
	if not offer(r) or not r.has("stitch_at"):
		return
	r.deck.insert(r.stitch_at, r.pockets.pop_back())
	if r.pockets.is_empty():
		r.erase("pockets")
	r.erase("stitch_at")
	r.gold += PRICE


static func ready(r: Dictionary) -> bool:
	return r.screen == "battle" and r.has("pockets") and not r.fight.has("pocket_used")
