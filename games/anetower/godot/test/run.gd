extends SceneTree
const Climb := preload("../climb.gd")
const Ledger := preload("../ledger.gd")
const Duel := preload("../duel.gd")
const Luck := preload("../luck.gd")
const Book := preload("../book.gd")
const Duet := preload("../duet.gd")
const Pact := preload("../pact.gd")
const Flower := preload("../clockflower.gd")
const Pocket := preload("../pocket.gd")
const Ink := preload("../ink.gd")
const Birthday := preload("../birthday.gd")
const Reader := preload("../reader.gd")
const Rounds := preload("../rounds.gd")
const Lamps := preload("../lamps.gd")
const Letter := preload("../letter.gd")
const Orchard := preload("../orchard.gd")
const Snare := preload("../snare.gd")
const Postcards := preload("../postcards.gd")
const Watch := preload("../watch.gd")
var failed := false


func check(condition: bool, reason: String) -> void:
	if not condition:
		failed = true
		push_error(reason)


func peaceful_climb() -> void:
	var r := Climb.begin("akane", 1, 7919)
	for floor_number in [10, 20, 30]:
		r.floor = floor_number
		Climb.route(r)
		Climb.enter(r, "warden")
		var foe: String = r.fight.foe
		for turn in Pact.goal(foe):
			var f: Dictionary = r.fight
			check(not Pact.give(r), "Free offering")
			# Isolate the exchange from draw order. Three cards allow either seal.
			f.hand = ["parry", "slash", "dash"]
			var ward_first: bool = f.seal[0] == "Ward"
			Duel.play(r, 0 if ward_first else 1)
			Duel.play(r, 1 if ward_first else 0)
			Duel.play(r, 2)
			check(Pact.give(r), "Valid offering refused")
			match foe:
				"kitsune": check(f.block == 1, "Unpaid road light")
				"archivist": check(f.energy == 0, "Unpaid hour")
				"empress": check(f.combo == 0 and not Duel.skill(r), "Skill reused")
			r = bytes_to_var(var_to_bytes(r))
			check(Pact.given(r.fight) and not Pact.give(r), "Offered twice after reload")
			check(r.fight.hp > 0, "Peace test defeated a warden by damage")
			Climb.resolve(r)
			if r.screen == "battle":
				Duel.end_turn(r)
				Climb.resolve(r)
		check(r.screen == ("won" if floor_number == 30 else "chapter"), "Peace did not resolve")
		if r.screen == "chapter":
			Climb.choose(r, 0)
	check(r.get("friends", []) == Book.WARDENS, "Lost companions")
	var ledger := Ledger.new()
	ledger.record.run = r
	ledger.finish()
	ledger.finish()
	check(ledger.record.wins == 1 and ledger.unlocked() == 2, "Peaceful clear counted incorrectly")
	check(ledger.album() == ["akane", "kitsune", "archivist", "empress"], "Wrong breakfast guests")


func first_morning() -> void:
	var ledger := Ledger.new()
	ledger.record.legacy = 1
	ledger.select_guest("hound")
	check(ledger.selected_guest().is_empty() and ledger.album().is_empty(), "Inferred a rescue from a Classic clear")
	var r := Climb.begin("veria", 1, 7919)
	r.partner = "homura"
	r.chorus = true
	r.cat_suit = "Strike"
	r.hound = {"card": "thorn+"}
	r.wardens = Book.WARDENS.duplicate()
	r.floor = Climb.LAST
	r.screen = "lost"
	ledger.record.run = r
	ledger.finish()
	check(ledger.album().is_empty(), "Guests arrived after a loss")
	r.screen = "won"
	ledger.record.run = r
	ledger.finish()
	ledger.finish()
	check(ledger.album() == ["veria", "homura", "cat", "hound", "moth"], "Missing or repeated postcards")
	ledger.select_guest("moth")
	ledger.record = bytes_to_var(var_to_bytes(ledger.record))
	check(ledger.selected_guest() == "moth" and ledger.clears() == 2, "Lost the postcard or repeated the win")
	r = Climb.begin("akane", 2, 7919, true, ledger.selected_guest())
	ledger.record.run = r
	ledger.select_guest("")
	check(ledger.selected_guest() == "" and r.deck.count("refrain") == 1, "A menu choice edited the live deck")
	Climb.choose(r, 2)
	Climb.train(r, 0)
	check(r.fight.hand.slice(0, 2) == ["quill", "refrain"] and not r.has("postcard"), "Postcard displaced Akane’s style")
	for id in Postcards.GUESTS:
		var card: String = Postcards.GUESTS[id].card
		var run := Climb.begin("shiro", 1, 7919, true, id)
		check(run.deck.size() == 10 and run.deck.count(card) == 1, "Postcard inflated the deck")
		Climb.choose(run, 2)
		Climb.choose(run, 0)
		check(run.fight.hand[0] == card and Duel.play(run, 0), "Unplayable postcard " + id)


