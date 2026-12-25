extends RefCounted
## Only the campaign advances floors and grants rewards. Screens submit choices.
const Book := preload("book.gd")
const Revision := preload("revision.gd")
const Duet := preload("duet.gd")
const Reader := preload("reader.gd")
const Luck := preload("luck.gd")
const Duel := preload("duel.gd")
const Pact := preload("pact.gd")
const Familiar := preload("familiar.gd")
const Crossing := preload("crossing.gd")
const Clockflower := preload("clockflower.gd")
const Forms := preload("forms.gd")
const Rounds := preload("rounds.gd")
const Ink := preload("ink.gd")
const Birthday := preload("birthday.gd")
const Letter := preload("letter.gd")
const Orchard := preload("orchard.gd")
const Snare := preload("snare.gd")
const Chorus := preload("chorus.gd")
const Lamps := preload("lamps.gd")
const Postcards := preload("postcards.gd")
const Watch := preload("watch.gd")
const DOOR := Orchard.DOOR
const REUNION := 10
const LAST := 30


static func begin(hero: String, tier: int, initial_seed: int, returning := false, guest := "") -> Dictionary:
	var set_list: Array = Book.STARTERS[hero]
	var hp: int = Book.HEROES[hero].hp
	var r := {
		"hero": hero, "tier": tier, "floor": 1, "wing": 0, "seed": initial_seed,
		"hp": hp, "max_hp": hp, "gold": 30, "deck": [], "charms": [],
		"fight": {}, "wardens": [], "gifts": [], "screen": "route", "options": []
	}
	for i in [0, 0, 0, 0, 1, 1, 1, 2, 2, 3]:
		r.deck.append(set_list[i])
	Postcards.pack(r, guest)
	if returning:
		r.screen = "invitations"
		r.options = Duet.invitations(r)
	else:
		route(r)
	return r


static func route(r: Dictionary) -> void:
	r.erase("harvest")
	r.screen = "route"
	r.wing = int((r.floor - 1) / 10)
	match int(r.floor) % 10:
		1: r.options = ["duel"]
		3, 7: r.options = ["duel", "market"]
		4, 8: r.options = ["camp", "elite"]
		DOOR: r.options = ["oath", "share"] if Orchard.at_door(r) else ["oath"]
		9: r.options = ["camp"]
		0:
			r.options = ["warden"]
			if Rounds.at_gate(r) and Rounds.complete(r):
				r.options.append("kindle")
		_: r.options = ["duel", "elite"]


static func advance(r: Dictionary) -> void:
	r.floor += 1
	route(r)


static func offer(r: Dictionary, both_suits := false) -> void:
	var pool: Array = Book.NEUTRAL.duplicate()
	pool.append_array(Book.STARTERS[r.hero].slice(2))
	Luck.shuffle(r, pool)
	r.options = pool.slice(0, 3)
	if both_suits:
		# Keep the rolled draft unless all three cards teach the same trick.
		var first: String = Book.card(pool[0]).suit
		for card in pool:
			if Book.card(card).suit != first:
				if card not in r.options:
					r.options[2] = card
				break


static func train(r: Dictionary, index: int) -> void:
	if not Forms.invited(r) or index < 0 or index >= Forms.STYLES.size():
		return
	r.style = Forms.STYLES.keys()[index]
	r.bookmark = Forms.STYLES[r.style].card
	r.deck[r.deck.find(Forms.TWIN)] = r.bookmark
	enter(r, "duel")


static func take_watch(r: Dictionary) -> void:
	if Watch.offered(r):
		r.watch = true
		advance(r)


static func follow_moth(r: Dictionary) -> void:
	# Existing saves at the gate list only the ordinary duel in their options.
	if r.screen != "route" or r.floor != Chorus.FLOOR or not Lamps.available(r):
		return
	Duel.start(r, Chorus.FOE, false)
	r.screen = "battle"


static func enter(r: Dictionary, room: String) -> void:
	if r.screen != "route" or room not in r.options:
		return
	if Rounds.opening(r):
		r.street = []
	if Orchard.opening(r):
		r.pear = "cutting"
	if Orchard.at_door(r):
		Orchard.answer(r, room == "share")
		room = "oath"
	if Rounds.at_gate(r) and Rounds.complete(r):
		r.spark = "nova" if room == "kindle" else "peace"
		room = "warden"
	if room in ["duel", "elite", "warden"]:
		var foes: Array = Book.FAMILIES[r.wing]
		var foe: String = Book.WARDENS[r.wing]
		if Crossing.at_lake(r):
			foe = Crossing.FERRY if room == "elite" else Crossing.ICE
		elif r.floor == Ink.FLOOR and room == "duel":
			foe = Ink.FOE
		elif r.floor == Reader.FLOOR:
			foe = Reader.FOE
		elif room == "elite" and Familiar.waiting(r):
			foe = Familiar.CAPTOR
		elif room != "warden":
			foe = foes[2 + Luck.roll(r, 2)] if room == "elite" else foes[Luck.roll(r, 3)]
			# Bramble is already on the road home. Preserve the seeded draw.
			if foe == Snare.FOE and r.has("hound"):
				foe = "tanuki" if room == "elite" else foes[r.floor % 2]
		if r.floor == Birthday.FLOOR:
			r.bird = "carried"
		Duel.start(r, foe, room == "elite")
		if r.floor == Letter.FLOOR and room == "duel":
			r.fight.stamps = []
		r.screen = "battle"
	else:
		r.screen = room
		if room == "market":
			offer(r)
		if room == "oath":
			var choices := Book.CHARMS.keys()
			for charm in r.charms:
				choices.erase(charm)
			Luck.shuffle(r, choices)
			r.options = choices.slice(0, 2)


