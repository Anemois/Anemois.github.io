extends RefCounted
const Page := preload("canvas.gd")
const Homeward := preload("homeward.gd")
const Glass := preload("looking_glass.gd")
const DuetView := preload("duet_view.gd")
const Birthday := preload("birthday.gd")
const Aviary := preload("aviary.gd")
const Letter := preload("letter.gd")
const Post := preload("post.gd")
const Book := preload("book.gd")
const Revision := preload("revision.gd")
const Duet := preload("duet.gd")
const Reader := preload("reader.gd")
const Duel := preload("duel.gd")
const Ledger := preload("ledger.gd")
const Climb := preload("climb.gd")
const Pact := preload("pact.gd")
const Familiar := preload("familiar.gd")
const Crossing := preload("crossing.gd")
const Greenhouse := preload("greenhouse.gd")
const Clockflower := preload("clockflower.gd")
const Lamps := preload("lamps.gd")
const Street := preload("street.gd")
const Village := preload("village.gd")
const Chorus := preload("chorus.gd")
const Lake := preload("lake.gd")
const Forms := preload("forms.gd")
const Dojo := preload("dojo.gd")
const Rounds := preload("rounds.gd")
const Ink := preload("ink.gd")
const Folio := preload("folio.gd")
const Bindery := preload("bindery.gd")
const Orchard := preload("orchard.gd")
const OrchardView := preload("orchard_view.gd")
const SnareView := preload("snare_view.gd")
const Postcards := preload("postcards.gd")
const Watch := preload("watch.gd")
const WatchView := preload("watch_view.gd")
const ROOMS := {
	"duel": ["Cross the stacks", "Defeat a story. Draft a card and earn 16 gold."],
	"elite": ["Hunt a legend", "Harder duel. Upgraded draft and 32 gold."],
	"market": ["The bookbinder", "Buy a card for 30 gold or cut one for 25."],
	"camp": ["Candlelight", "Recover 24 HP or upgrade a card."],
	"oath": ["A borrowed memory", "Bind one of two keepsakes to your deck."],
	"warden": ["Face the warden", "Win to restore all HP and reclaim a chapter."]
}


static func title(p: Page, ledger: Ledger, chosen: int, tier: int) -> void:
	p.backdrop("atrium", .5)
	p.rule(82, 55, 235)
	p.rule(963, 55, 235)
	p.center("A N E T O W E R     /     V O L .    I", 640, 35, 17, p.GOLD)
	p.center("The Borrowed Dawn", 640, 89, 50)
	var count := ledger.clears()
	var subtitle := "Thirty floors. Three wardens. One stolen sunrise."
	if count > 0:
		subtitle = "Two invitations await your next climb. Travel together or go alone."
	if ledger.album().is_empty():
		p.center(subtitle, 640, 123, 21, p.DIM)
	else:
		var guest := ledger.selected_guest()
		var packed := Postcards.card_name(guest) if guest else "Original deck"
		var label := "Postcards   %d / %d     ·     %s" % [ledger.album().size(), Postcards.GUESTS.size(), packed]
		p.button(Rect2(376, 98, 528, 40), label, "breakfast", p.AQUA, false, 19)
	for i in Book.HEROES.size():
		var id: String = Book.HEROES.keys()[i]
		var h: Dictionary = Book.HEROES[id]
		var rect := Rect2(70 + 290 * i, 154, 270, 330)
		var hot := p.zone(rect, "hero:%d" % i)
		var active := i == chosen
		if active or hot:
			rect.position.y -= 9
		var tone := Color(h.color)
		var mid := rect.get_center().x
		p.box(rect, p.DARK.lerp(tone, .24 if active else .1), tone if active else p.EDGE)
		p.picture("heroines/" + id, rect.grow(-2), Color.WHITE if active or hot else Color("c7c4ce"))
		p.draw_texture_rect(p.shade, Rect2(rect.position + Vector2(1, 136), Vector2(268, 193)), false)
		p.center(h.name, mid, rect.end.y - 44, 34)
		p.center(h.role.to_upper(), mid, rect.end.y - 16, 16, tone)
		if active:
			p.draw_rect(rect.grow(4), tone, false, 2)
			p.diamond(Vector2(mid, rect.end.y + 4), 8, tone)
	var hero: Dictionary = Book.HEROES.values()[chosen]
	p.center(hero.wish, 640, 528, 24)
	p.center("%d HP     /     %s     ·     %s" % [hero.hp, hero.skill, hero.description], 640, 566, 21, Color(hero.color))
	for level in range(1, 4):
		var available := level <= ledger.unlocked()
		p.button(Rect2(70 + (level - 1) * 103, 600, 93, 50), "D%d" % level if available else "%d win%s" % [level-1, "s" if level == 3 else ""],
			"tier:%d" % level if available else "", p.GOLD, tier == level, 18)
	p.text("%d clear%s  /  %s" % [count, "" if count == 1 else "s", ["Standard seals", "Longer elite seals", "Longer elite and warden seals"][tier - 1]], 70, 684, 18, p.DIM)
	p.button(Rect2(412, 600, 186, 50), "How to play", "help", p.AQUA)
	var saved: Dictionary = ledger.record.run
	if not saved.is_empty():
		p.button(Rect2(626, 600, 262, 50), "Continue   /   %dF" % saved.floor, "resume", p.AQUA, true)
		p.center("%s   ·   D%d" % [saved.hero.capitalize(), saved.tier], 757, 683, 18, p.AQUA)
	p.button(Rect2(915, 600, 295, 50), "Begin with " + hero.name, "begin", p.GOLD, saved.is_empty())


