extends RefCounted
## Tables use stable IDs so adding content doesn't renumber saved decks.

const MIN_DECK := 5
const HEROES := {
	"veria": {
		"name": "Veria", "role": "The botanist", "hp": 70, "color": "b695ff",
		"skill": "Bloom", "description": "At 5 poison, deal triple its value. Halve poison.",
		"wish": "Her little brother has only seen pears in books.",
		"ending": "At first light, every seed in her pockets splits open."
	},
	"akane": {
		"name": "Akane", "role": "The duelist", "hp": 76, "color": "ff8678",
		"skill": "Iaido", "description": "At 3 combo, strike for 5 per combo. Spend all.",
		"wish": "She promised her sister a duel before breakfast.",
		"ending": "Two wooden swords meet in a garden full of birdsong."
	},
	"shiro": {
		"name": "Shiro", "role": "The bell keeper", "hp": 82, "color": "88ddff",
		"skill": "Crash", "description": "At 12 block, deal twice your block. Lose half.",
		"wish": "She has kept the bells silent for a hundred winters.",
		"ending": "The thaw begins with a single, deafening note."
	},
	"homura": {
		"name": "Homura", "role": "The lamplighter", "hp": 72, "color": "ffb469",
		"skill": "Nova", "description": "Spend 6+ heat for 5 each. End on 10+ and burn for 3.",
		"wish": "She lights the streets for a sun she has never seen.",
		"ending": "For once, she walks home with her lantern unlit."
	},
}
const SHELTER_BLOCK := 5
const CAT_LINES := {
	"akane": "“Your sister owes me a rematch. I’ll come with you.”",
	"veria": "“I ate the last of your catmint. I know where it grows.”",
	"shiro": "“When the bells ring again, cover my ears, will you?”",
	"homura": "“You carry the lamp. I’ll catch whatever it wakes.”"
}
const FLAME_DAMAGE := 6
const WINGS := ["The Fable Stacks", "The Clockwork Archive", "The Lunar Vault"]
const BACKS := ["stacks", "archive", "vault"]
const LINES := [
	"The sun went missing. This morning, its library slip arrived in the post.",
	"The slip is stamped with a fox’s paw. So is every door.",
	"A bookbinder sells maps of roads that no longer exist.",
	"The candle smells of fresh bread. You remember breakfast.",
	"Two memories fall from a book. You have room for one.",
	"On a torn map, a trail of paw prints runs straight up the page.",
	"Someone has crossed out every ending in the children’s section.",
	"Nine shadows pass beneath the door. Only one pair of feet.",
	"The reader before you left a match and a note. ‘Ask her why.’",
	"A fox curls around a sleeping village drawn in gold leaf.",
	"A thousand clocks tick backwards. Someone keeps returning the same day.",
	"A brass bird counts the birthdays that passed in the dark.",
	"The binder offers to buy yesterday. You keep it.",
	"Through a keyhole you see the village, a little older now.",
	"The archive charges a memory for every hour it keeps.",
	"The clocks fall silent as you pass. One follows you.",
	"A ledger lists the borrowers. The last name is still wet.",
	"The bird finds its nest. Its chicks have long since flown.",
	"Light leaks through the clock face in a perfect circle.",
	"The Archivist lifts his pen. ‘How much time would you like back?’",
	"Above the last shelf, a staircase winds around the moon.",
	"You hear someone reading aloud to an empty chair.",
	"The last shop sells ink made from the shadows of stars.",
	"All the windows look in on the same small bedroom.",
	"A silver bookmark holds the place where two hands once met.",
	"The moon is a lamp. There is just enough oil for one more page.",
	"The binder closes up. ‘I think I’ll watch the sky.’",
	"Two cups stand on the sill. Only one is warm.",
	"You knock. A voice asks you to wait until the chapter ends.",
	"Kaguya closes the book. The stolen sun rests between its covers."
]
const WARDENS := ["kitsune", "archivist", "empress"]
# Each line lasts until the next offering. The final one leads into the chapter.
const PEACE := {
	"kitsune": {
		"wish": "Light the road home",
		"voices": [
			"“Who will guard them if I leave?”",
			"“A light in the schoolhouse…”",
			"“Little feet on the bridge. One more!”"
		],
		"answer": "“They came to fetch me. I thought they’d forgotten the way.”"
	},
	"archivist": {
		"wish": "Return the stolen hours",
		"voices": [
			"“Have you an hour to spare?”",
			"“Listen. The little brass bird sings.”",
			"“One more hour and it can fly.”"
		],
		"answer": "“There it goes. I’ve never seen tomorrow. May I come?”"
	},
	"empress": {
		"wish": "Read the last pages together",
		"voices": [
			"“She used to read the other part.”",
			"“A little softer. Like this…”",
			"“Oh, I remember this bit!”",
			"“Will you stay until the end?”"
		],
		"answer": "“She wrote in the margin. ‘When you finish, go outside.’”"
	}
}
const LAST_WORDS := [
	"“I hid the road to keep the children safe. They have grown old in the dark.”",
	"“Every hour I saved here was an hour someone could have lived.”",
	"“I wanted one more night with her. I have taken a century from everyone.”"
]
const FAMILIES := [
	["puff", "shroom", "hound", "tanuki"],
	["doll", "automaton", "page", "witch"],
	["jelly", "cherub", "tengu", "oni"]
]
# Each encounter has a signature rhythm. A curse only lands on an unbroken seal.
const ENEMIES := {
	"moth": ["The name thief", "flurry heavy hex"],
	"reader": ["The Last Reader", "jab flurry heavy"],
	"ink": ["Ink Wraith", "erase"],
	"puff": ["Ink puff", "jab heavy jab"],
	"shroom": ["Nightcap", "venom jab heavy"],
	"hound": ["Lost hound", "flurry jab flurry"],
	"tanuki": ["The impostor", "hex heavy flurry"],
	"mimic": ["The Book Eater", "theft heavy jab"],
	"wisp": ["Lake fire", "flurry heavy jab"],
	"knight": ["The Ferryman", "hex heavy flurry"],
	"doll": ["Porcelain bride", "hex flurry heavy"],
	"automaton": ["Iron watchman", "jab heavy heavy"],
	"page": ["Runaway page", "flurry venom jab"],
	"witch": ["Cinder witch", "hex heavy venom"],
	"jelly": ["Moon jelly", "venom flurry venom"],
	"cherub": ["Hollow choir", "flurry hex heavy"],
	"tengu": ["Wind thief", "heavy jab flurry"],
	"oni": ["Gate eater", "flurry heavy hex"],
	"kitsune": ["Tamamo", "flurry hex heavy jab"],
	"archivist": ["The Archivist", "hex heavy venom flurry"],
	"empress": ["Kaguya", "hex flurry heavy venom"]
}
const MOVES := {
	"ram": ["Ram the gate", 5, ""],
	"hunt": ["Hunt the fox", -1, ""],
	"erase": ["Erasure", 0, ""],
	"theft": ["Page theft", 0, "Next turn -1 energy"],
	"jab": ["Ink strike", 0, ""],
	"heavy": ["Falling sky", 5, ""],
	"flurry": ["Three cuts", 2, ""],
	"venom": ["Thorn script", -2, "Bleed for 3"],
	"hex": ["Blackout", -3, "Next hit +5"]
}

