extends RefCounted
## A duel owns only the current encounter. All state, including pile order, is
## stored on the run. No clocks, input, rendering or save calls in the rules.
const Book := preload("book.gd")
const Duet := preload("duet.gd")
const Reader := preload("reader.gd")
const Birthday := preload("birthday.gd")
const Luck := preload("luck.gd")
const Familiar := preload("familiar.gd")
const Crossing := preload("crossing.gd")
const Clockflower := preload("clockflower.gd")
const Forms := preload("forms.gd")
const Pocket := preload("pocket.gd")
const Rounds := preload("rounds.gd")
const Orchard := preload("orchard.gd")
const Snare := preload("snare.gd")
const Chorus := preload("chorus.gd")
const Watch := preload("watch.gd")
const Ink := preload("ink.gd")
const NEED := {"veria": 5, "akane": 3, "shiro": 12, "homura": 6}
const METER := {"veria": "poison", "akane": "combo", "shiro": "block", "homura": "heat"}


static func start(r: Dictionary, foe: String, elite: bool) -> void:
	var boss := foe in Book.WARDENS
	var health: int = [85, 140, 210][r.wing] if boss else 27 + 3 * r.floor
	if elite:
		health += 18
	r.fight = {
		"foe": foe, "hp": health, "max_hp": health, "elite": elite, "boss": boss,
		"flame": Book.FLAME_DAMAGE * r.gifts.count("Flame"),
		"poison": 0, "heat": 0, "curse": 0, "turn": 0, "draw": r.deck.duplicate(),
		"discard": [], "hand": [], "phase_two": false
	}
	if foe == Watch.WARDEN and Watch.at_gate(r):
		r.fight.foe = Watch.FOE
	elif foe == Ink.FOE:
		Ink.open(r)
	elif foe == Snare.FOE:
		Snare.open(r.fight)
	Luck.shuffle(r, r.fight.draw)
	Orchard.start(r)
	Familiar.fetch(r, r.fight.draw)
	deal(r)
	if boss:
		var lights := initial_offerings(r, foe)
		if lights:
			r.fight.offerings = lights
		if foe == "kitsune" and r.get("spark") == "nova":
			r.fight.heat = Rounds.COST
		if foe == "kitsune" and r.get("crossing") == Crossing.FERRY:
			r.fight.matched = r.fight.seal.size()


static func initial_offerings(r: Dictionary, foe: String) -> int:
	if foe == "kitsune" and r.get("spark") == "peace":
		return 1
	if foe == "archivist" and Birthday.kept(r):
		return 1
	return Crossing.lanterns(r, foe)


static func deal(r: Dictionary) -> void:
	var f: Dictionary = r.fight
	f.turn += 1
	if not Duet.ready(r):
		f.erase("link")
	f.erase("signal")
	f.erase("form_hit")
	f.erase("last_suit")
	f.erase("echoed")
	f.erase("free_strikes")
	f.erase("free_cards")
	f.energy = 4 if f.turn == 1 and "Flint" in r.charms else 3
	f.combo = 0
	f.block = Book.SHELTER_BLOCK * r.gifts.count("Shelter") if f.turn == 1 else 0
	if Snare.guards(r):
		f.block += Snare.GUARD
	if f.has("snare"):
		f.snare.stance = "watch"
	f.used = false
	f.assisted = false
	f.matched = 0
	draw_hand(r)

	var pattern: PackedStringArray = Book.ENEMIES[f.foe][1].split(" ")
	if Watch.active(f):
		pattern = PackedStringArray(Watch.PATTERN)
	f.phase_two = f.boss and f.hp * 2 <= f.max_hp
	f.move = pattern[(f.turn - 1) % pattern.size()]
	var first := "Strike" if (f.turn + r.wing) % 2 == 1 else "Ward"
	var other := "Ward" if first == "Strike" else "Strike"
	f.seal = [first, other]
	if (r.tier >= 2 and f.elite) or (r.tier >= 3 and f.boss):
		f.seal.append(first)
	if f.phase_two:
		f.seal.reverse()
	if f.foe == Ink.FOE:
		f.hp = f.max_hp
		f.attack = 0
		return
	var base: int = 7 + 5 * r.wing + (r.floor - 1) % 10 / 3
	f.attack = base + Book.MOVES[f.move][1] + f.curse
	f.attack += (3 if f.elite or f.boss else 0) + (4 if f.phase_two else 0)
	if f.seal.size() == 3 and f.turn % 2 == 1:
		f.attack += 5
	f.curse = 0