func rescue_index() -> void:
	var r := Climb.begin("akane", 1, 7919)
	r.floor = 2
	Climb.route(r)
	Climb.enter(r, "elite")
	check(r.fight.foe == "mimic" and r.fight.elite, "Rescue fork")
	var unsealed := r.duplicate(true)
	Duel.end_turn(unsealed)
	check(unsealed.fight.energy == 2, "Book Eater did not steal energy")
	Duel.end_turn(unsealed)
	check(unsealed.fight.energy == 3, "Stolen energy never recovered")
	r.fight.hand = ["slash", "parry"]
	Duel.play(r, 0)
	check(not r.fight.assisted, "Index jumped before the last seal")
	var before: int = r.fight.hp
	Duel.play(r, 1)
	check(r.fight.assisted and r.fight.hp == before - 9, "Page theft counter missed")
	Duel.end_turn(r)
	check(r.fight.energy == 3, "Page theft ignored a broken seal")
	r.fight.hp = 0
	Climb.resolve(r)
	check(r.screen == "rescue" and r.gold == 62, "Missing rescue reward")
	var choices := {}
	for i in r.options.size():
		choices[Book.card(r.options[i]).suit] = i
	check(choices.size() == 2, "Rescue needs both trick choices")
	for suit in choices:
		var copy := r.duplicate(true)
		var chosen: String = copy.options[choices[suit]]
		Climb.choose(copy, choices[suit])
		copy = bytes_to_var(var_to_bytes(copy))
		Climb.enter(copy, "duel")
		check(copy.fight.hand[0] == chosen and not copy.has("bookmark"), "Index failed to fetch")
		copy.fight.hand = ["slash", "parry+", "slash+", "parry+", "slash+"]
		var ward: bool = suit == "Ward"
		var first := 1 if ward else 2
		Duel.play(copy, 0)
		check(not copy.fight.assisted, "Starter card triggered Index")
		var hp: int = copy.fight.hp
		Duel.play(copy, first)
		check(copy.fight.hp == hp - (9 if ward else 10), "Pounce damage")
		check(copy.fight.block == (10 if ward else 6), "Cloak block")
		copy = bytes_to_var(var_to_bytes(copy))
		Duel.play(copy, first + 2)
		check(copy.fight.hp == hp - (9 if ward else 20), "Repeated Pounce after reload")
		check(copy.fight.block == (20 if ward else 6), "Repeated Cloak after reload")
		Duel.end_turn(copy)
		check(not copy.fight.assisted, "Index did not wake up")
	Climb.leave(r)
	check(r.floor == 3 and not r.has("cat_suit"), "Letting Index go")


func last_crossing() -> void:
	for road in [0, 1]:
		var r := Climb.begin("shiro", 1, 7919)
		r.floor = 6
		Climb.route(r)
		Climb.choose(r, road)
		var missed := r.duplicate(true)
		missed.fight.block = 40
		Duel.skill(missed)
		Climb.resolve(missed)
		check(missed.screen == "reward" and missed.crossing == "alone", "Damage bypassed the promise")
		for turn in 2:
			var f: Dictionary = r.fight
			if road == 0:
				f.block = Duel.incoming(f)
				Duel.end_turn(r)
			else:
				f.hand = ["shard", "berg"]
				Duel.play(r, turn)
				Duel.play(r, 1 - turn)
				var hp: int = f.hp
				check(Duel.skill(r) and not Duel.skill(r), "Bell must ring once per turn")
				check(f.hp == hp and f.block == 9, "Bell spent the wrong resource")
			Climb.resolve(r)
			if turn == 0:
				r = bytes_to_var(var_to_bytes(r))
				check(r.fight.distance == 1, "Lost crossing progress")
				if road == 1:
					Duel.end_turn(r)
		check(r.screen == "reward" and r.wardens.is_empty(), "Crossing must be a normal reward")
		check(r.gold == (46 if road == 0 else 62), "Wrong road reward")
		r.floor = 10
		Climb.route(r)
		Climb.choose(r, 0)
		check(Duel.sealed(r.fight) == (road == 1), "Unexpected help with Tamamo’s seal")
		check(r.fight.get("offerings", 0) == (1 - road), "Unexpected help with Tamamo’s lanterns")
		Duel.end_turn(r)
		check(not Duel.sealed(r.fight), "Ferryman stayed for a second turn")


func clockflower() -> void:
	var r := Climb.begin("veria", 1, 7919)
	r.floor = 11
	Climb.route(r)
	Climb.enter(r, "duel")
	var f: Dictionary = r.fight
	var index: int = f.hand.find("thorn")
	check(Flower.plant(r, index) and f.energy == 2, "Planting cost")
	check(not Duel.play(r, index) and not Flower.plant(r, 0), "Seed reused")
	check(not Duel.harvest(r) and f.discard.is_empty(), "Seed played immediately")
	Duel.end_turn(r)
	r = bytes_to_var(var_to_bytes(r))
	var early := r.duplicate(true)
	check(Duel.harvest(early) and early.fight.matched == 1, "Free Strike missed the seal")
	check(early.fight.energy == 3 and not Duel.harvest(early), "Harvest cost or repeated harvest")
	early.fight.hp = 0
	Climb.resolve(early)
	check(not early.has("garden") and not early.has("harvest"), "Early harvest upgraded")
	Duel.end_turn(r)
	r.cat_suit = "Strike"
	check(Duel.harvest(r) and r.fight.assisted and r.fight.discard.has("thorn+"), "Ripe Strike missed Index")
	r = bytes_to_var(var_to_bytes(r))
	check(not Duel.harvest(r) and not Flower.can_plant(r), "Flower reset on reload")
	var loss := r.duplicate(true)
	loss.hp = 0
	Climb.resolve(loss)
	check(loss.screen == "lost" and "thorn+" not in loss.deck, "Loss granted a flower")
	r.fight.hp = 0
	Climb.resolve(r)
	check(r.deck.count("thorn+") == 1 and r.deck.size() == 10 and r.garden.suit == "Strike", "Wrong harvest")
	Climb.leave(r)
	check(not r.has("harvest"), "Draft repeated harvest")
	r.erase("cat_suit")
	Climb.enter(r, "elite")
	check(not Flower.can_plant(r), "Flower covered the rescue")