# Title, cost, damage, block, extra effect, magnitude.
const CARDS := {
	"thorn": ["Thorn", 1, 6, 0, "poison", 1],
	"rose": ["Briar veil", 1, 0, 6, "poison", 2],
	"sting": ["Sting", 0, 3, 0, "poison", 2],
	"garden": ["Night garden", 2, 0, 9, "poison", 6],
	"fire_pear": ["Fire pear", 1, 10, 0, "poison", 4],
	"snow_pear": ["Snow pear", 0, 0, 5, "poison", 3],
	"slash": ["Slash", 1, 7, 0, "combo", 1],
	"parry": ["Parry", 1, 0, 7, "combo", 1],
	"dash": ["Quickdraw", 0, 4, 0, "combo", 1],
	"twin": ["Twin moons", 1, 8, 0, "combo", 2],
	"shard": ["Ice shard", 1, 6, 2, "", 0],
	"frost": ["Frost wall", 1, 0, 8, "", 0],
	"rime": ["Rime", 0, 0, 4, "", 0],
	"berg": ["Iceberg", 2, 0, 17, "", 0],
	"spark": ["Spark", 1, 6, 0, "heat", 2],
	"fan": ["Cinder fan", 1, 0, 6, "heat", 1],
	"wick": ["Kindle", 0, 3, 0, "heat", 2],
	"blaze": ["Wildfire", 2, 14, 0, "heat", 4],
	"cross": ["Crosscut", 1, 10, 0, "", 0],
	"wall": ["Gatefold", 1, 0, 10, "", 0],
	"quill": ["Gold quill", 0, 5, 0, "", 0],
	"bind": ["Bookbind", 1, 5, 7, "", 0],
	"sip": ["Spring ink", 1, 0, 6, "heal", 3],
	"lance": ["Sun lance", 2, 19, 0, "", 0],
	"feather": ["Feather", 0, 0, 5, "", 0],
	"flyleaf": ["Flyleaf", 1, 0, 6, "free_strikes", 1],
	"overprint": ["Overprint", 1, 7, 0, "overprint", 6],
	"nightfall": ["Nightfall", 1, 14, 0, "", 0],
	"sunrise": ["First light", 1, 0, 14, "", 0],
	"everafter": ["Ever after", 1, 10, 10, "", 0],
	# Signed at breakfast. Each replaces one basic card of the same suit.
	"pip": ["Pip", 0, 2, 0, "poison", 1],
	"spoons": ["Spoon duel", 0, 2, 2, "", 0],
	"toll": ["First toll", 2, 0, 16, "", 0],
	"match": ["Matchbox", 1, 3, 0, "free_strikes", 1],
	"foxstep": ["Fox step", 0, 0, 4, "", 0],
	"sundial": ["Sundial", 1, 6, 0, "overprint", 4],
	"teacup": ["Second cup", 1, 0, 4, "heal", 2],
	"fishbone": ["Fishbone", 1, 9, 0, "", 0],
	"faithful": ["Faithful", 1, 4, 5, "", 0],
	"refrain": ["Refrain", 1, 0, 4, "free_strikes", 1]
}
const STARTERS := {
	"veria": ["thorn", "rose", "sting", "garden"],
	"akane": ["slash", "parry", "dash", "twin"],
	"shiro": ["shard", "frost", "rime", "berg"],
	"homura": ["spark", "fan", "wick", "blaze"]
}
const NEUTRAL := ["cross", "wall", "quill", "bind", "sip", "lance", "feather"]
const CHARMS := {
	"Blade": "+2 damage per Strike",
	"Mantle": "+2 block per Ward",
	"Dew": "Heal 4 after battle",
	"Flint": "+1 energy on turn one",
	"Mirror": "Seals reflect 6 damage",
	"Crown": "+12 max and current HP"
}


static func card(id: String) -> Dictionary:
	var base: Array = CARDS[id.trim_suffix("+")]
	var up := id.ends_with("+")
	var bonus := 3 if up else 0
	var strike: bool = base[2] > 0
	return {
		"name": base[0] + ("+" if up else ""), "cost": base[1],
		"damage": base[2] + (bonus if strike else 0),
		"block": base[3] + (0 if strike else bonus),
		"effect": base[4], "amount": base[5], "suit": "Strike" if strike else "Ward"
	}
