extends RefCounted
## Each chapter owns one signal. Two identical gifts are still two different
## lamps. Keep the original gifts intact for their passive effects and ending.
const Duel := preload("duel.gd")
const Book := preload("book.gd")
const SOURCES := [
	{
		"Shelter": {
			"name": "The schoolhouse", "sign": "A child holds a light to the glass.",
			"reply": "“We know the way, Miss Homura. We can take the last street.”",
			"dawn": "The children finish Homura’s rounds. She gets to watch the sun rise."
		},
		"Flame": {
			"name": "Foxfire", "sign": "A fox’s paw glows on the wick.",
			"reply": "A train of little foxes carries the sparks down the mountain.",
			"dawn": "Homura follows a trail of warm paw prints all the way home."
		}
	},
	{
		"Shelter": {
			"name": "The clockmaker", "sign": "The clockmaker opens his shutters.",
			"reply": "“Take your time, lamplighter. I’ve stopped every clock in town.”",
			"dawn": "Homura watches the sun rise twice in the clockmaker’s glasses."
		},
		"Flame": {
			"name": "The brass bird", "sign": "A brass wing stirs the flame.",
			"reply": "The bird learns a new call. It sounds like someone striking a match.",
			"dawn": "A brass bird wakes Homura to her first morning off."
		}
	}
]
const SKY := [
	"The streets are dark. Both hours still burn in your hands.",
	"A row of windows glows below. One flame still travels with you.",
	"The whole village is awake. Two lanterns rise to meet you."
]


static func available(r: Dictionary) -> bool:
	return r.wing == 2 and r.gifts.size() == SOURCES.size()


static func remaining(r: Dictionary) -> int:
	return r.gifts.size() - r.get("signals", {}).size()


static func source(r: Dictionary, slot: int) -> Dictionary:
	var sender: Dictionary = SOURCES[slot][r.gifts[slot]]
	if slot == 0 and r.has("spark") and r.gifts[slot] == "Shelter":
		return sender.merged({
			"sign": "Nao holds a light to the glass.",
			"reply": "“I know the way, Miss Homura. I can take the last street.”",
			"dawn": "Nao takes the last street. Homura watches her first sunrise."
		}, true)
	return sender


static func last_answer(r: Dictionary) -> Dictionary:
	# Signals are inserted in play order, even when both go up on one floor.
	var signals: Dictionary = r.get("signals", {})
	return {} if signals.is_empty() else source(r, signals.keys().back())


static func effect(gift: String, hero: String) -> String:
	if gift == "Shelter":
		return "Stop this turn’s attack and curse."
	return "Ready %s, even after use." % Book.HEROES[hero].skill


static func status(r: Dictionary, slot: int) -> String:
	var floor_used: int = r.get("signals", {}).get(slot, 0)
	if floor_used:
		return "Answered on %dF" % floor_used
	var f: Dictionary = r.fight
	if f.has("signal"):
		return "One light per turn"
	if r.gifts[slot] == "Flame":
		if Duel.ready(r):
			return "Skill already ready"
	elif Duel.incoming(f) <= f.block and not Duel.cursed(f):
		return "Already protected"
	return ""


static func light(r: Dictionary, slot: int) -> bool:
	if r.screen != "battle" or not available(r) or slot < 0 or slot >= r.gifts.size():
		return false
	var f: Dictionary = r.fight
	if r.hp <= 0 or f.hp <= 0 or not status(r, slot).is_empty():
		return false
	if not r.has("signals"):
		r.signals = {}
	r.signals[slot] = r.floor
	f.signal = r.gifts[slot]
	if f.signal == "Flame":
		var meter: String = Duel.METER[r.hero]
		f[meter] = maxi(f[meter], Duel.NEED[r.hero])
		f.used = false
	return true