static func journey(p: Page, r: Dictionary) -> void:
	if Climb.can_lend(r) or r.screen == "reunion":
		Homeward.door(p, r)
		return
	if r.screen == "invitations":
		DuetView.table(p, r)
		return
	if r.screen == "route":
		p.art.get_art("heroines/" + r.hero + "-battle")
		if r.has("partner"):
			p.art.get_art("heroines/" + r.partner + "-battle")
		if Watch.offered(r) or Watch.at_gate(r):
			WatchView.road(p, r)
			return
		if Orchard.opening(r):
			OrchardView.opening(p)
			return
		if Orchard.at_door(r):
			OrchardView.door(p, r)
			return
		if Rounds.opening(r) or Rounds.at_gate(r):
			Street.meeting(p, r)
			return
		if r.floor == Reader.FLOOR:
			Glass.meeting(p, r)
			return
		if r.floor == Birthday.FLOOR:
			Aviary.meet(p, r, ROOMS)
			return
		if r.floor == Letter.FLOOR:
			Post.fork(p, ROOMS.market)
			return
		if r.floor == Ink.FLOOR:
			Folio.fork(p, ROOMS.market)
			return
		if Forms.invited(r):
			Dojo.invitation(p)
			return
		if r.floor == Chorus.FLOOR and Lamps.available(r):
			Village.show(p, r)
			return
		if Crossing.at_lake(r):
			Lake.fork(p)
			return
	var road: Dictionary = Crossing.ROADS.get(r.get("crossing", ""), {})
	var scene: String = Book.BACKS[r.wing]
	if r.screen == "camp":
		scene = "bonfire"
	if r.screen == "market":
		scene = "shop"
	p.backdrop(scene, .33)
	if r.screen == "rescue":
		rescue(p, r)
		return
	if r.screen in ["market", "reward"]:
		draft(p, r)
		return
	var portrait: String = "heroines/" + r.hero
	if r.screen == "chapter" or r.screen == "won" or (r.screen == "route" and r.floor % 10 == 0):
		portrait = "foes/" + Book.WARDENS[r.wing]
	if r.screen == "chapter":
		p.picture(portrait, Rect2(43, 74 + 5 * sin(p.clock), 410, 410))
	elif portrait.begins_with("foes"):
		p.picture(portrait, Rect2(0, 143 + 5 * sin(p.clock), 500, 500))
	else:
		p.picture(portrait, Rect2(8, 103 + 4 * sin(p.clock * 1.4), 493, 617))
	if r.has("cat_suit") and not portrait.begins_with("foes"):
		p.picture("foes/cat", Rect2(32, 495 + 6 * sin(p.clock * 2), 190, 190))
	if r.screen == "route" and r.floor == 11:
		Greenhouse.entrance(p, r)
		return
	p.box(Rect2(495, 120, 748, 532), Color("0a1021ea"), p.GOLD)
	p.rule(545, 204, 646)
	p.center(Book.WINGS[r.wing].to_upper(), 869, 178, 21, p.GOLD)
	match r.screen:
		"route":
			p.center("Floor  %02d" % r.floor, 869, 263, 39)
			var trapped := Familiar.waiting(r)
			var line: String = Book.LINES[r.floor - 1]
			if r.floor == Climb.DOOR and r.has("partner"):
				line = "%s stops at a little door. You can smell supper on the other side." % r.partner.capitalize()
			elif r.floor == Climb.DOOR + 1 and r.get("pear") == "seeds":
				line = "A crunch. Then Ren slides half the seeds back under the door."
			elif r.floor == Climb.DOOR + 1 and r.get("pear") == "breakfast":
				line = "“I’ll set the table.” His chair scrapes all the way back to the kitchen."
			elif r.floor == Climb.REUNION and r.has("hound"):
				line = "“Bramble!” Tamamo drops her book. A green tail sweeps the stars off the page."
			elif trapped:
				line = "A book with teeth is purring. “That’s me in here,” says a voice."
			elif r.has("bird") and r.floor == 18:
				line = Birthday.story(r).nest
			elif r.has("bird") and r.floor == Birthday.GATE:
				line = Birthday.story(r).gate
			elif r.floor == 28 and r.get("chorus", false):
				line = "Two cups on the sill. Both warm. Sota is teaching his mother your song."
			elif r.floor == Climb.LAST and r.has("last_page"):
				line = Reader.PAGES[r.last_page].gate
			p.center(line, 869, 307, 17, p.DIM)
			for i in 10:
				var x := 581 + 64 * i
				var tone := p.GOLD if i <= (r.floor - 1) % 10 else p.EDGE
				if i != 9:
					p.draw_line(Vector2(x, 354), Vector2(x + 64, 354), p.EDGE, 2)
				p.diamond(Vector2(x, 354), 11 if i == (r.floor - 1) % 10 else 6, tone)
			for i in r.options.size():
				var room: Array = ROOMS[r.options[i]]
				if r.options[i] == "oath" and r.floor == Climb.DOOR and r.has("partner"):
					room = ["Open the little door", "Keep a memory together or let %s go home." % r.partner.capitalize()]
				elif trapped and r.options[i] == "elite":
					room = ["Rescue the cat    /    Face the Book Eater", "Elite duel. Recruit a partner, draft an upgrade and earn 32 gold."]
				var y: int = 390 + 112 * i
				p.button(Rect2(550, y, 638, 59), room[0], "pick:%d" % i, p.GOLD if i == 0 else p.AQUA)
				p.center(room[1], 869, y + 87, 20, p.DIM)
			if "warden" in r.options:
				var foe: String = Book.WARDENS[r.wing]
				p.rule(680, 511, 378, p.AQUA)
				p.center("For peace    /    " + Book.PEACE[foe].wish, 869, 553, 23, p.AQUA)
				p.center(Pact.requirement(r, foe), 869, 596, 21)
				if r.floor == 10 and not road.is_empty():
					p.center(road.aid, 869, 631, 18, p.GOLD)
				elif r.floor == Birthday.GATE and r.has("bird"):
					var aid := "Her hour lights the first lantern." if Birthday.kept(r) else "The bird is empty. You can still make peace."
					p.center(aid, 869, 631, 18, p.GOLD)
				elif r.floor == Climb.LAST and r.has("last_page"):
					p.center("Mirror    /    " + Reader.PAGES[r.last_page].gift, 869, 631, 18, Glass.SILVER)
		"camp":
			p.center("By the last candle", 869, 295, 40)
			p.center("A page can be mended. A promise can be sharpened.", 869, 350, 21, p.DIM)
			p.button(Rect2(575, 412, 588, 66), "Rest    /    %d HP to %d" % [r.hp, mini(r.max_hp, r.hp + 24)], "leave", p.AQUA)
			p.button(Rect2(575, 500, 588, 66), "Study    /    upgrade one card", "edit")
		"oath":
			p.center("Take one memory", 869, 284, 38)
			p.center("Its power stays with you for this climb.", 869, 332, 21, p.DIM)
			for i in r.options.size():
				var charm: String = r.options[i]
				p.button(Rect2(540, 395 + i * 90, 658, 68), charm + "    /    " + Book.CHARMS[charm], "pick:%d" % i)
		"chapter", "won", "lost":
			var lost: bool = r.screen == "lost"
			var won: bool = r.screen == "won"
			var warden: String = Book.WARDENS[r.wing]
			var friends: Array = r.get("friends", [])
			var answer: String = Book.PEACE[warden].answer if warden in friends else Book.LAST_WORDS[r.wing]
			if r.has("bird") and r.floor == Birthday.GATE:
				var story := Birthday.story(r)
				answer = story.peace if warden in friends else story.duel
			if won and r.has("last_page"):
				var page: Dictionary = Reader.PAGES[r.last_page]
				answer = page.peace if warden in friends else page.duel
			var title := "Dawn returns" if won else "Chapter reclaimed"
			if warden in friends:
				title = "A seat at sunrise" if won else "A new companion"
			if Watch.at_gate(r) and r.screen == "chapter":
				title = "The bridge holds    /    +%d gold" % (r.carts * Watch.GOLD)
				answer = "Tamamo stays behind to walk the rest of the children home."
				if warden in friends:
					answer = "“They’re all home.” Tamamo falls into step beside you."
			p.center("Lost in the stacks" if lost else title, 869, 287, 38)
			p.center("A new path will open on your next climb." if lost else answer, 869, 351, 18)
			if won:
				if r.get("pear") in ["seeds", "breakfast"]:
					OrchardView.breakfast(p, r.pear == "seeds")
				var ending: String = road.get("ending", Book.HEROES[r.hero].ending)
				if r.has("garden"):
					ending = Clockflower.GARDENS[r.garden.suit].dawn
				if r.has("style"):
					ending = Forms.STYLES[r.style].dawn
				if r.hero == "homura" and Lamps.available(r) and Lamps.remaining(r) == 0:
					ending = Lamps.last_answer(r).dawn
				p.center(ending, 869, 390 if r.has("partner") else 409, 20, p.AQUA)
				if r.has("partner"):
					var farewell: String = Homeward.VISITS[r.partner].dawn if r.get("visited_home", false) else Duet.PARTNERS[r.partner].ending
					p.center(farewell, 869, 422, 18, Color(Book.HEROES[r.partner].color))
				var endings := ["The village wakes to a fierce white noon.", "The sun rises slowly over the rooftops.", "Every window holds a tiny sun of its own."]
				p.center(endings[r.gifts.count("Shelter")], 869, 451, 19, p.GOLD)
				if not friends.is_empty():
					breakfast(p, friends)
				if r.has("cat_suit"):
					p.picture("foes/cat", Rect2(38, 104 + sin(p.clock) * 5, 153, 153))
					p.center("Under the table, Index steals the first fish.", 869, 536, 17, p.GOLD)
			elif not lost:
				Bindery.invitation(p, r)
				var question := "HP restored. Where will you send this hour of light?"
				if Rounds.at_gate(r):
					question = "Nao looks up from the bakery. Who gets the first hour of light?"
				p.center(question, 869, 406, 20, p.AQUA)
				p.button(Rect2(542, 428, 654, 56), "Return it to the village    /    Start fights with %d block" % Book.SHELTER_BLOCK, "pick:0", p.AQUA)
				p.center("Vault lantern    /    " + Lamps.effect("Shelter", r.hero), 869, 510, 18, p.AQUA)
				p.button(Rect2(542, 536, 654, 56), "Keep the flame    /    First Strike each fight deals +%d" % Book.FLAME_DAMAGE, "pick:1")
				p.center("Vault lantern    /    " + Lamps.effect("Flame", r.hero), 869, 619, 18, p.GOLD)
				return
			if won:
				p.button(Rect2(542, 552, 399, 65), "Share breakfast", "breakfast", p.GOLD, true)
				p.button(Rect2(957, 552, 239, 65), "Return to title", "home", p.AQUA)
			else:
				p.button(Rect2(650, 552, 438, 65), "Return to title", "home", p.GOLD, true)