func lost_names() -> void:
	var r := Climb.begin("akane", 1, 7919)
	Climb.follow_moth(r)
	check(r.screen == "route", "Moth outside the Vault")
	r.floor = 21
	r.gifts = ["Shelter", "Flame"]
	Climb.route(r)
	var usual := r.duplicate(true)
	Climb.choose(usual, 0)
	check(usual.fight.foe in Book.FAMILIES[2] and Lamps.remaining(usual) == 2, "Lost the ordinary road")
	Climb.follow_moth(r)
	r.fight.hand = ["slash", "parry"]
	Duel.play(r, 0)
	Duel.play(r, 1)
	var early := r.duplicate(true)
	Lamps.light(early, 0)
	early.fight.hp = 0
	Climb.resolve(early)
	check(early.screen == "reward" and not early.has("chorus"), "One seal earned the chorus")
	Duel.end_turn(r)
	r = bytes_to_var(var_to_bytes(r))
	r.fight.hand = ["parry", "slash"]
	Duel.play(r, 0)
	Duel.play(r, 1)
	Climb.resolve(r)
	check(r.screen == "battle" and r.fight.names == 2, "Won without a signal or lost the first name")
	check(Lamps.light(r, 1), "Could not light the way after the last seal")
	Climb.resolve(r)
	check(r.screen == "reward" and r.get("chorus", false) and "flyleaf" in r.options, "Missing rescue or rewrite")
	Climb.leave(r)
	Climb.enter(r, "duel")
	check(Lamps.remaining(r) == 1 and r.fight.energy == 3, "Lantern or energy carried over")
	for turn in 2:
		r.fight.hand = ["slash", "parry"]
		Duel.play(r, turn)
		Duel.play(r, 1 - turn)
		check(r.fight.energy == 2 - turn, "Chorus must sing once per fight")
		r = bytes_to_var(var_to_bytes(r))
		Duel.end_turn(r)


func road_of_lights() -> void:
	var r := Climb.begin("homura", 1, 7919)
	r.gifts = ["Shelter", "Flame"]
	Climb.enter(r, "duel")
	check(not Lamps.light(r, 0), "Lantern before the Vault")
	r.floor = 26
	Climb.route(r)
	Climb.enter(r, "duel")
	r.fight.move = "hex"
	check(Lamps.light(r, 0) and not Duel.sealed(r.fight), "Shelter should not complete a seal")
	r = bytes_to_var(var_to_bytes(r))
	check(not Lamps.light(r, 1) and Duel.incoming(r.fight) == 0, "Reload lost the protected turn")
	var clean := r.duplicate(true)
	Duel.deal(clean)
	Duel.end_turn(r)
	check(r.hp == r.max_hp and not Duel.sheltered(r.fight), "Shelter damage or duration")
	check(r.fight.attack == clean.fight.attack, "Shelter leaked the hex into the next attack")
	check(not Lamps.light(r, 0), "Light returned next turn")
	r.fight.hp = 0
	Climb.resolve(r)
	Climb.leave(r)
	Climb.enter(r, "duel")
	check(not Lamps.light(r, 0) and r.fight.block == Book.SHELTER_BLOCK, "Lost gift or repeated signal")
	r.fight.heat = Duel.NEED.homura
	check(not Lamps.light(r, 1) and Duel.skill(r), "Wasted a flame on a ready skill")
	check(Lamps.light(r, 1) and Duel.skill(r) and Lamps.remaining(r) == 0, "Flame failed to rekindle Nova")
	check(r.gifts == ["Shelter", "Flame"], "Burned the passive gifts")
	r = bytes_to_var(var_to_bytes(r))
	check(Lamps.last_answer(r) == Lamps.source(r, 1), "Lost the last reply after reload")

	# Equal gifts still belong to separate chapters. No second offering this turn.
	for hero in Book.HEROES:
		r = Climb.begin(hero, 1, 7919)
		r.gifts = ["Flame", "Flame"]
		r.floor = 30
		Climb.route(r)
		Climb.enter(r, "warden")
		check(Lamps.light(r, 1) and Pact.give(r), "Could not offer a lit skill")
		Duel.end_turn(r)
		check(not Lamps.light(r, 1) and Lamps.light(r, 0), "Duplicate gifts shared a charge")
		check(Lamps.last_answer(bytes_to_var(var_to_bytes(r))) == Lamps.source(r, 0), "Reversed signals lost their order")
		check(Pact.give(r) and not Pact.give(r) and r.fight.offerings == 2, "Lamp bypassed the pact")


func sisters() -> void:
	var r := Climb.begin("akane", 1, 7919)
	Climb.train(r, 0)
	check(r.fight.hand[0] == "quill" and "twin" not in r.deck and r.deck.size() == 10, "Swallow trade")
	Climb.train(r, 1)
	check(r.style == "Swallow" and not r.has("bookmark"), "Second lesson")
	Duel.play(r, 0)
	r = bytes_to_var(var_to_bytes(r))
	check(r.fight.combo == 2 and r.fight.form_hit, "Opening lost on reload")
	r.fight.hand = ["dash"]
	Duel.play(r, 0)
	check(r.fight.combo == 3 and Duel.skill(r), "Repeated opener")
	Duel.end_turn(r)
	r.fight.hand = ["slash", "feather"]
	Duel.play(r, 0)
	Duel.play(r, 1)
	check(r.fight.combo == 1 and not r.fight.form_hit, "Late Swallow")
	Duel.end_turn(r)
	r.fight.hand = ["dash+"]
	Duel.play(r, 0)
	check(r.fight.combo == 2, "Quickdraw should give two total")

	r = Climb.begin("akane", 1, 7919)
	Climb.train(r, 1)
	var f: Dictionary = r.fight
	check(f.hand[0] == "wall", "Willow opener")
	f.hand = ["wall", "slash", "sip+"]
	r.hp -= 4
	Duel.play(r, 0)
	Duel.play(r, 1)
	check(f.combo == 1 and not f.has("form_hit"), "Early Willow")
	r.wing = 1
	f.flower = {"card": "parry", "turn": 0}
	check(Duel.harvest(r) and f.energy == 1 and f.combo == 2, "Free harvest spent last energy")
	Duel.play(r, 2)
	check(f.form_hit and f.combo == 4 and r.hp == r.max_hp - 1, "Willow lost Spring ink heal")


