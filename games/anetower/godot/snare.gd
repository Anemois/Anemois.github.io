extends RefCounted
## The Hound watches the first card of each turn. The broken links and
## the identity of the first cutter live in the fight until he escapes.
const FOE := "hound"
const Watch := preload("watch.gd")
const CALM := 3
const GUARD := 6


static func open(f: Dictionary) -> void:
	f.snare = {"links": 3 if f.elite else 2, "cuts": [], "stance": "watch"}


static func aims(f: Dictionary, suit: String) -> bool:
	return f.has("snare") and f.snare.stance == "close" and suit == "Strike"


static func play(f: Dictionary, c: Dictionary, id: String) -> void:
	if not f.has("snare"):
		return
	var s: Dictionary = f.snare
	if s.stance == "watch":
		s.stance = "close" if c.suit == "Ward" else "away"
	elif c.cut:
		s.stance = "cut"
		s.cuts.append(id)
		f.attack = maxi(0, f.attack - CALM)


static func freed(f: Dictionary) -> bool:
	return f.has("snare") and f.snare.cuts.size() == f.snare.links


static func rescue(r: Dictionary) -> void:
	var id: String = r.fight.snare.cuts.front()
	var slot: int = r.deck.find(id)
	if slot >= 0 and not id.ends_with("+"):
		r.deck[slot] = id + "+"
	r.hound = {"floor": r.floor, "card": r.deck[slot] if slot >= 0 else ""}


static func guards(r: Dictionary) -> bool:
	return r.has("hound") and Watch.warden(r.fight) == Watch.WARDEN and r.fight.turn == 1