static func breakfast(p: Page, friends: Array) -> void:
	var guests: PackedStringArray = []
	for i in friends.size():
		var foe: String = friends[i]
		guests.append(Book.ENEMIES[foe][0])
		var x := 250 + 134 * (i - (friends.size() - 1) * .5)
		var at := Vector2(x, 604 + 4 * sin(p.clock + i))
		p.draw_circle(at, 65, p.DARK)
		p.draw_arc(at, 65, 0, TAU, 64, p.GOLD, 2, true)
		p.picture("foes/" + foe, Rect2(at - Vector2(60, 60), Vector2(120, 120)))
	var line := "At your breakfast table    /    " + "  ·  ".join(guests)
	if friends == Book.WARDENS:
		line = "Four bowls at breakfast. For once, nobody has to keep watch."
	p.center(line, 869, 508, 20, p.AQUA)


static func rescue(p: Page, r: Dictionary) -> void:
	p.box(Rect2(379, 99, 863, 566), Color("0a1021ef"), p.GOLD)
	var at := Vector2(196, 347 + 7 * sin(p.clock * 2))
	for i in 3:
		var a := p.clock * .25 + i * TAU / 3
		p.draw_arc(at, 166, a, a + 1.96, 48, p.GOLD, 2, true)
		p.diamond(at + Vector2.from_angle(a) * 166, 5, p.GOLD)
	p.picture("foes/cat", Rect2(at - Vector2(187, 187), Vector2(374, 374)))
	p.center("A cat called Index", 810, 161, 40)
	p.center(Book.CAT_LINES[r.hero], 810, 202, 22, p.GOLD)
	p.rule(595, 228, 430)
	p.center("Choose a card. Its suit teaches Index one trick for this climb.", 810, 267, 21)
	for i in r.options.size():
		var c := Duel.card_stats(r, r.options[i])
		var x: int = 544 + i * 266
		p.card(Rect2(x - 119, 296, 238, 186), c, "pick:%d" % i)
		var trick: Dictionary = Familiar.TRICKS[c.suit]
		p.paw(Vector2(x - 99, 507))
		p.center("First %s+ each turn" % c.suit, x + 13, 514, 17, p.GOLD)
		p.center("%s   /   +%d %s" % [trick.name, trick.bonus, trick.stat], x, 540, 18, p.AQUA)
	p.center("Index brings this card to your next opening hand.", 810, 586, 19, p.DIM)
	if r.has("style"):
		p.center(Forms.lesson(r.style), 810, 628, 20, p.GOLD)
	if Rounds.lit_here(r):
		p.center(Rounds.STOPS[Rounds.count(r) - 1].reply, 810, 628, 18, p.GOLD)
	p.button(Rect2(66, 571, 260, 55), "Let Index go", "leave", p.DIM)