func rescue_pages() -> void:
	var r := Climb.begin("akane", 1, 7919)
	r.floor = Ink.FLOOR
	Climb.route(r)
	var shop := r.duplicate(true)
	Climb.choose(shop, 1)
	check(shop.screen == "market", "Lost the bookbinder")
	Climb.choose(r, 0)
	var f: Dictionary = r.fight
	check(f.foe == Ink.FOE, "Missing Wraith")
	f.pages = ["Nyx", "Lumi"]
	f.hand = ["parry", "slash"]
	var initial := Duel.through(f)
	Duel.play(r, 0)
	check(Duel.through(f) == initial + Ink.FEED - 7, "Ward fed the wrong page")
	f.poison = 2
	f.hp = 0
	Climb.resolve(r)
	check(r.screen == "battle", "Cleaning the ink skipped a page")
	Duel.end_turn(r)
	check(f.saved == ["Nyx"] and f.poison == 1 and Ink.target(f) == "Lumi", "Poison or rescue lost")

	f.hand = ["slash"]
	var left := Duel.through(f)
	Duel.play(r, 0)
	check(Duel.through(f) == left + Ink.FEED - 7, "Strike fed the wrong page")
	var copy: Dictionary = bytes_to_var(var_to_bytes(r))
	Duel.end_turn(copy)
	Climb.resolve(copy)
	check(copy.pages_saved == ["Nyx"] and copy.options.back() == "nightfall", "Single ending after reload")
	check(copy.hp == r.hp and copy.gold == r.gold + Ink.GOLD, "Erasure hit the heroine")
	var cost := Duel.through(f)
	r.hp = cost
	Duel.end_turn(r, true)
	check(not f.finished and r.hp == cost, "Lethal cover allowed")
	r.hp += 1
	Duel.end_turn(r, true)
	Climb.resolve(r)
	Climb.resolve(r)
	check(r.hp == 1 and r.gold == 30 + 2 * Ink.GOLD, "Cover charged incorrectly")
	check(r.options.size() == 4 and r.options.back() == Ink.BOTH and r.wardens.is_empty(), "Twin prize")
	Climb.choose(r, 3)
	check(r.deck.back() == Ink.BOTH and r.floor == 8, "Fourth draft pick")
	check(Ink.prize([]).is_empty() and Ink.prize(["Lumi"]) == "sunrise", "Other endings")


func hidden_pocket() -> void:
	var r := Climb.begin("akane", 1, 7919)
	r.floor = 10
	Climb.route(r)
	Climb.enter(r, "warden")
	r.fight.hp = 0
	Climb.resolve(r)
	r.deck[4] = "parry+"
	r.gold = Pocket.PRICE - 1
	check(not Pocket.sew(r, 4), "Pocket bought on credit")
	r.gold += 1
	var before := r.duplicate(true)
	check(Pocket.sew(r, 4) and r.gold == 0 and "parry+" not in r.deck, "First pocket")
	r = bytes_to_var(var_to_bytes(r))
	Pocket.undo(r)
	check(r == before, "Refund lost the card order or gold")
	Pocket.sew(r, 4)
	r.gold = Pocket.PRICE
	check(not Pocket.sew(r, 0), "Two seams at one chapter")
	Climb.choose(r, 0)
	Pocket.undo(r)
	check(r.pockets == ["parry+"] and r.floor == 11 and r.gifts == ["Shelter"], "Gift or seam lost")
	r.cat_suit = "Ward"
	Climb.choose(r, 0)
	var f: Dictionary = r.fight
	var hand: Array = f.hand.duplicate()
	f.energy = 0
	check(not Duel.play(r, 0, true) and Pocket.ready(r), "Unaffordable play spent the pocket")
	f.energy = 1
	check(Duel.play(r, 0, true) and f.energy == 0 and f.hand == hand, "Reserve moved or mispriced")
	check(f.matched == 1 and f.assisted and f.block == Book.SHELTER_BLOCK + 10, "Reserve lost seal, Index or upgrade")
	check(f.discard.is_empty() and "parry+" not in f.draw, "Reserve entered a pile")
	Duel.end_turn(r)
	r = bytes_to_var(var_to_bytes(r))
	check(not Duel.play(r, 0, true), "Pocket reopened on deal or reload")
	r.fight = {}
	r.floor = 20
	Climb.route(r)
	Climb.enter(r, "warden")
	check(Pocket.ready(r), "New fight did not restore the pocket")
	r.fight.hp = 0
	Climb.resolve(r)
	check(Pocket.sew(r, r.deck.find("dash")), "Second pocket")
	Climb.choose(r, 1)
	Climb.choose(r, 0)
	check(Duel.play(r, 1, true) and not Duel.play(r, 0, true), "Pocket uses must be shared")


func birthday() -> void:
	var r := Climb.begin("homura", 1, 7919)
	r.floor = Birthday.FLOOR
	Climb.route(r)
	Climb.choose(r, 0)
	var kept: Dictionary = bytes_to_var(var_to_bytes(r))
	check(Birthday.available(kept), "Lost the bird on reload")
	var f: Dictionary = r.fight
	check(Flower.plant(r, 0) and Duel.play(r, 2) and Duel.play(r, 1), "Set up the birthday hand")
	var block: int = f.block
	var energy: int = f.energy
	f.used = true
	check(Duel.borrow(r) and f.energy == energy + Birthday.ENERGY, "Borrow the hour")
	check(f.turn == 1 and f.used and f.block == block and Duel.sealed(f), "Borrow reset the turn")
	check(Flower.ripe_card(f) == "" and f.hand.size() == 5, "Borrow aged the flower")
	var cards: Array = f.draw + f.hand + f.discard + [f.flower.card]
	cards.sort()
	var deck: Array = r.deck.duplicate()
	deck.sort()
	check(cards == deck, "Redraw changed deck contents")
	r = bytes_to_var(var_to_bytes(r))
	check(not Duel.borrow(r), "Spent the hour twice after reload")
	for run: Dictionary in [r, kept]:
		run.floor = Birthday.GATE
		Climb.route(run)
		var lit := 1 if Birthday.kept(run) else 0
		check(Pact.requirement(run, "archivist").ends_with("%d turns" % (3 - lit)), "Promised wrong number of turns")
		Climb.choose(run, 0)
		check(run.fight.get("offerings", 0) == lit and not Duel.borrow(run), "Wrong lanterns at the gate")
		for turn in 3 - lit:
			run.fight.matched = run.fight.seal.size()
			check(Pact.give(run), "Gift consumed the first turn")
			Climb.resolve(run)
			if run.screen == "battle":
				Duel.end_turn(run)
		check(run.screen == "chapter" and run.friends == ["archivist"], "Birthday blocked peace")


