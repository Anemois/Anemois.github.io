extends RefCounted
## A future self who stayed to read to Kaguya. Only the duel knows which
## suit closes this turn. Only a victory carries the chosen page upstairs.
const FLOOR := 26
const FOE := "reader"
const CUT := 10
const MEND := 6
const VOICES := {
	"veria": "“I stopped planting seeds. There’s no spring in here.”",
	"akane": "“I can’t remember my sister’s face. Can you?”",
	"shiro": "“I’ve read her a hundred winters of stories.”",
	"homura": "“I kept one lamp burning. She’s afraid of the dark.”"
}
const PAGES := {
	"Ward": {
		"name": "Pull up a second chair",
		"gift": "Double the first Ward’s base block each turn",
		"reward": "You read the next page together",
		"gate": "Two chairs wait at the door. Kaguya has put the kettle on.",
		"peace": "“There are three voices now. Let’s start a new book.”",
		"duel": "You take turns reading until Kaguya falls asleep in the sun."
	},
	"Strike": {
		"name": "Shatter the mirror",
		"gift": "Double the first Strike’s base damage each turn",
		"reward": "Your reflection steps out of the glass",
		"gate": "Your other self knocks. For the first time, Kaguya opens the door.",
		"peace": "“All this time I thought you were on the other side.”",
		"duel": "The mirror breaks into a thousand tiny windows, all facing east."
	}
}


static func page(elite: bool) -> String:
	return "Strike" if elite else "Ward"


# The final suit swings both sides of the exchange by the same amount.
static func swing(f: Dictionary) -> int:
	match f.get("last_suit"):
		"Strike": return CUT
		"Ward": return -MEND
	return 0


static func after_turn(f: Dictionary) -> int:
	return mini(f.max_hp, f.hp - swing(f)) - f.poison


static func echoes(r: Dictionary, suit: String) -> bool:
	return r.fight.get("foe") == "empress" and r.get("last_page") == suit \
		and not r.fight.get("echoed", false)


static func play(f: Dictionary, c: Dictionary) -> void:
	if f.foe == FOE:
		f.last_suit = c.suit
	if c.echo:
		f.echoed = true
