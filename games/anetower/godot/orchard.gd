extends RefCounted
## Only the duel remembers Bloom. Once picked, the pear is a normal card.
## The deck owns its upgrade, and removing it also removes the offer at 5F.
const Familiar := preload("familiar.gd")
const DOOR := 5
const FIRE := "fire_pear"
const SNOW := "snow_pear"
const SEEDS := 2


static func opening(r: Dictionary) -> bool:
	return r.hero == "veria" and r.floor == 1


static func is_pear(id: String) -> bool:
	return id.trim_suffix("+") in [FIRE, SNOW]


static func fruit(deck: Array) -> String:
	for id in deck:
		if is_pear(id):
			return id
	return ""


static func start(r: Dictionary) -> void:
	var f: Dictionary = r.fight
	match r.get("pear", ""):
		"cutting":
			if r.floor < DOOR and f.foe != Familiar.CAPTOR:
				f.pear = SNOW
		"seeds":
			f.poison = SEEDS
		"breakfast":
			# Stack before the one-shot bookmark so both fit the opening hand.
			var id := fruit(f.draw)
			if id:
				f.draw.erase(id)
				f.draw.push_back(id)


static func at_door(r: Dictionary) -> bool:
	return r.floor == DOOR and r.get("pear") == "picked" and fruit(r.deck) != ""


static func answer(r: Dictionary, share: bool) -> void:
	if share:
		r.deck.erase(fruit(r.deck))
		r.pear = "seeds"
	else:
		r.pear = "breakfast"