func last_reader() -> void:
	for elite in [false, true]:
		var r := Climb.begin("veria", 2, 7919)
		r.floor = Reader.FLOOR
		Climb.route(r)
		Climb.enter(r, "elite" if elite else "duel")
		var f: Dictionary = r.fight
		check(f.foe == Reader.FOE and f.seal.size() == (3 if elite else 2), "Reader route or seal")
		f.hand = ["thorn", "rose", "sting"]
		Duel.play(r, 0)
		check(Duel.incoming(f) == f.attack + Reader.CUT, "Missing reflected strike")
		Duel.play(r, 1)
		var hp := Reader.after_turn(f)
		check(hp == f.max_hp - f.poison and Reader.swing(f) == -Reader.MEND, "Last ward heals before poison")
		var hit := Duel.through(f)
		r = bytes_to_var(var_to_bytes(r))
		Duel.end_turn(r)
		check(r.hp == r.max_hp - hit and r.fight.hp == hp and Reader.swing(r.fight) == 0, "Reader exchange changed on reload")
		r.fight.hp = 10
		r.fight.hand = ["sting"]
		Duel.play(r, 0)
		hp = r.hp
		check(Duel.incoming(r.fight) == 0, "Lethal reflection still threatens damage")
		Duel.end_turn(r)
		Climb.resolve(r)
		check(r.hp == hp and r.screen == "reward" and r.options[0].ends_with("+") == elite, "Reader draft")
		r = bytes_to_var(var_to_bytes(r))
		r.floor = Climb.LAST
		r.charms = ["Blade", "Mantle"]
		Climb.route(r)
		Climb.enter(r, "warden")
		var card := "thorn+" if elite else "rose+"
		r.pockets = [card]
		check(not Duel.card_stats(r, "rose" if elite else "thorn").echo, "Echo on wrong suit")
		Duel.play(r, 0, true)
		f = r.fight
		check((f.max_hp - f.hp if elite else f.block) == 20, "Copy base value once, then add charm")
		check(f.poison == (1 if elite else 2), "Echo duplicated poison")
		r = bytes_to_var(var_to_bytes(r))
		check(not Duel.card_stats(r, card).echo, "Echo repeated after reload")
		Duel.end_turn(r)
		check(Duel.card_stats(r, card).echo, "Echo missing next turn")


func invitations() -> void:
	var book := Ledger.new()
	var solo := Climb.begin("akane", 1, 7919, book.clears() > 0)
	check(solo.screen == "route", "Fresh climb should open at the dojo")
	book.record.legacy = 1
	var r := Climb.begin("akane", 1, 7919, book.clears() > 0)
	check(r.screen == "invitations" and "akane" not in r.options and r.options[0] != r.options[1], "Guest list")
	var alone: Dictionary = bytes_to_var(var_to_bytes(r))
	Climb.choose(alone, 2)
	check(alone == solo, "Declining the letters changed the solo climb")
	Climb.choose(r, 1)
	Climb.train(r, 0)
	check(r.gold == solo.gold - Duet.FARE and r.fight.hand.has("quill"), "Partner blocked Swallow")
	for id in Duet.PARTNERS:
		r = Climb.begin("veria" if id != "veria" else "homura", 2, 7919, true)
		r.options[0] = id
		Climb.choose(r, 0)
		check(r.floor == 1 and r.gold == 0 and r.partner == id, "Partner fare")
		Climb.choose(r, 0)
		var f: Dictionary = r.fight
		var pair: Array = Duet.PARTNERS[id].pair
		var first := "quill" if pair[0] == "Strike" else "feather"
		var second := "quill" if pair[1] == "Strike" else "feather"
		f.hand = [first]
		Duel.play(r, 0)
		Duel.end_turn(r)
		check(not f.has("link") and not Duet.call_partner(r), "Partial pair persisted")
		f.hand = [first]
		r.pockets = [second]
		Duel.play(r, 0)
		Duel.play(r, 0, true)
		Duel.end_turn(r)
		r = bytes_to_var(var_to_bytes(r))
		f = r.fight
		var hp: int = f.hp
		r.hp -= 3
		var life: int = r.hp
		check(Duet.call_partner(r), "Saved call lost for " + id)
		match id:
			"akane": check(f.hp == hp - 12, "Akane damage")
			"shiro": check(f.block == 12, "Shiro block")
			"homura": check(f.energy == 4 and f.hp == hp - 4, "Homura energy")
			"veria": check(f.poison == 4 and r.hp == life + 2, "Veria rose")
		f.hand = [first, second]
		Duel.play(r, 0)
		Duel.play(r, 1)
		check(not Duet.call_partner(bytes_to_var(var_to_bytes(r))), "Call recharged in same battle")


