extends RefCounted
## Guest IDs survive across climbs. Only a real card enters the new deck.
const Book := preload("book.gd")
const GUESTS := {
	"veria": {
		"card": "pip", "action": "Split the last pear",
		"scene": ["Ren’s picture book lies open on the table.", "“How do you draw a crunch?”"],
		"reply": ["He bites a crescent out of the pear", "and traces it onto the page."]
	},
	"akane": {
		"card": "spoons", "action": "Accept the duel",
		"scene": ["Her sister slides a spoon across the table.", "“First to spill a drop does the dishes.”"],
		"reply": ["Akane wins in three strokes.", "She stays to dry the dishes anyway."]
	},
	"shiro": {
		"card": "toll", "action": "Ring for breakfast",
		"scene": ["The village has slept for a hundred winters.", "Shiro puts a finger to the little brass bell."],
		"reply": ["From the valley comes a second peal.", "Someone kept the other bell polished."]
	},
	"homura": {
		"card": "match", "action": "Blow out the lamp",
		"scene": ["Homura shields the flame out of habit.", "“How long does the light stay?”"],
		"reply": ["She opens her hands. The room stays gold.", "“I could get used to this.”"]
	},
	"kitsune": {
		"card": "foxstep", "action": "Take the next watch",
		"scene": ["Tamamo counts the children on the road.", "She counts them again."],
		"reply": ["One ear stays up for a minute longer.", "Then she sleeps through the school bell."]
	},
	"archivist": {
		"card": "sundial", "action": "Give him a day off",
		"scene": ["A pencil taps the rim of a saucer.", "“Where do I file a morning like this?”"],
		"reply": ["He draws a line around the teapot’s shadow.", "The sun moves. He lets it."]
	},
	"empress": {
		"card": "teacup", "action": "Pour a second cup",
		"scene": ["Kaguya stops at the end of the last page.", "“Is this where you leave?”"],
		"reply": ["The kettle whistles. You turn the book over.", "“I liked the beginning. Read it again?”"]
	},
	"cat": {
		"card": "fishbone", "action": "Look the other way",
		"scene": ["Index sits with his paws folded.", "A tail inches towards the last fish."],
		"reply": ["A perfect skeleton lands on your plate.", "“A bookmark. You’re welcome.”"]
	},
	"hound": {
		"card": "faithful", "action": "Open the gate",
		"scene": ["Bramble is waiting by the latch.", "His old collar lies in the grass."],
		"reply": ["He tears down the hill and doubles back.", "This time he chooses to stay."]
	},
	"moth": {
		"card": "refrain", "action": "Sing the next verse",
		"scene": ["Mio hums over the washing up.", "Sota leaves a gap for you."],
		"reply": ["You forget a word. Sota fills it in.", "A moth settles on the windowsill."]
	}
}


static func guests(r: Dictionary) -> Array:
	var seats := [r.hero]
	if r.has("partner"):
		seats.append(r.partner)
	seats.append_array(r.get("friends", []))
	if r.has("cat_suit"):
		seats.append("cat")
	if r.has("hound"):
		seats.append("hound")
	if r.get("chorus", false):
		seats.append("moth")
	return seats


static func starter(hero: String, guest: String) -> String:
	var card := Book.card(GUESTS[guest].card)
	return Book.STARTERS[hero][0 if card.suit == "Strike" else 1]


static func card_name(guest: String) -> String:
	return Book.card(GUESTS[guest].card).name


static func pack(r: Dictionary, guest: String) -> void:
	if guest not in GUESTS:
		return
	var slot: int = r.deck.find(starter(r.hero, guest))
	r.postcard = GUESTS[guest].card
	r.deck[slot] = r.postcard
