extends RefCounted
## One companion for the climb. Only the current fight owns her call.
const Luck := preload("luck.gd")
const FARE := 30
const PARTNERS := {
	"veria": {
		"note": "“I want to plant a garden\non the moon.”",
		"ending": "Veria sends down the first moonflower in a paper boat.",
		"pair": ["Strike", "Ward"], "move": "Wild rose", "effects": {"poison": 4, "heal": 2}
	},
	"akane": {
		"note": "“My sister bet I can’t\ncut a sunbeam.”",
		"ending": "Akane cuts the light in two. Half for each sister.",
		"pair": ["Strike", "Strike"], "move": "Sun cleaver", "effects": {"damage": 12}
	},
	"shiro": {
		"note": "“I’ve forgotten how\nmorning sounds.”",
		"ending": "Shiro hears a kettle whistle and rings her bell in reply.",
		"pair": ["Ward", "Ward"], "move": "Quiet snow", "effects": {"block": 12}
	},
	"homura": {
		"note": "“Save me a spark for\nthe last street.”",
		"ending": "Homura touches a wick to the sky. The last street lights up.",
		"pair": ["Ward", "Strike"], "move": "Firefly", "effects": {"damage": 4, "energy": 1}
	}
}


static func invitations(r: Dictionary) -> Array:
	var guests := PARTNERS.keys()
	guests.erase(r.hero)
	# Drawing invitations must not change the solo climb's seeded hands.
	Luck.shuffle({"seed": r.seed}, guests)
	return [guests[0], guests[1], "solo"]


static func description(id: String) -> String:
	var parts: PackedStringArray = []
	var effects: Dictionary = PARTNERS[id].effects
	for stat in effects:
		parts.append("%d %s" % [effects[stat], stat])
	return " + ".join(parts)


static func ready(r: Dictionary) -> bool:
	return r.has("partner") and r.fight.get("link", 0) == PARTNERS[r.partner].pair.size()


static func match_card(r: Dictionary, suit: String) -> void:
	if not r.has("partner") or r.fight.get("called", false):
		return
	var pair: Array = PARTNERS[r.partner].pair
	var step: int = r.fight.get("link", 0)
	if step < pair.size() and pair[step] == suit:
		r.fight.link = step + 1


static func call_partner(r: Dictionary) -> bool:
	if r.screen != "battle" or r.hp <= 0 or not ready(r) or r.fight.hp <= 0:
		return false
	var f: Dictionary = r.fight
	var effects: Dictionary = PARTNERS[r.partner].effects
	f.hp -= effects.get("damage", 0)
	f.poison += effects.get("poison", 0)
	f.block += effects.get("block", 0)
	f.energy += effects.get("energy", 0)
	r.hp = mini(r.max_hp, r.hp + effects.get("heal", 0))
	f.erase("link")
	f.called = true
	return true