static func sealed(f: Dictionary) -> bool:
	return f.matched == f.seal.size()


static func sheltered(f: Dictionary) -> bool:
	return f.get("signal", "") == "Shelter"


static func cursed(f: Dictionary) -> bool:
	return not sheltered(f) and not sealed(f) and Book.MOVES[f.move][2] != ""


static func incoming(f: Dictionary, adjustment := 0) -> int:
	if sheltered(f):
		return 0
	var power: int = Ink.pressure(f) if f.foe == Ink.FOE else f.attack
	if f.foe == Reader.FOE:
		if Reader.after_turn(f) <= 0:
			return 0
		power += Reader.swing(f)
	return maxi(0, power + adjustment - (6 if sealed(f) else 0))


static func through(f: Dictionary) -> int:
	return maxi(0, incoming(f) - f.block)


static func card_stats(r: Dictionary, id: String, harvested := false) -> Dictionary:
	var c := Book.card(id)
	var f: Dictionary = r.fight
	# A naturally free card or a flower leaves Flyleaf for a paid Strike.
	c.discounted = not harvested and c.suit == "Strike" and c.cost > 0 and f.get("free_strikes", 0) > 0
	if harvested or c.discounted:
		c.cost = 0
	# Copy the printed value before Flame, charms or Index add their bonuses.
	c.echo = Reader.echoes(r, c.suit)
	if c.echo:
		if c.suit == "Ward":
			c.block *= 2
		else:
			c.damage *= 2
	if c.suit == "Strike":
		c.damage += 2 if "Blade" in r.charms else 0
		c.damage += f.get("flame", 0)
		if c.effect == "overprint":
			c.damage += c.amount * f.get("free_cards", 0)
	if c.suit == "Ward" and "Mantle" in r.charms:
		c.block += 2
	c.trick = Familiar.trick(r, id, c.suit)
	c.cut = Snare.aims(f, c.suit)
	return c


static func play(r: Dictionary, index: int, from_pocket := false) -> bool:
	if from_pocket and not Pocket.ready(r):
		return false
	var f: Dictionary = r.fight
	var source: Array = r.pockets if from_pocket else f.hand
	if index < 0 or index >= source.size() or source[index] == "":
		return false
	var id: String = source[index]
	var c := card_stats(r, id)
	if c.cost > f.energy:
		return false
	if from_pocket:
		f.pocket_used = id
	else:
		f.hand[index] = ""
		f.discard.append(id)
	resolve_card(r, c, id)
	return true


static func harvest(r: Dictionary) -> bool:
	if r.screen != "battle" or not Clockflower.active(r):
		return false
	var id := Clockflower.ripe_card(r.fight)
	if id.is_empty():
		return false
	r.fight.flower.picked = id
	var c := card_stats(r, id, true)
	r.fight.discard.append(id)
	resolve_card(r, c, id)
	return true


static func resolve_card(r: Dictionary, c: Dictionary, id: String) -> void:
	var f: Dictionary = r.fight
	Duet.match_card(r, c.suit)
	Reader.play(f, c)
	Forms.apply(r, c)
	f.energy -= c.cost
	if c.discounted:
		f.free_strikes -= 1
	if c.cost == 0:
		f.free_cards = f.get("free_cards", 0) + 1
	if not c.trick.is_empty():
		c[c.trick.stat] += c.trick.bonus
		f.assisted = true
	if Ink.feeds(f, c.suit):
		f.attack += Ink.FEED
	# A cutting Strike still grants its block, poison, combo and seal step.
	Snare.play(f, c, id)
	if not c.cut:
		f.hp -= c.damage
	if c.suit == "Strike":
		f.flame = 0
	f.block += c.block
	if c.effect == "heal":
		r.hp = mini(r.max_hp, r.hp + c.amount)
	elif c.effect != "" and c.effect != "overprint":
		f[c.effect] = f.get(c.effect, 0) + c.amount
	if not sealed(f) and f.seal[f.matched] == c.suit:
		f.matched += 1
		if sealed(f):
			Chorus.on_break(r)
			if "Mirror" in r.charms:
				f.hp -= 6