static func draft(p: Page, r: Dictionary) -> void:
	var shop: bool = r.screen == "market"
	var title := "The bookbinder" if shop else "A story joins your deck"
	var rewrite: bool = r.options.any(Revision.is_rewrite)
	if rewrite:
		title = "The book writes back" if r.wing == 1 else "The pen finds your hand again"
	if r.has("style"):
		p.box(Rect2(329, 75, 622, 42), p.PANEL, p.GOLD)
		p.center(Forms.lesson(r.style), 640, 103, 20, p.GOLD)
	if Rounds.lit_here(r):
		var stop: Dictionary = Rounds.STOPS[Rounds.count(r) - 1]
		if r.floor == Ink.FLOOR:
			p.center(stop.reply, 640, 107, 20, p.GOLD)
		else:
			p.center("%s lit    /    %d of %d" % [stop.name, Rounds.count(r), Rounds.STOPS.size()], 640, 525, 20, p.AQUA)
			p.center(stop.reply, 640, 562, 21, p.GOLD)
	if r.floor == Reader.FLOOR and r.has("last_page"):
		title = Reader.PAGES[r.last_page].reward
	if r.floor == Ink.FLOOR and r.has("pages_saved"):
		title = Folio.aftermath(p, r.pages_saved)
	if r.floor == Chorus.FLOOR and r.get("chorus", false):
		title = "“Sota!”    “Mama, I’m right here!”"
		p.center("Village chorus    /    Break the first seal each fight for +%d energy" % Chorus.ENERGY, 640, 525, 20, p.AQUA)
		var reply := "Mio starts a lullaby. Her boy takes the high part. Soon the whole street is singing."
		p.center(Lamps.last_answer(r).reply if r.hero == "homura" else reply, 640, 560, 20, p.GOLD)
	elif r.hero == "homura" and r.floor in r.get("signals", {}).values():
		var sender := Lamps.last_answer(r)
		p.center(sender.name + " answers", 640, 525, 19, p.AQUA)
		p.center(sender.reply, 640, 560, 21, p.GOLD)
	var garden: bool = r.get("garden", {}).get("floor", 0) == r.floor
	if r.floor == Letter.FLOOR and r.has("invitation"):
		title = "A letter slips under his door"
		var kept: String = Book.card(r.invitation).name
		if r.has("harvest"):
			kept += " and " + Book.card(r.harvest).name
		p.center("Back in your deck    /    " + kept, 640, 529, 20, p.AQUA)
		if not garden:
			p.center("From the other side, a chair scrapes back.", 640, 563, 21, p.GOLD)
	elif r.has("harvest"):
		title = Book.card(r.harvest).name + " takes root"
		p.center("Your deck keeps the upgrade.", 640, 529, 20, p.AQUA)
	if garden:
		p.center(Clockflower.GARDENS[r.garden.suit].root, 640, 563, 21, p.GOLD)
	if Crossing.at_lake(r) and r.has("crossing"):
		var road: Dictionary = Crossing.ROADS.get(r.crossing, {})
		title = "The crossing is lost" if road.is_empty() else "A promise kept"
		p.center(road.get("arrival", "Shiro climbs alone. The lake falls silent."), 640, 526, 23, p.GOLD)
		if not road.is_empty():
			p.center(road.aid, 640, 561, 19, p.AQUA)
	if Orchard.is_pear(r.options.back()):
		OrchardView.reward(p, r)
	else:
		p.center(title, 640, 170, 43)
		p.center(draft_instruction(shop, rewrite), 640, 214, 22, p.GOLD)
	draft_cards(p, r, shop, rewrite)
	if r.screen == "reward" and r.get("hound", {}).get("floor") == r.floor:
		SnareView.farewell(p, r.hound)


