extends RefCounted
## One hour from the Archivist's daughter. Only climbs that met the bird
## on 16F have this field. A checkpoint in a later room keeps its old rules.
const FLOOR := 16
const GATE := 20
const ENERGY := 2
const REPLIES := {
	"homura": "“Eight candles. I could light those with my eyes shut.”",
	"veria": "“I pressed a violet in my diary the day I turned eight.”",
	"shiro": "“A hundred winters. How many birthdays did I miss?”",
	"akane": "“My sister always waits for me to cut the cake.”"
}
const KEPT := {
	"nest": "The bird practises a child’s laugh. It almost has it right.",
	"gate": "The bird lands on his pen. “Papa, come blow out the candles.”",
	"voices": ["", "“She saved me a whole hour.”", "“Will you walk me home?”"],
	"peace": "He takes your hand. “Come along. She always cuts enormous slices.”",
	"duel": "He lays down his pen. Eight candles flicker in the clock face."
}
const SPENT := {
	"nest": "In its empty chest you find a drawing of two forks and a cake.",
	"gate": "The bird opens its beak. You tell him what it used to sing.",
	"voices": ["“You needed the hour too?”", "“I can hear her again.”", "“One more. I know the way.”"],
	"peace": "“We made an hour together. I’ll tell her who helped.”",
	"duel": "He folds the drawing into his coat. “I’ll be early next year.”"
}


static func kept(r: Dictionary) -> bool:
	return r.get("bird") == "carried"


static func available(r: Dictionary) -> bool:
	return kept(r) and r.floor >= FLOOR and r.floor < GATE and r.screen == "battle" \
		and r.hp > 0 and r.fight.hp > 0 and not r.fight.boss


static func story(r: Dictionary) -> Dictionary:
	return KEPT if kept(r) else SPENT
