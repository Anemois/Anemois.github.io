extends RefCounted
## A new chapter can change the first line of a heroine's book.
## Only starter cards still in the deck can be rewritten.
const Book := preload("book.gd")
const STARTER := {"flyleaf": 1, "overprint": 0}


static func is_rewrite(id: String) -> bool:
	return id.trim_suffix("+") in STARTER


static func original(hero: String, id: String) -> String:
	var slot: int = STARTER[id.trim_suffix("+")]
	return Book.STARTERS[hero][slot] + ("+" if id.ends_with("+") else "")


static func offer(r: Dictionary) -> void:
	if r.floor not in [11, 21]:
		return
	# Preserve the normal roll. Prefer a plain copy and carry an upgrade
	# across if only upgraded copies remain.
	for id in STARTER:
		var old := original(r.hero, id)
		if old in r.deck:
			r.options.append(id)
		elif old + "+" in r.deck:
			r.options.append(id + "+")


static func replace(r: Dictionary, id: String) -> bool:
	var index: int = r.deck.find(original(r.hero, id))
	if index < 0:
		return false
	r.deck[index] = id
	r.bookmark = id
	return true