static func draft_instruction(shop: bool, rewrite: bool) -> String:
	if rewrite:
		return "Choose one. A rewrite replaces a starter and goes into your next opening hand."
	return "One purchase   /   30 gold per card" if shop else "Choose one card or leave your deck as it is."


static func draft_cards(p: Page, r: Dictionary, shop: bool, rewrite: bool) -> void:
	if rewrite:
		p.rule(57, 252, 213, p.AQUA)
		p.rule(490, 252, 213, p.AQUA)
		p.center("ADD TO DECK", 380, 259, 20, p.AQUA)
		p.rule(795, 252, 125)
		p.rule(1100, 252, 125)
		p.center("REWRITE", 1010, 259, 20, p.GOLD)
	var foe: String = Book.WARDENS[r.wing]
	p.center("Peace with %s    /    %s" % [Book.ENEMIES[foe][0], Pact.requirement(r, foe)], 640, 688 if rewrite else 252, 19, p.AQUA)
	for i in r.options.size():
		var action := "pick:%d" % i if not shop or r.gold >= 30 else ""
		var card := Duel.card_stats(r, r.options[i])
		var caption: String = r.style if r.has("style") and Forms.fits(r.style, card) else ""
		var rect := Rect2(512 + 291 * (i - (r.options.size() - 1) * .5), 284, 256, 190)
		if rewrite:
			rect = Rect2(45 + i * 230, 284, 210, 190)
			if Revision.is_rewrite(r.options[i]):
				var old := Revision.original(r.hero, r.options[i])
				# Center a lone rewrite when the other starter has been cut.
				rect.position.x = 905 if r.options.size() == 4 else 790 + 230 * (i - 3)
				caption = "Replaces " + Book.card(old).name + ("  ·  " + caption if caption else "")
		p.card(rect, card, action)
		if caption:
			p.center(caption, rect.get_center().x, 496, 17, p.GOLD)
	p.button(Rect2(510, 590, 260, 58), "Leave" if shop else "Skip", "leave")
	if shop:
		p.button(Rect2(455, 503, 370, 56), "Cut one card   /   25 gold", "edit" if r.gold >= 25 and r.deck.size() > Book.MIN_DECK else "", p.AQUA)