func the_door_home() -> void:
	var r := Climb.begin("veria", 2, 7919, true)
	Climb.choose(r, 0)
	r.floor = Climb.DOOR
	Climb.route(r)
	Climb.enter(r, "oath")
	r.options = ["Crown", "Flint"]
	var hp: int = r.max_hp
	var partner: String = r.partner
	var stay := r.duplicate(true)
	Climb.choose(stay, 0)
	check(stay.charms == ["Crown"] and stay.hp == hp + 12 and stay.partner == partner, "Staying together")
	var solo := r.duplicate(true)
	solo.erase("partner")
	Climb.lend(solo)
	check(solo.screen == "oath", "Solo visitor lost a keepsake")
	Climb.lend(r)
	Climb.lend(r)
	r = bytes_to_var(var_to_bytes(r))
	check(r.floor == 6 and r.charms.is_empty() and not r.has("partner"), "Early return")
	Climb.enter(r, "duel")
	check(r.fight.energy == 3 and r.max_hp == hp, "Lent charms active")
	for suit in Duet.PARTNERS[partner].pair:
		Duet.match_card(r, suit)
	check(not Duet.call_partner(r), "Called absent heroine")
	r.fight.hp = 0
	Climb.resolve(r)
	check(r.screen == "reward" and r.has("errand"), "Ordinary win caused reunion")
	Climb.leave(r)
	r.floor = Climb.REUNION
	Climb.route(r)
	Climb.enter(r, "warden")
	var loss := r.duplicate(true)
	loss.hp = 0
	Climb.resolve(loss)
	check(loss.screen == "lost" and loss.charms.is_empty(), "Defeat claimed the parcel")
	for peace in [false, true]:
		var gate := r.duplicate(true)
		if peace:
			gate.fight.offerings = Pact.goal(gate.fight.foe)
		else:
			gate.fight.hp = 0
		Climb.resolve(gate)
		gate = bytes_to_var(var_to_bytes(gate))
		check(gate.screen == "reunion" and gate.charms.is_empty(), "Reunion checkpoint")
		Climb.choose(gate, 0)
		check(gate.screen == "chapter" and gate.partner == partner and not gate.has("errand"), "Lost chapter")
		check(gate.charms == ["Crown", "Flint"] and gate.hp == hp + 12, "Lost keepsake")
		gate = bytes_to_var(var_to_bytes(gate))
		Climb.choose(gate, 0)
		Climb.enter(gate, "duel")
		check(gate.floor == 11 and gate.gifts == ["Shelter"] and gate.fight.energy == 4, "Chapter gift")
		for suit in Duet.PARTNERS[partner].pair:
			Duet.match_card(gate, suit)
		check(Duet.call_partner(gate) and gate.max_hp == hp + 12, "Companion or Crown after reunion")


func last_street() -> void:
	var r := Climb.begin("homura", 1, 7919)
	Climb.enter(r, "duel")
	var old := r.duplicate(true)
	old.erase("street")
	old.fight.heat = 6
	check(not Rounds.light(old) and Duel.skill(old), "Changed a saved Homura duel")
	r.fight.hand = ["wick", "spark", "spark"]
	Duel.play(r, 0)
	check(not Rounds.light(r) and r.fight.heat == 2, "Unpaid light")
	Duel.play(r, 1)
	Duel.play(r, 2)
	check(Duel.ready(r) and Rounds.light(r), "Cannot redirect Nova")
	check(not Duel.ready(r) and r.fight.heat == 3 and r.fight.block == 5, "Lamp exchange")
	Duel.end_turn(r)
	r = bytes_to_var(var_to_bytes(r))
	check(not Rounds.light(r) and r.street == [1], "Relit a lamp after loading")
	var partial := r.duplicate(true)
	partial.floor = Rounds.GATE
	Climb.route(partial)
	Climb.enter(partial, "kindle")
	check(partial.screen == "route" and partial.options == ["warden"], "Unearned spark")
	for floor_number in [2, 6]:
		r.floor = floor_number
		Climb.route(r)
		Climb.enter(r, "duel")
		r.fight.heat = Rounds.COST
		check(Rounds.light(r), "Lost street progress")
	r.floor = 8
	Climb.route(r)
	Climb.enter(r, "elite")
	r.fight.heat = 6
	check(not Rounds.light(r) and r.fight.heat == 6, "Fourth lamp")
	r.floor = Rounds.GATE
	Climb.route(r)
	for i in 2:
		var gate: Dictionary = bytes_to_var(var_to_bytes(r))
		Climb.choose(gate, i)
		var f: Dictionary = gate.fight
		check(f.foe == "kitsune" and f.get("offerings", 0) == 1 - i, "Nao's peace lantern")
		check(f.heat == i * Rounds.COST and not Rounds.light(gate), "Nao's heat")
		f.hp = 0
		Climb.resolve(gate)
		Climb.choose(gate, 0)
		Climb.enter(gate, "duel")
		check(gate.fight.heat == 0 and not Rounds.on_duty(gate), "Unexpected spark on 11F")
		check(Lamps.source(gate, 0).sign.begins_with("Nao"), "Lost the schoolhouse reply")


func rewrites() -> void:
	var r := Climb.begin("homura", 1, 7919)
	r.floor = 11
	Climb.route(r)
	Climb.enter(r, "duel")
	r.fight.hp = 0
	Climb.resolve(r)
	check(r.options.slice(3) == ["flyleaf", "overprint"], "Missing chapter rewrites")
	var copy := r.duplicate(true)
	Climb.choose(copy, 0)
	check(copy.deck.size() == 11 and not copy.has("bookmark"), "Normal draft was replaced")
	Climb.choose(r, 3)
	check(r.deck.size() == 10 and r.deck.count("fan") == 2, "Flyleaf did not replace a fan")
	r = bytes_to_var(var_to_bytes(r))
	Climb.enter(r, "duel")
	check(r.fight.hand[0] == "flyleaf" and not r.has("bookmark"), "Lost rewritten opener")
	r.fight.hand = ["flyleaf", "wick", "blaze", "overprint", "spark"]
	Duel.play(r, 0)
	Duel.play(r, 1)
	r = bytes_to_var(var_to_bytes(r))
	var f: Dictionary = r.fight
	f.flower = {"card": "spark", "turn": f.turn - 1}
	check(Duel.harvest(r) and Duel.card_stats(r, "blaze").cost == 0, "Free card spent Flyleaf")
	check(Duel.play(r, 2) and f.energy == 2 and Duel.card_stats(r, "spark").cost == 1, "Flyleaf price")
	var hp: int = f.hp
	check(Duel.card_stats(r, "overprint").damage == 25, "Free plays did not stack")
	check(Duel.play(r, 3) and hp - f.hp == 25, "Overprint preview and hit disagree")
	Duel.end_turn(r)
	check(Duel.card_stats(r, "overprint").damage == 7, "Free cards leaked to next turn")

	copy.floor = 21
	copy.deck = ["spark+", "wick", "wick", "blaze", "lance"]
	copy.pockets = ["fan"]
	Climb.route(copy)
	Climb.enter(copy, "duel")
	copy.fight.hp = 0
	Climb.resolve(copy)
	check(copy.options.slice(3) == ["overprint+"], "Offered a pocket or dropped an upgrade")
	Climb.choose(copy, 3)
	check(copy.deck[0] == "overprint+" and copy.pockets == ["fan"], "Rewrite lost upgrade or pocket")