static func can_lend(r: Dictionary) -> bool:
	return r.floor == DOOR and r.screen == "oath" and r.has("partner") and r.options.size() == 2


static func lend(r: Dictionary) -> void:
	if not can_lend(r):
		return
	# Only a present companion can be drawn, build a pair or answer a call.
	r.errand = {"hero": r.partner, "charms": r.options}
	r.erase("partner")
	advance(r)


static func bind_charm(r: Dictionary, charm: String) -> void:
	r.charms.append(charm)
	if charm == "Crown":
		r.max_hp += 12
		r.hp += 12


static func chapter(r: Dictionary) -> void:
	r.screen = "won" if r.floor == LAST else "chapter"
	r.options = ["Shelter", "Flame"]


static func resolve(r: Dictionary) -> void:
	if r.screen != "battle":
		return
	var f: Dictionary = r.fight
	if r.hp <= 0:
		r.screen = "lost"
	elif f.foe == Ink.FOE:
		if not f.get("finished", false):
			return
		r.pages_saved = f.saved
		r.gold += f.saved.size() * Ink.GOLD
		offer(r)
		var extra := Ink.prize(f.saved)
		if extra:
			r.options.append(extra)
		r.screen = "reward"
		r.fight = {}
	elif f.hp <= 0 or Pact.complete(f) or Crossing.complete(f) or Letter.delivered(f) or Snare.freed(f) or Chorus.reunited(r):
		if Chorus.reunited(r):
			r.chorus = true
		if Snare.freed(f):
			Snare.rescue(r)
		if f.foe == Reader.FOE:
			r.last_page = Reader.page(f.elite)
		if f.foe in Crossing.ROADS:
			r.crossing = f.foe if Crossing.complete(f) else "alone"
		r.gold += 32 if f.elite else 16
		if "Dew" in r.charms:
			r.hp = mini(r.max_hp, r.hp + 4)
		if f.boss:
			var warden := Watch.warden(f)
			if Watch.active(f):
				r.carts = f.get("offerings", 0)
				r.gold += r.carts * Watch.GOLD
			if Pact.complete(f):
				if not r.has("friends"):
					r.friends = []
				r.friends.append(warden)
			r.wardens.append(warden)
			r.hp = r.max_hp
			if r.floor == REUNION and r.has("errand"):
				r.screen = "reunion"
				r.options = ["unpack"]
			else:
				chapter(r)
		else:
			Clockflower.keep(r)
			if Letter.delivered(f):
				Letter.receive(r)
			var rescue: bool = f.foe == Familiar.CAPTOR
			offer(r, rescue)
			if f.has("pear"):
				r.options.append(f.pear)
			if f.elite:
				for i in r.options.size():
					r.options[i] += "+"
			else:
				Revision.offer(r)
			r.screen = "rescue" if rescue else "reward"
		r.fight = {}


static func choose(r: Dictionary, index: int) -> void:
	if index < 0 or index >= r.options.size():
		return
	var item: String = r.options[index]
	match r.screen:
		"invitations":
			if item != "solo":
				if r.gold < Duet.FARE:
					return
				r.gold -= Duet.FARE
				r.partner = item
			route(r)
			return
		"route":
			enter(r, item)
			return
		"reward", "rescue", "market":
			if r.screen == "rescue":
				Familiar.recruit(r, item)
			if r.screen == "market":
				if r.gold < 30:
					return
				r.gold -= 30
			if r.screen == "reward" and Revision.is_rewrite(item):
				if not Revision.replace(r, item):
					return
			else:
				r.deck.append(item)
				if Orchard.is_pear(item):
					r.pear = "picked"
					r.bookmark = item
		"chapter":
			r.erase("stitch_at")
			r.gifts.append(item)
		"oath":
			bind_charm(r, item)
		"reunion":
			r.partner = r.errand.hero
			for charm in r.errand.charms:
				bind_charm(r, charm)
			r.erase("errand")
			r.visited_home = true
			chapter(r)
			return
		_:
			return
	advance(r)


static func edit(r: Dictionary, index: int) -> void:
	if index < 0 or index >= r.deck.size():
		return
	if r.screen == "camp" and not r.deck[index].ends_with("+"):
		r.deck[index] += "+"
	elif r.screen == "market" and r.gold >= 25 and r.deck.size() > Book.MIN_DECK:
		r.deck.remove_at(index)
		r.gold -= 25
	else:
		return
	advance(r)


static func leave(r: Dictionary) -> void:
	if r.screen == "camp":
		r.hp = mini(r.max_hp, r.hp + 24)
	elif r.screen not in ["market", "reward", "rescue"]:
		return
	advance(r)