static func ready(r: Dictionary) -> bool:
	return not r.fight.used and r.fight[METER[r.hero]] >= NEED[r.hero]


static func rings(f: Dictionary) -> bool:
	return f.foe == Crossing.FERRY and sealed(f)


static func skill(r: Dictionary) -> bool:
	if not ready(r):
		return false
	var f: Dictionary = r.fight
	f.used = true
	match r.hero:
		"veria":
			if f.has("pear"):
				f.pear = Orchard.FIRE
			f.hp -= f.poison * 3
			f.poison = int(f.poison / 2)
		"shiro":
			if f.foe == Crossing.ICE:
				f.cracked = true
			if rings(f):
				# Redirect the blow into the ice. Even a lethal Crash can ring twice.
				f.distance = f.get("distance", 0) + 1
			else:
				f.hp -= f.block * 2
			f.block = int(f.block / 2)
		"homura":
			f.hp -= f.heat * 5
			f.heat = 0
		"akane":
			f.hp -= f.combo * 5
			f.combo = 0
	return true


static func heat_cost(f: Dictionary) -> int:
	return 3 if f.heat >= 10 else 0


static func can_cover(r: Dictionary) -> bool:
	var f: Dictionary = r.fight
	return f.get("foe") == Ink.FOE and not f.get("finished", false) \
		and through(f) > 0 and through(f) + heat_cost(f) < r.hp


static func end_turn(r: Dictionary, cover := false) -> void:
	var f: Dictionary = r.fight
	if cover and not can_cover(r):
		return
	r.hp -= heat_cost(f)
	if r.hp <= 0:
		return
	if f.foe == Ink.FOE:
		Ink.settle(r, through(f), cover)
		if not f.finished:
			next_hand(r)
		return
	var wound := through(f)
	f.hp = Reader.after_turn(f) if f.foe == Reader.FOE else f.hp - f.poison
	f.poison = maxi(0, f.poison - 1)
	if f.hp <= 0:
		return
	var before_hit: int = r.hp
	r.hp -= wound
	if cursed(f):
		if f.move == "hex":
			f.curse = 5
		if f.move == "venom":
			r.hp -= 3
	if r.hp <= 0:
		return
	# The last cart is still on the bridge until the attack has landed.
	if Watch.all_sent(f):
		f.arrived = true
		return
	Crossing.defend(f, r.hp == before_hit)
	if Crossing.complete(f):
		return
	next_hand(r)


static func discard_hand(f: Dictionary) -> void:
	for id in f.hand:
		if id != "":
			f.discard.append(id)
	f.hand.clear()


static func draw_hand(r: Dictionary) -> void:
	var f: Dictionary = r.fight
	for i in 5:
		if f.draw.is_empty():
			f.draw = f.discard
			f.discard = []
			Luck.shuffle(r, f.draw)
		if not f.draw.is_empty():
			f.hand.append(f.draw.pop_back())


# The hour replaces cards inside the same turn. No second skill or flower tick.
static func borrow(r: Dictionary) -> bool:
	if not Birthday.available(r):
		return false
	r.bird = "spent"
	discard_hand(r.fight)
	draw_hand(r)
	r.fight.energy += Birthday.ENERGY
	return true


static func next_hand(r: Dictionary) -> void:
	var f: Dictionary = r.fight
	discard_hand(f)
	var stolen: bool = f.move == "theft" and cursed(f)
	deal(r)
	if stolen:
		f.energy -= 1