func last_post() -> void:
	var r := Climb.begin("homura", 1, 7919)
	r.floor = Letter.FLOOR
	Climb.route(r)
	Climb.enter(r, "duel")
	var f: Dictionary = r.fight
	f.hand = ["spark", "fan"]
	f.draw = ["wick", "spark", "fan", "blaze", "wick"]
	f.energy = 0
	check(not Letter.stamp(r, 0), "Unpaid postage")
	f.energy = 3
	check(Letter.stamp(r, 0) and f.energy == 2 and f.heat == 0, "Stamp played as a card")
	check(not Duel.play(r, 0) and not Flower.plant(r, 0), "Reused a stamp")
	r = bytes_to_var(var_to_bytes(r))
	check(not Letter.stamp(r, 1) and Letter.needed(r.fight) == "Ward", "Second stamp on same turn after reload")
	var early := r.duplicate(true)
	early.fight.hp = 0
	Climb.resolve(early)
	check(early.screen == "reward" and early.gold == 46 and early.deck == r.deck and not early.has("invitation"), "Normal win changed the deck")
	Duel.end_turn(r)
	check(not Letter.stamp(r, 0), "Two Strikes sent the letter")
	var late := r.duplicate(true)
	Duel.end_turn(late)
	Duel.end_turn(late)
	check(not Letter.accepts(late.fight, "fan"), "Posted too late")
	check(Letter.stamp(r, 2) and r.fight.hp > 0, "Could not rescue the letter")
	Climb.resolve(r)
	Climb.resolve(r)
	check(r.screen == "reward" and r.gold == 46 and r.options.size() == 3, "Delivery reward")
	check(r.invitation == "spark+" and r.deck.count("spark+") == 1 and r.deck.size() == 10, "First stamp upgrade")
	Climb.leave(r)
	check(r.floor == 14 and r.wardens.is_empty(), "Delivery counted as a warden")


func taste_of_summer() -> void:
	var r := Climb.begin("veria", 1, 7919)
	Climb.enter(r, "duel")
	var red := r.duplicate(true)
	red.fight.poison = 5
	check(Duel.skill(red), "Could not turn the pear red")
	Duel.end_turn(red)
	red = bytes_to_var(var_to_bytes(red))
	for path: Dictionary in [r, red]:
		path.fight.hp = 0
		Climb.resolve(path)
	check(r.options.back() == Orchard.SNOW and red.options.back() == Orchard.FIRE, "Pear forgot Bloom")
	check(r.options.slice(0, 3) == red.options.slice(0, 3), "Pear replaced a normal draft")
	Climb.leave(red)
	Climb.enter(red, "elite")
	check(not red.fight.has("pear"), "Pear took over the rescue")
	Climb.choose(r, 3)
	Climb.enter(r, "duel")
	check(r.fight.hand.front() == Orchard.SNOW and not r.fight.has("pear"), "Second fruit or missed draw")
	check(Duel.play(r, 0) and r.fight.energy == 3 and r.fight.poison == 3, "Snow pear play")
	r.fight.hp = 0
	Climb.resolve(r)
	Climb.leave(r)
	Climb.enter(r, "market")
	var cut := r.duplicate(true)
	Climb.edit(cut, cut.deck.find(Orchard.SNOW))
	Climb.leave(r)
	for path: Dictionary in [r, cut]:
		Climb.enter(path, "camp")
		Climb.edit(path, path.deck.size() - 1)
	check(cut.options == ["oath"] and Orchard.at_door(r), "Missing fruit or phantom gift")
	r.partner = "akane"
	var share := r.duplicate(true)
	Climb.enter(share, "share")
	Climb.enter(r, "oath")
	check(Climb.can_lend(share) and r.options == share.options, "Ren blocked the partner or changed charms")
	check(Orchard.fruit(share.deck).is_empty(), "Gift still in deck")
	Climb.lend(share)
	share = bytes_to_var(var_to_bytes(share))
	Climb.enter(share, "duel")
	check(share.fight.poison == Orchard.SEEDS, "Ren lost the seeds on reload")
	Duel.end_turn(share)
	check(share.fight.poison == Orchard.SEEDS - 1, "Seeds repeated every turn")
	Climb.choose(r, 0)
	r.bookmark = "thorn"
	Climb.enter(r, "duel")
	check(r.fight.hand.front() == "thorn" and r.fight.hand[1] == Orchard.SNOW + "+", "Lost upgrade or bookmark")
	check(r.fight.poison == 0 and not r.fight.has("pear"), "Kept both gifts")


func lost_hound() -> void:
	var r := Climb.begin("veria", 1, 7919)
	Climb.enter(r, "duel")
	check(r.fight.foe == Snare.FOE, "Missing Hound")
	var old := r.duplicate(true)
	old.fight.erase("snare")
	Duel.play(old, 2)
	check(not Duel.card_stats(old, "sting").cut, "Changed a saved battle")
	var fast := r.duplicate(true)
	for i in [0, 1, 2, 3]:
		Duel.play(fast, i)
	check(Duel.skill(fast) and fast.fight.hp <= 0, "Strike opener lost damage")
	Climb.resolve(fast)
	check(not fast.has("hound") and fast.options.back() == Orchard.FIRE, "Rescue on ordinary win")

	Duel.play(r, 2)
	check(Duel.card_stats(r, "sting").cut, "Ward did not expose the snare")
	var attack: int = Duel.incoming(r.fight)
	Duel.play(r, 0)
	r = bytes_to_var(var_to_bytes(r))
	check(r.fight.hp == 30 and r.fight.poison == 4, "Cut dealt damage or lost poison")
	check(Duel.incoming(r.fight) == attack - Snare.CALM and not Duel.card_stats(r, "thorn").cut, "Cut twice on reload")
	Duel.end_turn(r)
	Duel.play(r, 4)
	Duel.play(r, 0)
	check(Snare.freed(r.fight) and r.fight.hp == 26 and r.hp == 70, "Failed rescue")
	var loss := r.duplicate(true)
	loss.hp = 0
	Climb.resolve(loss)
	check(loss.screen == "lost" and not loss.has("hound"), "Rescue credited on defeat")
	Climb.resolve(r)
	Climb.resolve(r)
	check(r.gold == 46 and r.deck.count("sting+") == 1 and r.options.back() == Orchard.SNOW, "Missing or duplicate rescue reward")
	check(r.options.slice(0, 3) == fast.options.slice(0, 3), "Rescue rerolled the draft")
	r = bytes_to_var(var_to_bytes(r))
	r.floor = Climb.REUNION
	Climb.route(r)
	Climb.enter(r, "warden")
	check(r.fight.block == Snare.GUARD and Pact.give(r), "Bramble missed Tamamo")
	Duel.end_turn(r)
	check(r.fight.block == 0 and not Snare.guards(r), "Bramble guarded twice")


