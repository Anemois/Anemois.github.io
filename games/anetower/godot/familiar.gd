extends RefCounted
## Index remembers a suit for this climb. The card is still a normal deck
## entry, so a visit to the bookbinder can remove it before the next duel.
const Book := preload("book.gd")
const CAPTOR := "mimic"
const TRICKS := {
	"Strike": {"name": "Cloak", "stat": "block", "bonus": 6},
	"Ward": {"name": "Pounce", "stat": "damage", "bonus": 9}
}


static func waiting(r: Dictionary) -> bool:
	return r.floor % 10 == 2 and not r.has("cat_suit")


static func recruit(r: Dictionary, card: String) -> void:
	r.cat_suit = Book.card(card).suit
	r.bookmark = card


static func fetch(r: Dictionary, draw: Array) -> void:
	# Akane can learn a style before dealing her first postcard.
	for key in ["postcard", "bookmark"]:
		if not r.has(key):
			continue
		if r[key] in draw:
			draw.erase(r[key])
			draw.push_back(r[key])
		r.erase(key)


static func suit_for(r: Dictionary) -> String:
	# Before recruitment Index can reach through the last lock on Page Theft.
	if r.fight.get("move") == "theft":
		return r.fight.seal.back()
	return r.get("cat_suit", "")


static func trick(r: Dictionary, id: String, suit: String) -> Dictionary:
	var f: Dictionary = r.fight
	if f.get("assisted", false) or suit_for(r) != suit:
		return {}
	if f.get("move") == "theft":
		return TRICKS[suit] if f.matched == f.seal.size() - 1 else {}
	return TRICKS[suit] if id.ends_with("+") else {}


static func lesson(suit: String) -> String:
	var t: Dictionary = TRICKS[suit]
	return "First %s+ each turn    /    +%d %s" % [suit, t.bonus, t.stat]
