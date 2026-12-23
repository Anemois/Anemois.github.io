extends RefCounted
## Shiro's sixth floor. The two normal roads still pay their usual rewards.
## Only completing the crossing brings help to Tamamo's gate.
const ICE := "wisp"
const FERRY := "knight"
const GOAL := 2
const ROADS := {
	ICE: {
		"title": "Lead them across the ice",
		"trial": "Fully block %d attacks without using Crash.",
		"aid": "The children light Tamamo’s first lantern.",
		"arrival": "The last child steps onto dry land, lantern in hand.",
		"ending": "The children teach Shiro a new song on the thawing shore."
	},
	FERRY: {
		"title": "Call the sleeping ferryman",
		"trial": "Break the seal, then use Crash on %d turns.",
		"aid": "The ferryman breaks Tamamo’s first seal.",
		"arrival": "The lake splits. A ferry surfaces with its lamps still lit.",
		"ending": "At sunrise the ferry returns, its brass bell answering hers."
	}
}


static func at_lake(r: Dictionary) -> bool:
	return r.hero == "shiro" and r.floor == 6


static func defend(f: Dictionary, blocked: bool) -> void:
	if f.foe == ICE and blocked and not f.get("cracked", false):
		f.distance = f.get("distance", 0) + 1


static func complete(f: Dictionary) -> bool:
	return f.foe in ROADS and f.get("distance", 0) >= GOAL


static func lanterns(r: Dictionary, foe: String) -> int:
	return 1 if foe == "kitsune" and r.get("crossing") == ICE else 0


static func arrival(r: Dictionary) -> void:
	var f: Dictionary = r.fight
	var lit := lanterns(r, f.foe)
	if lit:
		f.offerings = lit
	if f.foe == "kitsune" and r.get("crossing") == FERRY:
		f.matched = f.seal.size()