func night_watch() -> void:
	for tier in [1, 2, 3]:
		var r := Climb.begin("akane", tier, 7919)
		r.floor = 9
		Climb.route(r)
		var camp := r.duplicate(true)
		Climb.choose(camp, 0)
		Climb.leave(camp)
		Climb.choose(camp, 0)
		check(camp.fight.foe == "kitsune", "Camp lost the usual warden")
		Climb.take_watch(r)
		if tier == 1:
			check(r.floor == 9 and not r.has("watch"), "Watch unlocked on D1")
			continue
		Climb.choose(r, 0)
		check(Watch.active(r.fight) and r.fight.seal.size() == tier, "Wrong gate or seal")
		for turn in Watch.CARTS:
			check(not Pact.give(r), "Escorted without opening the road")
			r.fight.hand = ["slash", "parry"]
			check(Duel.play(r, turn % 2), "Opening suit")
			var before := Duel.incoming(r.fight)
			check(Pact.give(r) and r.fight.energy == 1, "Escort cost")
			check(Duel.incoming(r.fight) == before + (-8 if turn != 1 else 8), "Wrong escort attack")
			r = bytes_to_var(var_to_bytes(r))
			check(not Pact.give(r), "Second cart after reload")
			Climb.resolve(r)
			check(r.screen == "battle", "Escaped before the last hit")
			if turn == 0:
				var rush := r.duplicate(true)
				rush.fight.hp = 0
				Climb.resolve(rush)
				check(rush.wardens == ["kitsune"] and not rush.has("friends") and rush.carts == 1, "Damage bypassed escort")
			if turn == 2:
				var fatal := r.duplicate(true)
				fatal.hp = 1
				Duel.end_turn(fatal)
				Climb.resolve(fatal)
				check(fatal.screen == "lost" and fatal.wardens.is_empty(), "Dead escort earned a gate")
			Duel.end_turn(r)
			Climb.resolve(r)
		check(r.screen == "chapter" and r.wardens == ["kitsune"] and r.friends == r.wardens, "Lost Tamamo")
		check(r.gold == 30 + 16 + Watch.CARTS * Watch.GOLD, "Wrong convoy pay")
		Climb.choose(r, 0)
		check(r.floor == 11 and r.gifts == ["Shelter"], "Lost chapter light")


func _initialize() -> void:
	night_watch()
	lost_hound()
	taste_of_summer()
	last_post()
	rewrites()
	last_street()
	the_door_home()
	invitations()
	last_reader()
	birthday()
	hidden_pocket()
	rescue_pages()
	sisters()
	road_of_lights()
	lost_names()
	clockflower()
	last_crossing()
	rescue_index()
	peaceful_climb()
	first_morning()
	var stream := {"seed": 7919}
	for n in [69, 74, 37, 80, 24, 68]:
		check(Luck.roll(stream, 100) == n, "Classic seed stream changed")
	var r := Climb.begin("akane", 3, 7919)
	Climb.enter(r, "duel")
	var f: Dictionary = r.fight
	f.hand = ["slash", "parry", "dash"]
	check(Duel.play(r, 0) and not Duel.play(r, 0), "Card was spent twice")
	check(Duel.play(r, 1) and Duel.sealed(f), "Ordered seal failed")
	check(not Pact.give(r), "Made peace with an ordinary foe")
	check(Duel.play(r, 2) and Duel.skill(r) and not Duel.skill(r), "Iaido frequency")
	var copy: Dictionary = bytes_to_var(var_to_bytes(r))
	Duel.end_turn(r)
	Duel.end_turn(copy)
	check(r == copy, "Restored deal changed")

	for tier in [1, 2, 3]:
		var book := Ledger.new()
		book.record.legacy = tier - 1
		check(book.unlocked() == tier, "Legacy clears")
		r = Climb.begin("shiro", tier, 7919)
		book.record.run = r
		for floor_number in [10, 20, 30]:
			r.floor = floor_number
			Climb.route(r)
			Climb.enter(r, "warden")
			check(r.fight.seal.size() == (3 if tier == 3 else 2), "Warden seal length")
			check(r.fight.block == 5 * r.wing, "Shelter did not stack")
			r.fight.hp = 0
			Climb.resolve(r)
			if floor_number < 30:
				Climb.choose(r, 0)
				check(r.screen == "route" and r.floor == floor_number + 1, "Chapter choice")
		book.finish()
		book.finish()
		check(book.record.wins == 1 and book.unlocked() == mini(3, tier + 1), "Double credit or wrong cap")
		book.record.run = Climb.begin("veria", 1, 1)
		book.record.run.screen = "won"
		book.finish()
		check(book.record.wins == 1, "Partial run credited")
		book.record.run = Climb.begin("veria", 1, 1)
		Climb.enter(book.record.run, "duel")
		book.record.run.hp = 0
		Climb.resolve(book.record.run)
		book.finish()
		check(book.record.wins == 1, "Defeat credited")
	quit(1 if failed else 0)
