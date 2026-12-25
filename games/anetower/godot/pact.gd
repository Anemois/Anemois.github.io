extends RefCounted
## An optional victory in a live warden duel. Older runs have no offerings.
const Book := preload("book.gd")
const Duel := preload("duel.gd")
const Watch := preload("watch.gd")
const LIGHT := 6
const HOUR := 1


static func goal(foe: String) -> int:
	return Book.PEACE[foe].voices.size()


static func price(foe: String, hero: String) -> String:
	match foe:
		"kitsune": return "Give %d block" % LIGHT
		"archivist": return "Break seal, then give %d energy" % HOUR
		"empress": return "Give %s (%d %s)" % [Book.HEROES[hero].skill, Duel.NEED[hero], Duel.METER[hero]]
	return ""


static func requirement(r: Dictionary, foe: String) -> String:
	var turns := goal(foe) - Duel.initial_offerings(r, foe)
	return "%s on %d turns" % [price(foe, r.hero), turns]


static func complete(f: Dictionary) -> bool:
	if Watch.active(f):
		return Watch.all_sent(f) and (f.hp <= 0 or f.get("arrived", false))
	return f.boss and f.get("offerings", 0) == goal(f.foe)


static func given(f: Dictionary) -> bool:
	return f.get("offered_turn", 0) == f.turn


static func available(r: Dictionary) -> bool:
	if r.screen != "battle" or r.hp <= 0:
		return false
	var f: Dictionary = r.fight
	if not f.boss or f.hp <= 0 or given(f) or complete(f):
		return false
	if Watch.active(f):
		return f.matched > 0 and f.energy >= Watch.COST and not Watch.all_sent(f)
	match f.foe:
		"kitsune": return f.block >= LIGHT
		"archivist": return Duel.sealed(f) and f.energy >= HOUR
		"empress": return Duel.ready(r)
	return false


static func give(r: Dictionary) -> bool:
	if not available(r):
		return false
	var f: Dictionary = r.fight
	match f.foe:
		Watch.FOE:
			f.energy -= Watch.COST
			f.attack += Watch.shift(f)
		"kitsune": f.block -= LIGHT
		"archivist": f.energy -= HOUR
		"empress":
			f[Duel.METER[r.hero]] -= Duel.NEED[r.hero]
			f.used = true
	f.offerings = f.get("offerings", 0) + 1
	f.offered_turn = f.turn
	return true
